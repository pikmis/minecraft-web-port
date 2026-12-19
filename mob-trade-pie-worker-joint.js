// Same single WorkAtPoi quota/clock. Each newly witnessed Pie cohort has
// exactly one selected companion, never all three L2 candidates together.
import {allowedBreadRestock,updatedBreadDemand} from "./mob-trade-work-action-worker-unripe.js";
import {FARMER_LEVEL2_POOL} from "./mob-trade-level2-offers-worker.js";
const CATCH_UP=12000;
const caps=Object.fromEntries([["apple","emerald_apple"],["pumpkin","pumpkin_emerald"],["pie","emerald_pumpkin_pie"]]
  .map(([k,id])=>[k,FARMER_LEVEL2_POOL.find(row=>row.id==="minecraft:farmer/2/"+id).maxUses]));
const nextStock=(s,max,uses)=>({...s,uses:0,demand:(s.demand+uses-(max-uses))|0});
export function planJointWithPie(entry,breadUses,apple,pumpkin,pie,now,day,lastObserved){
  const byTime=now>entry.last+CATCH_UP,byPeriod=lastObserved>0&&day>lastObserved;
  let next={...entry},reset=false,missed=0,restocked=false;
  const selected={apple:apple?{...apple}:null,pumpkin:pumpkin?{...pumpkin}:null,pie:{...pie}};
  function updateAll(consume){
    next.demand=updatedBreadDemand(next.demand,consume?breadUses:0)|0;
    for(const k of Object.keys(caps))if(selected[k])
      selected[k]=nextStock(selected[k],caps[k],consume?selected[k].uses:0);
  }
  if(byTime||byPeriod){
    reset=true;missed=2-next.count;
    if(missed>0){
      breadUses=0;
      for(let i=0;i<missed;i++)updateAll(false); // Java resets before repeating missed demand.
    }
    next={...next,day,last:now,count:0};
  }
  const any=()=>breadUses>0||Object.values(selected).some(row=>row?.uses>0);
  if(any()&&allowedBreadRestock(next.count,now,next.last)){
    next={...next,day,last:now,count:next.count+1};
    updateAll(true);
    breadUses=0;restocked=true;
  }
  return {entry:next,uses:breadUses,...selected,reset,missed,restocked,byTime,byPeriod,
    reason:restocked?"restocked":reset?"catch-up":any()?"rate":"not-used"};
}