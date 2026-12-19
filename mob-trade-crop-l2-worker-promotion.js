// Stage the whole actual crop-only L2 settlement before touching payment.
import {nextFarmerLevel2Selection,appendFarmerLevel2Selection} from "./mob-trade-level2-offers-worker.js";
import {scopedBreadFarmerSite,readStagedBreadBook} from "./mob-trade-level-worker-day.js";
import {seedJointAppleAtPaidSelection,readJointWorkApple} from "./mob-trade-restock-all-worker.js";
import {seedPumpkinAtPaidSelection,readJointWorkPumpkin} from "./mob-trade-pumpkin-worker.js";
import {AUDIT,PROMOTION,KNOWN_XP,sameCropL2Order,cropPromotionCandidates,nextCropAudit,cropOfferContainer} from "./mob-trade-crop-l2-worker-evidence.js";

const SEQ="portFarmerLevel2SequenceV1",RESOLVED="portFarmerLevel2WorldSeedV1",REGEN="minecraft:regeneration";
const record=x=>!!x&&typeof x==="object"&&!Array.isArray(x);
const noOldEffect=e=>e==null||record(e)&&e.duration===0&&(e.hiddenEffect??null)===null;
function eligible(station,t,id){
  if(station?.kind!=="villager")return null;
  const m=station.merchant,proof=cropPromotionCandidates(t,m,id);
  if(!proof||!scopedBreadFarmerSite(t,m)||m.statusEffects!=null&&!record(m.statusEffects)||!noOldEffect(m.statusEffects?.[REGEN]))
    return null;
  const neutral=readStagedBreadBook(t,m);
  if(!neutral||neutral.hasRow||neutral.entry.demand!==0||neutral.offers!=null)return null;
  const sequence=t[SEQ],seed=t[RESOLVED];
  if(seed!=="123"||sequence?.draws!==0)return null;
  const expected=nextFarmerLevel2Selection(sequence,seed);
  if(!expected||expected.state.draws!==1||!sameCropL2Order(expected.order))return null;
  const key=[id,seed,sequence.draws,...sequence.words,proof.book.draw,proof.xp].join("/");
  return {m,proof,key,expected};
}
export function readyCropL2Key(station,t,id){
  return eligible(station,t,id)?.key??null;
}
export function prepareCropL2Sale(station,t,assets,id,key){
  const next=eligible(station,t,id);
  if(!next||next.key!==key)return null;
  const {m,proof,expected}=next,at=t.time,book=proof.book,current=book.stock[id];
  const audit=nextCropAudit(t,m,id);
  if(!audit)return null;
  const stock={...book,stock:{...book.stock,[id]:{...current,uses:current.uses+1}}};
  const shadow={...m,villagerXp:10,[KNOWN_XP]:10,villagerData:{...m.villagerData,level:2},
    [AUDIT]:audit,portFarmerL1CropBookV1:stock,
    [PROMOTION]:{version:1,from:1,to:2,xpBefore:8,xpAfter:10,at,draw:1,l1Draw:book.draw,by:id},
    statusEffects:{...m.statusEffects,[REGEN]:{id:REGEN,amplifier:0,duration:200}}};
  const virtual=Object.create(t),actors=new Map(t.animals.all);
  actors.set(m.spawnId,shadow);
  Object.defineProperties(virtual,{animals:{value:{all:actors}},block:{value:t.block.bind(t)}});
  const result=appendFarmerLevel2Selection(virtual,shadow,undefined);
  if(!result||!sameCropL2Order(result.order)||result.draw!==expected.state.draws||
     virtual[SEQ].words.join()!==expected.state.words.join())return null;
  const testStation={kind:"villager",merchant:shadow};
  if(!seedJointAppleAtPaidSelection(testStation,virtual,assets,undefined)||
     !seedPumpkinAtPaidSelection(testStation,virtual,assets,undefined))return null;
  const offers=cropOfferContainer(virtual,shadow),
    apple=readJointWorkApple(virtual,shadow,offers),pumpkin=readJointWorkPumpkin(virtual,shadow,offers);
  if(!offers||!apple||!pumpkin||!pumpkin.expectApple||apple.draw!==result.draw||pumpkin.stock.draw!==result.draw)return null;
  // No Bread witness or paid Bread row has existed on this actor.
  return {sequence:virtual[SEQ],actor:{villagerXp:shadow.villagerXp,[KNOWN_XP]:shadow[KNOWN_XP],
    villagerData:shadow.villagerData,[AUDIT]:audit,portFarmerL1CropBookV1:stock,[PROMOTION]:shadow[PROMOTION],
    statusEffects:shadow.statusEffects,tradeOffers:offers}};
}
export function commitCropL2Sale(t,m,plan){
  Object.assign(m,plan.actor);
  t[SEQ]=plan.sequence;
}