// Optional independent evidence for the narrow non-Bread crop career.
// No imports: the same predicate is safe for role and merchant modules.
const params=new URLSearchParams(globalThis.location?.hash?.slice(1)??"");
export const CROP_L2_ENABLED=["stagedFarmerBread","stagedFarmerL1Trial","stagedFarmerL1Potato","stagedFarmerL1Beetroot","stagedFarmerCropL2"]
  .every(key=>params.get(key)==="1");
export const BEET="minecraft:farmer/1/beetroot_emerald",POTATO="minecraft:farmer/1/potato_emerald";
export const APPLE="minecraft:farmer/2/emerald_apple",PUMPKIN="minecraft:farmer/2/pumpkin_emerald";
export const L2_ORDER=Object.freeze([APPLE,PUMPKIN]);
export const AUDIT="portFarmerCropCareerAuditV1",PROMOTION="portFarmerCropPromotionV1",CAP=10;
const L1_BOOK="portFarmerL1CropBookV1",L1_CHOICE="portFarmerL1ChoiceV1",WORLD="portFarmerCropL2WorldV1",EGG="portFarmerCropL2EggV1";
const CROP_WORLD="portFarmerL1CropWorldV1",CROP_EGG="portFarmerL1CropEggV1",L1_SEQ="portFarmerL1SequenceV1",L2_SEQ="portFarmerLevel2SequenceV1";
export const KNOWN_XP="portBreadReclaimXpV1";
const L2_OFFER="portFarmerLevel2OffersV1",L2_FIELDS=new Set([L2_OFFER,"portFarmerAppleJointV1","portFarmerAppleStockV1",
  "portFarmerPumpkinJointV1","portFarmerPumpkinStockV1"]);
