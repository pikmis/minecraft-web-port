// Narrow immediate 26.4 novice promotion from witnessed bread sales.
// This does not seed a level-2 trade set or alter a saved offer.
const XP="portBreadReclaimXpV1",LEVEL="portBreadLevelV1",COHORT="portBreadPriceCohortV1";
const REGEN="minecraft:regeneration",FARMER="minecraft:farmer";
const maxInt=2147483647,next=10;
const validTime=n=>Number.isSafeInteger(n)&&n>=0;

export function witnessedFirstBreadPromotion(m,now=Number.MAX_SAFE_INTEGER){
  const level=m?.[LEVEL],xp=m?.villagerXp;
  return !!level&&m[COHORT]===true&&m.villagerData?.profession===FARMER&&m.villagerData.level===2&&
    level.from===1&&level.to===2&&level.xp===next&&validTime(level.at)&&level.at<=now&&
    Number.isSafeInteger(xp)&&xp>=next&&xp<=maxInt&&m[XP]===xp;
}
export function supportedBreadTradeLevel(m,now){
  // Old known level-1 books still trade normally; never infer promotion
  // from an imported total or reinterpret an unrelated/unverified level-2.
  return m?.villagerData?.level===1||witnessedFirstBreadPromotion(m,now);
}
export function commitWitnessedBreadPromotion(world,m,previousXp){
  if(previousXp!==9||m?.villagerXp!==next||m[XP]!==next||m[COHORT]!==true||
     m.species!=="villager"||m.baby||m.health<=0||m.portFarmerPoiV1!==true||
     m.villagerData?.profession!==FARMER||m.villagerData.level!==1||
     Number.isSafeInteger(world?.time)===false||world.time<0||m[LEVEL]!==undefined)return false;
  // This is invoked from the successful on-take transaction, not a timer.
  // Change only level, not profession, preserving original offer, POI, XP.
  m.villagerData={...m.villagerData,level:2};
  m[LEVEL]={from:1,to:2,xp:next,at:world.time};
  // Same native cue for the supported plain actor. Preserve any pre-existing
  // active effect; hidden stronger/weaker effect stacking is out of scope.
  const prior=m.statusEffects?.[REGEN];
  if(!(prior?.duration>0)){
    m.statusEffects??={};
    m.statusEffects[REGEN]={id:REGEN,amplifier:0,duration:200};
  }
  return true;
}
