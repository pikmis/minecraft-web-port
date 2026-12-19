// Generic selected L1 crop->one Emerald lane; only one enabled native pair.
// A passive partner is real selected history, not a row with fake uses.
import {STAGED_L1_TRIAL_ENABLED,L1_POOL,L1_KEY,L1_TRIAL,trialL1Pane} from "./mob-trade-l1-choice-worker.js";
import {scopedBreadFarmerSite} from "./mob-trade-level-worker-day.js";
const params=new URLSearchParams(globalThis.location?.hash?.slice(1)??"");
export const L1_POTATO_ENABLED=STAGED_L1_TRIAL_ENABLED&&params.get("stagedFarmerL1Potato")==="1";
export const POTATO_OFFER="minecraft:farmer/1/potato_emerald",BEETROOT_OFFER="minecraft:farmer/1/beetroot_emerald";
export const CROP_BOOK="portFarmerL1CropBookV1";
const ACTOR="portFarmerL1CropEggV1",WORLD="portFarmerL1CropWorldV1",SEQ="portFarmerL1SequenceV1",XP="portBreadReclaimXpV1";
const QUOTE="portFarmerL1CropQuoteV1",EM="minecraft:emerald";
const record=x=>!!x&&typeof x==="object"&&!Array.isArray(x);
const nat=x=>Number.isSafeInteger(x)&&x>=0;
const int32=x=>Number.isSafeInteger(x)&&x>=-2147483648&&x<=2147483647;
const flat=t=>!!t&&!t.nether&&!t.end&&!t.void&&!t.noise;
const defs=new Map(L1_POOL.map(x=>[x.id,x]));
const profile=Object.freeze({
  key:"selected-potato-beetroot",
  // Only Potato is purchasable; Beetroot has proper zero-used demand.
  members:Object.freeze([POTATO_OFFER,BEETROOT_OFFER]),sellable:Object.freeze([POTATO_OFFER]),
});
const caps=Object.freeze(Object.fromEntries(profile.members.map(id=>[id,defs.get(id).maxUses])));
const rows=new Map(profile.sellable.map(id=>[id,Object.freeze({a:defs.get(id).a,b:null,out:defs.get(id).out})]));

function eligibleWorld(t){
  const w=t?.[WORLD],s=t?.[SEQ];
  return L1_POTATO_ENABLED&&flat(t)&&record(w)&&w.version===1&&typeof w.seed==="string"&&
    record(s)&&s.version===1&&s.key===L1_KEY&&s.seed===w.seed&&nat(s.draws);
}
export function bindCropWorld(t,save,freshSeed=null){
  delete t[WORLD];
  if(save!=null){
    if(Object.hasOwn(save,WORLD))t[WORLD]=structuredClone(save[WORLD]);
    return false;
  }
  if(!L1_POTATO_ENABLED||!flat(t)||typeof freshSeed!=="string"||t[SEQ]?.seed!==freshSeed||t[SEQ]?.draws!==0)return false;
  t[WORLD]={version:1,seed:freshSeed};return true;
}
export function saveCropWorld(save,t){
  if(Object.hasOwn(t,WORLD))save[WORLD]=t[WORLD];
}
export function markCropEgg(t,m,reason){
  if(reason==="egg"&&eligibleWorld(t)&&m?.[L1_TRIAL]===true&&m[XP]===0&&m.villagerData?.profession==="minecraft:none")
    m[ACTOR]=true;
}
function hasActor(t,m){
  return eligibleWorld(t)&&m?.[ACTOR]===true&&m[L1_TRIAL]===true&&m.species==="villager"&&!m.baby&&!(m.health<=0)&&
    t.animals?.all.get(m.spawnId)===m;
}
function selectedProfile(t,m){
  if(!hasActor(t,m)||m.villagerData?.level!==1||m.villagerData?.profession!=="minecraft:farmer")return null;
  const selected=trialL1Pane(t,m)?.selection;
  if(!selected||!profile.members.every(id=>selected.order.includes(id)))return null;
  return selected;
}
export function enrollCropPairAtRealUse(t,m,picked){
  // Must be the actual new choice returned by the existing menu/Work hook.
  // Never backfill an earlier pair with missing market history.
  const selected=selectedProfile(t,m);
  if(!selected||picked!==selected||Object.hasOwn(m,CROP_BOOK)||m[XP]!==0||(m.villagerXp??0)!==0||
     m.tradeOffers!=null||!scopedBreadFarmerSite(t,m))return false;
  const stock=Object.fromEntries(profile.members.map(id=>[id,{uses:0,demand:0}]));
  m[CROP_BOOK]={version:1,profile:profile.key,draw:selected.draw,stock};
  return true;
}
export function forgetUnpaidCropAfterRoleReset(t,m){
  if(!hasActor(t,m)||m.villagerData?.profession!=="minecraft:none"||m[XP]!==0||(m.villagerXp??0)!==0||
     m.tradeOffers!=null)return;
  delete m[CROP_BOOK];
}
export function readCropWork(t,m){
  if(!hasActor(t,m)||!Object.hasOwn(m,CROP_BOOK))return null;
  const selected=selectedProfile(t,m),s=m[CROP_BOOK];
  if(!selected||m.tradeOffers!=null||!record(s)||s.version!==1||s.profile!==profile.key||s.draw!==selected.draw||
     !record(s.stock)||Object.keys(s.stock).length!==profile.members.length)return false;
  for(const id of profile.members){
    const row=s.stock[id];
    if(!record(row)||!nat(row.uses)||row.uses>caps[id]||!int32(row.demand)||
       !profile.sellable.includes(id)&&row.uses!==0)return false;
  }
  return {draw:selected.draw,caps,records:s.stock};
}
export function commitCropWork(m,group,result){
  // The full merchant work result (quota/calendar and demand) commits
  // together in the existing WorkAtPoi action; never a separate timer.
  const stock=Object.fromEntries(profile.members.map(id=>[id,result[id]]));
  m[CROP_BOOK]={version:1,profile:profile.key,draw:group.draw,stock};
}

