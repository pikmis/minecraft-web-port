import {giveResult} from "./item-results.js";
import {nameTag} from "./entity-name.js";
import {useMobLead} from "./lead.js";
import {potionEffects,potionId} from "./brewing.js";
const rad = Math.PI / 180;

export function enchLevel(comp, name) {
  return (comp?.enchantments?.[name] ?? 0) | 0;
}

export function equipEnchMax(equipment, name) {
  let best = 0;
  for (let i = 0; i < 4; i++) {
    const lv = enchLevel(equipment?.[i]?.components, name);
    if (lv > best) best = lv;
  }
  return best;
}

export function equipEnchSum(equipment, name) {
  let sum = 0;
  for (let i = 0; i < 4; i++) sum += enchLevel(equipment?.[i]?.components, name);
  return sum;
}

export function armorEnchantDefense(t, source, rawDamage) {
  if(!source||source.void||source.bypassEnchantments)return rawDamage;
  const level=name=>equipEnchSum(t.equipment,name);
  let points=level("protection");
  if(source==="fall"||source.fall)points+=3*level("feather_falling");
  if(source.fire)points+=2*level("fire_protection");
  if(source.explosion)points+=2*level("blast_protection");
  if(source.projectile)points+=2*level("projectile_protection");
  return rawDamage*(1-Math.min(20,points)/25);
}

export function applyThorns(t, attacker) {
  if (!attacker || !t.equipment) return;
  const lv = equipEnchMax(t.equipment, "thorns");
  if (lv <= 0 || Math.random() >= 0.15 * lv) return;
  const stats = t.data?.animalStats?.[attacker.species] ?? t.animals?.data?.mobs?.types?.[attacker.species];
  const cur = attacker.health ?? stats?.max_health ?? stats?.health ?? 20;
  const dmg = 1 + Math.floor(Math.random() * 4);
  attacker.health = Math.max(0, cur - dmg);
  attacker.hurtTicks = 10;
  if (stats) t.finishMobHit?.(attacker, stats);
}

export function respirationAirRoll(equipment) {
  const lv = equipEnchMax(equipment, "respiration");
  return lv > 0 && Math.random() < lv / (lv + 1);
}

export function hasAquaAffinity(equipment) {
  return equipEnchMax(equipment, "aqua_affinity") > 0;
}

export function depthStriderFactor(equipment) {
  return Math.min(3, equipEnchMax(equipment, "depth_strider")) / 3;
}

export function mendingRepair(t, xpAmount) {
  if (!(xpAmount > 0)) return 0;
  const candidates = [];
  for (let i = 0; i < 5; i++) {
    const eq = t.equipment?.[i];
    if (eq && eq.damage > 0 && enchLevel(eq.components, "mending") > 0) {
      candidates.push({ kind: "eq", slot: i, item: eq });
    }
  }
  const heldComp = t.components?.[t.slot];
  if (t.hotbar?.[t.slot] && (t.damage?.[t.slot] ?? 0) > 0 && enchLevel(heldComp, "mending") > 0) {
    candidates.push({ kind: "hotbar", slot: t.slot });
  }
  if (!candidates.length) return xpAmount;
  const pick = candidates[Math.floor(Math.random() * candidates.length)];
  const maxFix = xpAmount * 2;
  let fixed = 0;
  if (pick.kind === "eq") {
    fixed = Math.min(pick.item.damage, maxFix);
    pick.item.damage -= fixed;
  } else {
    fixed = Math.min(t.damage[pick.slot], maxFix);
    t.damage[pick.slot] -= fixed;
  }
  return fixed>0?mendingRepair(t,xpAmount-Math.floor(fixed/2)):0;
}

export function targetBonus(data,species,enchants){
  let bonus=0;
  if(enchants)for(const [name,def] of Object.entries(data.damageTags??{})){
    if(enchants[name]&&def.targets.includes(species))bonus+=def.amount*enchants[name];
  }
  return bonus;
}

