// An optional newly-observed native first crop pair, not a save migration.
import {STAGED_L1_TRIAL_ENABLED} from "./mob-trade-l1-choice-worker.js";
const params=new URLSearchParams(globalThis.location?.hash?.slice(1)??"");
export const CARROT_LANE_ENABLED=STAGED_L1_TRIAL_ENABLED&&params.get("stagedFarmerL1Potato")==="1"&&params.get("stagedFarmerL1Carrot")==="1";
export const CARROT_OFFER="minecraft:farmer/1/carrot_emerald";
const POTATO="minecraft:farmer/1/potato_emerald",KNOWN_SEED="2",SEAL="carrotTrialV1";

// Called only by the existing fresh eligible Flat crop-world bind.
export function freshCarrotTrialFields(seed){
  return CARROT_LANE_ENABLED&&seed===KNOWN_SEED?{[SEAL]:true}:{};
}

export function knownCarrotPair(cropWorld,selection){
  // The earlier crop-world/save and real local farmer first-use hooks own
  // lifecycle, source seed, loaded actor custody and POI checks.
  return cropWorld?.version===1&&cropWorld.seed===KNOWN_SEED&&cropWorld[SEAL]===true&&
    selection?.version===1&&selection.draw===1&&Array.isArray(selection.order)&&selection.order.length===2&&
    selection.order[0]===CARROT_OFFER&&selection.order[1]===POTATO;
}
