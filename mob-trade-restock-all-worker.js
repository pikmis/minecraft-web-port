// Joint limited 26.4 merchant WorkAtPoi transaction for Bread + selected Apple.
// Existing checked stage clocks remain in sole control of the caller.
import {readStagedAppleView} from "./mob-trade-apple-worker.js";
import {allowedBreadRestock,updatedBreadDemand} from "./mob-trade-work-action-worker-unripe.js";
const STOCK="portFarmerAppleStockV1",JOINT="portFarmerAppleJointV1",SELECTION="portFarmerLevel2OffersV1";
const CATCH_UP=12000,APPLE_USES=16;
const record=x=>!!x&&typeof x==="object"&&!Array.isArray(x);
const nat=x=>Number.isSafeInteger(x)&&x>=0;
const updateApple=(demand,uses)=>(demand+uses-(APPLE_USES-uses))|0;

export function seedJointAppleAtPaidSelection(station,world,assets,oldSelection){
  // Invoke only after the actual prior paid hook succeeded and published a
  // new selected pair. No retroactive seed for earlier opt-in/legacy books.
  const m=station?.merchant,offers=m?.tradeOffers;
  if(oldSelection!==undefined||!record(offers)||!offers[SELECTION]||
     Object.hasOwn(offers,JOINT)||Object.hasOwn(offers,STOCK))return false;
  const view=readStagedAppleView(station,world,assets);
  if(!view?.available||view.uses!==0||view.demand!==0||m.portBreadLevelV1?.at!==world.time)return false;
  m.tradeOffers={...offers,[JOINT]:{version:1,draw:view.draw,at:world.time},
    [STOCK]:{version:1,draw:view.draw,uses:0,demand:0}};
  return true;
}
export function readJointWorkApple(world,m,offers){
  // null: leave the old Bread-only work path. false: opted into both but
  // the saved state is unsupported; refuse mutation of either side.
  if(!record(offers)||!Object.hasOwn(offers,JOINT))return null;
  const joint=offers[JOINT],apple=offers[STOCK];
  if(!record(joint)||joint.version!==1||!nat(joint.at)||joint.at!==m.portBreadLevelV1?.at||joint.at>world.time||
     !record(apple)||apple.version!==1||apple.draw!==joint.draw)return false;
  const v=readStagedAppleView({kind:"villager",merchant:m},world,{data:world.data});
  if(!v||v.draw!==joint.draw||v.price===null||v.uses!==apple.uses||v.demand!==apple.demand)return false;
  return apple;
}
export function planJointBreadApple(entry,breadUses,apple,now,day,lastObserved){
  const byTime=now>entry.last+CATCH_UP,byPeriod=lastObserved>0&&day>lastObserved;
  let next={...entry},fruit={...apple},reset=false,missed=0,restocked=false;
  if(byTime||byPeriod){
    reset=true;missed=2-next.count;
    // Vanilla catchUpDemand resets ALL uses first only when missed>0;
    // updating an unused row still changes its demand.
    if(missed>0){
      breadUses=0;fruit.uses=0;
      for(let i=0;i<missed;i++){
        next.demand=updatedBreadDemand(next.demand,0)|0;
        fruit.demand=updateApple(fruit.demand,0);
      }
    }
    next={...next,day,last:now,count:0};
  }

  if((breadUses>0||fruit.uses>0)&&allowedBreadRestock(next.count,now,next.last)){
    next={day,last:now,count:next.count+1,demand:updatedBreadDemand(next.demand,breadUses)|0};
    fruit={...fruit,demand:updateApple(fruit.demand,fruit.uses),uses:0};
    breadUses=0;restocked=true;
  }
  return {entry:next,uses:breadUses,apple:fruit,reset,missed,restocked,byTime,byPeriod,
    reason:restocked?"restocked":reset?"catch-up":breadUses>0||fruit.uses>0?"rate":"not-used"};
}
export function commitJointBreadApple(offers,result){
  return {...offers,[STOCK]:result.apple};
}