export function meleeEnchantApply(t, m, stats, dmg, fullHit) {
  const comp = t.components?.[t.slot];
  const bane=enchLevel(comp,"bane_of_arthropods");
  if(bane&&t.data.damageTags?.bane_of_arthropods.targets.includes(m.species)){
    m.statusEffects??={};
    const duration=Math.round(30+Math.random()*10*(bane-1));
    const old=m.statusEffects["minecraft:slowness"];
    if(!old||old.amplifier<3||old.amplifier===3&&old.duration<duration)
      m.statusEffects["minecraft:slowness"]={duration,amplifier:3};
  }
  const kb = enchLevel(comp, "knockback") + (t.sprinting ? 1 : 0);
  if (kb > 0) {
    const res = stats.knockback_resistance ?? 0;
    const dx = m.x - t.x, dz = m.z - t.z, len = Math.hypot(dx, dz) || 1;
    const scale = 0.4 * kb * (1 - res);
    m.pushX = (m.pushX ?? 0) + (dx / len) * scale;
    m.pushZ = (m.pushZ ?? 0) + (dz / len) * scale;
    m.lift = Math.max(m.lift ?? 0, 0.1 * (1 - res));
  }
  const fa = enchLevel(comp, "fire_aspect");
  if (fa > 0) m.fireTicks = Math.max(m.fireTicks ?? 0, fa * 80);
  const sw = enchLevel(comp, "sweeping_edge");
  const held = t.hotbar?.[t.slot];
  if (fullHit && (sw > 0 || held?.endsWith("_sword"))) {
    const sweepDmg = 1 + dmg * (sw > 0 ? sw / (sw + 1) : 0);
    for (const other of t.animals.all.values()) {
      if (other === m || other.tamed) continue;
      if (Math.hypot(other.x - m.x, other.z - m.z) <= 1.5 && Math.abs(other.y - m.y) <= 1.2) {
        const oStats = t.data?.animalStats?.[other.species] ?? t.animals.data.mobs.types[other.species];
        if (!oStats) continue;
        other.health = Math.max(0, (other.health ?? oStats.max_health ?? oStats.health) - sweepDmg);
        other.hurtTicks = 10;
        t.finishMobHit?.(other, oStats);
      }
    }
  }
}

export function lootingBonus(t) {
  return enchLevel(t.components?.[t.slot], "looting");
}

const COOKED_DROPS = {
  "minecraft:beef": "minecraft:cooked_beef",
  "minecraft:porkchop": "minecraft:cooked_porkchop",
  "minecraft:mutton": "minecraft:cooked_mutton",
  "minecraft:chicken": "minecraft:cooked_chicken",
  "minecraft:rabbit": "minecraft:cooked_rabbit",
  "minecraft:cod": "minecraft:cooked_cod",
  "minecraft:salmon": "minecraft:cooked_salmon",
};

export function cookDropIfBurning(m, item) {
  return (m?.fireTicks ?? 0) > 0 ? (COOKED_DROPS[item] ?? item) : item;
}

const SILK_BLOCKS = new Set([
  "minecraft:stone", "minecraft:deepslate", "minecraft:grass_block", "minecraft:mycelium",
  "minecraft:podzol", "minecraft:ice", "minecraft:packed_ice", "minecraft:blue_ice",
  "minecraft:glass", "minecraft:tinted_glass", "minecraft:bookshelf", "minecraft:chiseled_bookshelf",
  "minecraft:glowstone", "minecraft:sea_lantern", "minecraft:ender_chest", "minecraft:clay",
  "minecraft:amethyst_cluster", "minecraft:melon", "minecraft:campfire", "minecraft:soul_campfire",
]);

export function dropModifiers(t, id, loot, count, valid) {
  const comp = t.components?.[t.slot];
  const silk = enchLevel(comp, "silk_touch") > 0;
  if (silk && valid && (SILK_BLOCKS.has(id) || id.endsWith("_ore") || id.endsWith("_leaves") || id.endsWith("_stained_glass") || id.endsWith("_coral_block"))) {
    return { drop: id, count: 1, silk: true };
  }
  const fort = enchLevel(comp, "fortune");
  if (fort > 0 && loot && loot !== id) {
    if (id.endsWith("_ore") || id === "minecraft:amethyst_cluster") {
      const bonus = Math.max(1, Math.floor(Math.random() * (fort + 2)));
      return { drop: loot, count: count * bonus, silk: false };
    }
    return { drop: loot, count: count + Math.floor(Math.random() * (fort + 1)), silk: false };
  }
  return { drop: loot, count, silk: false };
}

export function bowEnchantParams(comp) {
  return {
    power: enchLevel(comp, "power"),
    punch: enchLevel(comp, "punch"),
    flame: enchLevel(comp, "flame"),
    infinity: enchLevel(comp, "infinity"),
  };
}

