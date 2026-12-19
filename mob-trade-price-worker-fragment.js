// Paid one-offer slice, only for the verified staged Flat adult farmer cohort.
// Preserve the shipping port's old behavior outside that scope.
import {FARMER_BREAD_SLICE_ENABLED,scopedBreadFarmerSite,readStagedBreadBook} from "./mob-trade-price-worker-fragment-day.js";
import {stagedFarmerPoiActor} from "./mob-trade-poi-worker.js";
const R="minecraft:farmer/1/emerald_bread",USES="portOfferUsesV1",BOUND="portBreadPriceCohortV1",QUOTE="portBreadPriceQuoteV1";
const EM="minecraft:emerald",BR="minecraft:bread",MAX_USES=16,MULTIPLIER=Math.fround(.05);
const record=x=>!!x&&typeof x==="object"&&!Array.isArray(x);
const int32=x=>Number.isSafeInteger(x)&&x>=-2147483648&&x<=2147483647;
const sameRow=o=>o?.a?.id===EM&&o.a.n===1&&o.b==null&&o.out?.id===BR&&o.out.n===6;

export function stagedBreadDemandCost(demand,max=64){
  if(!int32(demand)||!Number.isSafeInteger(max)||max<1)return null;
  // MerchantOffer's stock ItemCost has base 1 and native .05F. This
  // intentionally excludes per-player specialPriceDiff and custom data.
  const penalty=Math.max(0,Math.floor(Math.fround(Math.fround(demand)*MULTIPLIER)));
  return Math.min(max,1+penalty);
}
export function villagerBreadStock(station,scene,assets,offer){
  if(!FARMER_BREAD_SLICE_ENABLED||station?.kind!=="villager"||!sameRow(offer))return null;
  const m=station.merchant;
  if(!m||m[BOUND]!==true&&(!stagedFarmerPoiActor(scene,m)||m.villagerData?.profession!=="minecraft:farmer"))return null;
  const alive=scene.animals?.all.get(m.spawnId)===m&&!(m.health<=0);
  const known=alive?readStagedBreadBook(scene,m):null;
  const max=assets.data.stats[EM]?.[0]??64;
  const price=known?stagedBreadDemandCost(known.entry.demand,max):null;
  if(!alive||price===null||!scopedBreadFarmerSite(scene,m)){
    // A previously *paid* actor cannot silently revert to an unlimited
    // one-emerald loophole if its tracked job/record disappears. Unknown
    // or never enrolled actors keep the old menu and acquire no ledger.
    return m[BOUND]===true?{merchant:m,uses:known?.uses??null,price:null,available:false,outOfStock:false,locked:true}:null;
  }
  return {merchant:m,uses:known.uses,price,available:known.uses<MAX_USES,outOfStock:known.uses>=MAX_USES,locked:false};
}
export function refreshVillagerBreadQuote(station,scene,assets,offer){
  const quote=villagerBreadStock(station,scene,assets,offer);
  station[QUOTE]=quote;
  return quote;
}
export function validVillagerBreadPayment(grid,price){
  return Number.isSafeInteger(price)&&price>=1&&grid[0]?.id===EM&&Number.isSafeInteger(grid[0].n)&&grid[0].n>=price&&!grid[1];
}
function sameQuote(a,b){
  return !!a&&!!b&&a.merchant===b.merchant&&a.price===b.price&&a.uses===b.uses&&a.available===b.available;
}
const plainBread=s=>s?.id===BR&&s.components==null&&!(s.damage>0)&&Number.isSafeInteger(s.n)&&s.n>=0;
export function takeVillagerBreadStock(station,scene,assets,offer,shift,readStack,putStack){
  // null means use the old generic station behavior. False is a *handled*
  // refusal, including stale preview, zero input, and revoked cohort.
  if(!sameRow(offer))return null;
  const quote=station[QUOTE],live=villagerBreadStock(station,scene,assets,offer);
  if(!live&&!quote)return null;
  if(!sameQuote(quote,live)||!live.available||!validVillagerBreadPayment(scene.grid,live.price)||
     scene.grid[2]?.id!==BR||scene.grid[2]?.n!==offer.out.n)return false;
  const {price,merchant,uses}=live,max=assets.data.stats[BR]?.[0]??64,amount=offer.out.n;
  const plan=[];
  if(shift){
    if(typeof readStack!=="function"||typeof putStack!=="function")return false;
    let left=amount;
    for(const merge of [true,false]){
      for(let i=0;i<36&&left;i++){
        const s=readStack(i);
        if(merge?!plainBread(s):!!s)continue;
        const old=s?.n??0,n=Math.min(left,Math.max(0,max-old));
        if(n){plan.push([i,{id:BR,n:old+n}]);left-=n;}
      }
    }
    if(left)return false; // no partial payout or charge into full inventory
  }else if(scene.cursor!=null&&(!plainBread(scene.cursor)||scene.cursor.n+amount>max))return false;

  if(shift){for(const [i,s] of plan)putStack(i,s);}
  else scene.cursor={id:BR,n:(scene.cursor?.n??0)+amount};
  const payment=scene.grid[0];
  scene.grid[0]=payment.n===price?null:{...payment,n:payment.n-price};
  const offers=merchant.tradeOffers,ledger=offers?.[USES];
  merchant.tradeOffers={...offers,[USES]:{...(record(ledger)?ledger:{}),[R]:uses+1}};
  merchant[BOUND]=true;
  return true;
}
