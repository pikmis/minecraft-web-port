// Java 26.4 ZombieVillager mobInteract / startConverting / getConversionProgress.
// Uses the existing entity save record, effect clock and villager. No infection,
// trade/reputation, broad loot/equipment handling, save schema rewrite or new AI.
const WEAKNESS="minecraft:weakness",STRENGTH="minecraft:strength",NAUSEA="minecraft:nausea";
const APPLE="minecraft:golden_apple",ZOMBIE="zombie_villager",STATES=0x1000000;
const rollFloat=rand=>Math.floor(rand()*STATES)/STATES;
const hasEffect=e=>Number.isSafeInteger(e?.duration)&&e.duration>0;
const equipped=m=>!!(m.mainHand||m.offHand||m.bodyGear||Object.values(m.humanoidEquipment??{}).some(Boolean));
const supported=m=>!m.baby&&!equipped(m);
export const ZOMBIE_CURE_HANDLED=Symbol("zombie villager consumed action");

export function isCuringZombieVillager(m){
  const n=m?.zombieVillagerCureTicks;
  return m?.species===ZOMBIE&&Number.isSafeInteger(n)&&n>0&&n<=6000;
}
function startEffects(m,ticks){
  const effects=m.statusEffects??={};
  delete effects[WEAKNESS];
  // Math.min(difficultyId - 1, 0), then MobEffectInstance clamps to [0,255].
  // Do not shorten a longer pre-existing Strength I or overwrite a higher level.
  const prev=effects[STRENGTH];
  if(!hasEffect(prev)||((prev.amplifier??0)===0&&prev.duration<ticks))
    effects[STRENGTH]={id:STRENGTH,duration:ticks,amplifier:0};
}
export function restoreZombieVillagerCure(m){
  if(isCuringZombieVillager(m))startEffects(m,m.zombieVillagerCureTicks);
}
export function blocksZombieVillagerAppleFood(m,id){
  return id===APPLE&&m?.species===ZOMBIE&&!(m.health<=0);
}
export function interactZombieVillagerCure(world,m,left=false,rand=Math.random){
  if(m?.species!==ZOMBIE||m.health<=0)return false;
  const slot=world.slot,off=world.equipment?.[4];
  if((left?off?.id:world.hotbar[slot])!==APPLE||!((left?off.n:world.counts[slot])>0))return false;
  // CONSUME is a successful interaction without a swing, not beginning to eat.
  if(!hasEffect(m.statusEffects?.[WEAKNESS])||!supported(m))return ZOMBIE_CURE_HANDLED;
  const ticks=3600+Math.floor(rand()*2401);
  if(!world.creative){
    if(left){if(--off.n===0)world.equipment[4]=null;}
    else if(--world.counts[slot]===0){
      world.hotbar[slot]=null;world.components[slot]=null;world.damage[slot]=0;
    }
  }
  m.zombieVillagerCureTicks=ticks;
  startEffects(m,ticks);
  world.swingStart=world.time;
  if(!m.silent)world.localSound?.("entity.zombie_villager.cure",[m.x,m.y+world.data.mobs.types[ZOMBIE].eye,m.z],
    1+rollFloat(rand),rollFloat(rand)*.7+.3);
  return ZOMBIE_CURE_HANDLED;
}

// ZombieVillager.getConversionProgress: two bed halves both count as block
// states. 26.4 casts coordinates to int (truncates negative positions) and
// scans x/y/z to exclusive +4; stop after 14 tagged blocks, not 14 successes.
export function zombieVillagerCureProgress(world,m,rand=Math.random){
  if(rollFloat(rand)>=Math.fround(.01))return 1;
  const tag=world.data.specialTags?.zombieVillagerCureBlocks;
  if(!tag?.length)return 1;
  let amount=1,count=0;
  const X=Math.trunc(m.x),Y=Math.trunc(m.y),Z=Math.trunc(m.z);
  for(let x=X-4;x<X+4&&count<14;x++)
    for(let y=Y-4;y<Y+4&&count<14;y++)
      for(let z=Z-4;z<Z+4&&count<14;z++)
        if(tag.includes(world.block(x,y,z))){
          if(rollFloat(rand)<Math.fround(.3))amount++;
          count++;
        }
  return amount;
}

export function tickZombieVillagerCure(world,m,rand=Math.random){
  if(!isCuringZombieVillager(m)||m.health<=0)return false;
  const amount=zombieVillagerCureProgress(world,m,rand);
  if(m.zombieVillagerCureTicks>amount){m.zombieVillagerCureTicks-=amount;return false;}
  const villager=world.data.mobs.types.villager;
  // Never silently remove gear or a baby flag from a wider entity subtype
  // imported into an older port. Ordinary freshly spawned port villagers are
  // the only represented case. The still-active marker can retry later.
  if(!supported(m)||!villager){m.zombieVillagerCureTicks=1;return false;}
  // Keep the existing unique map key when replacing the living entity state,
  // so chunk respawn and transport cannot duplicate it. This is not a death.
  m.species="villager";m.w=villager.w;m.h=villager.h;m.health=villager.max_health;
  m.ox=m.x;m.oy=m.y;m.oz=m.z;m.oldDir=m.dir;m.oldNeck=m.neck;
  m.speed=m.walk=m.renderAge=0;
  delete m.zombieVillagerCureTicks;delete m.playerTarget;delete m.attackDelay;delete m.goal;delete m.canPickUpLoot;
  (m.statusEffects??={})[NAUSEA]={id:NAUSEA,duration:200,amplifier:0};
  if(!m.silent)world.localSound?.("entity.zombie_villager.converted",[Math.floor(m.x)+.5,Math.floor(m.y)+.5,Math.floor(m.z)+.5],2,
    1+(rollFloat(rand)-rollFloat(rand))*.2);
  return true;
}
export function zombieVillagerCureYaw(m,partial){
  // LivingEntityRenderer.setupRotations (degrees) adds the same yaw for body
  // and layers; it must not alter navigation or the saved direction.
  return isCuringZombieVillager(m)?Math.cos(Math.floor((m.renderAge??0)+partial)*3.25)*Math.PI*.4*Math.PI/180:0;
}
export function zombieVillagerPotionAttack(m,base){
  if(m.species!==ZOMBIE)return base;
  const str=m.statusEffects?.[STRENGTH],weak=m.statusEffects?.[WEAKNESS];
  return Math.max(0,base+(hasEffect(str)?3*((str.amplifier??0)+1):0)-
    (hasEffect(weak)?4*((weak.amplifier??0)+1):0));
}
