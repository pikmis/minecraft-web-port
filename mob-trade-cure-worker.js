// Narrow MerchantOffer.uses parity for one stock offer that already exists
// in the port: 26.4 farmer/1/emerald_bread (1 emerald -> 6 bread, max 16 uses).
// No profession, reputation, ordering, restocking or other offers are modeled.
const OFFER="minecraft:farmer/1/emerald_bread",LEDGER="portOfferUsesV1";
const BREAD="minecraft:bread",EMERALD="minecraft:emerald",MAX_USES=16;
const record=x=>!!x&&typeof x==="object"&&!Array.isArray(x);
const sameVanillaRow=o=>o?.a?.id===EMERALD&&o.a.n===1&&o.b==null&&o.out?.id===BREAD&&o.out.n===6;
function readUses(merchant){
  const offers=merchant.tradeOffers;
  if(offers==null)return 0;
  if(!record(offers))return null;
  if(!Object.hasOwn(offers,LEDGER))return 0;
  const book=offers[LEDGER];
  if(!record(book))return null;
  if(!Object.hasOwn(book,OFFER))return 0;
  const value=book[OFFER];
  return Number.isSafeInteger(value)&&value>=0?value:null;
}
export function villagerBreadStock(station,scene,offer){
  const merchant=station?.merchant;
  if(station?.kind!=="villager"||!sameVanillaRow(offer)||merchant?.species!=="villager"||merchant.baby)return null;
  const valid=scene.animals?.all.get(merchant.spawnId)===merchant&&!(merchant.health<=0);
  const uses=valid?readUses(merchant):null;
  return {merchant,uses,available:uses!==null&&uses<MAX_USES,outOfStock:uses!==null&&uses>=MAX_USES};
}
export function validVillagerBreadPayment(grid){
  return grid[0]?.id===EMERALD&&Number.isSafeInteger(grid[0].n)&&grid[0].n>=1&&!grid[1];
}
const plainBread=s=>s?.id===BREAD&&s.components==null&&!(s.damage>0)&&Number.isSafeInteger(s.n)&&s.n>=0;
export function takeVillagerBreadStock(station,scene,assets,offer,shift,readStack,putStack){
  // Recheck the live market actor and payment at click time; never use a
  // stale rendered preview as a payout token.
  const stock=villagerBreadStock(station,scene,offer);
  if(!stock?.available||!validVillagerBreadPayment(scene.grid))return false;
  const max=assets.data.stats[BREAD]?.[0]??64,amount=offer.out.n;
  const plan=[];
  if(shift){
    if(typeof readStack!=="function")return false;
    let left=amount;
    for(const merge of [true,false]){
      for(let i=0;i<36&&left;i++){
        const s=readStack(i);
        if(merge?!plainBread(s):!!s)continue;
        const old=s?.n??0,n=Math.min(left,Math.max(0,max-old));
        if(n){plan.push([i,{id:BREAD,n:old+n}]);left-=n;}
      }
    }
    // Port-only transaction safeguard: refuse an incomplete six-item output;
    // Vanilla MerchantMenu's low-level quick move is a separate behavior.
    if(left)return false;
  }else if(scene.cursor!=null&&(!plainBread(scene.cursor)||scene.cursor.n+amount>max))return false;

  if(shift){for(const [i,s] of plan)putStack(i,s);}
  else scene.cursor={id:BREAD,n:(scene.cursor?.n??0)+amount};
  const pay=scene.grid[0];
  scene.grid[0]=pay.n===1?null:{...pay,n:pay.n-1};
  const offers=stock.merchant.tradeOffers;
  stock.merchant.tradeOffers={...offers,[LEDGER]:{...offers?.[LEDGER],[OFFER]:stock.uses+1}};
  return true;
}
