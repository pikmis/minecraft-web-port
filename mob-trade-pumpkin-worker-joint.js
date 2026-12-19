// Previously proven quota applies to every known participating row.
import {allowedBreadRestock,updatedBreadDemand} from "./mob-trade-work-action-worker-unripe.js";
const CATCH_UP=12000;
const nextStock=(s,max,uses)=>({...s,uses:0,demand:(s.demand+uses-(max-uses))|0});
export function planJointWithPumpkin(entry,breadUses,apple,pumpkin,now,day,lastObserved){
  const byTime=now>entry.last+CATCH_UP,byPeriod=lastObserved>0&&day>lastObserved;
  let next={...entry},fruit=apple?{...apple}:null,pump={...pumpkin},reset=false,missed=0,restocked=false;
  if(byTime||byPeriod){
    reset=true;missed=2-next.count;
    if(missed>0){
      breadUses=0;
      for(let i=0;i<missed;i++){
        next.demand=updatedBreadDemand(next.demand,0)|0;
        if(fruit)fruit=nextStock(fruit,16,0);
        pump=nextStock(pump,12,0);
      }
    }
    next={...next,day,last:now,count:0};
  }
  const any=()=>breadUses>0||(fruit?.uses??0)>0||pump.uses>0;
  if(any()&&allowedBreadRestock(next.count,now,next.last)){
    next={day,last:now,count:next.count+1,demand:updatedBreadDemand(next.demand,breadUses)|0};
    if(fruit)fruit=nextStock(fruit,16,fruit.uses);
    pump=nextStock(pump,12,pump.uses);
    breadUses=0;restocked=true;
  }
  return {entry:next,uses:breadUses,apple:fruit,pumpkin:pump,reset,missed,restocked,byTime,byPeriod,
    reason:restocked?"restocked":reset?"catch-up":any()?"rate":"not-used"};
}