export function findArrowAmmo(t,crossbow=false) {
  const arrow=id=>["minecraft:tipped_arrow","minecraft:spectral_arrow","minecraft:arrow"].includes(id);
  const held=id=>arrow(id)||(crossbow&&id==="minecraft:firework_rocket");
  const off=t.equipment?.[4];
  if(held(off?.id))return {kind:off.id,offhand:true,comp:off.components};
  if(held(t.hotbar[t.slot]))return {kind:t.hotbar[t.slot],slot:t.slot,comp:t.components[t.slot]};
  for(let i=0;i<9;i++)if(arrow(t.hotbar[i]))return {kind:t.hotbar[i],slot:i,comp:t.components?.[i]};
  const i=t.storage?.findIndex(s=>arrow(s?.id))??-1;
  if(i>=0)return {kind:t.storage[i].id,storage:true,slot:i,comp:t.storage[i].components};
  return t.creative?{kind:"minecraft:arrow"}:null;
}

export function consumeArrowAmmo(t, ammo) {
  if (!ammo || t.creative) return;
  if(ammo.storage){
    if(--t.storage[ammo.slot].n<=0)t.storage[ammo.slot]=null;
  }else if (ammo.offhand) {
    if (--t.equipment[4].n <= 0) t.equipment[4] = null;
  } else if (--t.counts[ammo.slot] <= 0) {
    t.hotbar[ammo.slot] = null;
    t.components[ammo.slot] = null;
  }
}

const POTION_EFFECTS = {
  "minecraft:healing": { id: "minecraft:instant_health", instantHeal: 4 },
  "minecraft:strong_healing": { id: "minecraft:instant_health", instantHeal: 8 },
  "minecraft:harming": { id: "minecraft:instant_damage", instantDmg: 6 },
  "minecraft:strong_harming": { id: "minecraft:instant_damage", instantDmg: 12 },
  "minecraft:poison": { id: "minecraft:poison", duration: 900, amplifier: 0 },
  "minecraft:regeneration": { id: "minecraft:regeneration", duration: 900, amplifier: 0 },
  "minecraft:swiftness": { id: "minecraft:speed", duration: 3600, amplifier: 0 },
  "minecraft:slowness": { id: "minecraft:slowness", duration: 1800, amplifier: 0 },
  "minecraft:strength": { id: "minecraft:strength", duration: 3600, amplifier: 0 },
  "minecraft:weakness": { id: "minecraft:weakness", duration: 1800, amplifier: 0 },
  "minecraft:fire_resistance": { id: "minecraft:fire_resistance", duration: 3600, amplifier: 0 },
  "minecraft:water_breathing": { id: "minecraft:water_breathing", duration: 3600, amplifier: 0 },
  "minecraft:night_vision": { id: "minecraft:night_vision", duration: 3600, amplifier: 0 },
  "minecraft:leaping": { id: "minecraft:jump_boost", duration: 3600, amplifier: 0 },
  "minecraft:slow_falling": { id: "minecraft:slow_falling", duration: 1800, amplifier: 0 },
};

export function potionSpecFromComp(comp,data) {
  const key=potionId(comp);
  const rawScale=comp?.potion_duration_scale??comp?.["minecraft:potion_duration_scale"];
  const durationScale=Number.isFinite(rawScale)?Math.max(0,rawScale):undefined;
  if(!data?.potions)return {key,...POTION_EFFECTS[key],durationScale};
  const [first,...extra]=potionEffects(data,comp);
  return {key,...first,extra,durationScale};
}

function potionTarget(world,m,spec,scale,cloud){
  const player=m===world,tags=world.data?.effectTags;
  const stats=player?null:world.animals.data.mobs.types[m.species];
  if(!player&&!stats)return;
  const max=player?20:(stats.max_health??stats.health);
  for(const effect of [spec,...(spec.extra??[])]){
    if(effect.instantHeal||effect.instantDmg){
      const inverted=!player&&tags?.inverted_healing_and_harm.includes(m.species);
      const healing=!!effect.instantHeal!==!!inverted;
      const level=effect.instantHeal?effect.instantHeal/4:effect.instantDmg/6;
      const amount=Math.round(level*(healing?4:6)*(cloud ? .5 : scale));
      if(healing)m.health=Math.min(max,(m.health??max)+amount);
      else if(player)m.hurt(amount,{bypassArmor:true,bypassShield:true});
      else if(amount>0){
        m.health=Math.max(0,(m.health??max)-amount);
        m.hurtTicks=10;m.lastHurt=amount;
        world.finishMobHit?.(m,stats);
      }
    }else if(effect.duration){
      const id=effect.id,amplifier=effect.amplifier??0;
      if(!player&&tags?.["immune_to_"+id.slice(10)]?.includes(m.species))continue;
      const scaled=effect.duration*(spec.durationScale??(cloud?.25:1));
      const duration=cloud?Math.floor(scaled):Math.round(scaled*scale);
      if(cloud?duration<=0:duration<=20)continue;
      m.statusEffects??={};
      const prev=m.statusEffects[id];
      if(!prev||prev.amplifier<amplifier||prev.amplifier===amplifier&&prev.duration<duration)
        m.statusEffects[id]={potion:true,id,duration,amplifier};
    }
  }
}

