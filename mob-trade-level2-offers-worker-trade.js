// Stage-only hook after a real paid promotion; not a new merchant UI.
import {takeVillagerBreadStock as takeAndMaybePromote} from "./mob-trade-level-worker-trade.js";
import {appendFarmerLevel2Selection} from "./mob-trade-level2-offers-worker.js";
export {villagerBreadStock,refreshVillagerBreadQuote,validVillagerBreadPayment} from "./mob-trade-level-worker-trade.js";

export function takeVillagerBreadStock(station,scene,assets,offer,shift,readStack,putStack){
  const m=station?.merchant,prior=m?.portBreadLevelV1;
  const result=takeAndMaybePromote(station,scene,assets,offer,shift,readStack,putStack);
  if(result===true&&prior===undefined&&m?.portBreadLevelV1)appendFarmerLevel2Selection(scene,m,prior);
  return result;
}
