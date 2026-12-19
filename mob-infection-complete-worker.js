// Java 26.4 Zombie.killedEntity / convertVillagerToZombieVillager for the
// existing attributed, unarmed ordinary zombie vs adult villager contact.
import {isOrdinaryZombieVillagerContact} from "./mob-infection-worker.js";
const SPECIES="zombie_villager",INFECTION_SOUND="entity.zombie.infect";
const COPIED=[
  "variant","customName","customNameVisible","customData","villagerData","villagerDataFinalized","gossips","tradeOffers","villagerXp",
  "persistenceRequired","canPickUpLoot","leftHanded","silent","portalCooldown","fallDistance","fireTicks","leash","leashed",
  "pushX","pushZ","lift","hurtTicks",
];

export function permitsZombieVillagerInfection(difficulty,coin=Math.random){
  // Java Normal's nextBoolean true means return the ordinary death result.
  // Easy never tries; Hard's difficulty gate never consumes a coin.
  return difficulty===3||(difficulty===2&&coin()<.5);
}
function survivingEffects(data,current){
  if(!current)return null;
  const kept={};
  for(const [id,e] of Object.entries(current)){
    if(!id.startsWith("minecraft:")||!e||typeof e!=="object")continue;
    if(data.effectTags?.["immune_to_"+id.slice(10)]?.includes(SPECIES))continue;
    kept[id]={...e};
  }
  return kept;
}
function cue(world,attacker){
  if(attacker.silent||!world.localSound)return;
  // LevelEvent 1026 uses the client sound RNG, not the zombie's boolean.
  // Keep the equivalent cosmetic jitter independent of simulation draws.
  const draws=crypto.getRandomValues(new Uint32Array(2));
  const pitch=1+(((draws[0]>>>8)-(draws[1]>>>8))/0x1000000)*.2;
  world.localSound(INFECTION_SOUND,[Math.floor(attacker.x)+.5,Math.floor(attacker.y)+.5,Math.floor(attacker.z)+.5],2,pitch);
}
export function tryZombieVillagerInfection(world,victim,origin,coin=Math.random){
  const A=world.animals,attacker=origin?.attacker;
  // Recognize only the private hit attribution supplied by the prior contact
  // package and an actually current terminal damage result. Other ways to
  // call Terrain.finishMobHit (player, potion, environment) cannot qualify.
  if(!isOrdinaryZombieVillagerContact(victim,origin)||victim.health!==0||victim.baby||
     attacker?.species!=="zombie"||attacker.baby||attacker.health<=0||attacker===victim||
     A?.all.get(victim.spawnId)!==victim||A.all.get(attacker.spawnId)!==attacker||
     world.entityPortals?.pending?.has(victim)||world.entityPortals?.pending?.has(attacker))return false;
  const type=world.data.mobs.types[SPECIES];
  if(!type||!(type.max_health>0)||!permitsZombieVillagerInfection(world.difficulty,coin))return false;

  // Native allocates a different entity. Retain the port's logical map key
  // so its initial chunk/herd record will not respawn the old villager and
  // mount/leash/active lookups do not acquire a second actor.
  const {spawnId,x,y,z,dir,dy}=victim;
  const next={species:SPECIES,spawnId,x,y,z,ox:x,oy:y,oz:z,
    dir,oldDir:dir,neck:0,oldNeck:0,walk:0,speed:0,dy:dy??0,
    w:type.w,h:type.h,health:type.max_health};
  for(const prop of COPIED)if(Object.hasOwn(victim,prop))next[prop]=structuredClone(victim[prop]);
  const effects=survivingEffects(world.data,victim.statusEffects);
  if(effects)next.statusEffects=effects;

  // Replacing a value in the same slot does not insert a later Map iteration.
  // If the old actor was already processed this tick, swap its render slot.
  A.all.set(spawnId,next);
  const oldActive=A.active.indexOf(victim);
  if(oldActive>=0)A.active[oldActive]=next;
  cue(world,attacker);
  return true; // return before the ordinary death sound, despawn, XP or loot
}
