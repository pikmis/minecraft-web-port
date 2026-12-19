// Staged shared work: prior gate plus one opt-in selected L1 Wheat row.
// This module replaces, never duplicates, the earlier staged action tick.
import {currentFarmerComposter,withinFarmerWorkCenter} from "./mob-trade-restock-worker.js";
import {composterTicketHolders,stagedFarmerPoiActor} from "./mob-trade-poi-worker.js";
import {allowedBreadRestock,updatedBreadDemand} from "./mob-trade-work-action-worker-unripe.js";
import {supportedBreadTradeLevel} from "./mob-trade-level-worker.js";
import {readJointWorkApple,planJointBreadApple,commitJointBreadApple} from "./mob-trade-restock-all-worker.js";
import {readJointWorkPumpkin,commitJointPumpkin} from "./mob-trade-pumpkin-worker.js";
import {planJointWithPumpkin} from "./mob-trade-pumpkin-worker-joint.js";
import {readJointWorkPie,commitJointPie} from "./mob-trade-pie-worker-final.js";
import {planJointWithPie} from "./mob-trade-pie-worker-joint.js";
import {L1_BREAD,L1_WHEAT,trialL1Pane,readWheatTrialBook,materializeL1AtRealUse} from "./mob-trade-l1-choice-worker.js";
import {planL1TrialWork} from "./mob-trade-l1-choice-worker-joint.js";
export const FARMER_BREAD_SLICE_ENABLED =
  new URLSearchParams(globalThis.location?.hash?.slice(1)??"").get("stagedFarmerBread")==="1";
const WHO="portFarmerPoiV1",SEED="portBreadDaySeedV1",ROW="minecraft:farmer/1/emerald_bread";
const USES="portOfferUsesV1",STATE="portBreadWorkV1",MAX_USES=16;
const DAY=24000,CATCH_UP=12000,INT_MAX=2147483647;
const behavior=new WeakMap(),observedDay=new WeakMap();
const record=x=>!!x&&typeof x==="object"&&!Array.isArray(x);
const int32=x=>Number.isSafeInteger(x)&&x>=-INT_MAX-1&&x<=INT_MAX;
const own=(x,k)=>record(x)&&Object.hasOwn(x,k);
const initial=()=>({day:0,last:0,count:0,demand:0});

export function breadWorkClock(world){
  const now=world.time,shift=world.dayShift??0,total=now+shift;
  // Default Overworld clock only. The port's bed jump changes shift, never
  // game time. Decline corrupt or unsupported clock data instead of resetting.
  if(![now,shift,total].every(Number.isSafeInteger)||now<0||shift<0)return null;
  const day=Math.trunc(total/DAY);
  return day<=INT_MAX?{now,day}:null;
}

export function initStagedFarmerBreadDay(world,m,reason){
  // Let the real egg/previous career hook prove fresh history. Legacy
  // offers without an explicit valid work book never acquire a guessed seed.
  if(!FARMER_BREAD_SLICE_ENABLED||reason!=="egg"||!stagedFarmerPoiActor(world,m)||m.villagerData?.profession!=="minecraft:none"||
     m.jobSite||m.tradeOffers!=null||Object.hasOwn(m,SEED)||!breadWorkClock(world))return;
  m[SEED]=initial();
}
function validEntry(value,now,day){
  return record(value)&&Number.isSafeInteger(value.day)&&value.day>=0&&value.day<=day&&
    Number.isSafeInteger(value.last)&&value.last>=0&&value.last<=now&&
    Number.isSafeInteger(value.count)&&value.count>=0&&value.count<=2&&int32(value.demand);
}
function getBook(m,now,day){
  const offers=m.tradeOffers;
  if(offers!=null&&!record(offers))return null;
  const ledger=offers?.[USES];
  if(own(offers,USES)&&!record(ledger))return null;
  const hasRow=own(ledger,ROW),hasEntry=own(offers,STATE);
  if(hasEntry&&!hasRow)return null;
  const uses=hasRow?ledger[ROW]:0,entry=hasEntry?offers[STATE]:m[SEED];
  if(!validEntry(entry,now,day)||!Number.isSafeInteger(uses)||uses<0||uses>MAX_USES)return null;
  return {offers,ledger,hasRow,uses,entry};
}

export function readStagedBreadBook(world,m){
  const clock=breadWorkClock(world);
  return clock?getBook(m,clock.now,clock.day):null;
}

