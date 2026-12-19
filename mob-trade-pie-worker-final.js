// Narrow opted-in selected Farmer L2 recipe; no generic shop fallback.
import {FARMER_LEVEL2_POOL,FARMER_LEVEL2_SEQUENCE} from "./mob-trade-level2-offers-worker.js";
import {FARMER_BREAD_SLICE_ENABLED,scopedBreadFarmerSite,readStagedBreadBook} from "./mob-trade-level-worker-day.js";
import {witnessedFirstBreadPromotion} from "./mob-trade-level-worker.js";
import {stagedBreadDemandCost} from "./mob-trade-level-worker-price.js";
import {readJointWorkApple} from "./mob-trade-restock-all-worker.js";
import {readJointWorkPumpkin} from "./mob-trade-pumpkin-worker.js";

const KEY="minecraft:farmer/2/emerald_pumpkin_pie",APPLE="minecraft:farmer/2/emerald_apple",PUMPKIN="minecraft:farmer/2/pumpkin_emerald";
const SELECTION="portFarmerLevel2OffersV1",RNG="portFarmerLevel2SequenceV1",SEED="portFarmerLevel2WorldSeedV1";
const STOCK="portFarmerPieStockV1",JOINT="portFarmerPieJointV1",QUOTE="portFarmerPieQuoteV1",KNOWN_XP="portBreadReclaimXpV1";
export const STAGED_PIE_XP_CEILING=70; // Level 3 is not implemented in this slice.
const asset=FARMER_LEVEL2_POOL.find(row=>row.id===KEY),EM=asset.a.id,PIE=asset.out.id;
export const STAGED_PIE_ROW=Object.freeze({a:asset.a,b:null,out:asset.out});
export const pieDemandCost=stagedBreadDemandCost; // Both have base 1 and native .05F.

const record=x=>!!x&&typeof x==="object"&&!Array.isArray(x);
const nat=x=>Number.isSafeInteger(x)&&x>=0;
const int32=x=>Number.isSafeInteger(x)&&x>=-2147483648&&x<=2147483647;
const validWord=x=>typeof x==="string"&&/^[0-9a-f]{16}$/.test(x);
const owns=(o,k)=>record(o)&&Object.hasOwn(o,k);

function actualChoice(t,m){
  // Actual newly spawned living villagers have no health override; zero
  // or an invalid present override is not the same as absent default HP.
  if(!FARMER_BREAD_SLICE_ENABLED||!m||m.species!=="villager"||m.baby||
     (m.health!=null&&(!Number.isFinite(m.health)||m.health<=0))||m.portFarmerPoiV1!==true||
     t.nether||t.end||t.void||t.noise||t.animals?.all.get(m.spawnId)!==m||
     !witnessedFirstBreadPromotion(m,t.time)||!readStagedBreadBook(t,m)?.hasRow)return null;
  const seed=t[SEED],rng=t[RNG],selection=m.tradeOffers?.[SELECTION];
  if(typeof seed!=="string"||!record(rng)||rng.version!==1||rng.key!==FARMER_LEVEL2_SEQUENCE||rng.seed!==seed||
     !nat(rng.draws)||!Array.isArray(rng.words)||rng.words.length!==2||!rng.words.every(validWord)||
     rng.words.every(x=>x==="0000000000000000")||!record(selection)||selection.version!==1||
     !nat(selection.draw)||selection.draw<1||selection.draw>rng.draws||
     !Array.isArray(selection.order)||selection.order.length!==2||!selection.order.includes(KEY))return null;
  const companion=selection.order.find(i=>i!==KEY);
  return companion===APPLE||companion===PUMPKIN?{draw:selection.draw,companion}:null;
}
function hasCorrectCompanion(t,m,offers,selection){
  const apple=readJointWorkApple(t,m,offers),pumpkin=readJointWorkPumpkin(t,m,offers);
  return selection.companion===APPLE?
    !!apple&&apple.draw===selection.draw&&pumpkin===null&&!owns(offers,"portFarmerPumpkinStockV1"):
    apple===null&&!owns(offers,"portFarmerAppleStockV1")&&!!pumpkin&&pumpkin.stock.draw===selection.draw&&!pumpkin.expectApple;
}
function witnessed(m,selected){
  const v=m.tradeOffers?.[JOINT];
  return record(v)&&v.version===1&&v.draw===selected.draw&&v.at===m.portBreadLevelV1?.at&&v.companion===selected.companion;
}
function pieRecord(m,selection){
  const v=m.tradeOffers?.[STOCK];
  return record(v)&&v.version===1&&v.draw===selection.draw&&nat(v.uses)&&v.uses<=asset.maxUses&&int32(v.demand)?v:null;
}
export function seedPieAtPaidSelection(station,t,_assets,oldSelection){
  const m=station?.merchant,offers=m?.tradeOffers,selection=actualChoice(t,m);
  if(oldSelection!==undefined||!selection||!record(offers)||owns(offers,JOINT)||owns(offers,STOCK)||
     m.portBreadLevelV1.at!==t.time||!scopedBreadFarmerSite(t,m)||!hasCorrectCompanion(t,m,offers,selection))return false;
  m.tradeOffers={...offers,[JOINT]:{version:1,draw:selection.draw,at:t.time,companion:selection.companion},
    [STOCK]:{version:1,draw:selection.draw,uses:0,demand:0}};
  return true;
}
export function readJointWorkPie(t,m,offers=m?.tradeOffers){
  // null = unchanged earlier behavior for unselected/legacy, including if
  // gate off. false = new cohort claimed enrollment but state is invalid.
  if(!FARMER_BREAD_SLICE_ENABLED||!owns(offers,JOINT)&&!owns(offers,STOCK))return null;
  const selected=actualChoice(t,m);
  if(!selected||!witnessed(m,selected)||!hasCorrectCompanion(t,m,offers,selected))return false;
  return pieRecord(m,selected)??false;
}