function* potionTargets(world){
  yield world;
  yield* world.animals?.all?.values?.()??[];
}
export function applyPotionImpact(world,x,y,z,spec,lingering=false,age=0){
  if(lingering){
    if(![spec,...(spec.extra??[])].some(e=>e.id||e.instantHeal||e.instantDmg))return;
    world.animals.clouds??=[];
    world.animals.clouds.push({x,y,z,radius:3,ticks:610,spec});
    return;
  }
  const margin=Math.max(0,Math.min(.3,(age-2)/20));
  for(const m of potionTargets(world)){
    const width=m===world ? .6 : m.w,height=m===world?world.bodyHeight:m.h;
    const dy=Math.max(0,y-m.y-(height??1.8),m.y-y-.25);
    if(dy>=2)continue;
    const d=(width??.6)/2+.125+margin;
    const distance=Math.hypot(Math.max(0,Math.abs(m.x-x)-d),Math.max(0,dy-margin),Math.max(0,Math.abs(m.z-z)-d));
    if(distance<4)potionTarget(world,m,spec,1-distance/4,false);
  }
}

// Called after the cloud lifetime counter has advanced by one tick.
export function tickPotionCloud(world,c){
  if(c.ticks>600)return true;
  c.radius-=3/600;
  if(c.radius<.5)return false;
  if(c.ticks%5!==0)return true;
  if(!c.spec?.duration&&!c.spec?.instantHeal&&!c.spec?.instantDmg&&!c.spec?.extra?.length)return false;
  c.victims??={};
  for(const m of potionTargets(world)){
    const key=m===world?"player":"mob:"+m.spawnId;
    if(c.ticks>c.victims[key])continue;
    const h=m===world?world.bodyHeight:m.h;
    if(m.y>=c.y+.5||m.y+(h??1.8)<=c.y||Math.hypot(m.x-c.x,m.z-c.z)>c.radius)continue;
    c.victims[key]=c.ticks-20;
    potionTarget(world,m,c.spec,1,true);
    c.radius-=.5;
    if(c.radius<.5)return false;
  }
  return true;
}
export function tickMobPotion(world,m,type){
  if(!m.statusEffects)return;
  const max=type.max_health??type.health;
  for(const [id,e] of Object.entries(m.statusEffects)){
    const regen=id==="minecraft:regeneration",poison=id==="minecraft:poison";
    if(regen||poison||id==="minecraft:wither"){
      const interval=Math.max(1,(regen?50:poison?25:40)>>(e.amplifier??0));
      if(e.duration%interval===0){
        const hp=m.health??max;
        if(regen)m.health=Math.min(max,hp+1);
        else if((!poison||hp>1)&&!m.hurtTicks){
          m.health=Math.max(0,hp-1);m.lastHurt=1;m.hurtTicks=10;
          world.finishMobHit?.(m,type);
        }
      }
    }
    if(--e.duration<=0)delete m.statusEffects[id];
  }
}

