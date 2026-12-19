// Atomically stage one genuine Wheat-led novice promotion using the same
// already verified L2 append/allocation hooks as paid Bread. Never migrate.
import {STAGED_L1_TRIAL_ENABLED,L1_BREAD,L1_WHEAT,L1_WHEAT_ID,trialL1Pane,readWheatTrialBook} from "./mob-trade-l1-choice-worker.js";
import {scopedBreadFarmerSite,readStagedBreadBook} from "./mob-trade-level-worker-day.js";
import {appendFarmerLevel2Selection,nextFarmerLevel2Selection} from "./mob-trade-level2-offers-worker.js";
import {seedJointAppleAtPaidSelection} from "./mob-trade-restock-all-worker.js";
import {seedPumpkinAtPaidSelection} from "./mob-trade-pumpkin-worker.js";
import {seedPieAtPaidSelection} from "./mob-trade-pie-worker-final.js";

export const WHEAT_PROMOTION_ENABLED=STAGED_L1_TRIAL_ENABLED&&
  new URLSearchParams(globalThis.location?.hash?.slice(1)??"").get("stagedFarmerWheatPromotion")==="1";
export const WHEAT_PROMOTION_BOOK="portFarmerWheatPromotionV1";
const XP="portBreadReclaimXpV1",LEVEL="portBreadLevelV1",SEQ="portFarmerLevel2SequenceV1",SW="portFarmerLevel2WorldSeedV1";
const APPLE="minecraft:farmer/2/emerald_apple",PUMPKIN="minecraft:farmer/2/pumpkin_emerald",PIE="minecraft:farmer/2/emerald_pumpkin_pie";
const REGEN="minecraft:regeneration",PUBLISH="portFarmerLevel2OffersV1";
const L2_BOOKS=[PUBLISH,"portFarmerAppleJointV1","portFarmerAppleStockV1","portFarmerPumpkinJointV1",
  "portFarmerPumpkinStockV1","portFarmerPieJointV1","portFarmerPieStockV1"];
const record=x=>!!x&&typeof x==="object"&&!Array.isArray(x);
const noOldEffect=e=>e==null||record(e)&&e.duration===0&&(e.hiddenEffect??null)===null;

function eligible(station,t){
  if(!WHEAT_PROMOTION_ENABLED||station?.kind!=="villager")return null;
  const m=station.merchant,xp=m?.villagerXp;
  if(!m||(xp!==8&&xp!==9)||m[XP]!==xp||m.villagerData?.level!==1||
     m.villagerData.profession!=="minecraft:farmer"||m.portBreadPriceCohortV1!==true||
     Object.hasOwn(m,LEVEL)||Object.hasOwn(m,WHEAT_PROMOTION_BOOK)||!scopedBreadFarmerSite(t,m)||
     m.statusEffects!=null&&!record(m.statusEffects)||!noOldEffect(m.statusEffects?.[REGEN]))return null;
  const choice=trialL1Pane(t,m)?.selection,wheat=readWheatTrialBook(t,m),bread=readStagedBreadBook(t,m);
  // hasRow + paid cohort is the existing real Bread receipt. At WorkAtPoi
  // its uses can reset to zero; its receipt still proves prior payment.
  if(!choice?.order.includes(L1_WHEAT_ID)||!choice.order.includes(L1_BREAD)||!wheat||wheat.uses>=16||
     !bread?.hasRow||!record(bread.offers)||L2_BOOKS.some(k=>Object.hasOwn(bread.offers,k)))return null;
  const seed=t[SW],sequence=t[SEQ];
  if(typeof seed!=="string"||sequence?.seed!==seed)return null;
  const draw=nextFarmerLevel2Selection(sequence,seed);
  if(!draw)return null;
  const key=[seed,sequence.draws,...sequence.words,choice.draw,xp].join("/");
  return {m,xp,wheat,draw,key};
}
export function readyWheatPromotionKey(station,t){
  return eligible(station,t)?.key??null;
}
export function preparePaidWheatPromotion(station,t,assets,quoteKey){
  const next=eligible(station,t);
  if(!next||next.key!==quoteKey)return null;
  const {m,xp,wheat,draw}=next,amount=2,at=t.time;
  // Run existing narrow append/seeding against a throwaway merchant and
  // world view before the paid transaction can debit or grant anything.
  // All other actors stay visible to the unique job-site/ticket checks.
  const shadow={...m,villagerXp:xp+amount,[XP]:xp+amount,
    villagerData:{...m.villagerData,level:2},[LEVEL]:{from:1,to:2,xp:10,at},
    statusEffects:{...m.statusEffects,[REGEN]:{id:REGEN,amplifier:0,duration:200}},
    [L1_WHEAT]:{...wheat,uses:wheat.uses+1}};
  const virtual=Object.create(t),actors=new Map(t.animals.all);
  actors.set(m.spawnId,shadow);
  Object.defineProperties(virtual,{
    animals:{value:{all:actors}},block:{value:t.block.bind(t)},
  });
  const sandboxStation={kind:"villager",merchant:shadow};
  const appended=appendFarmerLevel2Selection(virtual,shadow,undefined);
  if(!appended||appended.draw!==draw.state.draws||appended.order.join()!==draw.order.join()||
     virtual[SEQ].words.join()!==draw.state.words.join())return null;
  if(seedJointAppleAtPaidSelection(sandboxStation,virtual,assets,undefined)!==appended.order.includes(APPLE)||
     seedPumpkinAtPaidSelection(sandboxStation,virtual,assets,undefined)!==appended.order.includes(PUMPKIN)||
     seedPieAtPaidSelection(sandboxStation,virtual,assets,undefined)!==appended.order.includes(PIE))return null;
  return {sequence:virtual[SEQ],actor:{
    villagerXp:shadow.villagerXp,[XP]:shadow[XP],villagerData:shadow.villagerData,[LEVEL]:shadow[LEVEL],
    statusEffects:shadow.statusEffects,[L1_WHEAT]:shadow[L1_WHEAT],tradeOffers:shadow.tradeOffers,
    [WHEAT_PROMOTION_BOOK]:{version:1,from:1,to:2,xpBefore:xp,xpAfter:xp+amount,at,draw:appended.draw},
  }};
}

export function commitPaidWheatPromotion(t,m,plan){
  // Only from synchronous successful Wheat output settlement. The state
  // was fully staged/validated before modifying payment or payout.
  Object.assign(m,plan.actor);
  t[SEQ]=plan.sequence;
}