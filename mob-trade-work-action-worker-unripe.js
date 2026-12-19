// Narrow staged 26.4 WorkAtPoi -> one bread offer restock. This is not a
// Villager Brain, full composter inventory, dynamic pricing or day rollover.
import {currentFarmerComposter,withinFarmerWorkCenter} from "./mob-trade-restock-worker.js";
import {composterTicketHolders} from "./mob-trade-poi-worker.js";
const WH0="portFarmerPoiV1",ROW="minecraft:farmer/1/emerald_bread";
const USES="portOfferUsesV1",STOCK="portBreadWorkV1";
const MAX_USES=16,MULTIPLIER=Math.fround(.05);
const mem=new WeakMap();
const record=o=>!!o&&typeof o==="object"&&!Array.isArray(o);
export const allowedBreadRestock=(count,gameTime,last)=>count===0||(count<2&&gameTime>last+2400);
export const updatedBreadDemand=(demand,uses)=>demand+uses-(MAX_USES-uses);
export const breadCostAtDemand=d=>Math.min(64,1+Math.max(0,Math.floor(Math.fround(d*MULTIPLIER))));

function regularUnreadyComposter(world,site){
  const key=site.join(","),id=world.edits.get((site[0]>>4)+","+(site[2]>>4))?.get(key);
  if(id!=="minecraft:composter")return false; // scope: actually placed default stock block
  const pose=world.blockStateEdits?.get(key);
  if(pose?.id!=="minecraft:composter")return true;
  const level=/(?:^|,)level=([0-9]+)(?:,|$)/.exec(pose.properties??"")?.[1];
  // Vanilla WorkAtComposter extracts only at 8. Levels 0..7 are
  // equivalent here: this identified stage does not have any villager items
  // from which it could add compost or make bread.
  return level===undefined||(Number(level)>=0&&Number(level)<8);
}
function workSound(world,m){
  if(m.silent||!world.localSound)return;
  // Cosmetic pitch does not alter the simulated world coin stream.
  const draws=crypto.getRandomValues(new Uint32Array(2));
  world.localSound("entity.villager.work_farmer",[m.x,m.y,m.z],1,
    1+(((draws[0]>>>8)-(draws[1]>>>8))/0x1000000)*.2);
}
function restockScopedBread(world,m,now){
  const offers=m.tradeOffers,ledger=offers?.[USES],uses=ledger?.[ROW];
  if(!record(offers)||!record(ledger)||!Number.isSafeInteger(uses)||uses<=0||uses>MAX_USES)return "no-known-used-bread";
  const old=Object.hasOwn(offers,STOCK)?offers[STOCK]:{day:0,last:0,count:0,demand:0};
  if(!record(old)||old.day!==0||!Number.isSafeInteger(old.last)||!Number.isSafeInteger(old.demand)||
    !Number.isSafeInteger(old.count)||old.count<0||old.count>2||old.last<0||old.last>now)return "unknown-history";
  // First known day only, before shouldRestock's half-day catch-up. Do not
  // synthesize that routine or reset the remaining-stock history on sleep/F5.
  const day=Math.floor((now+(world.dayShift??0))/24000);
  if(day!==0||now>old.last+12000)return "day-catch-up-not-modeled";
  if(!allowedBreadRestock(old.count,now,old.last))return "rate";
  const demand=updatedBreadDemand(old.demand,uses);
  // Menus still know only the original one-emerald price. Do not partially
  // commit the next stock or its demanded price when that price would change.
  if(breadCostAtDemand(old.demand)!==1||breadCostAtDemand(demand)!==1)return "would-reprice";
  m.tradeOffers={...offers,[USES]:{...ledger,[ROW]:0},[STOCK]:{day,last:now,count:old.count+1,demand}};
  return "restocked";
}
export function tickStagedFarmerBreadWork(world,m,rand=Math.random){
  if(m?.[WH0]!==true||m.jobSite?.[WH0]!==true||m.pendingJobSite||m.potentialJobSite)return null;
  const site=currentFarmerComposter(world,m);
  const now=world.time;
  if(!site||!Number.isSafeInteger(now)||!regularUnreadyComposter(world,site))return null;
  const key=site.join(",");
  let memo=mem.get(m);
  if(memo?.key!==key){memo={key,lastCheck:0,ends:-1};mem.set(m,memo);}
  if(now<=memo.ends&&withinFarmerWorkCenter(m,site))return null;
  if(now-memo.lastCheck<300||Math.floor(rand()*2)!==0)return null;
  memo.lastCheck=now; // Java updates this *before* testing distance
  if(!withinFarmerWorkCenter(m,site))return null;
  const holders=composterTicketHolders(world,site);
  if(holders.length!==1||holders[0]!==m)return null;

  // Behavior.tryStart draws a fixed [60,60] duration; WorkAtPoi.start first
  // records actual work and emits its cue, then evaluates the offer.
  memo.ends=now+60+Math.floor(rand());
  m.lastWorkedAtPoi=now;
  workSound(world,m);
  const reason=restockScopedBread(world,m,now);
  return {at:now,worked:true,restocked:reason==="restocked",reason};
}
