// Separate default-off L1 trial; no new records for previous worlds.
import {FARMER_BREAD_SLICE_ENABLED,scopedBreadFarmerSite,readStagedBreadBook} from "./mob-trade-level-worker-day.js";
import {supportedBreadTradeLevel} from "./mob-trade-level-worker.js";

export const STAGED_L1_TRIAL_ENABLED=FARMER_BREAD_SLICE_ENABLED&&
  new URLSearchParams(globalThis.location?.hash?.slice(1)??"").get("stagedFarmerL1Trial")==="1";
export const L1_KEY="minecraft:trade_set/farmer/level_1";
export const L1_TRIAL="portFarmerL1TrialV1",L1_CHOICE="portFarmerL1ChoiceV1",L1_WHEAT="portFarmerL1WheatStockV1";
const SEQ="portFarmerL1SequenceV1",WORLD="portFarmerL1WorldSeedV1",XP="portBreadReclaimXpV1";
export const L1_BREAD="minecraft:farmer/1/emerald_bread",L1_WHEAT_ID="minecraft:farmer/1/wheat_emerald";
const UINT=n=>BigInt.asUintN(64,n),INT=n=>BigInt.asIntN(64,n),word=n=>UINT(n).toString(16).padStart(16,"0");
const RECORD=x=>!!x&&typeof x==="object"&&!Array.isArray(x);
const GOLD=-7046029254386353131n,SILVER=7640891576956012809n;
const HASH_LO=0x4fbfb671d805eeb6n,HASH_HI=0x78c9db9364a02297n,U32=0xffffffffn;
const row=(key,a,count,b,n,xp)=>Object.freeze({
  id:"minecraft:farmer/1/"+key,a:Object.freeze({id:"minecraft:"+a,n:count}),
  out:Object.freeze({id:"minecraft:"+b,n}),maxUses:16,xp,priceMultiplier:Math.fround(.05),
});
export const L1_POOL=Object.freeze([
  row("wheat_emerald","wheat",20,"emerald",1,2),row("potato_emerald","potato",26,"emerald",1,2),
  row("carrot_emerald","carrot",22,"emerald",1,2),row("beetroot_emerald","beetroot",15,"emerald",1,2),
  row("emerald_bread","emerald",1,"bread",6,1),
]);
const ids=new Set(L1_POOL.map(v=>v.id));
const nat=n=>Number.isSafeInteger(n)&&n>=0;
const int32=n=>Number.isSafeInteger(n)&&n>=-2147483648&&n<=2147483647;
const flat=t=>!!t&&!t.nether&&!t.end&&!t.void&&!t.noise;
function signedSeed(seed){
  if(typeof seed!=="string"||! /^(?:0|-?[1-9][0-9]{0,18})$/.test(seed))return null;
  const n=BigInt(seed);
  return INT(n)===n?n:null;
}
function stafford(z){
  z=UINT((z^(z>>30n))*-4658895280553007687n);
  z=UINT((z^(z>>27n))*-7723592293110705685n);
  return z^(z>>31n);
}
export function initialL1Sequence(seed){
  const n=signedSeed(seed);
  if(n===null)return null;
  let lo=UINT(n^SILVER),hi=UINT(lo+GOLD);
  lo=stafford(lo^HASH_LO);hi=stafford(hi^HASH_HI);
  if((lo|hi)===0n){lo=UINT(GOLD);hi=UINT(SILVER);}
  return {version:1,key:L1_KEY,seed,draws:0,words:[word(lo),word(hi)]};
}
function validSequence(s,seed){
  return RECORD(s)&&s.version===1&&s.key===L1_KEY&&s.seed===seed&&signedSeed(seed)!==null&&nat(s.draws)&&
    Array.isArray(s.words)&&s.words.length===2&&s.words.every(v=>typeof v==="string"&&/^[0-9a-f]{16}$/.test(v))&&
    s.words.some(v=>v!=="0000000000000000");
}
const rot=(n,k)=>UINT((n<<k)|(n>>(64n-k)));
export function nextL1Choice(s,seed=s?.seed){
  if(!validSequence(s,seed)||s.draws>=Number.MAX_SAFE_INTEGER)return null;
  let [lo,hi]=s.words.map(v=>BigInt("0x"+v));
  const next=()=>{
    const result=UINT(rot(UINT(lo+hi),17n)+lo);
    hi^=lo;
    lo=UINT(rot(lo,49n)^hi^(hi<<21n));
    hi=rot(hi,28n);
    return result;
  };
  const bound=n=>{
    const limit=BigInt(n),threshold=(0x100000000n-limit)%limit;
    let p;
    do{p=(next()&U32)*limit;}while((p&U32)<threshold);
    return Number(p>>32n);
  };
  const remaining=L1_POOL.slice();
  const first=remaining.splice(bound(5),1)[0],second=remaining.splice(bound(4),1)[0];
  return {order:[first.id,second.id],state:{...s,draws:s.draws+1,words:[word(lo),word(hi)]}};
}
export function bindL1Sequence(t,save,freshSeed=null){
  delete t[SEQ];delete t[WORLD];
  if(save!=null){
    if(Object.hasOwn(save,SEQ))t[SEQ]=structuredClone(save[SEQ]);
    const seed=save.state?.resolvedSeed;
    if(signedSeed(seed)!==null)t[WORLD]=seed;
    return false;
  }
  if(!STAGED_L1_TRIAL_ENABLED||!flat(t))return false;
  const begin=initialL1Sequence(freshSeed);
  if(!begin)return false;
  t[SEQ]=begin;t[WORLD]=freshSeed;
  return true;
}
export function saveL1Sequence(record,t){
  if(Object.hasOwn(t,SEQ))record[SEQ]=t[SEQ];
}
export function markL1TrialEgg(t,m,reason){
  if(!STAGED_L1_TRIAL_ENABLED||reason!=="egg"||!flat(t)||!validSequence(t[SEQ],t[WORLD])||
     m.species!=="villager"||m.baby||m.portFarmerPoiV1!==true||m.villagerData?.profession!=="minecraft:none"||
     m.villagerData.level!==1||m[XP]!==0||m.tradeOffers!=null||!readStagedBreadBook(t,m))return;
  m[L1_TRIAL]=true;
}
function inTrial(t,m){
  return STAGED_L1_TRIAL_ENABLED&&flat(t)&&m?.[L1_TRIAL]===true&&m.species==="villager"&&!m.baby&&
    !(m.health<=0)&&t.animals?.all.get(m.spawnId)===m&&m.portFarmerPoiV1===true;
}
function validChoice(t,m){
  const r=m[L1_CHOICE],s=t[SEQ];
  if(!validSequence(s,t[WORLD])||!RECORD(r)||r.version!==1||!nat(r.draw)||r.draw<1||r.draw>s.draws||
     !Array.isArray(r.order)||r.order.length!==2||r.order[0]===r.order[1]||!r.order.every(id=>ids.has(id)))return null;
  return r;
}
export function trialL1Pane(t,m){
  if(!inTrial(t,m))return null; // previous menus and history stay unchanged
  const p=m.villagerData?.profession,eligible=p==="minecraft:farmer"&&supportedBreadTradeLevel(m,t.time);
  return {selection:eligible?validChoice(t,m):null}; // true scoped profile never leaks static fake rows
}
export function materializeL1AtRealUse(t,m){
  if(!inTrial(t,m)||m.villagerData?.profession!=="minecraft:farmer"||m.villagerData.level!==1||
     m[XP]!==0||(m.villagerXp??0)!==0||m.tradeOffers!=null||!scopedBreadFarmerSite(t,m)||
     Object.hasOwn(m,L1_CHOICE)||Object.hasOwn(m,L1_WHEAT))return null;
  const draw=nextL1Choice(t[SEQ],t[WORLD]);
  if(!draw)return null;
  const picked={version:1,draw:draw.state.draws,order:draw.order};
  m[L1_CHOICE]=picked;t[SEQ]=draw.state;
  if(picked.order.includes(L1_WHEAT_ID))m[L1_WHEAT]={version:1,draw:picked.draw,uses:0,demand:0};
  return picked;
}
export function forgetUnpaidL1AfterRoleReset(t,m){
  // Native profession change invalidates previous offers. This optional
  // packet covers only the real role reset while there was no paid XP.
  if(!inTrial(t,m)||m.villagerData?.profession!=="minecraft:none"||m[XP]!==0||
     (m.villagerXp??0)!==0||m.tradeOffers!=null||!Object.hasOwn(m,L1_CHOICE))return;
  delete m[L1_CHOICE];delete m[L1_WHEAT];
}
export function readWheatTrialBook(t,m){
  const pane=trialL1Pane(t,m);
  if(!pane)return null;
  const choice=pane.selection,s=m[L1_WHEAT];
  if(!choice?.order.includes(L1_WHEAT_ID))return Object.hasOwn(m,L1_WHEAT)?false:null;
  return RECORD(s)&&s.version===1&&s.draw===choice.draw&&nat(s.uses)&&s.uses<=L1_POOL[0].maxUses&&int32(s.demand)?s:false;
}