const eggVariants={"minecraft:blue_egg":"cold","minecraft:brown_egg":"warm","minecraft:egg":"temperate"};
const thrownPotions=new Set(["minecraft:splash_potion","minecraft:lingering_potion"]);
const arrowIds=new Set(["minecraft:arrow","minecraft:tipped_arrow","minecraft:spectral_arrow"]);
function setThrownPotion(a,id,components,data){
  a.potion=true;a.lingering=id==="minecraft:lingering_potion";
  a.spec=potionSpecFromComp(components,data);
}
export function dispenseProjectile(t,s,cell,direction,random=Math.random){
  const id=s.id,potion=thrownPotions.has(id),xp=id==="minecraft:experience_bottle",arrow=arrowIds.has(id);
  const frost=id==="minecraft:ice_ball",egg=eggVariants[id],snow=id==="minecraft:snowball";
  if(!potion&&!xp&&!arrow&&!frost&&!egg&&!snow)return false;
  const config=t.data.dispenseProjectile[potion||xp?"thrown_potion":"default_projectile"];
  const [x,y,z]=cell.map((v,i)=>v+.5+config.offset[i]+direction[i]*config.scale);
  const [vx,vy,vz]=direction.map(k=>(k+.0172275*config.uncertainty*(random()-random()))*config.power);
  const a={x,y,z,ox:x,oy:y,oz:z,vx,vy,vz,age:0,shooter:"dispenser",damage:arrow?2:0};
  if(arrow){
    a.pickup={id,n:1,damage:s.damage??0,components:structuredClone(s.components??null)};
    if(id==="minecraft:spectral_arrow")a.spectral=true;
    if(id==="minecraft:tipped_arrow")a.arrowEffect=potionSpecFromComp(s.components,t.data);
  }else{
    a.itemSprite=id;
    if(potion)setThrownPotion(a,id,s.components,t.data);
    else if(xp)a.experienceBottle=true;
    else if(frost)a.iceBall=true;
    else if(snow)a.snowball=true;
    else{a.egg=true;a.variant=egg;}
  }
  t.animals.arrows.push(a);
  return true;
}
export function useThrowable(t, id, left) {
  const wind=id==="minecraft:wind_charge";
  if(wind&&t.windUntil>t.time)return false;
  const xp=id==="minecraft:experience_bottle",ice=id==="minecraft:ice_ball";
  const eggVariant=eggVariants[id], potion=thrownPotions.has(id);
  if (!wind&&!xp&&!ice&&!eggVariant&&id!=="minecraft:snowball"&&!potion)return false;
  const rYaw = t.yaw * rad, rPitch = t.pitch * rad;
  const spd = id.endsWith("_potion") ? 0.5 : 1.5;
  const vx = -Math.sin(rYaw) * Math.cos(rPitch) * spd;
  const vy = -Math.sin(rPitch) * spd + (id.endsWith("_potion") ? 0.2 : 0.05);
  const vz = Math.cos(rYaw) * Math.cos(rPitch) * spd;
  const comp = left ? t.equipment?.[4]?.components : t.components?.[t.slot];
  const proj = {
    x: t.x, y: t.y + t.eyeHeight - 0.1, z: t.z,
    ox: t.x, oy: t.y + t.eyeHeight - 0.1, oz: t.z,
    vx, vy, vz, age: 0, shooter: "player", damage: 0,
  };
  proj.itemSprite=id;
  if(wind||xp||ice||eggVariant||potion){
    const y=-Math.sin(rPitch-((xp||potion)?20*rad:0)),c=Math.cos(rPitch);
    const scale=1/Math.hypot(c,y),speed=potion?.5:xp?.7:1.5;
    const spread=()=>.0172275*(Math.random()-Math.random());
    proj.vx=(-Math.sin(rYaw)*c*scale+spread())*speed+(t.dx||0);
    proj.vy=(y*scale+spread())*speed+(t.grounded?0:t.dy||0);
    proj.vz=(Math.cos(rYaw)*c*scale+spread())*speed+(t.dz||0);
    if(wind){
      proj.wind=true;proj.oy=proj.y=t.y+t.eyeHeight;
      t.windUntil=t.time+10;
    }else if(xp)proj.experienceBottle=true;
    else if(ice)proj.iceBall=true;
    else if(potion)setThrownPotion(proj,id,comp,t.data);
    else {proj.egg=true;proj.variant=eggVariant;}
    t.localSound?.(potion?(proj.lingering?"entity.lingering_potion.throw":"entity.splash_potion.throw"):
      wind?"entity.wind_charge.throw":xp?"entity.experience_bottle.throw":ice?"entity.ice_ball.throw":"entity.egg.throw",
      [t.x,t.y,t.z],.5,.4/(Math.random()*.4+.8));
  }
  else proj.snowball=true;
  if(id==="minecraft:snowball")t.localSound?.("entity.snowball.throw",[t.x,t.y,t.z],.5,.4/(Math.random()*.4+.8));
  t.animals.arrows.push(proj);
  if (!t.creative) {
    if (left) { if (--t.equipment[4].n <= 0) t.equipment[4] = null; }
    else if (--t.counts[t.slot] <= 0) { t.hotbar[t.slot] = null; t.components[t.slot] = null; }
  }
  t.swingStart = t.time;
  return true;
}

const RIDEABLE = new Set(["pig", "horse", "donkey", "mule", "strider", "camel"]);

