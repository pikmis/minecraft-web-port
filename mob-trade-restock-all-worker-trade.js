// Preserve existing bread settlement, initializing shared history only
// after this very checkout caused a newly selected Apple.
import {takeVillagerBreadStock as takeAndMaybeSelect} from "./mob-trade-level2-offers-worker-trade.js";
import {seedJointAppleAtPaidSelection} from "./mob-trade-restock-all-worker.js";
export {villagerBreadStock,refreshVillagerBreadQuote,validVillagerBreadPayment} from "./mob-trade-level2-offers-worker-trade.js";
export function takeVillagerBreadStock(station,scene,assets,offer,shift,readStack,putStack){
  const before=station?.merchant?.tradeOffers?.portFarmerLevel2OffersV1;
  const result=takeAndMaybeSelect(station,scene,assets,offer,shift,readStack,putStack);
  if(result===true&&before===undefined)seedJointAppleAtPaidSelection(station,scene,assets,before);
  return result;
}
