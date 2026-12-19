// One additional selected L1 action; qualifying paid Wheat can reach L2.
import {L1_POOL,L1_WHEAT_ID,L1_WHEAT,trialL1Pane,readWheatTrialBook} from "./mob-trade-l1-choice-worker.js";
import {scopedBreadFarmerSite} from "./mob-trade-level-worker-day.js";
import {readyWheatPromotionKey,preparePaidWheatPromotion,commitPaidWheatPromotion} from "./mob-trade-wheat-promotion-worker.js";
const a=L1_POOL[0],W=a.a.id,EM=a.out.id,XP="portBreadReclaimXpV1",QUOTE="portFarmerL1WheatQuoteV1";
const int32=n=>Number.isSafeInteger(n)&&n>=-2147483648&&n<=2147483647;
const nat=n=>Number.isSafeInteger(n)&&n>=0;
export const STAGED_WHEAT_ROW=Object.freeze({a:a.a,b:null,out:a.out});

export function wheatDemandCost(demand,max=64){
  if(!int32(demand)||!nat(max)||max<1)return null;
  const boost=Math.max(0,Math.floor(Math.fround(Math.fround(Math.imul(a.a.n,demand))*a.priceMultiplier)));
  return Math.min(max,a.a.n+boost);
}
export function wheatPaymentSlot(grid,price){
  if(!Number.isSafeInteger(price)||price<1)return -1;
  for(let i=0;i<2;i++)if(grid[i]?.id===W&&nat(grid[i].n)&&grid[i].n>=price&&!grid[1-i])return i;
  return -1;
}
export function wheatView(station,t,assets){
  if(station?.kind!=="villager")return null;
  const m=station.merchant,pane=trialL1Pane(t,m);
  if(!pane?.selection?.order.includes(L1_WHEAT_ID))return null;
  const s=readWheatTrialBook(t,m),price=s?wheatDemandCost(s.demand,assets.data.stats[W]?.[0]??64):null;
  const xp=m.villagerXp??0,level=m.villagerData?.level,xpKnown=nat(xp)&&m[XP]===xp;
  const promotion=xpKnown&&level===1&&xp+a.xp>=10?readyWheatPromotionKey(station,t):null;
  const reason=price===null?"unknown-stock":!scopedBreadFarmerSite(t,m)?"worksite":
    !xpKnown||xp+a.xp>=(level===1?10:70)&&promotion===null?"unsupported-promotion":
    s.uses>=a.maxUses?"stock":null;
  return {merchant:m,draw:pane.selection.draw,uses:s?.uses??null,demand:s?.demand??null,xp,level,
    price,promotion,available:reason===null,outOfStock:s?.uses===a.maxUses,reason};
}
export function refreshWheat(station,t,assets){
  const q=wheatView(station,t,assets);station[QUOTE]=q;return q;
}
function sameQuote(a,b){
  return !!a&&!!b&&a.merchant===b.merchant&&a.draw===b.draw&&a.uses===b.uses&&a.demand===b.demand&&
    a.price===b.price&&a.xp===b.xp&&a.level===b.level&&a.promotion===b.promotion&&a.available===b.available;
}
const plainEmerald=s=>s?.id===EM&&s.components==null&&!(s.damage>0)&&nat(s.n);
export function takeWheat(station,t,assets,shift,readStack,putStack){
  const q=station?.[QUOTE],live=wheatView(station,t,assets),grid=t.grid,at=wheatPaymentSlot(grid,live?.price);
  if(!sameQuote(q,live)||!live.available||at<0||grid[2]?.id!==EM||grid[2]?.n!==a.out.n)return false;
  const max=assets.data.stats[EM]?.[0]??64;
  let dest=-1,old;
  if(shift){
    if(typeof readStack!=="function"||typeof putStack!=="function")return false;
    for(const merge of [true,false]){
      for(let i=0;i<36;i++){
        const s=readStack(i);
        if(merge?plainEmerald(s)&&s.n<max:!s){dest=i;old=s;break;}
      }
      if(dest>=0)break;
    }
    if(dest<0)return false; // no partial charge into a full bag
  }else if(t.cursor!=null&&(!plainEmerald(t.cursor)||t.cursor.n>=max))return false;
  const plan=live.promotion===null?null:preparePaidWheatPromotion(station,t,assets,live.promotion);
  if(live.promotion!==null&&!plan)return false; // no charge if earlier L2 allocation can't actually finish
  if(shift)putStack(dest,{id:EM,n:(old?.n??0)+1});
  else t.cursor={id:EM,n:(t.cursor?.n??0)+1};
  const pay=grid[at];
  grid[at]=pay.n===live.price?null:{...pay,n:pay.n-live.price};
  const m=live.merchant;
  if(plan)commitPaidWheatPromotion(t,m,plan);
  else{
    m[L1_WHEAT]={version:1,draw:live.draw,uses:live.uses+1,demand:live.demand};
    m.villagerXp=live.xp+a.xp;m[XP]=m.villagerXp;
  }
  return true;
}