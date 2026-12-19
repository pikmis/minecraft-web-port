// Optional selected-only Farmer L2 apple checkout; no shared restock yet.
import {FARMER_LEVEL2_POOL,FARMER_LEVEL2_SEQUENCE} from "./mob-trade-level2-offers-worker.js";
import {FARMER_BREAD_SLICE_ENABLED,scopedBreadFarmerSite,readStagedBreadBook} from "./mob-trade-level-worker-day.js";
import {witnessedFirstBreadPromotion} from "./mob-trade-level-worker.js";
import {stagedBreadDemandCost} from "./mob-trade-level-worker-price.js";
const KEY="minecraft:farmer/2/emerald_apple",EM="minecraft:emerald",APPLE="minecraft:apple",MAX=16,XP=5,XP_NEXT=70;
const SELECTION="portFarmerLevel2OffersV1",RNG="portFarmerLevel2SequenceV1",WORLD="portFarmerLevel2WorldSeedV1";
const STOCK="portFarmerAppleStockV1",QUOTE="portFarmerAppleQuoteV1",WITNESS_XP="portBreadReclaimXpV1";
const record=x=>!!x&&typeof x==="object"&&!Array.isArray(x);
const nat=x=>Number.isSafeInteger(x)&&x>=0;
const int32=x=>Number.isSafeInteger(x)&&x>=-2147483648&&x<=2147483647;
const validWord=x=>typeof x==="string"&&/^[0-9a-f]{16}$/.test(x);
const asset=FARMER_LEVEL2_POOL.find(row=>row.id===KEY);
export const STAGED_APPLE_ROW=Object.freeze({a:asset.a,b:null,out:asset.out});
const ids=new Set(FARMER_LEVEL2_POOL.map(row=>row.id));

function actualChoice(world,m){
  if(!FARMER_BREAD_SLICE_ENABLED||!m||m.species!=="villager"||m.baby||m.health<=0||m.portFarmerPoiV1!==true||
     world.nether||world.end||world.void||world.noise||world.animals?.all.get(m.spawnId)!==m||
     !witnessedFirstBreadPromotion(m,world.time)||!readStagedBreadBook(world,m)?.hasRow)return null;
  const rng=world[RNG],selection=m.tradeOffers?.[SELECTION],seed=world[WORLD];
  if(!record(rng)||rng.version!==1||rng.key!==FARMER_LEVEL2_SEQUENCE||typeof seed!=="string"||rng.seed!==seed||
     !nat(rng.draws)||!Array.isArray(rng.words)||rng.words.length!==2||!rng.words.every(validWord)||
     rng.words.every(x=>x==="0000000000000000")||
     !record(selection)||selection.version!==1||!nat(selection.draw)||selection.draw<1||selection.draw>rng.draws||
     !Array.isArray(selection.order)||selection.order.length!==2||selection.order[0]===selection.order[1]||
     !selection.order.every(i=>ids.has(i))||!selection.order.includes(KEY))return null;
  return selection;
}
function appleRecord(m,selection){
  const offers=m.tradeOffers;
  if(!Object.hasOwn(offers,STOCK))return {version:1,draw:selection.draw,uses:0,demand:0};
  const v=offers[STOCK];
  if(!record(v)||v.version!==1||v.draw!==selection.draw||!nat(v.uses)||v.uses>MAX||!int32(v.demand))return null;
  return v;
}
export function readStagedAppleView(station,world,assets){
  if(station?.kind!=="villager")return null;
  const m=station.merchant,selected=actualChoice(world,m);
  if(!selected)return null;
  const stock=appleRecord(m,selected),cap=assets.data.stats[EM]?.[0]??64;
  const price=stock?stagedBreadDemandCost(stock.demand,cap):null,xp=m.villagerXp;
  // No native level-3 implementation: don't pay for an unsupported
  // cross-threshold transition. No bogus unlimited fallback on refusal.
  const reason=!stock||price===null?"unknown-stock":!scopedBreadFarmerSite(world,m)?"worksite":
    !nat(xp)||m[WITNESS_XP]!==xp||xp+XP>=XP_NEXT?"next-level-not-modeled":
    stock.uses>=MAX?"sold-out":null;
  return {merchant:m,draw:selected.draw,uses:stock?.uses??null,demand:stock?.demand??null,
    price,xp,available:reason===null,outOfStock:stock?.uses===MAX,reason};
}
export function validStagedApplePayment(grid,price){
  return Number.isSafeInteger(price)&&price>=1&&grid[0]?.id===EM&&nat(grid[0].n)&&grid[0].n>=price&&!grid[1];
}
export function refreshStagedAppleQuote(station,world,assets){
  const q=readStagedAppleView(station,world,assets);
  station[QUOTE]=q;
  return q;
}
function sameQuote(a,b){
  return !!a&&!!b&&a.merchant===b.merchant&&a.draw===b.draw&&a.uses===b.uses&&a.demand===b.demand&&
    a.price===b.price&&a.xp===b.xp&&a.available===b.available;
}
const plainApple=s=>s?.id===APPLE&&s.components==null&&!(s.damage>0)&&nat(s.n);
export function takeStagedApple(station,world,assets,shift,readStack,putStack){
  // If selected state became unknown, always refuse. Never route into
  // the generic result handler even if the cached preview still contains apples.
  const q=station?.[QUOTE],live=readStagedAppleView(station,world,assets),grid=world.grid;
  if(!sameQuote(q,live)||!live.available||!validStagedApplePayment(grid,live.price)||
     grid[2]?.id!==APPLE||grid[2]?.n!==asset.out.n)return false;
  const amount=asset.out.n,max=assets.data.stats[APPLE]?.[0]??64,plan=[];
  if(shift){
    if(typeof readStack!=="function"||typeof putStack!=="function")return false;
    let left=amount;
    for(const merge of [true,false]){
      for(let i=0;i<36&&left;i++){
        const s=readStack(i);
        if(merge?!plainApple(s):!!s)continue;
        const old=s?.n??0,n=Math.min(left,Math.max(0,max-old));
        if(n){plan.push([i,{id:APPLE,n:old+n}]);left-=n;}
      }
    }
    if(left)return false;
  }else if(world.cursor!=null&&(!plainApple(world.cursor)||world.cursor.n+amount>max))return false;

  if(shift){for(const [i,s] of plan)putStack(i,s);}
  else world.cursor={id:APPLE,n:(world.cursor?.n??0)+amount};
  const pay=grid[0];
  grid[0]=pay.n===live.price?null:{...pay,n:pay.n-live.price};
  // Separate apple uses/demand. Merchant DNA, shared quota, RNG, bread,
  // and all previous allocations are untouched. Only genuine villager XP.
  const m=live.merchant;
  m.tradeOffers={...m.tradeOffers,[STOCK]:{version:1,draw:live.draw,uses:live.uses+1,demand:live.demand}};
  m.villagerXp=live.xp+XP;m[WITNESS_XP]=m.villagerXp;
  return true;
}
