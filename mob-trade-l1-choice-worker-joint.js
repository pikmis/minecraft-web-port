// Joint restock for only the real active L1 trial and earlier known L2
// participants. A generated pair without Bread never gets a fake demand.
import {allowedBreadRestock,updatedBreadDemand} from "./mob-trade-work-action-worker-unripe.js";
import {FARMER_LEVEL2_POOL} from "./mob-trade-level2-offers-worker.js";
import {L1_POOL} from "./mob-trade-l1-choice-worker.js";
const CATCH_UP=12000;
const caps=Object.fromEntries([["wheat",L1_POOL[0]],["pumpkin",FARMER_LEVEL2_POOL[0]],
  ["pie",FARMER_LEVEL2_POOL[1]],["apple",FARMER_LEVEL2_POOL[2]]].map(([key,row])=>[key,row.maxUses]));
export function planL1TrialWork(entry,breadUses,breadPresent,wheat,apple,pumpkin,pie,now,day,lastObserved){
  const byTime=now>entry.last+CATCH_UP,byPeriod=lastObserved>0&&day>lastObserved;
  let next={...entry},reset=false,missed=0,restocked=false;
  const book={wheat,apple,pumpkin,pie};
  for(const key of Object.keys(caps))book[key]=book[key]?{...book[key]}:null;
  function updateAll(consume){
    if(breadPresent)next.demand=updatedBreadDemand(next.demand,consume?breadUses:0)|0;
    for(const [k,max] of Object.entries(caps))if(book[k]){
      const row=book[k],uses=consume?row.uses:0;
      book[k]={...row,uses:0,demand:(row.demand+uses-(max-uses))|0};
    }
  }
  if(byTime||byPeriod){
    reset=true;missed=2-next.count;
    if(missed>0){breadUses=0;for(let i=0;i<missed;i++)updateAll(false);}
    next={...next,day,last:now,count:0};
  }
  const any=()=>breadPresent&&breadUses>0||Object.values(book).some(r=>r?.uses>0);
  if(any()&&allowedBreadRestock(next.count,now,next.last)){
    next={...next,day,last:now,count:next.count+1};updateAll(true);
    breadUses=0;restocked=true;
  }
  return {entry:next,uses:breadUses,...book,reset,missed,restocked,byTime,byPeriod,
    reason:restocked?"restocked":reset?"catch-up":any()?"rate":"not-used"};
}