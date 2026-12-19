import {drawCampfireFood} from "./campfire-display-worker.js";
import {PROJECTILE_SHIELD_BLOCK,isReboundingShieldArrow,reverseShieldArrow} from "./player-shield-pierce-worker.js";
import {pushPlayerFromBlast} from "./player-shield-blast-worker.js";
import {shieldArrowHitSource} from "./player-shield-angle-worker.js";
import {liveDragonBodyYaw} from "./dragon-respawn-worker-bodyyaw.js";
import {liveDragonBodyBob} from "./dragon-respawn-worker-bodybob.js";
import {liveDragonRootPitch,putLiveDragonPitchedVertex} from "./dragon-respawn-worker-rootpose.js";
import {liveDragonNeckPose,liveDragonNeckAffine} from "./dragon-respawn-worker-neckpose.js";
import {tickLiveDragonTailHistory,liveDragonTailPose,liveDragonTailAffine} from "./dragon-respawn-worker-tailpose.js";
import {liveDragonJawAffine} from "./dragon-respawn-worker-headpose.js";
import {tickLiveDragonWingPose,liveDragonWingPose,liveDragonWingAffine} from "./dragon-respawn-worker-livepose.js";
import {dragonDissolveThreshold,DRAGON_DISSOLVE_SKINS,DRAGON_DISSOLVE_LAYER,resetDragonDissolveEyes,queueDragonDissolveEyes} from "./dragon-respawn-worker-dissolve.js";
import {rememberDragonRayPose} from "./dragon-respawn-worker-rays.js";
import {tickDragonDefeatWithParticles} from "./dragon-respawn-worker-particles.js";
import {dragonKilled} from "./end-fight.js";
import {initMobEquipment,legacyMobBow,drawMobEquipment} from "./mob-equipment-worker.js";
import {drawYoungHumanoid} from "./mob-equipment-young-worker.js";
import {initMobSpawnAge,mobAgeStats,hasMobGrowthCountdown} from "./mob-age-worker.js";
import {spawnNightZombiePack} from "./mob-age-natural-pack-worker.js";
import {spawnDayCaveMonster} from "./mob-light-worker.js";
import {zombieEggUsesFarDespawn} from "./mob-despawn-worker.js";
import {tickZombieGroundLoot} from "./mob-pickup-worker.js";
import {initZombiePickupAbility} from "./mob-pickup-spawn-worker.js";
import {markPickedUpZombieSword,dropPickedUpZombieSword} from "./mob-pickup-drop-worker.js";
import {tickZombieGroundSwordSwap} from "./mob-pickup-swap-worker.js";
import {drawHook} from "./fishing.js";
import {drawVehicles} from "./vehicles.js";
import {drawPlaced} from "./placed-entities.js";
import {breakCrystal,drawCrystals} from "./crystals.js";
// Mesh positions, joints and texture coordinates are baked by the 26.4 client.
import { play } from "./audio.js";
import {tickZombieVillagerContact} from "./mob-infection-worker.js";
import {isCuringZombieVillager,restoreZombieVillagerCure,tickZombieVillagerCure,zombieVillagerCureYaw,zombieVillagerPotionAttack} from "./mob-conversion-worker.js";
import { sheepWoolTint } from "./sheep-dye.js";
import {nameText,upsideDown} from "./entity-name.js";
import {tether,tickLead,drawLeads,releaseLead} from "./lead.js";
import {queueMobPortal} from "./portals.js";
import { mobArrowEffect, tickGroundedArrowEffect, applyMobArrowEffect, readMobArrows } from "./arrow-effects.js";
import { tickMobPotion, tickPotionCloud, targetBonus, applyPotionImpact, armoredMobDamage } from "./enchant-combat.js";
import { applyHuskHunger } from "./husk.js";
import { tickBow, moveArcher } from "./skeleton-bow.js";
import {
  clipGroundY, groundObstructed, groundSight, moveGround, stepGroundPath, stopGroundPath,
} from "./ground-nav.js";
import { isSunWalker, stepSunShelter, stepSkeletonRoute } from "./skeleton-sun.js";
// 26.4 Mob.getAttackBoundingBox expands only horizontally for an unarmed mob.
const defaultReach=Math.sqrt(2.04)-.6;
const arrowCampfire="minecraft:campfire",stockBorder=29999984;
// Narrow collider refinement for the ordinary campfire only. Do not treat the
// unoccupied voxel above its 7/16 top as a hit. Return exact substep entry.
function clipFlameCampfire(world,a,x,y,z,target,X,Y,Z){
  const from=[a.x,a.y,a.z],to=[x,y,z],g=from.map(Math.floor);
  let nearest=1,cell=null;
  for(let i=Math.min(g[0],X);i<=Math.max(g[0],X);i++)
    for(let j=Math.min(g[1],Y);j<=Math.max(g[1],Y);j++)
      for(let k=Math.min(g[2],Z);k<=Math.max(g[2],Z);k++){
        if((i===X&&j===Y&&k===Z?target:world.block(i,j,k))!==arrowCampfire)continue;
        const p=[i,j,k];
        let enter=0,exit=nearest;
        for(let axis=0;axis<3&&enter<=exit;axis++){
          const low=p[axis],high=low+(axis===1?7/16:1),d=to[axis]-from[axis];
          if(d===0){
            if(from[axis]<low||from[axis]>=high)exit=-1;
          }else{
            const f=(low-from[axis])/d,t=(high-from[axis])/d;
            enter=Math.max(enter,Math.min(f,t));exit=Math.min(exit,Math.max(f,t));
          }
        }
        if(exit>0&&enter<exit&&enter<nearest){nearest=enter;cell=p;}
      }
  return cell&&{cell,point:from.map((v,i)=>v+(to[i]-v)*nearest)};
}
function wetCampfireShot(world,x,y,z,rain){
  if(world.inWater(y,x,z))return true;
  if(!rain||world.nether||world.end||!(world.weather?.level>.2))return false;
  const col=world.precipitationColumn(Math.floor(x),Math.floor(z));
  return !!col?.speed&&Math.floor(y+.5)>=col.y; // AbstractArrow height .5
}
function lightCampfireFromArrow(world,a,cell){
  const [x,y,z]=cell;
  // Only the local player's actual Flame shot reaches this block action.
  // Local worlds have stock bounds and no dedicated spawn protection.
  if(a.campfireFlameDoused||x< -stockBorder||x>=stockBorder||z< -stockBorder||z>=stockBorder||
    world.isWaterlogged(x,y,z))return;
  const state=world.blockStateEdits.get(cell.join())??world.noise?.nativeState(x,y,z);
  if(state?.id!==arrowCampfire||!/(?:^|,)lit=false(?:,|$)/.test(state.properties)||
    /(?:^|,)waterlogged=true(?:,|$)/.test(state.properties))return;
  world.setBlock(x,y,z,arrowCampfire,true,undefined,undefined,{...state,properties:state.properties.replace(/(^|,)lit=false(?=,|$)/,"$1lit=true")});
  world.patchBlock(x,y,z);
}
const selectorPhase=new WeakMap();
// These inherit Zombie.addBehaviourGoals and its ground navigation.
// Drowned, Frostbite and ZombifiedPiglin select different goals.
const zombieWalkers=new Set(["zombie","husk","zombie_villager"]);

// NearestAttackableTargetGoal and TargetGoal in the existing single-player
// world. Mob.serverAiStep runs the complete selector once every other tick;
// sight is still checked every tick before a melee strike.
function trackPlayer(m,world,type,range,eligible,visible) {
  if(!eligible||range>type.follow_range){delete m.playerTarget;return false;}
  const select=selectorPhase.get(m)!==false;
  selectorPhase.set(m,!select);
  if(select) {
    if(m.playerTarget){
      const lock=m.playerTarget;
      if(visible)lock.unseen=0;
      else if((lock.unseen+=2)>lock.memory)delete m.playerTarget;
    }else if(Math.floor(Math.random()*5)===0) {
      // NearestAttackableTargetGoal has a 10-tick interval, reduced to five
      // selector cycles. LivingEntity.getVisibilityPercent applies only at
      // acquisition; TargetGoal.canContinueToUse uses the full follow range.
      const head=world.equipment?.[0]?.id;
      const helmet=(m.species==="zombie"&&head==="minecraft:zombie_head")||
        (m.species==="skeleton"&&head==="minecraft:skeleton_skull");
      const visibility=(world.crouched ? .8 : 1)*(helmet ? .5 : 1);
      if(visible&&range<=Math.max(2,type.follow_range*visibility))
        m.playerTarget={memory:60,unseen:0};
    }
  }
  return !!m.playerTarget;
}
function inMeleeRange(m,world){
  const reach=defaultReach+m.w/2+.3;
  return Math.abs(m.x-world.x)<reach&&Math.abs(m.z-world.z)<reach&&
    m.y<world.y+world.bodyHeight&&world.y<m.y+m.h;
}
// burn_in_daylight.json excluding the fire-immune wither skeleton.
const sunSensitive=new Set("skeleton stray bogged zombie zombie_horse zombie_villager drowned zombie_nautilus frostbite phantom".split(" "));
const rad = Math.PI / 180;
const approach = (value, target, step) =>
  value +
  Math.min(
    step,
    Math.max(
      -step,
      Math.atan2(Math.sin(target - value), Math.cos(target - value)),
    ),
  );
