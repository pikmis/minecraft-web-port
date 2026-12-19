// Staged selection only. No added shop rows/payment/XP/restock for the new offers.
import {FARMER_BREAD_SLICE_ENABLED,readStagedBreadBook} from "./mob-trade-level-worker-day.js";
import {witnessedFirstBreadPromotion} from "./mob-trade-level-worker.js";

export const FARMER_LEVEL2_SEQUENCE="minecraft:trade_set/farmer/level_2";
const SEQUENCE="portFarmerLevel2SequenceV1",WORLD_SEED="portFarmerLevel2WorldSeedV1";
const OFFER="portFarmerLevel2OffersV1",PROMOTION="portBreadLevelV1";
const U=n=>BigInt.asUintN(64,n),I=n=>BigInt.asIntN(64,n),word=n=>U(n).toString(16).padStart(16,"0");
const RECORD=x=>!!x&&typeof x==="object"&&!Array.isArray(x);
const GOLD=-7046029254386353131n,SILVER=7640891576956012809n;
// MD5(UTF8(FARMER_LEVEL2_SEQUENCE)) interpreted as two big-endian longs.
// Local, pinned 26.4 RandomSequence.seedForKey verifies these constants.
const HASH_LO=0x571780044789697dn,HASH_HI=0x64edd6eb1e547420n;
const U32=0xffffffffn;
const row=(key,a,n,b,m,maxUses,xp)=>Object.freeze({
  id:"minecraft:farmer/2/"+key,
  a:Object.freeze({id:"minecraft:"+a,n}),out:Object.freeze({id:"minecraft:"+b,n:m}),maxUses,xp,
  priceMultiplier:Math.fround(.05),
});
export const FARMER_LEVEL2_POOL=Object.freeze([
  row("pumpkin_emerald","pumpkin",6,"emerald",1,12,10),
  row("emerald_pumpkin_pie","emerald",1,"pumpkin_pie",4,12,5),
  row("emerald_apple","emerald",1,"apple",4,16,5),
]);

function signedSeed(seed){
  if(typeof seed!=="string"||! /^(?:0|-?[1-9][0-9]{0,18})$/.test(seed))return null;
  const n=BigInt(seed);
  return I(n)===n?n:null;
}
function stafford(z){
  z=U((z^(z>>30n))*-4658895280553007687n);
  z=U((z^(z>>27n))*-7723592293110705685n);
  return z^(z>>31n);
}
export function initialFarmerLevel2Sequence(seed){
  const n=signedSeed(seed);
  if(n===null)return null;
  let lo=U(n^SILVER),hi=U(lo+GOLD);
  lo=stafford(lo^HASH_LO);hi=stafford(hi^HASH_HI);
  if((lo|hi)===0n){lo=U(GOLD);hi=U(SILVER);}
  return {version:1,key:FARMER_LEVEL2_SEQUENCE,seed,draws:0,words:[word(lo),word(hi)]};
}
function wordsFrom(snapshot,seed){
  if(!RECORD(snapshot)||snapshot.version!==1||snapshot.key!==FARMER_LEVEL2_SEQUENCE||
     snapshot.seed!==seed||signedSeed(seed)===null||!Number.isSafeInteger(snapshot.draws)||snapshot.draws<0||
     !Array.isArray(snapshot.words)||snapshot.words.length!==2||
     !snapshot.words.every(v=>typeof v==="string"&&/^[0-9a-f]{16}$/.test(v)))return null;
  const bits=snapshot.words.map(v=>BigInt("0x"+v));
  return (bits[0]|bits[1])===0n?null:bits;
}
const rot=(n,k)=>U((n<<k)|(n>>(64n-k)));
export function nextFarmerLevel2Selection(snapshot,seed=snapshot?.seed){
  const bits=wordsFrom(snapshot,seed);
  if(bits===null||snapshot.draws>=Number.MAX_SAFE_INTEGER)return null;
  let [lo,hi]=bits;
  const next=()=>{
    const result=U(rot(U(lo+hi),17n)+lo);
    hi^=lo;
    lo=U(rot(lo,49n)^hi^(hi<<21n));
    hi=rot(hi,28n);
    return result;
  };
  const bound=n=>{
    const limit=BigInt(n),threshold=(0x100000000n-limit)%limit;
    // The JAR's unsigned low 32 bits and multiply/reject threshold; neither
    // top 32 bits, nextFloat, nor % n implements this sequence.
    let p;
    do{p=(next()&U32)*limit;}while((p&U32)<threshold);
    return Number(p>>32n);
  };
  const remaining=FARMER_LEVEL2_POOL.slice();
  const first=remaining.splice(bound(3),1)[0],second=remaining.splice(bound(2),1)[0];
  return {order:[first.id,second.id],state:{version:1,key:FARMER_LEVEL2_SEQUENCE,seed,draws:snapshot.draws+1,words:[word(lo),word(hi)]}};
}
export function bindFarmerLevel2Sequence(world,save,freshSeed=null){
  // Terrain is reused on entering another domain; never leave its old world
  // state attached to a different world. Preserve any old record verbatim on
  // load/save even if unsupported or flag off; never guess missing history.
  delete world[SEQUENCE];delete world[WORLD_SEED];
  if(save!=null){
    if(Object.hasOwn(save,SEQUENCE))world[SEQUENCE]=structuredClone(save[SEQUENCE]);
    if(signedSeed(save.state?.resolvedSeed)!==null)world[WORLD_SEED]=save.state.resolvedSeed;
    return false;
  }
  if(!FARMER_BREAD_SLICE_ENABLED||world.noise||world.nether||world.end||world.void)return false;
  const begin=initialFarmerLevel2Sequence(freshSeed);
  if(!begin)return false;
  world[WORLD_SEED]=freshSeed;
  world[SEQUENCE]=begin;
  return true;
}
export function saveFarmerLevel2Sequence(record,world){
  if(Object.hasOwn(world,SEQUENCE))record[SEQUENCE]=world[SEQUENCE];
}
export function appendFarmerLevel2Selection(world,m,previousPromotion){
  // Only from actual successful checkout after the earlier level transition.
  // Never run on GUI open/restore/spawn, on later sales, or unrelated merchants.
  if(!FARMER_BREAD_SLICE_ENABLED||previousPromotion!==undefined||!m?.[PROMOTION]||
     world.noise||world.nether||world.end||world.void||world.animals?.all.get(m.spawnId)!==m||
     !witnessedFirstBreadPromotion(m,world.time)||m[PROMOTION].at!==world.time||
     m.species!=="villager"||m.baby||m.health<=0||m.portFarmerPoiV1!==true)return null;
  const book=readStagedBreadBook(world,m);
  if(!book?.hasRow||!RECORD(book.offers)||Object.hasOwn(book.offers,OFFER))return null;
  const seed=world[WORLD_SEED];
  const sequence=seed===undefined?null:nextFarmerLevel2Selection(world[SEQUENCE],seed);
  if(!sequence)return null;
  const appended={version:1,draw:sequence.state.draws,order:sequence.order};
  // Keep the entire previously paid book, including its exact use/demand
  // objects. These two IDs are a non-purchasable future trade set only.
  m.tradeOffers={...book.offers,[OFFER]:appended};
  world[SEQUENCE]=sequence.state;
  return appended;
}