export function interactMobItem(t, m, id, left) {
  if (!m) return false;
  const spend = () => {
    if (t.creative) return;
    if (left) { if (--t.equipment[4].n <= 0) t.equipment[4] = null; }
    else if (--t.counts[t.slot] <= 0) { t.hotbar[t.slot] = null; t.components[t.slot] = null; }
  };
  if(id==="minecraft:name_tag")return nameTag(t,m,left);
  if(id==="minecraft:lead")return useMobLead(t,m,left);
  const nautilus=m.species.endsWith("nautilus")&&m.owner==="player";
  const harness=m.species==="happy_ghast"&&m.bodyGear?.id.endsWith("_harness");
  if (id === "minecraft:saddle" && (RIDEABLE.has(m.species)||nautilus) && !m.saddled&&!m.baby) {
    m.saddled = true;
    spend();
    t.swingStart = t.time;
    return true;
  }
  if (!m.baby&&(harness||(RIDEABLE.has(m.species)||nautilus)&&(m.saddled || m.species === "horse" || m.species === "camel"))) {
    t.riding = { type: "mob", spawnId: m.spawnId, species: m.species, x: m.x, y: m.y, z: m.z };
    t.x = m.x; t.y = m.y + 0.6; t.z = m.z;
    t.swingStart = t.time;
    return true;
  }
  return false;
}

export function editBookItem(t, slot, pages, title = null, sign = false) {
  const id = t.hotbar?.[slot];
  if (id !== "minecraft:writable_book" && id !== "minecraft:written_book") return false;
  t.components[slot] ??= {};
  if (sign && id === "minecraft:writable_book") {
    t.hotbar[slot] = "minecraft:written_book";
    t.components[slot].written_book_content = { title: title || "Book", author: "Player", pages: [...pages] };
  } else if (id === "minecraft:writable_book") {
    t.components[slot].writable_book_content = { pages: [...pages] };
  }
  return true;
}

const bucketSpecies=new Set("axolotl cod pufferfish salmon tadpole tropical_fish sulfur_cube".split(" "));
const bucketFields=["health","age","baby","variant","size","pattern","color","patternColor","huntingCooldown","sulfurCubeContent"];
function replaceHand(t,left,id,components=null){
  if(left)t.equipment[4]={id,n:1,damage:0,components};
  else{
    t.hotbar[t.slot]=id;t.counts[t.slot]=1;
    t.damage[t.slot]=0;t.components[t.slot]=components;
  }
}
function bucketSound(t,species,action,xyz){
  const suffix=["sulfur_cube","axolotl","tadpole"].includes(species)?species:"fish";
  t.localSound("item.bucket."+action+"_"+suffix,xyz,1,1);
}
export function captureBucket(t,m,left){
  if(!bucketSpecies.has(m.species)||m.health<=0)return false;
  const off=t.equipment[4],id=left?off?.id:t.hotbar[t.slot];
  if(id!==(m.species==="sulfur_cube"?"minecraft:bucket":"minecraft:water_bucket"))return false;
  const components={bucket_entity_data:{}};
  for(const field of bucketFields)if(m[field]!=null)components.bucket_entity_data[field]=m[field];
  if(m.customName)components.custom_name=m.customName;
  const filled="minecraft:"+m.species+"_bucket";
  giveResult(t,left,filled,components,true);
  if(/^-?\d+,-?\d+:/.test(m.spawnId))t.animals.dead.add(m.spawnId);
  t.animals.all.delete(m.spawnId);
  t.animals.active=t.animals.active.filter(a=>a!==m);
  bucketSound(t,m.species,"fill",[m.x,m.y,m.z]);
  t.swingStart=t.time;
  return true;
}
export function releaseBucket(t,id,left,cell,solid){
  if(!id.endsWith("_bucket"))return false;
  const species=id.slice(10,-7);
  if(!bucketSpecies.has(species)||!t.data.mobs.types[species])return false;
  const [x,y,z]=cell;
  if(y<t.source.minY||y>=t.maxY||solid(t.block(x,y,z)))return false;
  const c=left?t.equipment[4].components:t.components[t.slot];
  if(species!=="sulfur_cube"&&!t.nether)t.setBlock(x,y,z,"minecraft:water",true);
  const mob=t.animals.spawn(species,x+.5,y,z+.5,Math.random()*2*Math.PI,"bucket");
  mob.fromBucket=true;
  for(const field of bucketFields)if(c?.bucket_entity_data?.[field]!=null)mob[field]=c.bucket_entity_data[field];
  if(c?.custom_name)mob.customName=c.custom_name;
  if(!t.creative)replaceHand(t,left,"minecraft:bucket");
  bucketSound(t,species,"empty",cell);
  t.swingStart=t.time;
  return true;
}