const flying=new Set("allay bat bee blaze breeze ender_dragon ghast happy_ghast parrot phantom vex wither".split(" "));
const swimmers=new Set("axolotl cod dolphin elder_guardian glow_squid guardian nautilus pufferfish salmon squid tadpole tropical_fish zombie_nautilus".split(" "));
const melee=new Set("zombie zombie_villager husk drowned spider cave_spider endermite silverfish piglin_brute vindicator ravager zoglin wither_skeleton hoglin".split(" "));
const archers=new Set(["skeleton","stray","bogged","parched"]);
const undeadArms=new Set("zombie zombie_villager husk drowned giant".split(" "));
const TAME_FOODS={wolf:["minecraft:bone"],cat:["minecraft:cod","minecraft:salmon"],parrot:["minecraft:wheat_seeds","minecraft:melon_seeds","minecraft:pumpkin_seeds","minecraft:beetroot_seeds"]};
const neutralPack=new Set(["iron_golem","zombified_piglin","bee","piglin","polar_bear","wolf"]);
const shooters=new Set(["ghast","blaze","wither","ender_dragon"]);
const bosses=new Set(["ender_dragon","wither"]);
function teleportRandom(m,world,solid){
  for(let i=0;i<16;i++){
    const tx=Math.floor(m.x+Math.random()*16-8)+.5,tz=Math.floor(m.z+Math.random()*16-8)+.5;
    for(let ty=Math.floor(m.y+4);ty>=Math.max(world.source.minY,Math.floor(m.y-4));ty--){
      if(solid(world.block(Math.floor(tx),ty-1,Math.floor(tz)))&&world.block(Math.floor(tx),ty,Math.floor(tz))==="minecraft:air"&&world.block(Math.floor(tx),ty+1,Math.floor(tz))==="minecraft:air"){
        m.x=tx;m.y=ty;m.z=tz;m.ox=tx;m.oy=ty;m.oz=tz;return true;
      }
    }
  }
  return false;
}
export class Animals {
  constructor(gl, data, images, uniform) {
    this.gl = gl;
    this.data = data;
    this.buffer = gl.createBuffer();
    gl.activeTexture(gl.TEXTURE12);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, gl.createTexture());
    gl.texStorage3D(
      gl.TEXTURE_2D_ARRAY,
      1,
      gl.RGBA8,
      256,
      256,
      data.skins.length,
    );
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    data.skins.forEach((key, i) => {
      if(key.startsWith("@armor/"))return; // populated below as small subimages
      const image = images["mob/" + key];
      gl.texSubImage3D(
        gl.TEXTURE_2D_ARRAY,
        0,
        0,
        0,
        i,
        image.width,
        image.height,
        1,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        image,
      );
    });
    for(const [key,[layer,x,y,width,height]] of Object.entries(data.armorUV??{}))
      gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,x,y,layer,width,height,1,gl.RGBA,gl.UNSIGNED_BYTE,images[key]);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.uniform1i(uniform, 12);
    gl.activeTexture(gl.TEXTURE0);
  }
  reset(save) {
    this.all = new Map(save?.animals ?? []);
    for(const m of this.all.values())restoreZombieVillagerCure(m);
    this.dead = new Set(save?.deadAnimals ?? []);
    this.arrows=readMobArrows(save?.mobArrows);
    this.crystals=save?.crystals??[];
    this.clouds=save?.clouds??[];
    this.active = [];
  }
  spawn(species,x,y,z,yaw=0,reason="egg",groupAge=null){
    const type=this.data.mobs.types[species];
    if(!type)return null;
    const spawnId=reason+":"+crypto.randomUUID();
    const m={species,spawnId,x,y,z,ox:x,oy:y,oz:z,w:type.w,h:type.h,variant:"temperate",dir:yaw,oldDir:yaw,neck:0,oldNeck:0,walk:0,speed:0,dy:0};
    initZombiePickupAbility(this.pickupSpawnWorld,m,reason);
    if(reason!=="night"||!groupAge?.(m,type))initMobSpawnAge(m,reason);
    initMobEquipment(m,reason);
    this.all.set(spawnId,m);
    return m;
  }
  // Called only for an accepted hit from the player, never sunlight or a
  // rejected hit during invulnerability. HurtByTargetGoal ignores first LOS.
  alertToPlayer(m){
    if(zombieWalkers.has(m.species)||melee.has(m.species)||m.species==="creeper"||m.species==="enderman"||neutralPack.has(m.species))
      m.playerTarget={memory:400,unseen:0};
    if(neutralPack.has(m.species)){
      for(const p of this.all.values())if(p!==m&&p.species===m.species&&!p.owner&&Math.hypot(p.x-m.x,p.y-m.y,p.z-m.z)<16)
        p.playerTarget={memory:400,unseen:0};
    }
  }
  interactAnimal(world,m,rng=Math.random){
    if(!m)return null;
    if(m.species==="villager"||m.species==="wandering_trader")return {openVillager:m};
    const held=world.hotbar[world.slot];
    const spend=()=>{
      if(!world.creative&&--world.counts[world.slot]<=0){world.hotbar[world.slot]=null;world.components[world.slot]=null;world.counts[world.slot]=0;}
      world.swingStart=world.time;
    };
    if(!m.owner&&TAME_FOODS[m.species]?.includes(held)){
      spend();
      if(rng()<1/3){m.owner="player";m.sitting=true;}
      return true;
    }
    if(m.owner==="player"&&!held&&!m.species.endsWith("nautilus")){
      m.sitting=!m.sitting;
      world.swingStart=world.time;
      return true;
    }
    if(this.data.foods[m.species]?.includes(held)){
      if(m.baby){
        m.age=Math.min(0,Math.floor((m.age??-24000)*.9));
        if(m.age>=0){delete m.baby;delete m.age;const tp=this.data.mobs.types[m.species];if(tp){m.w=tp.w;m.h=tp.h;}}
        spend();
        return true;
      }
      if(!m.love&&!(m.breedCooldown>0)){
        m.love=600;
        spend();
        return true;
      }
    }
    return false;
  }
  spawnWater(world){
    if(!world.noise||world.time%20)return;
    const category=Math.random()<.5?"water_ambient":"water_creature";
    const limit=category==="water_ambient"?20:5;
    let count=0;
    for(const m of this.all.values())if(!tether(m)&&!m.persistenceRequired&&m.customName==null&&m.spawnId?.startsWith("water:")&&this.data.mobs.types[m.species].category===category)count++;
    if(count>=limit)return;
    const angle=Math.random()*2*Math.PI,radius=25+Math.random()*38;
    const x=Math.floor(world.x+Math.sin(angle)*radius),z=Math.floor(world.z+Math.cos(angle)*radius);
    const chunk=world.noise.chunks.get((x>>4)+","+(z>>4));
    if(!chunk)return;
    const biome=this.data.biomes[chunk.surfaceBiomes[(x&15)*16+(z&15)]];
    const groups=biome?.attributes?.["minecraft:gameplay/natural_mob_spawns"]?.argument?.spawns_by_category?.[category];
    if(!groups?.length)return;
    let weight=Math.random()*groups.reduce((sum,g)=>sum+g.weight,0);
    const group=groups.find(g=>(weight-=g.weight)<0);
    if(!group)return;
    const species=group.type.slice(10),type=this.data.mobs.types[species];
    if(!type||!swimmers.has(species))return;
    const y=this.data.mobs.seaLevel-Math.floor(Math.random()*14);
    if(Math.hypot(x+.5-world.spawn[0],y-world.spawn[1],z+.5-world.spawn[2])<24)return;
    for(let i=-1;i<=1;i++)if(world.block(x,y+i,z)!=="minecraft:water")return;
    this.spawn(species,x+.5,y,z+.5,Math.random()*2*Math.PI,"water");
  }
  // Surface-only subset of NaturalSpawner. The browser has no server spawn-chunk scheduler.
  spawnNight(world,solid){
    if(world.creative||!world.difficulty||world.void||world.time%20)return;
    const dayCave=!world.nether&&!world.end&&!(world.skyDarken>=8);
    let count=0;
    for(const m of this.all.values())if(!tether(m)&&!m.persistenceRequired&&m.customName==null&&m.species!=="villager"&&m.spawnId?.startsWith("night:"))count++;
    if(count>=70)return;
    const angle=Math.random()*2*Math.PI,radius=24+Math.random()*40;
    const x=Math.floor(world.x+Math.sin(angle)*radius),z=Math.floor(world.z+Math.cos(angle)*radius);
    const key=(x>>4)+","+(z>>4),chunk=world.noise?.chunks.get(key);
    if(!world.chunks.has(key)||(world.noise&&!chunk))return;
    if(dayCave){spawnDayCaveMonster(this,world,solid,x,z,chunk);return;}
    if(world.nether||world.end){
      const pool=world.nether?["zombified_piglin","piglin","hoglin","ghast","magma_cube","blaze","wither_skeleton"]:["enderman"];
      const species=pool[Math.floor(Math.random()*pool.length)],type=this.data.mobs.types[species];
      if(!type)return;
      let y=Math.min(world.maxY-4,Math.floor(world.y+16));
      while(y>world.source.minY+2&&world.block(x,y-1,z)==="minecraft:air")y--;
      const floor=world.block(x,y-1,z);
      if(!solid(floor)||world.block(x,y,z)!=="minecraft:air"||world.block(x,y+1,z)!=="minecraft:air")return;
      if(Math.hypot(x+.5-world.x,y-world.y,z+.5-world.z)<=24)return;
      this.spawn(species,x+.5,y,z+.5,Math.random()*2*Math.PI,"night");
      return;
    }
    const limits=this.data.dimension.monster_spawn_light_level;
    const maxLight=this.data.dimension.monster_spawn_block_light_limit;
    const biome=this.data.biomes[chunk?.surfaceBiomes[(x&15)*16+(z&15)]??world.activeBiome];
    const groups=biome?.attributes?.["minecraft:gameplay/natural_mob_spawns"]?.argument?.spawns_by_category?.monster;
    if(!groups?.length)return;
    let weight=Math.random()*groups.reduce((sum,g)=>sum+g.weight,0);
    const group=groups.find(g=>(weight-=g.weight)<0);
    if(!group)return;
    const species=group.type.slice(10),type=this.data.mobs.types[species];
    if(!type||!["zombie","zombie_villager","spider","husk","skeleton","stray","creeper","witch","enderman","bogged","parched"].includes(species))return;
    let y=world.maxY;
    while(y>world.source.minY&&world.block(x,y-1,z)==="minecraft:air")y--;
    if(species==="zombie"&&spawnNightZombiePack(this,world,solid,{group,type,start:[x,y,z],budget:70-count,limits,maxLight})!==null)return;
    const floor=world.block(x,y-1,z);
    if(!solid(floor)||floor.endsWith("_leaves")||floor.includes("glass")||floor.endsWith("_slab")||floor.endsWith("_stairs"))return;
    if(Math.hypot(x+.5-world.x,y-world.y,z+.5-world.z)<=24||
      Math.hypot(x+.5-world.spawn[0],y-world.spawn[1],z+.5-world.spawn[2])<24)return;
    const packed=world.packedAt(x,y,z),sky=packed&15;
    if(sky>Math.floor(Math.random()*32)||(packed>>4)>maxLight||
      sky-world.skyDarken>limits.min_inclusive+Math.floor(Math.random()*(limits.max_inclusive-limits.min_inclusive+1)))return;
    const radiusCells=Math.floor(type.w/2+.5);
    for(let i=-radiusCells;i<=radiusCells;i++)for(let j=-radiusCells;j<=radiusCells;j++)
      for(let k=0;k<type.h;k++)if(world.block(x+i,y+k,z+j)!=="minecraft:air")return;
    this.spawn(species,x+.5,y,z+.5,Math.random()*2*Math.PI,"night");
  }
  clearRay(world,solid,x,y,z,X,Y,Z){
    const steps=Math.ceil(Math.hypot(X-x,Y-y,Z-z)*8);
    for(let i=1;i<steps;i++){
      const f=i/steps;
      if(solid(world.block(Math.floor(x+(X-x)*f),Math.floor(y+(Y-y)*f),Math.floor(z+(Z-z)*f))))return false;
    }
    return true;
  }
  preventsSleep(m){
    return m.health!==0&&(melee.has(m.species)||archers.has(m.species)||m.species==="creeper");
  }
  explode(m,world,solid,radius=3,damageBlocks=true){
    releaseLead(world,m);
    if(m.spawnId!==undefined)this.all.delete(m.spawnId);
    this.active=this.active.filter(a=>a!==m);
    world.localSound("entity.generic.explode",[m.x,m.y,m.z],4,(1+(Math.random()-Math.random())*.2)*.7);
    const distance=Math.hypot(m.x-world.x,m.y-world.y,m.z-world.z);
    if(distance<=2*radius){
      const h=world.bodyHeight,xs=1/2.2,ys=1/(2*h+1),offset=(1-Math.floor(1/xs)*xs)/2;
      let total=0,clear=0;
      for(let x=0;x<=1;x+=xs)for(let y=0;y<=1;y+=ys)for(let z=0;z<=1;z+=xs){
        total++;
        if(this.clearRay(world,solid,world.x-.3+.6*x+offset,world.y+h*y,world.z-.3+.6*z+offset,m.x,m.y,m.z))clear++;
      }
      const power=(1-distance/(radius*2))*clear/total;
      const damage=(power*power+power)*7*radius+1;
      world.hurt(world.difficulty===1?Math.min(damage,damage*.5+1):world.difficulty===3?damage*1.5:damage,{attacker:m,explosion:true});
      pushPlayerFromBlast(world,m,distance,radius,clear/total);
    }
    if(!damageBlocks)return;
    // ServerExplosion casts from the shell of a 16 by 16 by 16 grid.
    const destroyed=new Map(),resistance=this.data.mobs.resistance;
    for(let i=0;i<16;i++)for(let j=0;j<16;j++)for(let k=0;k<16;k++){
      if(i*j*k!==0&&i!==15&&j!==15&&k!==15)continue;
      const dx=i/15*2-1,dy=j/15*2-1,dz=k/15*2-1,step=.3/Math.hypot(dx,dy,dz);
      let power=radius*(.7+Math.random()*.6);
      for(let t=0;power>0;t+=step,power-=.22500001){
        const x=Math.floor(m.x+dx*t),y=Math.floor(m.y+dy*t),z=Math.floor(m.z+dz*t);
        if(y<world.source.minY||y>=world.maxY)break;
        const id=world.block(x,y,z);
        if(id==="minecraft:air")continue;
        power-=((resistance[id]??Infinity)+.3)*.3;
        if(power>0)destroyed.set(x+","+y+","+z,[x,y,z,id]);
      }
    }
    for(const [x,y,z,id] of destroyed.values()){
      world.setBlock(x,y,z,"minecraft:air",true);
      const item=this.data.loots[id];
      if(item)world.drops.push({id:item,x:x+.5,y:y+.5,z:z+.5,dx:Math.random()*.2-.1,dy:.2,dz:Math.random()*.2-.1,age:0,bob:Math.random()*Math.PI*2});
    }
  }
  shoot(m,world){
    const x=m.x,y=m.y+this.data.mobs.types[m.species].eye-.1,z=m.z;
    const dx=world.x-x,dz=world.z-z,dy=world.y+world.bodyHeight/3-y+Math.hypot(dx,dz)*.2;
    const length=Math.hypot(dx,dy,dz)||1;
    const triangle=k=>(Math.random()-Math.random())*k;
    const [vx,vy,vz]=[dx,dy,dz].map(n=>1.6*(n/length+triangle(.0172275*(14-world.difficulty*4))));
    const arrow={x,y,z,ox:x,oy:y,oz:z,vx,vy,vz,age:0,ordinaryArrow:archers.has(m.species),damage:2+world.difficulty*.11+triangle(.57425)};
    if(m.species==="ender_dragon"){
      arrow.dragon=true;
      this.arrows.push(arrow);
      world.localSound("entity.ender_dragon.shoot",[x,y,z],1,1);
      return;
    }
    const effect=mobArrowEffect(m.species);
    if(effect)arrow.effect=effect;
    this.arrows.push(arrow);
    world.localSound("entity.skeleton.shoot",[x,y,z],1,1/(Math.random()*.4+.8));
  }
  windChargeExposure(world,solid,m,x,y,z){
    // ServerExplosion.getSeenPercent: sample the receiver's AABB against block colliders.
    const player=m===world,w=player ? .6 : m.w,h=player ? world.bodyHeight : m.h;
    const step=1/(w*2+1),vertical=1/(h*2+1),offset=(1-Math.floor(1/step)*step)/2;
    const left=m.x-w/2+offset,back=m.z-w/2+offset;
    let clear=0,total=0;
    for(let i=0;i<=1;i+=step)for(let j=0;j<=1;j+=vertical)for(let k=0;k<=1;k+=step){
      total++;
      if(groundSight(world,solid,left+w*i,m.y+h*j,back+w*k,x,y,z))clear++;
    }
    return Math.fround(clear/total);
  }
  xpBottleBlockNormal(a,end,cell){
    const start=[a.x,a.y,a.z],d=end.map((p,i)=>p-start[i]);
    let axis=-1,entry=-Infinity;
    for(let i=0;i<3;i++){
      if(!d[i])continue;
      const t=(cell[i]+(d[i]<0?1:0)-start[i])/d[i];
      if(t>entry){entry=t;axis=i;}
    }
    if(axis<0||entry<0||entry>1)return null;
    const normal=[0,0,0];
    normal[axis]=-Math.sign(d[axis]);
    return normal;
  }
  breakThrowable(world,a,solid,blockNormal=null){
    if(a.dragon){
      this.clouds.push({dragon:true,x:a.x,y:a.y,z:a.z,radius:3,ticks:620});
      return true;
    }
    if(a.experienceBottle){
      // Vanilla uses the outward block face, but still uses reversed flight on an entity hit.
      const [nx,ny,nz]=blockNormal??[-a.vx,-a.vy,-a.vz];
      let total=3+Math.floor(Math.random()*5)+Math.floor(Math.random()*5);
      while(total>0){
        const xp=total>=7?7:total>=3?3:1;
        total-=xp;
        const dx=(Math.random()-.5)*.4,dy=Math.random()*.4,dz=(Math.random()-.5)*.4;
        const sign=dx*nx+dy*ny+dz*nz<0?-1:1;
        world.xpOrbs.push({xp,x:a.x,y:a.y,z:a.z,age:0,pickupDelay:0,dx:dx*sign,dy:dy*sign,dz:dz*sign});
      }
      return true;
    }
    if(a.wind){
      const len=Math.hypot(a.vx,a.vy,a.vz)||1;
      const x=a.x-.25*a.vx/len,y=a.y-.25*a.vy/len,z=a.z-.25*a.vz/len;
      world.localSound("entity.wind_charge.wind_burst",[x,y,z],1,1);
      for(const m of [world,...this.active]){
        const dx=m.x-x,dz=m.z-z,distance=Math.hypot(dx,m.y-y,dz);
        if(distance>=2.4)continue;
        const exposure=this.windChargeExposure(world,solid,m,x,y,z);
        if(!exposure)continue;
        const dy=m.y+(m===world?world.eyeHeight:m.h*.85)-y;
        const force=1.22*(1-distance/2.4)*exposure/(Math.hypot(dx,dy,dz)||1);
        if(m===world){
          world.dx+=dx*force;world.dy+=dy*force;world.dz+=dz*force;
          world.fallDistance=0;world.windLaunchY=world.y;
        }else{
          m.pushX=(m.pushX??0)+dx*force;m.pushZ=(m.pushZ??0)+dz*force;m.lift=dy*force;
        }
      }
      return true;
    }
    if(a.iceBall){
      world.localSound("entity.ice_ball.break",[a.x,a.y,a.z],1,1);
      return true;
    }
    if(!a.egg)return false;
    const count=Math.random()<1/8?(Math.random()<1/32?4:1):0;
    for(let i=0;i<count;i++){
      const baby=this.spawn("chicken",a.x,a.y,a.z,Math.random()*2*Math.PI);
      if(baby){baby.baby=true;baby.variant=a.variant??"temperate";}
    }
    return true;
  }
  tickArrows(world,solid){
    if(!this.arrows.length)return;
    this.arrows=this.arrows.filter(a=>{
      if(++a.age>1200||a.y<world.source.minY-64)return false;
      a.ox=a.x;a.oy=a.y;a.oz=a.z;
      if(a.stuck)a.groundTicks=(a.groundTicks??0)+1;
      const returning=a.trident&&a.loyalty>0&&(a.dealtDamage||a.groundTicks>4);
      if(returning){
        if(!a.returning)world.localSound("item.trident.return",[a.x,a.y,a.z],10,1);
        a.returning=true;
        const x=world.x-a.x,y=world.y+world.eyeHeight-a.y,z=world.z-a.z;
        const accel=.05*a.loyalty/(Math.hypot(x,y,z)||1);
        a.vx=.95*a.vx+x*accel;a.vy=.95*a.vy+y*accel;a.vz=.95*a.vz+z*accel;
        a.x+=a.vx;a.y+=a.vy+y*.015*a.loyalty;a.z+=a.vz;
      }
      if(returning||a.stuck){
        if((returning||a.groundTicks>=7)&&Math.hypot(world.x-a.x,world.z-a.z)<1.1&&a.y>=world.y-.5&&a.y<world.y+world.bodyHeight+.5){
          if(a.pickup)world.drops.push({...a.pickup,x:world.x,y:world.y+.5,z:world.z,age:0,pickupDelay:0,dx:0,dy:0,dz:0,bob:0});
          if(a.pickup||returning)return false;
        }
        if(a.stuck)tickGroundedArrowEffect(a);
        return true;
      }
      const flameCampfireShot=a.shooter==="player"&&a.flame===true;
      // Preserve current arrow/entity behaviour; track loss of fire only for this block action.
      if(flameCampfireShot&&!a.campfireFlameDoused&&wetCampfireShot(world,a.x,a.y,a.z,true))a.campfireFlameDoused=true;
      if(a.potion){
        // ThrowableProjectile applies gravity and then fluid inertia before moving.
        const inertia=world.inWater(a.y,a.x,a.z)?.8:.99;
        a.vx*=inertia;a.vy=(a.vy-.05)*inertia;a.vz*=inertia;
      }
      const speed=Math.hypot(a.vx,a.vy,a.vz),steps=Math.ceil(speed*16)||1;
      for(let i=0;i<steps;i++){
        const x=a.x+a.vx/steps,y=a.y+a.vy/steps,z=a.z+a.vz/steps;
        if(this.crystals?.length){
          const c=this.crystals.find(c=>Math.abs(x-c.x)<1&&Math.abs(z-c.z)<1&&y>=c.y&&y<c.y+2);
          if(c){breakCrystal(world,c,solid);return false;}
        }
        const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z),target=world.block(X,Y,Z),targetSolid=solid(target);
        const fireCollider=flameCampfireShot&&target===arrowCampfire;
        const campfire=flameCampfireShot&&(fireCollider||!targetSolid)?clipFlameCampfire(world,a,x,y,z,target,X,Y,Z):null;
        const point=campfire?.point;
        if(flameCampfireShot&&!a.campfireFlameDoused&&wetCampfireShot(world,point?.[0]??x,point?.[1]??y,point?.[2]??z,!!campfire))
          a.campfireFlameDoused=true;
        if(campfire||targetSolid&&!fireCollider){
          if(a.pearl){
            world.x=a.x;world.y=a.y;world.z=a.z;world.fallDistance=0;
            world.hurt(5,{bypassArmor:true});
            return false;
          }
          if(a.potion){
            const dx=x-a.x,dy=y-a.y,dz=z-a.z;
            let lo=0,hi=1;
            for(let k=0;k<8;k++){
              const p=(lo+hi)/2;
              if(solid(world.block(Math.floor(a.x+dx*p),Math.floor(a.y+dy*p),Math.floor(a.z+dz*p))))hi=p;
              else lo=p;
            }
            const point=[a.x+dx*lo,a.y+dy*lo,a.z+dz*lo];
            applyPotionImpact(world,...point,a.spec,a.lingering,a.age);
            world.localSound?.("entity.splash_potion.break",point,1,1);
            return false;
          }
          if(a.experienceBottle){
            const boxes=world.boxes?.(X,Y,Z,target);
            const fullCube=boxes?.length===1&&boxes[0].every((v,k)=>v===(k<3?0:1));
            const face=fullCube?this.xpBottleBlockNormal(a,[x,y,z],[X,Y,Z]):null;
            this.breakThrowable(world,a,solid,face);return false;
          }
          if(this.breakThrowable(world,a,solid))return false;
          if(a.snowball)return false;
          if(campfire)lightCampfireFromArrow(world,a,campfire.cell);
          a.stuck=true;
          if(a.tridentEnchants?.channeling)world.channelTrident(x,y,z);
          world.localSound(a.trident?"item.trident.hit_ground":"entity.arrow.hit",point??[x,y,z],1,1);
          return true;
        }
        a.x=x;a.y=y;a.z=z;
        if(a.pearl||a.dealtDamage)continue;
        if(a.shooter==="player"||a.shooter==="dispenser"){
          for(const [mobKey,m] of this.all){
            if(a.pierced?.includes(mobKey))continue;
            if(Math.abs(x-m.x)<m.w/2+.3&&Math.abs(z-m.z)<m.w/2+.3&&y>=m.y&&y<=m.y+m.h){
              if(a.experienceBottle){this.breakThrowable(world,a);return false;}
              if(a.potion){
                const point=a.lingering?[m.x,m.y,m.z]:[x,y,z];
                applyPotionImpact(world,...point,a.spec,a.lingering,a.age);
                world.localSound?.("entity.splash_potion.break",point,1,1);
                return false;
              }
              const stats=this.data.mobs.types[m.species];
              if(a.tridentEnchants?.channeling)world.channelTrident(m.x,m.y,m.z,m);
              const dmg=a.trident?8+targetBonus(this.data,m.species,a.tridentEnchants):a.wind?1:a.iceBall?Math.ceil(speed*1.3):a.snowball?(m.species==="blaze"?3:0):a.egg?0:Math.ceil(a.damage*speed);
              if(a.egg){this.breakThrowable(world,a);return false;}
              if(a.snowball&&!dmg)return false;
              if(dmg>0)m.health=Math.max(0,(m.health??stats.max_health)-armoredMobDamage(m,dmg));
              m.hurtTicks=10;
              if(a.punch>0){
                const res=stats.knockback_resistance??0,d=Math.hypot(a.vx,a.vz)||1;
                m.pushX=(m.pushX??0)+(a.vx/d)*0.6*a.punch*(1-res);
                m.pushZ=(m.pushZ??0)+(a.vz/d)*0.6*a.punch*(1-res);
                m.lift=Math.max(m.lift??0,0.1*(1-res));
              }
              if(a.flame)m.fireTicks=Math.max(m.fireTicks??0,100);
              if(a.spectral)m.glowingTicks=200;
              if(a.arrowEffect&&!a.arrowEffect.instantHeal&&!a.arrowEffect.instantDmg&&a.arrowEffect.duration){
                m.statusEffects??={};
                m.statusEffects[a.arrowEffect.id]={duration:Math.floor(a.arrowEffect.duration/8),amplifier:a.arrowEffect.amplifier??0};
              }else if(a.arrowEffect?.instantDmg){
                m.health=Math.max(0,(m.health??stats.max_health)-a.arrowEffect.instantDmg);
              }else if(a.arrowEffect?.instantHeal){
                m.health=Math.min(stats.max_health,(m.health??stats.max_health)+a.arrowEffect.instantHeal);
              }
              if(a.wind||a.iceBall)this.breakThrowable(world,a,solid);
              if(a.shooter==="player"&&m.health>0&&!world.creative)this.alertToPlayer(m);
              world.finishMobHit?.(m,stats);
              if(a.trident){
                a.dealtDamage=true;a.vx*=-.01;a.vy*=-.1;a.vz*=-.01;
                world.localSound("item.trident.hit",[x,y,z],1,1);return true;
              }
              if(a.piercing>0){(a.pierced??=[]).push(mobKey);a.piercing--;continue;}
              return false;
            }
          }
          if(a.shooter==="player")continue;
        }
        const playerOverlap=Math.abs(x-world.x)<.6&&Math.abs(z-world.z)<.6&&y>=world.y-.3&&y<=world.y+world.bodyHeight+.3;
        if(a.shieldBounceInside&&!playerOverlap)delete a.shieldBounceInside;
        if(!world.creative&&world.health>0&&playerOverlap&&!a.shieldBounceInside){
          if(a.potion){
            const point=a.lingering?[world.x,world.y,world.z]:[x,y,z];
            applyPotionImpact(world,...point,a.spec,a.lingering,a.age);
            world.localSound?.("entity.splash_potion.break",point,1,1);
            return false;
          }
          if(a.dragon||(a.shooter==="dispenser"&&(a.snowball||a.egg||a.iceBall||a.experienceBottle))){this.breakThrowable(world,a);return false;}
          const beforeShield=world[PROJECTILE_SHIELD_BLOCK];
          const damage=Math.ceil(a.damage*speed);
          const point=world.pull?.id==="minecraft:shield"?shieldArrowHitSource(world,a,p=>
            !solid(world.block(Math.floor(p.x),Math.floor(p.y),Math.floor(p.z)))&&this.clearRay(world,solid,a.ox,a.oy,a.oz,p.x,p.y,p.z)):null;
          const accepted=world.hurt(world.difficulty===1?Math.min(damage,damage*.5+1):world.difficulty===3?damage*1.5:damage,
            {attacker:point??{x:a.ox,z:a.oz},projectile:true});
          applyMobArrowEffect(world,a,accepted);
          if(world[PROJECTILE_SHIELD_BLOCK]!==beforeShield&&isReboundingShieldArrow(a)){
            if(!reverseShieldArrow(world,a))return false;
            break;
          }
          return false;
        }
      }
      if(a.wind||a.potion)return true;
      if(flameCampfireShot&&!a.campfireFlameDoused&&wetCampfireShot(world,a.x,a.y,a.z,true))a.campfireFlameDoused=true;
      const drag=!a.trident&&world.inWater(a.y,a.x,a.z) ? .6 : .99;
      const gravity=a.experienceBottle ? .07 : a.egg||a.iceBall||a.snowball ? .03 : .05;
      a.vx*=drag;a.vy=a.vy*drag-gravity;a.vz*=drag;
      return true;
    });
  }
  daylight(world,m,type){
    if(!sunSensitive.has(m.species))return;
    const day=(world.time+(world.dayShift??0))%24000;
    const daytime=day<12542||day>=23460;
    const x=Math.floor(m.x),z=Math.floor(m.z),y=Math.floor(m.y+type.eye);
    const snow=world.block(x,Math.floor(m.y),z)==="minecraft:powder_snow";
    const protectedBySnow=snow||m.inPowderSnow;
    m.inPowderSnow=snow;
    if(!daytime&&!m.fireTicks)return;
    const rain=world.weather.level>.2?world.precipitationColumn(x,z):null;
    if(snow||world.inWater(m.y+.001,m.x,m.z)||(rain?.speed&&rain.y<=m.y+m.h)){
      m.fireTicks=0;
      return;
    }
    if(m.fireTicks>0){
      if(m.fireTicks%20===0&&!m.hurtTicks){
        const stats=this.data.animalStats[m.species];
        m.lastHurt=1;
        m.hurtTicks=10;
        m.health=Math.max(0,(m.health??stats.health)-1);
        world.finishMobHit(m,stats);
        if(!m.health)return;
      }
      m.fireTicks--;
    }
    if(!daytime||protectedBySnow)return;
    const light=world.packedAt(x,y,z);
    if((light&15)!==15)return;
    const raw=Math.max(light>>4,15-(world.skyDarken??0))/15;
    const brightness=raw/(4-3*raw);
    if(brightness>.5&&Math.random()*30<(brightness-.4)*2&&!world.skyBlockedByEdit(x,y,z))m.fireTicks=160;
  }
  tick(world, solid) {
    world.boss=null;
    this.tickArrows(world,solid);
    if(this.clouds?.length){
      this.clouds=this.clouds.filter(c=>{
        if(c.ticks--<=0)return false;
        if(c.dragon){
          if(c.ticks>600)return true;
          if(world.debris&&Math.hypot(world.x-c.x,world.z-c.z)<32){
            for(let i=0;i<Math.ceil(Math.PI*c.radius*c.radius);i++){
              if(!world.allowParticle())continue;
              const angle=Math.random()*2*Math.PI,r=Math.sqrt(Math.random())*c.radius;
              const pos=[c.x+Math.cos(angle)*r,c.y+.1,c.z+Math.sin(angle)*r];
              world.debris.push({dragon:true,age:0,life:Math.floor(20/(Math.random()*.8+.2)),pos,old:pos.slice(),
                size:.1,vel:[0,.01,0],red:.7176471+Math.random()*.1568627,blue:.8235294+Math.random()*.1529412});
            }
          }
          c.radius+=4/600;
          if(c.ticks%20===0&&Math.hypot(world.x-c.x,world.z-c.z)<=c.radius&&world.y<c.y+.5&&world.y+world.bodyHeight>c.y)
            world.hurt(6,{bypassArmor:true,bypassShield:true});
          return c.radius>=.5;
        }
        return tickPotionCloud(world,c);
      });
    }
    this.spawnNight(world,solid);
    if(!world.nether&&!world.end)this.spawnWater(world);
    const source = world.noise;
    const available=(x,z)=>!source||source.hasBlockColumn(x,z);
    for (const [key, c] of source?.chunks??[]) {
      if (c.herdReady) continue;
      c.herdReady = true;
      c.herds.forEach(([species, x, y, z, yaw, w, h], i) => {
        const id = key + ":" + i;
        if(world.end&&species==="ender_dragon"&&world.endFight) return;
        if (!this.data.mobs.types[species]||this.all.has(id)||this.dead.has(id)) return;
        const biome =
          c.surfaceBiomes[(Math.floor(x) & 15) * 16 + (Math.floor(z) & 15)];
        const variant = this.data.variants[biome] ?? "temperate";
        this.all.set(id, {
          species,
          x,
          y,
          z,
          w,
          h,
          variant,
          dir: yaw * rad,
          neck: 0,
          walk: 0,
          speed: 0,
          dy: 0,
        });
      });
    }
    this.active = [];
    for (const [id,m] of this.all) {
      const type=mobAgeStats(m,this.data.mobs.types[m.species]);
      if(!type)continue;
      const despawn=type.category==="water_ambient"?64:128;
      if((world.difficulty===0&&!type.peaceful&&m.species!=="ender_dragon")||
         (!tether(m)&&!m.persistenceRequired&&m.customName==null&&m.species!=="villager"&&!isCuringZombieVillager(m)&&(id.startsWith("night:")||id.startsWith("water:")||zombieEggUsesFarDespawn(id,m))&&Math.hypot(m.x-world.x,m.y-world.y,m.z-world.z)>despawn)){
        this.all.delete(id);
        continue;
      }
      m.spawnId=id;
      if(tether(m)?.kind==="player"&&!available(m.x,m.z))tickLead(world,m);
      if (!available(m.x, m.z)) continue;
      this.active.push(m);
      if(m.species==="ender_dragon"&&world.end&&world.endFight?.dragon===id)rememberDragonRayPose(m);
      if(tickDragonDefeatWithParticles(world,m,dragonKilled))continue;
      if(world.entityPortals?.pending.has(m))continue;
      if(tickZombieVillagerCure(world,m))continue;
      if(m.species==="ender_dragon"){tickLiveDragonWingPose(m);tickLiveDragonTailHistory(m);}
      m.renderAge=(m.renderAge??0)+1;
      if(m.hurtTicks>0)m.hurtTicks--;
      const effects=m.statusEffects;
      const speedLevel=(effects?.["minecraft:speed"]?.amplifier??-1)+1;
      const slowLevel=(effects?.["minecraft:slowness"]?.amplifier??-1)+1;
      const movementScale=(1+.2*speedLevel)*Math.max(0,1-.15*slowLevel);
      tickMobPotion(world,m,type);
      if(!this.all.has(id))continue;
      if(m.baby&&hasMobGrowthCountdown(m)){
        m.age=(m.age??-24000)+1;
        if(m.age>=0){delete m.baby;delete m.age;m.w=type.w;m.h=type.h;}
      }
      if(m.love>0)m.love--;
      if(m.breedCooldown>0)m.breedCooldown--;
      if(!world.nether)this.daylight(world,m,type);
      if(!this.all.has(id))continue;
      m.ox = m.x;
      m.oy = m.y;
      m.oz = m.z;
      m.oldDir = m.dir;
      m.oldNeck = m.neck;
      const footprint = (x, z, fn) => {
        for (let i = Math.floor(x - m.w / 2); i <= Math.floor(x + m.w / 2); i++)
          for (
            let j = Math.floor(z - m.w / 2);
            j <= Math.floor(z + m.w / 2);
            j++
          )
            if (fn(i, j)) return true;
        return false;
      };
      const airborne=flying.has(m.species);
      const swimming=swimmers.has(m.species)&&world.inWater(m.y+m.h*.5,m.x,m.z);
      const skeleton=isSunWalker(m);
      const neutralHostile=(neutralPack.has(m.species)||m.species==="enderman")&&!!m.playerTarget;
      const walker=!airborne&&!swimming&&(zombieWalkers.has(m.species)||skeleton||melee.has(m.species)||m.species==="creeper"||neutralHostile);
      const obstructed = walker ? (x,y,z)=>groundObstructed(world,solid,m,x,y,z) : (x,y,z)=>
        footprint(x, z, (a, b) => {
          if (!available(a, b)) return true;
          for (let v = Math.floor(y); v < y + m.h; v++)
            if (solid(world.block(a, v, b))) return true;
          return false;
        });
      tickLead(world,m);
      let ground = obstructed(m.x, m.y - 0.001, m.z);
      if(m.lift){
        if(ground)m.dy=Math.min(.4,(m.dy??0)/2+m.lift);
        m.lift=0;
      }
      if(m.pushX||m.pushZ){
        const drag=ground ? .91*.6 : .91;
        for(const [axis,key] of [["x","pushX"],["z","pushZ"]]){
          const v=m[key];
          const x=m.x+(axis==="x"?v:0),z=m.z+(axis==="z"?v:0);
          if(Math.abs(v)<.003||obstructed(x,m.y,z))m[key]=0;
          else {m[axis]+=v;m[key]*=drag}
        }
      }
      if(airborne||swimming){
        const target=m.goal?.[2]??m.y;
        const dy=Math.max(-.1,Math.min(.1,target-m.y));
        if(dy&&!obstructed(m.x,m.y+dy,m.z)&&(!swimming||world.inWater(m.y+dy+m.h*.5,m.x,m.z)))m.y+=dy;
        m.dy=0;
      }
      else if (ground && m.dy <= 0) m.dy = 0;
      else if (walker) {
        const rise=clipGroundY(world,solid,m,m.dy);
        m.y+=rise;
        if(rise!==m.dy)m.dy=0;
        m.dy=(m.dy-.08)*.98;
        ground=obstructed(m.x,m.y-.001,m.z);
      }
      else {
        const next = m.y + m.dy;
        if (obstructed(m.x, next, m.z)) {
          if (m.dy < 0) m.y = Math.floor(m.y);
          m.dy = 0;
        } else m.y = next;
        m.dy = (m.dy - 0.08) * 0.98;
      }
      const range = Math.hypot(world.x-m.x, world.y-m.y, world.z-m.z);
      if(m.fireTicks>0&&!sunSensitive.has(m.species)){
        if(world.inWater(m.y+.001,m.x,m.z))m.fireTicks=0;
        else{
          if(m.fireTicks%20===0&&!m.hurtTicks){
            m.lastHurt=1;m.hurtTicks=10;
            m.health=Math.max(0,(m.health??type.max_health)-1);
            world.finishMobHit?.(m,type);
            if(!m.health)continue;
          }
          m.fireTicks--;
        }
      }
      if(m.glowingTicks>0)m.glowingTicks--;
      if(bosses.has(m.species)&&range<64){
        world.boss={name:m.species,health:m.health??type.max_health,maxHealth:type.max_health};
      }
      if(m.species==="enderman"){
        if(world.inWater(m.y+.1,m.x,m.z)||m.hurtTicks===9)teleportRandom(m,world,solid);
        if(!m.playerTarget&&world.difficulty>0&&!world.creative&&world.equipment?.[0]?.id!=="minecraft:carved_pumpkin"&&range<32){
          const lx=-Math.sin(world.yaw*rad)*Math.cos(world.pitch*rad),ly=-Math.sin(world.pitch*rad),lz=Math.cos(world.yaw*rad)*Math.cos(world.pitch*rad);
          const tx=m.x-world.x,ty=m.y+type.eye-(world.y+world.eyeHeight),tz=m.z-world.z,len=Math.hypot(tx,ty,tz)||1;
          if((lx*tx+ly*ty+lz*tz)/len>.98&&this.clearRay(world,solid,world.x,world.y+world.eyeHeight,world.z,m.x,m.y+type.eye,m.z))
            m.playerTarget={memory:400,unseen:0};
        }
      }
      if (m.cooldown > 0) m.cooldown--;
      const archer=archers.has(m.species);
      const creeper=m.species==="creeper";
      const hostile=(creeper||archer||melee.has(m.species)||neutralHostile)&&world.difficulty>0&&!world.creative&&world.health>0;
      if(!Number.isFinite(m.dir))m.dir=0;
      const visible=walker&&hostile&&range<=type.follow_range&&
        groundSight(world,solid,m.x,m.y+type.eye,m.z,world.x,world.y+world.eyeHeight,world.z);
      const hasTarget=walker?trackPlayer(m,world,type,range,hostile,visible):hostile&&range<type.follow_range;
      // A new FleeSunGoal needs no target. An already running escape owns
      // MOVE above archery/melee, even if a player comes into sight.
      const shelter=skeleton?stepSunShelter(world,solid,m,type,ground,hasTarget):null;
      const chasing=!shelter&&hasTarget;
      const follow = chasing||!!(!m.cooldown && range < 10 &&
        this.data.foods[m.species]?.includes(world.hotbar[world.slot]));
      if(m.attackDelay>0)m.attackDelay--;
      const reach=creeper?3:m.w*.5+1.1;
      if(creeper){
        const primed=chasing&&range<(m.fuse?7:3)&&groundSight(world,solid,m.x,m.y+type.eye,m.z,world.x,world.y+world.eyeHeight,world.z);
        if(primed&&!m.fuse)world.localSound("entity.creeper.primed",[m.x,m.y,m.z],1,.5);
        m.fuse=Math.max(0,(m.fuse??0)+(primed?1:-1));
        if(m.fuse>=30){this.explode(m,world,solid);continue}
      }
      const strafe=archer?tickBow(this,world,m,chasing,visible,range):null;
      const near=!archer&&!creeper&&(walker?inMeleeRange(m,world):range<reach);
      const canStrike=walker&&chasing&&near&&visible;
      const stopForCreeper=creeper&&m.fuse>0&&range<2.2;
      if(strafe||(chasing&&(walker?canStrike:near)))
        m.dir=approach(m.dir,Math.atan2(m.x-world.x,world.z-m.z),30*rad);
      if(!creeper&&chasing&&near&&!(m.attackDelay>0)){
        const clear=walker?canStrike:this.clearRay(world,solid,m.x,m.y+type.eye,m.z,world.x,world.y+world.eyeHeight,world.z);
        if(clear){
          const damage=zombieVillagerPotionAttack(m,type.attack_damage);
          const accepted=world.hurt(world.difficulty===1?Math.min(damage,damage*.5+1):world.difficulty===3?damage*1.5:damage,{attacker:m,directMelee:true});
          applyHuskHunger(world,m,accepted);
          m.attackDelay=20;
        }
      }
      if(!hasTarget&&!shelter){
        const victim=tickZombieVillagerContact(this,world,m,type,solid);
        if(victim)m.dir=approach(m.dir,Math.atan2(m.x-victim.x,victim.z-m.z),30*rad);
      }
      if(walker&&!skeleton&&(!chasing||canStrike||stopForCreeper))stopGroundPath(m);
      let mate=null;
      if(m.love>0&&!m.baby)for(const p of this.all.values())if(p!==m&&p.species===m.species&&p.love>0&&!p.baby&&Math.hypot(p.x-m.x,p.y-m.y,p.z-m.z)<8){mate=p;break;}
      if(mate&&Math.hypot(mate.x-m.x,mate.y-m.y,mate.z-m.z)<2.2){
        m.love=0;mate.love=0;m.breedCooldown=6000;mate.breedCooldown=6000;
        const baby=this.spawn(m.species,(m.x+mate.x)/2,(m.y+mate.y)/2,(m.z+mate.z)/2,m.dir,"breed");
        if(baby){baby.baby=true;baby.age=-24000;baby.w=type.w*.5;baby.h=type.h*.5;if(m.owner)baby.owner=m.owner;}
      }
      if(shooters.has(m.species)&&world.difficulty>0&&!world.creative&&world.health>0&&range<type.follow_range&&!(m.attackDelay>0)){
        if(this.clearRay(world,solid,m.x,m.y+type.eye,m.z,world.x,world.y+world.eyeHeight,world.z)){
          this.shoot(m,world);
          m.attackDelay=40;
        }
      }
      if((m.species==="iron_golem"||(m.owner==="player"&&m.species==="wolf"&&!m.sitting))&&!(m.attackDelay>0)){
        let foe=null;
        for(const e of this.all.values())if(e!==m&&!e.owner&&(melee.has(e.species)||archers.has(e.species))&&Math.hypot(e.x-m.x,e.y-m.y,e.z-m.z)<2.5){foe=e;break;}
        if(foe){
          const dmg=m.species==="iron_golem"?10:4;
          foe.health=(foe.health??this.data.mobs.types[foe.species].max_health??20)-dmg;
          m.attackDelay=20;
          if(foe.health<=0){dropPickedUpZombieSword(world,foe);this.all.delete(foe.spawnId);this.active=this.active.filter(a=>a!==foe);}
        }
      }
      if(m.sitting){m.goal=null;m.speed=0;}
      else if(mate)m.goal=[mate.x,mate.z,mate.y];
      else if(m.owner==="player"&&range>10){
        if(range>12&&solid(world.block(Math.floor(world.x),Math.floor(world.y)-1,Math.floor(world.z)))){
          m.x=world.x+1;m.y=world.y;m.z=world.z;
        }else m.goal=[world.x,world.z,world.y];
      }else if(skeleton){
        m.goal=stepSkeletonRoute(world,solid,m,type,ground,shelter,chasing,canStrike||!!strafe,visible);
      } else if(walker&&chasing){
        m.goal=(canStrike||stopForCreeper)?null:stepGroundPath(world,solid,m,type,world,ground,{canRetarget:visible});
      } else if (follow) {
        if(!airborne&&!swimming)m.goal=range<2.5?null:stepGroundPath(world,solid,m,type,world,ground,{key:"follow",chasing:false});
        else m.goal = m.fuse||range < (chasing?reach*.8:2.5) ? null : [world.x, world.z];
      } else if (m.follow) {
        stopGroundPath(m);
        m.goal = null;
        m.cooldown = 100;
      }
      m.follow = follow;
      if (!skeleton && !follow && !m.goal && (ground||airborne||swimming) && Math.random() < 1 / 120) {
        const x = Math.floor(m.x) + Math.floor(Math.random() * 21) - 10 + 0.5,
          z = Math.floor(m.z) + Math.floor(Math.random() * 21) - 10 + 0.5;
        if (available(x, z)){
          const y=airborne||swimming?m.y+Math.floor(Math.random()*7)-3:m.y;
          m.goal=[x,z,y];
        }
      }
      if (strafe) {
        moveArcher(world,solid,m,type,ground,this.active,strafe);
      } else if ((walker&&(chasing||skeleton)||follow&&!airborne&&!swimming)&&m.goal) {
        const mod=!chasing&&follow?({cow:1.25,sheep:1.1,pig:1.2,chicken:1}[m.species]??1):1;
        moveGround(world,solid,m,type,ground,this.active,mod*movementScale);
      } else if (m.goal) {
        const dx = m.goal[0] - m.x,
          dz = m.goal[1] - m.z;
        m.dir = approach(m.dir, Math.atan2(-dx, dz), 30 * rad);
        const v =
          (type.movement_speed * movementScale *
            0.1 * (follow ? ({cow:1.25, sheep:1.1, pig:1.2, chicken:1}[m.species]??1) : 1)) /
          (1 - 0.91 * 0.6);
        const x = m.x - Math.sin(m.dir) * v,
          z = m.z + Math.cos(m.dir) * v;
        const occupied = this.active.some(
          (n) =>
            n !== m &&
            Math.abs(n.y - m.y) < m.h &&
            Math.hypot(n.x - x, n.z - z) < (n.w + m.w) / 2,
        );
        if (
          occupied ||
          Math.hypot(dx, dz) < 0.5 ||
          (!airborne&&!swimming&&!obstructed(x, m.y - 1.01, z)) ||
          (swimming&&!world.inWater(m.y+m.h*.5,x,z))
        )
          m.goal = null;
        else if (!obstructed(x, m.y, z)) {
          m.x = x;
          m.z = z;
        } else if (
          ground &&
          !obstructed(x, m.y + 1, z) &&
          !obstructed(m.x, m.y + 1, m.z)
        )
          m.dy = 0.42;
        else if (ground) m.goal = null;
      }
      if(world.entityPortals&&queueMobPortal(world,m))continue;
      const beforeGroundPickup=m.mainHand;
      if(tickZombieGroundLoot(world,m)&&m.mainHand!==beforeGroundPickup)markPickedUpZombieSword(m);
      else if(tickZombieGroundSwordSwap(world,m))markPickedUpZombieSword(m);
      const distance = Math.hypot(m.x - m.ox, m.z - m.oz);
      m.speed += (Math.min(distance * 4, 1) - m.speed) * 0.4;
      m.walk += m.speed;
      const dx = world.x - m.x,
        dz = world.z - m.z;
      const gain = Math.max(0, 1 - Math.hypot(dx, world.y - m.y, dz) / 16);
      m.soundTime ??= 0;
      if (Math.floor(Math.random() * 1000) < m.soundTime++) {
        m.soundTime = -120;
        if (gain) play("entity." + m.species + ".ambient", gain,
          1 + (Math.random() - Math.random()) * 0.2);
      }
      m.stride = (m.stride ?? 0) + distance * 0.6;
      if (ground && m.stride >= 1) {
        m.stride %= 1;
        if (gain) play("entity." + m.species + ".step", gain * 0.15);
      }
      const gaze = follow || Math.hypot(dx, dz) < 6 ? Math.atan2(-dx, dz) - m.dir : 0;
      m.neck = approach(
        m.neck,
        Math.max(
          -75 * rad,
          Math.min(75 * rad, Math.atan2(Math.sin(gaze), Math.cos(gaze))),
        ),
        10 * rad,
      );
    }
  }
  draw(world, eye, partial, far, planes) {
    const spectralGlowSpans=this.spectralGlowSpans??=[];spectralGlowSpans.length=0;
    resetDragonDissolveEyes(world);
    if (!this.active.length&&!this.arrows.length&&!this.crystals.length&&!world.vehicles.length&&!world.placedEntities?.length&&!world.bobber&&!world.campfireCooking?.size) return;
    const gl = this.gl,
      models = this.data.mobs.models;
    const face=this.faceScratch??=new Float64Array(20);
    const order=[0,1,2,2,3,0];
    let vertices=this.vertexScratch??=new Float32Array(16384),used=0;
    const mix = (a, b) => a + (b - a) * partial;
    const submit=(x,y,z,u,v,layer,light,color=[1,1,1])=>{
      if(used+10>vertices.length){
        const next=new Float32Array(vertices.length*2);
        next.set(vertices);vertices=this.vertexScratch=next;
      }
      vertices[used++]=x;vertices[used++]=y;vertices[used++]=z;
      vertices[used++]=u;vertices[used++]=v;vertices[used++]=layer;
      vertices[used++]=color[0];vertices[used++]=color[1];vertices[used++]=color[2];vertices[used++]=light-.5;
    };
    if(world.bobber)drawHook(world,submit,partial);
    drawLeads(world,submit,eye,far,partial);
    drawVehicles(world,submit,eye,far);
    if(world.placedEntities?.length)drawPlaced(world,submit,eye,far);
    if(world.campfireCooking?.size)drawCampfireFood(world,submit,eye);
    drawCrystals(world,submit,partial);
    for(const a of this.arrows){
      if(a.itemSprite)continue;
      const x=mix(a.ox,a.x),y=mix(a.oy,a.y),z=mix(a.oz,a.z);
      if(Math.hypot(x-eye[0],z-eye[2])>far+2)continue;
      if(a.dragon){
        const layer=10000+this.data.skins.indexOf("enderdragon/dragon_fireball");
        for(const i of [0,1,2,2,1,3,0,2,1,2,3,1]){
          const u=i&1,v=i>>1;
          submit(x+(u-.5)*Math.cos(world.yaw*rad),y+.5-v,z+(u-.5)*Math.sin(world.yaw*rad),u/16,v/16,layer,world.entityLight(x,y,z));
        }
        continue;
      }
      const yaw=Math.atan2(a.vz,a.vx),pitch=Math.atan2(a.vy,Math.hypot(a.vx,a.vz));
      const matrix=new DOMMatrix().translateSelf(x,y,z).rotateSelf(0,-yaw/rad,0).rotateSelf(0,0,pitch/rad);
      if(a.trident){
        const layer=10000+this.data.skins.indexOf("trident/trident"),light=world.entityLight(x,y,z);
        const scale=world.data.shieldScale;
        for(const [a,b,c,u,v] of world.shieldVertices(true)){
          const point=matrix.transformPoint({x:.5-(b+.5)/scale[1],y:(a+.5)/scale[0],z:(c+.5)/scale[2]});
          submit(point.x,point.y,point.z,u/8,v/8,layer,light);
        }
        continue;
      }
      const layer=10000+this.data.skins.indexOf("projectiles/arrow"),light=world.entityLight(x,y,z);
      const [w,h]=this.data.mobs.textures["projectiles/arrow"];
      for(const part of models.arrow){
        const pts=part[4];
        for(let i=0;i<pts.length;i+=20)for(const j of order){
          const k=i+j*5;
          const p=matrix.transformPoint({x:pts[k],y:1.5-pts[k+1],z:pts[k+2]});
          submit(p.x,p.y,p.z,pts[k+3]*w/256,pts[k+4]*h/256,layer,light);
        }
      }
    }
    for (const m of this.active) {
      const x = mix(m.ox, m.x),
        y = mix(m.oy, m.y),
        z = mix(m.oz, m.z);
      if (Math.hypot(x - eye[0], z - eye[2]) > far + 2) continue;
      // Include head, wool and animated limbs even at a section boundary.
      const mid=y+m.h*.5,dx=x-eye[0],dy=mid-eye[1],dz=z-eye[2];
      if(planes.some(([a,b,c,pad])=>a*dx+b*dy+c*dz < -pad*2/8.5))continue;
      let visible=false;
      for(let X=Math.floor((x-2)/16);X<=Math.floor((x+2)/16)&&!visible;X++)
        for(let Z=Math.floor((z-2)/16);Z<=Math.floor((z+2)/16)&&!visible;Z++){
          const mask=world.chunks.get(X+","+Z)?.seen;
          if(mask===undefined){visible=true;break;}
          for(let Y=Math.floor((mid-2-world.source.minY)/16);Y<=Math.floor((mid+2-world.source.minY)/16);Y++)
            if(Y<0||Y>=24||(mask&(1<<Y))){visible=true;break;}
        }
      if(!visible)continue;
      const light=world.entityLight(x,y+m.h*.85,z);
      const dir = mix(m.oldDir, m.dir)+zombieVillagerCureYaw(m,partial),
        neck = mix(m.oldNeck, m.neck),
        C = Math.cos(dir),
        S = Math.sin(dir);
      const phase =
        Math.cos((m.walk - m.speed * (1 - partial)) * 0.6662) * 1.4 * m.speed;
      const type=this.data.mobs.types[m.species];
      const modelScale=(m.species==="wither"?2:1)*(m.baby?.5:1);
      const wingPose=m.species==="ender_dragon"?liveDragonWingPose(m,partial):null;
      const tailPose=liveDragonTailPose(m,wingPose,partial);
      const neckPose=liveDragonNeckPose(m,wingPose,partial);
      const dragonPitch=wingPose?liveDragonRootPitch(m,partial):null;
      const dragonBob=liveDragonBodyBob(wingPose);
      const dragonYaw=wingPose?liveDragonBodyYaw(m,partial):null;
      const label=nameText(m.customName),inverted=upsideDown(label);
      const flippedHeight=m.h*(m.baby?.5:1)+.1,flipX=inverted?-1:1;
      const archer=archers.has(m.species);
      const glowStart=used;
      if(drawYoungHumanoid(world,m,{x,y,z,dir,neck,phase,inverted,light},submit)){
        if(m.glowingTicks>0&&used>glowStart)spectralGlowSpans.push([glowStart/10,(used-glowStart)/10]);
        continue;
      }
      const bowAngle=m.drawing?-Math.PI/2:-phase;
      if(archer&&legacyMobBow(m)){
        const id="minecraft:bow",spec=this.data.ranged[id];
        const frame=m.drawing?1+spec.thresholds.filter(v=>(m.drawing-1)/spec.duration>=v).length:0;
        const layer=this.data.textures.indexOf(spec.layers[frame]);
        const {rotation:r,translation:t,scale:s}=this.data.displayModels[id].thirdperson_righthand;
        const matrix=new DOMMatrix().translateSelf(x,y,z).rotateSelf(0,-dir/rad,0);
        if(inverted)matrix.translateSelf(0,flippedHeight,0).rotateSelf(0,0,180);
        matrix.scaleSelf(-1,-1,1).translateSelf(-.25,-1.375,0).rotateSelf(0,m.drawing?-0.1/rad:0,0).rotateSelf(bowAngle/rad,0,0)
          .rotateSelf(-90,0,0).rotateSelf(0,180,0).translateSelf(1/16,2/16,-10/16)
          .translateSelf(...t.map(n=>n/16)).rotateSelf(r[0],0,0).rotateSelf(0,r[1],0).rotateSelf(0,0,r[2]).scaleSelf(...s);
        for(const [X,Y,Z,u,v] of world.itemGeometry(layer)){
          const p=matrix.transformPoint({x:X,y:Y,z:Z});
          submit(p.x,p.y,p.z,u,v,layer,light);
        }
      }
      drawMobEquipment(world,m,{x,y,z,dir,neck,phase,modelScale,inverted,flippedHeight,archer,bowAngle,light},submit);
      const threshold=dragonDissolveThreshold(world,m,partial);
      for(const [modelId,baseSkin] of type[m.variant]??type.layers){
        const name=m.species==="rabbit"&&!m.baby&&label==="Toast"?"rabbit/rabbit_toast":baseSkin;
        if(m.species==="sheep"&&m.sheared===true&&modelId==="sheep#wool")continue;
        const baseTint=m.species==="sheep"&&modelId==="sheep#wool"?sheepWoolTint(this.data.dyeRGB,m,label,(m.renderAge??0)+partial):[1,1,1];
        const hurtFlash=m.hurtTicks>0;
        const creeperFlash=m.species==="creeper"&&m.fuse>0&&((m.fuse>>1)&1);
        const tint=creeperFlash?[2,2,2]:hurtFlash?[baseTint[0]*1.3,baseTint[1]*0.35,baseTint[2]*0.35]:baseTint;
        const dissolve=threshold>=0&&name===DRAGON_DISSOLVE_SKINS[0];
        const emissive=name.endsWith("_eyes");
        const model=models[modelId],layer=this.data.skins.indexOf(name);
        const bodyPitch=modelId==="ender_dragon"?dragonPitch:null;
        const bodyBob=modelId==="ender_dragon"?dragonBob:null;
        const bodyYaw=modelId==="ender_dragon"?dragonYaw:null,bodyC=bodyYaw?.C??C,bodyS=bodyYaw?.S??S;
        const [width,height]=this.data.mobs.textures[name];
        for (const [path, px, py, pz, points] of model) {
          const wing=wingPose&&modelId==="ender_dragon"?liveDragonWingAffine(wingPose,path,px,py,pz):null;
          const angle = archer&&path.endsWith("_arm") ? -(path==="/right_arm"?bowAngle:m.drawing?-Math.PI/2:phase) :
            undeadArms.has(m.species)&&path.endsWith("_arm") ? Math.PI/2 : path.includes("leg")
            ? /right_hind_leg|left_front_leg|right_leg/.test(path)
              ? phase
              : -phase
            : 0;
          const head=path.includes("head")?neck*flipX:0;
          const bone=wing??(neckPose&&modelId==="ender_dragon"?liveDragonNeckAffine(neckPose,path,px,py,pz):null)??(wingPose&&modelId==="ender_dragon"?liveDragonJawAffine(wingPose,path,px,py,pz,head):null)??(tailPose&&modelId==="ender_dragon"?liveDragonTailAffine(tailPose,path,px,py,pz):null);
          const ca = Math.cos(angle),
            sa = Math.sin(angle),
            ch = Math.cos(head),
            sh = Math.sin(head);
          for (let i = 0; i < points.length; i += 20) {

            for (let j = i; j < i + 20; j += 5) {
              const X = points[j] - px,
                Y = points[j + 1] - py,
                Z = points[j + 2] - pz;
              const localX = bone?bone[0]*points[j]+bone[1]*points[j+1]+bone[2]*points[j+2]+bone[3]:px + X * ch - Z * sh;
              const localZ = bone?bone[8]*points[j]+bone[9]*points[j+1]+bone[10]*points[j+2]+bone[11]:pz + (X * sh + Z * ch) * ca - Y * sa;
              const at=j-i;
              const localY=bone?bone[4]*points[j]+bone[5]*points[j+1]+bone[6]*points[j+2]+bone[7]:py+Y*ca+Z*sa;
              const bodyY=(bodyBob?localY*bodyBob.cos-localZ*bodyBob.s+bodyBob.dy:localY)*modelScale;
              const bodyZ=bodyBob?localY*bodyBob.s+localZ*bodyBob.cos+bodyBob.dz:localZ;
              if(bodyPitch){
                putLiveDragonPitchedVertex(face,at,bodyPitch,localX*flipX*modelScale,
                  inverted?flippedHeight-bodyY:bodyY,bodyZ*modelScale,x,y,z,bodyC,bodyS);
              }else{
                face[at]=x+(-localX*bodyC*flipX+bodyZ*bodyS)*modelScale;
                face[at+1]=y+(inverted?flippedHeight-bodyY:bodyY);
                face[at+2]=z+(-localX*bodyS*flipX-bodyZ*bodyC)*modelScale;
              }
              face[at+3]=points[j+3]*width/256;
              face[at+4]=points[j+4]*height/256;
            }
            const ux=face[5]-face[0],uy=face[6]-face[1],uz=face[7]-face[2],
              vx=face[10]-face[0],vy=face[11]-face[1],vz=face[12]-face[2];
            const nx = uy * vz - uz * vy,
              ny = uz * vx - ux * vz,
              nz = ux * vy - uy * vx;
            const nLen = Math.hypot(nx, ny, nz) || 1;
            const onx = -nx / nLen, ony = -ny / nLen, onz = -nz / nLen;
            const l0 = 0.1617 * onx + 0.8085 * ony - 0.5659 * onz;
            const l1 = -0.1617 * onx + (world.nether ? -0.8085 : 0.8085) * ony + 0.5659 * onz;
            const shade = emissive ? 1 : Math.min(1, (Math.max(0,l0) + Math.max(0,l1)) * 0.6 + 0.4);
            const backShade = dissolve ? Math.min(1,(Math.max(0,-l0)+Math.max(0,-l1))*.6+.4) : 0;
            const vLight = emissive ? -3900.5 : light - 0.5 * shade;
            if(used+60>vertices.length){
              const next=new Float32Array(vertices.length*2);
              next.set(vertices);vertices=this.vertexScratch=next;
            }
            if(dissolve)queueDragonDissolveEyes(world,face,order);
            for(const j of order){
              for(let k=0;k<5;k++)vertices[used++]=face[5*j+k];
              vertices[used++]=dissolve?DRAGON_DISSOLVE_LAYER:10000+layer;
              vertices[used++]=dissolve?backShade:tint[0];vertices[used++]=dissolve?threshold:tint[1];vertices[used++]=dissolve?1:tint[2];
              vertices[used++]=vLight;
            }
          }
        }
      }
      if(m.glowingTicks>0&&used>glowStart)spectralGlowSpans.push([glowStart/10,(used-glowStart)/10]);
    }
    if (!used) return;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, vertices.subarray(0,used), gl.STREAM_DRAW);
    for (let i = 0; i < 3; i++)
      gl.vertexAttribPointer(i, i === 2 ? 4 : 3, gl.FLOAT, false, 40, i * 12);
    gl.drawArrays(gl.TRIANGLES, 0, used / 10);
  }
}
