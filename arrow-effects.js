// Isolated 26.4 candidate. Custom effects on ordinary arrows (not crafted tipped arrows).
// The player still uses the one existing Terrain.hurt damage pipeline.
const definitions = new Map([
  ["stray", Object.freeze({id:"minecraft:slowness",duration:600,amplifier:0})],
  ["bogged", Object.freeze({id:"minecraft:poison",duration:100,amplifier:0})],
  ["parched", Object.freeze({id:"minecraft:weakness",duration:600,amplifier:0})],
]);
const byId = new Map([...definitions.values()].map(spec=>[spec.id,spec]));
const valid = spec => !!spec && byId.has(spec.id) && spec.amplifier===0 &&
  Number.isSafeInteger(spec.duration) && spec.duration>0 && spec.duration<=byId.get(spec.id).duration;
const fullArrowEffect=spec=>valid(spec)&&spec.duration===byId.get(spec.id).duration;
const MAGIC = Object.freeze({bypassArmor:true,bypassShield:true});

export function mobArrowEffect(species) {
  const spec = definitions.get(species);
  return spec ? {...spec} : undefined;
}

// Arrow.doPostHurtEffects runs only after a genuinely accepted hit.
// Do not use a health delta: a future absorption shield may absorb all the damage.
export function applyMobArrowEffect(world, arrow, accepted) {
  const effect = arrow.effect;
  return accepted===true && fullArrowEffect(effect) &&
    world.addStatusEffect?.({...effect})===true;
}

// Arrow.tick discards potion contents on the 600th in-ground tick.
// This does not change flight, impact, pickup or the pre-existing despawn policy.
export function tickGroundedArrowEffect(arrow) {
  if (!fullArrowEffect(arrow.effect)) return;
  arrow.effectInGroundTicks=groundedAge(arrow)+1;
  if (arrow.effectInGroundTicks>=600) {
    delete arrow.effect;
    delete arrow.effectInGroundTicks;
  }
}

// Minimal player adapter for the three unamplified arrow effects.
// This is separate from Hunger's already-connected countdown, not another damage engine.
// A future generic effect manager can use the same addStatusEffect({id,duration,amplifier})
// boundary without changing arrow launch/impact.
function groundedAge(arrow){
  const n=arrow.effectInGroundTicks;
  return Number.isSafeInteger(n)&&n>=0 ? n : 0;
}

// Only the new effect metadata is checked; the old projectile geometry/save
// format remains unchanged. Legacy arrows must not acquire an effect on reload.
export function readMobArrows(saved) {
  return (Array.isArray(saved)?saved:[]).filter(old=>old&&typeof old==="object"&&!Array.isArray(old)).map(old=>{
    const {effect,effectInGroundTicks,...arrow}=old;
    const ticks=arrow.stuck===true?(effectInGroundTicks??0):0;
    if (fullArrowEffect(effect)&&Number.isSafeInteger(ticks)&&ticks>=0&&ticks<600) {
      arrow.effect={id:effect.id,duration:effect.duration,amplifier:0};
      if(ticks>0)arrow.effectInGroundTicks=ticks;
    }
    return arrow;
  });
}

function effectAt(world,id) {
  const effects=world.statusEffects;
  const e=effects&&typeof effects==="object"&&!Array.isArray(effects)&&Object.hasOwn(effects,id)?effects[id]:null;
  const potion=e?.potion===true&&byId.has(id)&&Number.isSafeInteger(e.duration)&&e.duration>0&&e.duration<=9600&&Number.isInteger(e.amplifier)&&e.amplifier>=0&&e.amplifier<=6;
  return (valid(e)||potion||(id==="minecraft:poison"&&Number.isInteger(e?.duration)&&e.duration>0&&e.duration<=1200&&[0,1].includes(e.amplifier)))&&e.id===id?e:null;
}

const ALL_EFFECTS=new Set([
  "minecraft:saturation","minecraft:wither","minecraft:blindness","minecraft:luck","minecraft:freezing","minecraft:wind_charged","minecraft:weaving","minecraft:infested","minecraft:oozing",
  "minecraft:bad_omen","minecraft:absorption","minecraft:nausea","minecraft:speed","minecraft:haste","minecraft:strength","minecraft:jump_boost",
  "minecraft:regeneration","minecraft:resistance","minecraft:fire_resistance",
  "minecraft:water_breathing","minecraft:night_vision","minecraft:invisibility","minecraft:slow_falling"
]);