const steeringItems={pig:"minecraft:carrot_on_a_stick",strider:"minecraft:warped_fungus_on_a_stick"};
export function boostMount(t,id,left){
  const m=t.riding?.type==="mob"&&t.animals.all.get(t.riding.spawnId);
  if(!m||steeringItems[m.species]!==id||m.boostTime>0)return false;
  m.boostTime=m.boostTotal=140+Math.floor(Math.random()*561);
  const off=t.equipment[4],comp=left?off.components:t.components[t.slot];
  if(!t.creative&&!comp?.unbreakable){
    let damage=(left?off.damage:t.damage[t.slot])||0;
    for(let i=0;i<(m.species==="pig"?7:1);i++)
      if(Math.random()*(1+enchLevel(comp,"unbreaking"))<1)damage++;
    if(damage>=(m.species==="pig"?25:100))replaceHand(t,left,"minecraft:fishing_rod",comp);
    else if(left)off.damage=damage;
    else t.damage[t.slot]=damage;
  }
  t.swingStart=t.time;
  return true;
}
export function steeringFactor(t,m){
  const id=steeringItems[m.species];
  if(!id)return 1;
  if(t.hotbar[t.slot]!==id&&t.equipment[4]?.id!==id)return 0;
  if(!(m.boostTime>0))return 1;
  return 1+1.15*Math.sin(Math.PI*(1- --m.boostTime/m.boostTotal));
}

const bodyDefense={leather:[3,0],copper:[4,0],iron:[5,0],golden:[7,0],diamond:[11,2],netherite:[19,3]};
export function armoredMobDamage(m,raw,base=0,breach=0){
  if(raw<=0)return 0;
  const gear=m.bodyGear;
  if(gear?.id==="minecraft:wolf_armor"){
    if(!gear.components?.unbreakable){
      gear.damage=(gear.damage||0)+Math.ceil(raw);
      if(gear.damage>=64)delete m.bodyGear;
    }
    return 0;
  }
  const [extra,toughness]=bodyDefense[gear?.id?.slice(10).split("_")[0]]??[0,0];
  const armor=base+extra;
  return raw*(1-Math.max(0,Math.min(20,Math.max(armor*.2,armor-raw/(2+toughness/4)))/25-.15*breach));
}
export function dropMobGear(t,m){
  if(!m.bodyGear)return;
  t.drops.push({...m.bodyGear,x:m.x,y:m.y+.25,z:m.z,dx:0,dy:.2,dz:0,age:0,bob:0});
  delete m.bodyGear;
}
export function equipMob(t,m,left,random=Math.random){
  const off=t.equipment[4],id=left?off?.id:t.hotbar[t.slot];
  if(!id||m.baby||m.health<=0)return false;
  const wolf=m.species==="wolf"&&m.owner==="player";
  const nautilus=["nautilus","zombie_nautilus"].includes(m.species);
  const ghast=m.species==="happy_ghast";
  const consume=()=>{
    if(t.creative)return;
    if(left){if(--off.n===0)t.equipment[4]=null;}
    else if(--t.counts[t.slot]===0){
      t.hotbar[t.slot]=null;t.components[t.slot]=null;t.damage[t.slot]=0;
    }
  };
  if(nautilus&&!m.owner&&(id==="minecraft:pufferfish"||id==="minecraft:pufferfish_bucket")){
    if(id.endsWith("_bucket")&&!t.creative)replaceHand(t,left,"minecraft:water_bucket");
    else consume();
    if(random()<1/3)m.owner="player";
  }else if(m.bodyGear){
    if(wolf&&m.sitting&&id==="minecraft:armadillo_scute"&&m.bodyGear.damage>0){
      m.bodyGear.damage=Math.max(0,m.bodyGear.damage-8);
      consume();
    }else if((wolf||ghast)&&id==="minecraft:shears"&&(!m.bodyGear.components?.enchantments?.binding_curse||t.creative)){
      dropMobGear(t,m);
      if(!t.creative){
        const damage=(left?off.damage:t.damage[t.slot])||0;
        if(damage+1>=238)consume();
        else if(left)off.damage=damage+1;
        else t.damage[t.slot]=damage+1;
      }
    }else return false;
  }else{
    const horse=["horse","zombie_horse"].includes(m.species);
    if(!(horse&&id.endsWith("_horse_armor")||nautilus&&m.owner&&id.endsWith("_nautilus_armor")||
         wolf&&id==="minecraft:wolf_armor"||ghast&&id.endsWith("_harness")))return false;
    m.bodyGear={id,n:1,damage:(left?off.damage:t.damage[t.slot])||0,components:structuredClone(left?off.components:t.components[t.slot])};
    consume();
  }
  t.swingStart=t.time;
  return true;
}