export function readStagedPieView(station,t,assets){
  if(station?.kind!=="villager")return null;
  const m=station.merchant,selected=actualChoice(t,m);
  // Never synthesize uses/demand for a real choice made by an older stage.
  if(!selected||!witnessed(m,selected))return null;
  const stock=readJointWorkPie(t,m),cap=assets.data.stats[EM]?.[0]??64;
  const price=stock?pieDemandCost(stock.demand,cap):null,xp=m.villagerXp;
  const reason=price===null?"unknown-stock":!scopedBreadFarmerSite(t,m)?"worksite":
    !nat(xp)||m[KNOWN_XP]!==xp||xp+asset.xp>=STAGED_PIE_XP_CEILING?"next-level-not-modeled":
    stock.uses>=asset.maxUses?"sold-out":null;
  return {merchant:m,draw:selected.draw,uses:stock?.uses??null,demand:stock?.demand??null,
    price,xp,available:reason===null,outOfStock:stock?.uses===asset.maxUses,reason};
}
export function piePaymentSlot(grid,price){
  if(!Number.isSafeInteger(price)||price<1)return -1;
  for(let i=0;i<2;i++)if(grid[i]?.id===EM&&nat(grid[i].n)&&grid[i].n>=price&&!grid[1-i])return i;
  return -1;
}
export function refreshStagedPieQuote(station,t,assets){
  const q=readStagedPieView(station,t,assets);
  station[QUOTE]=q;
  return q;
}
function sameQuote(a,b){
  return !!a&&!!b&&a.merchant===b.merchant&&a.draw===b.draw&&a.uses===b.uses&&a.demand===b.demand&&
    a.price===b.price&&a.xp===b.xp&&a.available===b.available;
}
const plainPie=s=>s?.id===PIE&&s.components==null&&!(s.damage>0)&&nat(s.n);
export function takeStagedPie(station,t,assets,shift,readStack,putStack){
  const q=station?.[QUOTE],live=readStagedPieView(station,t,assets),grid=t.grid;
  const at=piePaymentSlot(grid,live?.price);
  if(!sameQuote(q,live)||!live.available||at<0||grid[2]?.id!==PIE||grid[2]?.n!==asset.out.n)return false;
  const amount=asset.out.n,max=assets.data.stats[PIE]?.[0]??64,plan=[];
  if(shift){
    if(typeof readStack!=="function"||typeof putStack!=="function")return false;
    let left=amount;
    for(const merge of [true,false]){
      for(let i=0;i<36&&left;i++){
        const s=readStack(i);
        if(merge?!plainPie(s):!!s)continue;
        const old=s?.n??0,n=Math.min(left,Math.max(0,max-old));
        if(n){plan.push([i,{id:PIE,n:old+n}]);left-=n;}
      }
    }
    if(left)return false;
  }else if(t.cursor!=null&&(!plainPie(t.cursor)||t.cursor.n+amount>max))return false;
  if(shift){for(const [i,s] of plan)putStack(i,s);}
  else t.cursor={id:PIE,n:(t.cursor?.n??0)+amount};
  const pay=grid[at];
  grid[at]=pay.n===live.price?null:{...pay,n:pay.n-live.price};
  const m=live.merchant;
  m.tradeOffers={...m.tradeOffers,[STOCK]:{version:1,draw:live.draw,uses:live.uses+1,demand:live.demand}};
  m.villagerXp=live.xp+asset.xp;m[KNOWN_XP]=m.villagerXp;
  return true;
}
export function commitJointPie(offers,result){
  return {...offers,[STOCK]:result.pie};
}