export function readPlayerStatusEffects(saved) {
  const player={statusEffects:saved}, result={};
  for(const id of byId.keys()) {
    const e=effectAt(player,id);
    if(e)result[id]={id,duration:e.duration,amplifier:e.amplifier,...(e.potion?{potion:true}:{})};
  }
  if(saved&&typeof saved==="object"&&!Array.isArray(saved)){
    for(const id of ALL_EFFECTS){
      const e=Object.hasOwn(saved,id)?saved[id]:null;
      if(e&&Number.isSafeInteger(e.duration)&&e.duration>0)
        result[id]={id,duration:e.duration,amplifier:Number.isSafeInteger(e.amplifier)&&e.amplifier>=0?e.amplifier:0};
      if(id==="minecraft:water_breathing"&&e?.turtleHelmet===true&&result[id]?.amplifier===0&&e.duration<=200)
        result[id].turtleHelmet=true;
      if(id==="minecraft:absorption"&&result[id])
        result[id].points=Math.min(4*(result[id].amplifier+1),Math.max(0,Number(e.points)||0));
    }
  }
  return result;
}

export function addPlayerStatusEffect(world, spec) {
  if (!valid(spec)) return false;
  const previous = effectAt(world,spec.id);
  if (previous && previous.duration>=spec.duration) return false;
  if (!world.statusEffects || Array.isArray(world.statusEffects) || typeof world.statusEffects!=="object")
    world.statusEffects={};
  world.statusEffects[spec.id]={id:spec.id,duration:spec.duration,amplifier:0};
  return true;
}

export function slownessGroundScale(world) {
  const effect=effectAt(world,"minecraft:slowness");
  const slow=effect?Math.max(0,1+Math.fround(-.15)*(1+effect.amplifier)):1;
  const spd=world.statusEffects?.["minecraft:speed"];
  return slow*(spd?.duration>0 ? 1 + 0.2*((spd.amplifier??0)+1) : 1);
}

// MobEffects.WEAKNESS modifies ATTACK_DAMAGE before Player.attack's cooldown
// multiplier; the ranged attribute clamps at 0. No effect on projectile damage.
export function weakMeleeBase(world, base) {
  const str=world.statusEffects?.["minecraft:strength"];
  const bonus=str?.duration>0 ? 3*((str.amplifier??0)+1) : 0;
  return Math.max(0,base+bonus-(effectAt(world,"minecraft:weakness")?4:0));
}

export function tickPlayerStatusEffects(world) {
  const effects = world.statusEffects;
  if (!effects || Array.isArray(effects) || typeof effects!=="object") return;
  for (const id of byId.keys()) {
    const e=effectAt(world,id);
    if (!e) continue;
    // Vanilla applies Poison before decrementing the remaining duration.
    // 1 HP itself is protected, but a fractional health value >1 takes a full point.
    if (id==="minecraft:poison" && e.duration%Math.max(1,25>>e.amplifier)===0 && world.health>1)
      world.hurt(1,MAGIC);
    if (--e.duration===0) delete effects[id];
  }
  for (const id of ALL_EFFECTS) {
    const e=Object.hasOwn(effects,id)?effects[id]:null;
    if(!e||!(e.duration>0))continue;
    if(id==="minecraft:wither"&&e.duration%Math.max(1,40>>e.amplifier)===0)world.hurt(1,MAGIC);
    if(id==="minecraft:saturation"&&!world.creative){
      world.food=Math.min(20,world.food+1+e.amplifier);
      world.saturation=Math.min(world.food,world.saturation+2*(1+e.amplifier));
    }
    if(id==="minecraft:regeneration"){
      const step=Math.max(1,50>>(e.amplifier??0));
      if(e.duration%step===0&&world.health>0&&world.health<20)world.health=Math.min(20,world.health+1);
    }
    if(--e.duration<=0)delete effects[id];
  }
}
