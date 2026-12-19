// Narrow common lifecycle read: legacy Bread exactly as before, or the
// separately witnessed fresh crop career. Never creates a paid row.
import {witnessedFirstBreadPromotion} from "./mob-trade-level-worker.js";
import {readStagedBreadBook} from "./mob-trade-level-worker-day.js";
import {liveCropPromotion,cropOfferContainer} from "./mob-trade-crop-l2-worker-evidence.js";

export function firstFarmerCareer(t,m){
  if(witnessedFirstBreadPromotion(m,t.time)){
    const book=readStagedBreadBook(t,m);
    return book?.hasRow?{kind:"bread",at:m.portBreadLevelV1.at,offers:book.offers}:null;
  }
  const proof=liveCropPromotion(t,m);
  if(!proof)return null;
  const book=readStagedBreadBook(t,m),offers=cropOfferContainer(t,m);
  // The earlier neutral clock may be reused, but not a paid Bread
  // row/ledger. Null offers is the pre-append state of the staged actor.
  if(!book||book.hasRow||book.entry.demand!==0||offers===false)return null;
  return {kind:"crop",at:proof.at,offers:offers??{}};
}
export function firstFarmerCareerAt(t,m){
  return firstFarmerCareer(t,m)?.at;
}