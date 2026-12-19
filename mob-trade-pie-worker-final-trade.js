// Add the last actual selected L2 allocation after the previous paid hooks.
import {takeVillagerBreadStock as takeAndMaybeSeed,
  villagerBreadStock as oldStock,refreshVillagerBreadQuote as oldQuote} from "./mob-trade-pumpkin-worker-trade.js";
import {seedPieAtPaidSelection,readJointWorkPie,STAGED_PIE_XP_CEILING} from "./mob-trade-pie-worker-final.js";
export {validVillagerBreadPayment} from "./mob-trade-pumpkin-worker-trade.js";

function breadBlocked(station,t){
  const m=station?.merchant,state=readJointWorkPie(t,m);
  // Scope this new cross-row guard to the actual Pie-cohort marker. Legacy
  // and the previous non-Pie L2 cohort are untouched, not reclassified.
  return state===false||state!==null&&m.villagerXp+1>=STAGED_PIE_XP_CEILING;
}
const lockIf=(q,station,t)=>q&&breadBlocked(station,t)?{...q,available:false,locked:true}:q;
export function villagerBreadStock(station,t,assets,offer){
  return lockIf(oldStock(station,t,assets,offer),station,t);
}
export function refreshVillagerBreadQuote(station,t,assets,offer){
  return lockIf(oldQuote(station,t,assets,offer),station,t);
}
export function takeVillagerBreadStock(station,t,assets,offer,shift,readStack,putStack){
  if(breadBlocked(station,t))return false;
  const before=station?.merchant?.tradeOffers?.portFarmerLevel2OffersV1;
  const taken=takeAndMaybeSeed(station,t,assets,offer,shift,readStack,putStack);
  if(taken===true&&before===undefined)seedPieAtPaidSelection(station,t,assets,before);
  return taken;
}