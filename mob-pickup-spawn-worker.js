// Java 26.4 Zombie.finalizeSpawn and onOffspringSpawnedFromEgg.
// This adapter requires real inhabited history. Unknown isn't a new/uninhabited chunk.
import {effectiveDifficulty} from "./husk.js";
const f=Math.fround,FLOAT_STATES=0x1000000,MAX_PICKUP_CHANCE=f(.55);
const liveReasons=new Set(["egg","night","offspring_egg"]);
const moonBrightness=Object.freeze({
  full_moon:1,waning_gibbous:.75,third_quarter:.5,waning_crescent:.25,
  new_moon:0,waxing_crescent:.25,first_quarter:.5,waxing_gibbous:.75,
});

export function zombiePickupChance(difficulty,overworldTime,inhabitedTime,moon){
  const e=effectiveDifficulty(difficulty,overworldTime,inhabitedTime,moon),
    special=e<2?0:e>4?1:f(f(e-2)/2);
  return f(MAX_PICKUP_CHANCE*special);
}

// Call just once during a newly created normal zombie's spawn, never reset/transfer.
// With no live provider leave the decision unset and consume no random number;
// older saves have no recorded inhabited history to reconstruct.
export function initZombiePickupAbility(world,m,reason,random=Math.random){
  if(!world||m.species!=="zombie"||!liveReasons.has(reason)||Object.hasOwn(m,"canPickUpLoot")||
     world.end||world.nether||world.void||typeof world.inhabitedTimeAt!=="function")return null;
  if(world.noise&&!world.noise.hasBlockColumn(m.x,m.z))return null;
  const time=world.time+(world.dayShift??0),
    inhabited=world.inhabitedTimeAt(Math.floor(m.x/16),Math.floor(m.z/16)),
    timeline=world.data?.moon;
  if(![0,1,2,3].includes(world.difficulty)||!Number.isSafeInteger(time)||!Number.isSafeInteger(inhabited)||inhabited<0||
     !(timeline?.period_ticks>0))return null;
  const phase=timeline.tracks?.["minecraft:visual/moon_phase"]?.keyframes?.findLast(({ticks})=>
    ticks<=((time%timeline.period_ticks)+timeline.period_ticks)%timeline.period_ticks)?.value;
  if(!Object.hasOwn(moonBrightness,phase))return null;
  const chance=zombiePickupChance(world.difficulty,time,inhabited,moonBrightness[phase]);
  // RandomSource.nextFloat exposes only 24 random bits, and the inequality is strict.
  const roll=Math.floor(random()*FLOAT_STATES)/FLOAT_STATES;
  return m.canPickUpLoot=roll<chance;
}