// Narrow, staged experienced-farmer eligibility; no guessed legacy XP.
import {FARMER_BREAD_SLICE_ENABLED,readStagedBreadBook} from "./mob-trade-level-worker-day.js";
import {takeVillagerBreadStock as takePricedBread} from "./mob-trade-level-worker-price.js";
export {villagerBreadStock,refreshVillagerBreadQuote,validVillagerBreadPayment} from "./mob-trade-level-worker-price.js";
import {commitWitnessedBreadPromotion,witnessedFirstBreadPromotion} from "./mob-trade-level-worker.js";
const WHO="portFarmerPoiV1",SEED="portBreadDaySeedV1",BOUND="portBreadPriceCohortV1";
const XP="portBreadReclaimXpV1",LOST="portBreadReclaimLossV1",DIM="minecraft:overworld";
const MAX_I32=2147483647;
const finiteCount=x=>Number.isSafeInteger(x)&&x>=0&&x<=MAX_I32;
const validPos=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isSafeInteger);
const recordedXp=m=>finiteCount(m?.[XP])&&m[XP]===(m.villagerXp??0)?m[XP]:null;

export function seedBreadReclaimXp(m,reason){
  // Existing real egg hook already verified fresh career and initialized
  // a known day seed. Never initialize on load or repair an imported record.
  if(!FARMER_BREAD_SLICE_ENABLED||reason!=="egg"||m?.species!=="villager"||m.baby||m[WHO]!==true||
     m.villagerData?.profession!=="minecraft:none"||m[SEED]?.last!==0||m.tradeOffers!=null||m[XP]!==undefined||
     (m.villagerXp??0)!==0)return;
  m[XP]=0;
}
export function takeVillagerBreadStock(station,scene,assets,offer,shift,readStack,putStack){
  const m=station?.merchant,prior=recordedXp(m);
  const taken=takePricedBread(station,scene,assets,offer,shift,readStack,putStack);
  // Only actual paid and already validated special-row output; vanilla
  // registry xp for this row is 1. No player XP, unrelated line or levels.
  if(taken===true&&prior!==null&&prior<MAX_I32){
    m.villagerXp=prior+1;
    m[XP]=prior+1;
    commitWitnessedBreadPromotion(scene,m,prior);
  }
  return taken;
}

export function knownNoviceFarmerForReplacement(world,m){
  const xp=recordedXp(m);
  return FARMER_BREAD_SLICE_ENABLED&&m?.species==="villager"&&!m.baby&&!(m.health<=0)&&m[WHO]===true&&
    m[BOUND]===true&&m.villagerData?.profession==="minecraft:farmer"&&xp!==null&&xp>0&&
    (m.villagerData.level===1&&xp<10||witnessedFirstBreadPromotion(m,world.time)&&xp<70)&&
    readStagedBreadBook(world,m)?.hasRow===true;
}
export function nearOldBreadWorksite(world,m,job){
  if(world.nether||world.end||job?.dimension!==DIM||!validPos(job.pos))return false;
  const [x,y,z]=job.pos,dx=x+.5-m.x,dy=y+.5-m.y,dz=z+.5-m.z;
  return dx*dx+dy*dy+dz*dz<16*16;
}
export function recordLostBreadWorksite(world,m,job){
  if(!knownNoviceFarmerForReplacement(world,m)||!nearOldBreadWorksite(world,m,job))return false;
  m[LOST]={dimension:DIM,pos:job.pos.slice(),at:world.time};
  return true;
}
export function mayReclaimBreadWorksite(world,m){
  const lost=m[LOST];
  return knownNoviceFarmerForReplacement(world,m)&&lost?.dimension===DIM&&validPos(lost.pos)&&
    Number.isSafeInteger(lost.at)&&lost.at>=0&&lost.at<=world.time;
}
export function finishReclaimBreadWorksite(m){
  delete m[LOST];
}
export function supportedReplacementComposter(world,loc){
  const pose=world.blockStateEdits?.get(loc.pos.join(","));
  if(pose?.id!=="minecraft:composter")return true;
  const level=/(?:^|,)level=([0-9]+)(?:,|$)/.exec(pose?.properties??"")?.[1];
  return level===undefined||Number(level)<8;
}
