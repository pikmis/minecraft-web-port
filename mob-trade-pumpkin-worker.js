// Real selected Farmer L2 pumpkin sale, intentionally not a new profession.
import {FARMER_LEVEL2_POOL,FARMER_LEVEL2_SEQUENCE} from "./mob-trade-level2-offers-worker.js";
import {FARMER_BREAD_SLICE_ENABLED,scopedBreadFarmerSite,readStagedBreadBook} from "./mob-trade-level-worker-day.js";
import {witnessedFirstBreadPromotion} from "./mob-trade-level-worker.js";
const KEY="minecraft:farmer/2/pumpkin_emerald",APPLE="minecraft:farmer/2/emerald_apple";
const EM="minecraft:emerald",P="minecraft:pumpkin",MAX=12,XP=10,XP_NEXT=70;
const SELECTION="portFarmerLevel2OffersV1",RNG="portFarmerLevel2SequenceV1",WORLD="portFarmerLevel2WorldSeedV1";
const STOCK="portFarmerPumpkinStockV1",WITNESS="portFarmerPumpkinJointV1",QUOTE="portFarmerPumpkinQuoteV1",WITNESS_XP="portBreadReclaimXpV1";
const record=x=>!!x&&typeof x==="object"&&!Array.isArray(x);
const nat=x=>Number.isSafeInteger(x)&&x>=0;
const int32=x=>Number.isSafeInteger(x)&&x>=-2147483648&&x<=2147483647;
const validWord=x=>typeof x==="string"&&/^[0-9a-f]{16}$/.test(x);
const asset=FARMER_LEVEL2_POOL.find(row=>row.id===KEY);
export const STAGED_PUMPKIN_ROW=Object.freeze({a:asset.a,b:null,out:asset.out});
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
function enrolled(m,selection){
  const w=m.tradeOffers?.[WITNESS];
  return record(w)&&w.version===1&&w.draw===selection.draw&&w.at===m.portBreadLevelV1?.at&&
    w.apple===selection.order.includes(APPLE);
}
function pumpkinRecord(m,selection){
  const v=m.tradeOffers?.[STOCK];
  if(!record(v)||v.version!==1||v.draw!==selection.draw||!nat(v.uses)||v.uses>MAX||!int32(v.demand))return null;
  return v;
}
export function pumpkinDemandCost(demand,max=64){
  if(!int32(demand)||!nat(max)||max<1)return null;
  const base=asset.a.n;
  // Java computes an int base*demand first, then native float precision.
  const penalty=Math.max(0,Math.floor(Math.fround(Math.fround(Math.imul(base,demand))*asset.priceMultiplier)));
  return Math.min(max,base+penalty);
}
export function seedPumpkinAtPaidSelection(station,world,assets,oldSelection){
  const m=station?.merchant,offers=m?.tradeOffers,selection=actualChoice(world,m);
  if(oldSelection!==undefined||!selection||!record(offers)||Object.hasOwn(offers,WITNESS)||Object.hasOwn(offers,STOCK)||
     m.portBreadLevelV1.at!==world.time||!scopedBreadFarmerSite(world,m))return false;
  const apple=selection.order.includes(APPLE);
  if(apple&&offers.portFarmerAppleJointV1?.draw!==selection.draw)return false;
  m.tradeOffers={...offers,[WITNESS]:{version:1,draw:selection.draw,at:world.time,apple},
    [STOCK]:{version:1,draw:selection.draw,uses:0,demand:0}};
  return true;
}
export function readStagedPumpkinView(station,world,assets){
  if(station?.kind!=="villager")return null;
  const m=station.merchant,selected=actualChoice(world,m);
  // No invented stock/demand for a persisted earlier choice lacking real
  // enrollment. Fresh native choice is recorded at actual paid promotion.
  if(!selected||!enrolled(m,selected))return null;
  const stock=pumpkinRecord(m,selected),cap=assets.data.stats[P]?.[0]??64;
  const price=stock?pumpkinDemandCost(stock.demand,cap):null,xp=m.villagerXp;
  const reason=!stock||price===null?"unknown-stock":!scopedBreadFarmerSite(world,m)?"worksite":
    !nat(xp)||m[WITNESS_XP]!==xp||xp+XP>=XP_NEXT?"next-level-not-modeled":
    stock.uses>=MAX?"sold-out":null;
  return {merchant:m,draw:selected.draw,uses:stock?.uses??null,demand:stock?.demand??null,
    price,xp,available:reason===null,outOfStock:stock?.uses===MAX,reason};
}
export function pumpkinPaymentSlot(grid,price){
  if(!Number.isSafeInteger(price)||price<1)return -1;
  for(let i=0;i<2;i++)if(grid[i]?.id===P&&nat(grid[i].n)&&grid[i].n>=price&&!grid[1-i])return i;
  return -1;
}
export function refreshStagedPumpkinQuote(station,world,assets){
  const q=readStagedPumpkinView(station,world,assets);
  station[QUOTE]=q;
  return q;
}
function sameQuote(a,b){
  return !!a&&!!b&&a.merchant===b.merchant&&a.draw===b.draw&&a.uses===b.uses&&a.demand===b.demand&&
    a.price===b.price&&a.xp===b.xp&&a.available===b.available;
}
const plainEmerald=s=>s?.id===EM&&s.components==null&&!(s.damage>0)&&nat(s.n);
export function takeStagedPumpkin(station,world,assets,shift,readStack,putStack){
  const q=station?.[QUOTE],live=readStagedPumpkinView(station,world,assets),grid=world.grid;
  const at=pumpkinPaymentSlot(grid,live?.price);
  if(!sameQuote(q,live)||!live.available||at<0||grid[2]?.id!==EM||grid[2]?.n!==asset.out.n)return false;
  const amount=asset.out.n,max=assets.data.stats[EM]?.[0]??64,plan=[];
  if(shift){
    if(typeof readStack!=="function"||typeof putStack!=="function")return false;
    let left=amount;
    for(const merge of [true,false]){
      for(let i=0;i<36&&left;i++){
        const s=readStack(i);
        if(merge?!plainEmerald(s):!!s)continue;
        const old=s?.n??0,n=Math.min(left,Math.max(0,max-old));
        if(n){plan.push([i,{id:EM,n:old+n}]);left-=n;}
      }
    }
    if(left)return false;
  }else if(world.cursor!=null&&(!plainEmerald(world.cursor)||world.cursor.n+amount>max))return false;
  if(shift){for(const [i,s] of plan)putStack(i,s);}
  else world.cursor={id:EM,n:(world.cursor?.n??0)+amount};
  const pay=grid[at];
  grid[at]=pay.n===live.price?null:{...pay,n:pay.n-live.price};
  const m=live.merchant;
  m.tradeOffers={...m.tradeOffers,[STOCK]:{version:1,draw:live.draw,uses:live.uses+1,demand:live.demand}};
  m.villagerXp=live.xp+XP;m[WITNESS_XP]=m.villagerXp;
  return true;
}

export function readJointWorkPumpkin(world,m,offers){
  if(!record(offers)||!Object.hasOwn(offers,WITNESS))return null;
  const v=readStagedPumpkinView({kind:"villager",merchant:m},world,{data:world.data});
  const pump=offers[STOCK];
  if(!v||v.price===null||!pump||v.uses!==pump.uses||v.demand!==pump.demand)return false;
  return {stock:pump,expectApple:offers[WITNESS].apple};
}
export function commitJointPumpkin(offers,result){
  return {...offers,[STOCK]:result.pumpkin};
}