// Referenced only at an actual successful WorkAtPoi start. The separate
// menu reads exactly the ledger committed below, including priced demand.
export function planStagedBreadDay(entry,uses,now,day,lastObserved){
  const byTime=now>entry.last+CATCH_UP,byPeriod=lastObserved>0&&day>lastObserved;
  let next={...entry},reset=false,missed=0,restocked=false;
  if(byTime||byPeriod){
    reset=true;
    missed=2-next.count;
    // In vanilla resetUses happens BEFORE catchUpDemand's repeated updates.
    // Zero missed slots deliberately leaves the previous uses untouched.
    if(missed>0){
      uses=0;
      for(let i=0;i<missed;i++)next.demand=updatedBreadDemand(next.demand,0)|0;
    }
    next={...next,day,last:now,count:0};
  }

  if(uses>0&&allowedBreadRestock(next.count,now,next.last)){
    next={day,last:now,count:next.count+1,demand:updatedBreadDemand(next.demand,uses)|0};
    uses=0;
    restocked=true;
  }
  const reason=restocked?"restocked":reset?"catch-up":uses>0?"rate":"not-used";
  return {entry:next,uses,reset,missed,restocked,byTime,byPeriod,reason};
}
function applyWork(world,m,{now,day}){
  // Vanilla Villager.lastRestockCheckDay is NOT in save data. No inference
  // from that persistent book's day: after F5 the half-day fallback matters.
  const last=observedDay.get(m)??0;
  observedDay.set(m,day);
  const old=getBook(m,now,day);
  if(!old)return {reason:"unknown-history",restocked:false};
  const apple=readJointWorkApple(world,m,old.offers),pumpkin=readJointWorkPumpkin(world,m,old.offers);
  const pie=readJointWorkPie(world,m,old.offers);
  if(apple===false||pumpkin===false||pie===false||((apple||pumpkin||pie)&&!old.hasRow)||pumpkin&&pumpkin.expectApple!==!!apple)
    return {reason:"unknown-joint-history",restocked:false};
  const trial=trialL1Pane(world,m),wheat=trial?readWheatTrialBook(world,m):null;
  if(trial&&!trial.selection||wheat===false||trial&&old.hasRow&&!trial.selection.order.includes(L1_BREAD))
    return {reason:"unknown-l1-trial-history",restocked:false};
  const result=trial?planL1TrialWork(old.entry,old.uses,trial.selection.order.includes(L1_BREAD),
    wheat,apple,pumpkin?.stock,pie,now,day,last):
    pie?planJointWithPie(old.entry,old.uses,apple,pumpkin?.stock,pie,now,day,last):
    pumpkin?planJointWithPumpkin(old.entry,old.uses,apple,pumpkin.stock,now,day,last):
    apple?planJointBreadApple(old.entry,old.uses,apple,now,day,last):planStagedBreadDay(old.entry,old.uses,now,day,last);
  if(result.reset||result.restocked){
    if(old.hasRow){
      let combined={...old.offers,[USES]:{...old.ledger,[ROW]:result.uses},[STATE]:result.entry};
      if(apple)combined=commitJointBreadApple(combined,result);
      if(pumpkin)combined=commitJointPumpkin(combined,result);
      if(pie)combined=commitJointPie(combined,result);
      m.tradeOffers=combined;
      delete m[SEED];
    }else{
      // No purchase yet: preserve the phase ledger without manufacturing
      // offers or affecting prior POI logic that checks pristine merchants.
      m[SEED]=result.entry;
    }
    if(wheat)m[L1_WHEAT]=result.wheat;
  }
  return result;
}
function regularUnreadyComposter(world,site){
  const key=site.join(","),id=world.edits.get((site[0]>>4)+","+(site[2]>>4))?.get(key);
  if(id!=="minecraft:composter")return false;
  const pose=world.blockStateEdits?.get(key);
  if(pose?.id!=="minecraft:composter")return true;
  const level=/(?:^|,)level=([0-9]+)(?:,|$)/.exec(pose.properties??"")?.[1];
  return level===undefined||(Number(level)>=0&&Number(level)<8);
}
export function scopedBreadFarmerSite(world,m){
  if(!FARMER_BREAD_SLICE_ENABLED||!stagedFarmerPoiActor(world,m)||m.villagerData?.profession!=="minecraft:farmer"||
     !supportedBreadTradeLevel(m,world.time)||m.jobSite?.[WHO]!==true||m.jobSite.dimension!=="minecraft:overworld"||
     m.pendingJobSite||m.potentialJobSite)return null;
  const site=m.jobSite.pos;
  if(!Array.isArray(site)||site.length!==3||!site.every(Number.isSafeInteger)||
     site[1]<world.source.minY||site[1]>=world.maxY||world.block(...site)!=="minecraft:composter"||
     !regularUnreadyComposter(world,site))return null;
  const holders=composterTicketHolders(world,site);
  return holders.length===1&&holders[0]===m?site:null;
}
function workSound(world,m){
  if(m.silent||!world.localSound)return;
  const draws=crypto.getRandomValues(new Uint32Array(2));
  world.localSound("entity.villager.work_farmer",[m.x,m.y,m.z],1,
    1+(((draws[0]>>>8)-(draws[1]>>>8))/0x1000000)*.2);
}
export function tickStagedFarmerBreadDay(world,m,rand=Math.random){
  if(!FARMER_BREAD_SLICE_ENABLED||!stagedFarmerPoiActor(world,m)||!supportedBreadTradeLevel(m,world.time)||m.jobSite?.[WHO]!==true||m.pendingJobSite||m.potentialJobSite)return null;
  const site=currentFarmerComposter(world,m),clock=breadWorkClock(world);
  if(!site||!clock||!regularUnreadyComposter(world,site))return null;
  const {now}=clock,key=site.join(",");
  let memo=behavior.get(m);
  if(memo?.key!==key){memo={key,lastCheck:0,ends:-1};behavior.set(m,memo);}
  if(now<=memo.ends&&withinFarmerWorkCenter(m,site))return null;
  if(now-memo.lastCheck<300||Math.floor(rand()*2)!==0)return null;
  memo.lastCheck=now; // 26.4 records check before testing true work-center distance
  if(!withinFarmerWorkCenter(m,site))return null;
  const holders=composterTicketHolders(world,site);
  if(holders.length!==1||holders[0]!==m)return null;
  memo.ends=now+60+Math.floor(rand());
  m.lastWorkedAtPoi=now;
  workSound(world,m);
  // Native offers may be materialized by actual WorkAtPoi before any menu
  // has been opened. This shares the same exactly-once record with RMB.
  materializeL1AtRealUse(world,m);
  const result=applyWork(world,m,clock);
  return {at:now,worked:true,...result};
}