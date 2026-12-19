// Observe this exact paid-new native selection after the earlier joint hook.
import {takeVillagerBreadStock as takeAndMaybeSeed} from "./mob-trade-restock-all-worker-trade.js";
import {seedPumpkinAtPaidSelection} from "./mob-trade-pumpkin-worker.js";
export {villagerBreadStock,refreshVillagerBreadQuote,validVillagerBreadPayment} from "./mob-trade-restock-all-worker-trade.js";
export function takeVillagerBreadStock(station,scene,assets,offer,shift,readStack,putStack){
  const prior=station?.merchant?.tradeOffers?.portFarmerLevel2OffersV1;
  const taken=takeAndMaybeSeed(station,scene,assets,offer,shift,readStack,putStack);
  if(taken===true&&prior===undefined)seedPumpkinAtPaidSelection(station,scene,assets,prior);
  return taken;
}