export function cropDemandCost(base,multiplier,demand,max=64){
  if(!nat(base)||base<1||!int32(demand)||!nat(max)||max<1||!Number.isFinite(multiplier))return null;
  const boost=Math.max(0,Math.floor(Math.fround(Math.fround(Math.imul(base,demand))*Math.fround(multiplier))));
  return Math.min(max,base+boost);
}
export function cropRow(id){return rows.get(id)??null;}
export function cropView(station,t,assets,id){
  const row=rows.get(id);
  if(!row||station?.kind!=="villager")return null;
  const m=station.merchant,selected=selectedProfile(t,m);
  if(!selected||!Object.hasOwn(m,CROP_BOOK))return null;
  const group=readCropWork(t,m),stock=group&&group.records[id],d=defs.get(id);
  const price=stock?cropDemandCost(d.a.n,d.priceMultiplier,stock.demand,assets.data.stats[row.a.id]?.[0]??64):null;
  const xp=m.villagerXp??0;
  const reason=price===null?"unknown-stock":!scopedBreadFarmerSite(t,m)?"worksite":
    !nat(xp)||m[XP]!==xp||xp+d.xp>=10?"unsupported-promotion":stock.uses>=d.maxUses?"stock":null;
  return {merchant:m,id,draw:selected.draw,uses:stock?.uses??null,demand:stock?.demand??null,xp,price,
    available:reason===null,outOfStock:stock?.uses===d.maxUses,reason};
}
export function cropPaymentSlot(grid,id,price){
  const row=rows.get(id);
  if(!row||!nat(price)||price<1)return -1;
  for(let i=0;i<2;i++){
    const s=grid[i];
    if(s?.id===row.a.id&&nat(s.n)&&s.n>=price&&!grid[1-i])return i;
  }
  return -1;
}
export function refreshCrop(station,t,assets,id){
  const q=cropView(station,t,assets,id);
  station[QUOTE]=q;
  return q;
}
function sameQuote(a,b){
  return !!a&&!!b&&a.merchant===b.merchant&&a.id===b.id&&a.draw===b.draw&&a.uses===b.uses&&a.demand===b.demand&&
    a.price===b.price&&a.xp===b.xp&&a.available===b.available;
}
const coinStack=s=>s?.id===EM&&s.components==null&&!(s.damage>0)&&nat(s.n);
export function takeCrop(station,t,assets,id,shift,readStack,putStack){
  // All crop->Emerald offers intentionally share this small single-item
  // strategy; no changes to Bread, Wheat, extra cost or L2 settlement.
  const q=station?.[QUOTE],live=cropView(station,t,assets,id),grid=t.grid,at=cropPaymentSlot(grid,id,live?.price);
  if(!sameQuote(q,live)||!live.available||at<0||grid[2]?.id!==EM||grid[2]?.n!==1)return false;
  const max=assets.data.stats[EM]?.[0]??64;
  let dest=-1,old;
  if(shift){
    if(typeof readStack!=="function"||typeof putStack!=="function")return false;
    for(const merge of [true,false]){
      for(let i=0;i<36;i++){
        const s=readStack(i);
        if(merge?coinStack(s)&&s.n<max:!s){dest=i;old=s;break;}
      }
      if(dest>=0)break;
    }
    if(dest<0)return false;
  }else if(t.cursor!=null&&(!coinStack(t.cursor)||t.cursor.n>=max))return false;
  if(shift)putStack(dest,{id:EM,n:(old?.n??0)+1});
  else t.cursor={id:EM,n:(t.cursor?.n??0)+1};
  const pay=grid[at],m=live.merchant,book=m[CROP_BOOK];
  grid[at]=pay.n===live.price?null:{...pay,n:pay.n-live.price};
  m[CROP_BOOK]={...book,stock:{...book.stock,[id]:{uses:live.uses+1,demand:live.demand}}};
  m.villagerXp=live.xp+defs.get(id).xp;m[XP]=m.villagerXp;
  return true;
}