// Item.Properties.spear, PiercingWeapon and KineticWeapon. Distances are
// measured on the look ray, with a separate hit interval for every target.
export function spearTargets(t){
  const yaw=t.yaw*rad,pitch=t.pitch*rad;
  const dir=[-Math.sin(yaw)*Math.cos(pitch),-Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)];
  const reach=t.creative?6.5:4.5;
  const stop=t.pick(false,reach)?.distance??reach;
  const hits=[];
  for(const m of t.animals.active){
    if(m.spawnId===t.riding?.spawnId||m.health<=0)continue;
    const origin=[m.x-t.x,m.y-t.y-t.eyeHeight+m.h/2,m.z-t.z];
    let near=2,far=stop;
    for(let i=0;i<3;i++){
      const extent=(i===1?m.h:m.w)/2+.125,d=dir[i];
      if(Math.abs(d)<1e-10){
        if(Math.abs(origin[i])>extent){far=-1;break;}
      }else{
        const a=(origin[i]-extent)/d,b=(origin[i]+extent)/d;
        near=Math.max(near,Math.min(a,b));far=Math.min(far,Math.max(a,b));
      }
    }
    if(near<=far)hits.push({m,near});
  }
  return {dir,hits:hits.sort((a,b)=>a.near-b.near)};
}
export function useSpear(t,p=null){
  const left=!!p?.left,id=left?t.equipment[4]?.id:t.hotbar[t.slot];
  const spec=t.data.spears?.[id];
  if(!spec||t.health<=0)return false;
  const [mult,delay,dismountTime,dismountSpeed,pushTime,pushSpeed,damageTime,damageSpeed]=spec;
  const elapsed=p?p.ticks-delay:0;
  if(p&&elapsed<0)return false;
  if(!p){
    if(t.pull||t.eating||t.attackScale(t.attackTicks+.5)<1)return false;
    t.attackTicks=0;t.swingStart=t.time;t.mining=null;
  }
  const sound=id==="minecraft:wooden_spear"?"item.spear_wood.":"item.spear.";
  if(!p)t.localSound(sound+"attack",[t.x,t.y,t.z],1,1);
  const {dir,hits}=spearTargets(t);
  const project=(x,y,z)=>20*(dir[0]*x+dir[1]*y+dir[2]*z);
  const speed=p?project(t.x-t.old[0],t.y-t.old[1],t.z-t.old[2]):0;
  const stack=left?t.equipment[4]:null,c=left?stack.components:t.components[t.slot];
  let affected=false;
  for(const {m} of hits){
    if(p&&p.recent?.[m.spawnId]>t.time)continue;
    const relative=Math.max(0,speed-project(m.x-(m.ox??m.x),m.y-(m.oy??m.y),m.z-(m.oz??m.z)));
    const damage=!p||elapsed<=damageTime&&relative>=damageSpeed&&speed>=0;
    const push=!p||elapsed<=pushTime&&speed>=pushSpeed;
    const eject=p&&elapsed<=dismountTime&&speed>=dismountSpeed;
    if(!damage&&!push&&!eject)continue;
    if(p)(p.recent??={})[m.spawnId]=t.time+10;
    const stats=t.data.mobs.types[m.species];
    if(push){
      const k=.4*(1-(stats.knockback_resistance??0));
      m.pushX=-Math.sin(t.yaw*rad)*k;m.pushZ=Math.cos(t.yaw*rad)*k;m.lift=k;
    }
    if(eject)delete m.riding;
    affected=true;
    if(!damage)continue;
    const sharp=enchLevel(c,"sharpness");
    const amount=(p?1+Math.floor(relative*mult):t.data.melee[id][0])+(sharp?.5*sharp+.5:0);
    const raw=amount-(m.hurtTicks>0?m.lastHurt??0:0);
    if(raw<=0)continue;
    m.lastHurt=amount;m.hurtTicks=10;
    m.health=Math.max(0,(m.health??stats.max_health)-armoredMobDamage(m,raw,stats.armor??0));
    if(m.health>0&&!t.creative)t.animals.alertToPlayer(m);
    t.finishMobHit(m,stats);
    if(!t.creative&&!c?.unbreakable&&Math.random()*(1+enchLevel(c,"unbreaking"))<1){
      const wear=((left?stack.damage:t.damage[t.slot])||0)+1;
      if(wear>=t.data.stats[id][1]){
        if(left)t.equipment[4]=null;
        else{t.hotbar[t.slot]=null;t.counts[t.slot]=0;t.damage[t.slot]=0;t.components[t.slot]=null;}
        if(p)t.stopUse();
        break;
      }
      if(left)stack.damage=wear;else t.damage[t.slot]=wear;
    }
  }
  if(affected)t.localSound(sound+"hit",[t.x,t.y,t.z],1,1);
  return true;
}