const record=x=>!!x&&typeof x==="object"&&!Array.isArray(x);
const nat=x=>Number.isSafeInteger(x)&&x>=0;
const int32=x=>Number.isSafeInteger(x)&&x>=-2147483648&&x<=2147483647;
const flat=t=>!!t&&!t.nether&&!t.end&&!t.void&&!t.noise;
const ids=Object.freeze([BEET,POTATO]);
export function sameCropL2Order(order){return Array.isArray(order)&&order.length===2&&order[0]===APPLE&&order[1]===PUMPKIN;}
function emptyPaid(){return {paid:0,first:null,last:null};}
function seedWorld(t){
  return flat(t)&&t[CROP_WORLD]?.version===1&&t[CROP_WORLD]?.seed==="123"&&t[L1_SEQ]?.seed==="123";
}
function trialWorld(t){
  return CROP_L2_ENABLED&&seedWorld(t)&&t[WORLD]?.version===1&&t[WORLD]?.seed==="123";
}
function marked(m){
  return m?.[EGG]===true&&m[CROP_EGG]===true&&m.portFarmerPoiV1===true&&
    m.species==="villager"&&!m.baby&&!(m.health<=0)&&m.villagerData?.profession==="minecraft:farmer";
}
export function liveCropCareerActor(t,m){
  return !!(trialWorld(t)&&marked(m)&&t.animals?.all.get(m.spawnId)===m);
}
export function bindCropCareerWorld(t,save,freshSeed=null){
  delete t[WORLD];
  if(save!=null){
    if(Object.hasOwn(save,WORLD))t[WORLD]=structuredClone(save[WORLD]);
    return false;
  }
  if(!CROP_L2_ENABLED||freshSeed!=="123"||!seedWorld(t)||t[L1_SEQ].draws!==0||t[L2_SEQ]?.draws!==0)return false;
  t[WORLD]={version:1,seed:"123"};return true;
}
export function saveCropCareerWorld(save,t){
  if(Object.hasOwn(t,WORLD))save[WORLD]=t[WORLD];
}
export function markCropCareerEgg(t,m,reason){
  if(reason==="egg"&&trialWorld(t)&&m?.[CROP_EGG]===true&&m[KNOWN_XP]===0&&m.villagerData?.profession==="minecraft:none")
    m[EGG]=true;
}
function selectedBook(m){
  const pair=m?.[L1_CHOICE],book=m?.[L1_BOOK];
  return pair?.version===1&&pair.draw===1&&Array.isArray(pair.order)&&pair.order.length===2&&pair.order[0]===BEET&&pair.order[1]===POTATO&&
    record(book)&&book.version===1&&book.profile==="selected-potato-beetroot"&&book.draw===pair.draw&&
    record(book.stock)&&Object.keys(book.stock).length===2?book:null;
}
export function enrollCropCareerAudit(t,m,picked){
  if(!liveCropCareerActor(t,m)||m.villagerData.level!==1||!picked||picked!==m[L1_CHOICE]||
     m[KNOWN_XP]!==0||(m.villagerXp??0)!==0||m.tradeOffers!=null||Object.hasOwn(m,AUDIT))return false;
  const book=selectedBook(m);
  if(!book||Object.hasOwn(book,"beetrootPaidV1")||ids.some(id=>book.stock[id]?.uses!==0||book.stock[id]?.demand!==0))return false;
  m[AUDIT]={version:1,l1Draw:book.draw,rows:{[BEET]:emptyPaid(),[POTATO]:emptyPaid()}};
  return true;
}
export function forgetUnpaidCropAudit(t,m){
  if(!trialWorld(t)||m?.[EGG]!==true||m.villagerData?.profession!=="minecraft:none"||m[KNOWN_XP]!==0||
     (m.villagerXp??0)!==0||m.tradeOffers!=null||Object.hasOwn(m,L1_BOOK))return;
  delete m[AUDIT];
}
function validAudit(m,now,{advanced=false}={}){
  const book=selectedBook(m),a=m?.[AUDIT],xp=m?.villagerXp??0;
  if(!book||!record(a)||a.version!==1||a.l1Draw!==book.draw||!record(a.rows)||Object.keys(a.rows).length!==2||
     !nat(xp)||m[KNOWN_XP]!==xp||!nat(now))return null;
  let total=0;
  for(const id of ids){
    const row=a.rows[id],s=book.stock[id];
    if(!record(row)||!nat(row.paid)||row.paid>5||!record(s)||!nat(s.uses)||s.uses>16||!int32(s.demand)||
       (!advanced&&s.uses>row.paid))return null;
    if(row.paid===0){
      if(row.first!==null||row.last!==null)return null;
    }else if(!nat(row.first)||!nat(row.last)||row.first>row.last||row.last>now)return null;
    total+=row.paid;
  }
  if(advanced?(total!==5||xp<10||xp>=70):(2*total!==xp||xp>8))return null;
  const br=book.beetrootPaidV1;
  if(a.rows[BEET].paid===0){
    if(Object.hasOwn(book,"beetrootPaidV1"))return null;
  }else if(!record(br)||br.version!==1||br.draw!==book.draw||br.at!==a.rows[BEET].first)return null;
  return {audit:a,book,xp};
}
export function nextCropAudit(t,m,id){
  // null: earlier/disabled profile, preserve the previous L1 path.
  // false: a marked audit is inconsistent; don't overwrite history.
  if(!liveCropCareerActor(t,m)||!Object.hasOwn(m,AUDIT)||m.villagerData.level!==1)return null;
  const proof=validAudit(m,t.time);
  if(!proof||!ids.includes(id))return false;
  const a=proof.audit,current=a.rows[id];
  return {...a,rows:{...a.rows,[id]:{paid:current.paid+1,first:current.first??t.time,last:t.time}}};
}
export function cropPromotionCandidates(t,m,id){
  if(!liveCropCareerActor(t,m)||m.villagerData.level!==1||!ids.includes(id)||Object.hasOwn(m,PROMOTION)||
     m.tradeOffers!=null||m.portBreadPriceCohortV1===true||Object.hasOwn(m,"portBreadLevelV1"))return null;
  const proof=validAudit(m,t.time);
  if(!proof||proof.xp!==8||ids.some(key=>proof.audit.rows[key].paid<1))return null;
  return proof;
}
export function cropPromotionMark(m,now){
  // Structure-only lookup for the work site's shared level guard. Callers
  // with a world additionally use liveCropPromotion for actor custody.
  if(!CROP_L2_ENABLED||!marked(m)||m.villagerData.level!==2||m.portBreadPriceCohortV1===true||
     Object.hasOwn(m,"portBreadLevelV1"))return null;
  const p=m[PROMOTION],proof=validAudit(m,now,{advanced:true});
  if(!proof||!record(p)||p.version!==1||p.from!==1||p.to!==2||p.xpBefore!==8||p.xpAfter!==10||
     p.draw!==1||p.l1Draw!==proof.book.draw||!ids.includes(p.by)||!nat(p.at)||p.at>now||
     proof.audit.rows[p.by].last!==p.at||proof.audit.rows[p.by].paid<2||ids.some(id=>proof.audit.rows[id].paid<1))
    return null;
  return p;
}
export function liveCropPromotion(t,m){
  return liveCropCareerActor(t,m)?cropPromotionMark(m,t.time):null;
}
export function cropOfferContainer(t,m){
  // Nullable prior to pure append, while the verified shadow has no L2
  // offers; false means there is an invalid or spoofed state container.
  const p=liveCropPromotion(t,m),o=m?.tradeOffers;
  if(!p)return false;
  if(o==null)return null;
  if(!record(o)||Object.keys(o).some(k=>!L2_FIELDS.has(k)))return false;
  const select=o[L2_OFFER];
  return select?.version===1&&select.draw===p.draw&&sameCropL2Order(select.order)?o:false;
}