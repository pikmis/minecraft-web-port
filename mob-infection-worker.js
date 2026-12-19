// Narrow prerequisite for Java 26.4 Zombie.killedEntity: real direct melee
// from an unarmed, adult ordinary zombie to an adult regular villager in
// contact range. Existing player targets take precedence. No infection roll,
// long-range path goal, armed combat, other zombie types or trade mechanics.
import {groundSight} from "./ground-nav.js";
const KIND=Symbol("ordinary-zombie-villager-contact");
const REACH=Math.sqrt(Math.fround(2.04))-Math.fround(.6); // Mob.DEFAULT_ATTACK_REACH
const state=new WeakMap(),frameCache=new WeakMap();
const specialEquipment=m=>!!(m.mainHand||m.offHand||m.bodyGear||Object.values(m.humanoidEquipment??{}).some(Boolean));
const activeStatus=(m,key)=>m.statusEffects?.["minecraft:"+key]?.duration>0;
const goodSource=m=>m?.species==="zombie"&&!m.baby&&!(m.health<=0)&&!specialEquipment(m)&&
  !activeStatus(m,"strength")&&!activeStatus(m,"weakness");
function goodTarget(m){
  return m?.species==="villager"&&!m.baby&&!(m.health<=0)&&!specialEquipment(m)&&
    !activeStatus(m,"resistance")&&!activeStatus(m,"absorption");
}
export function isOrdinaryZombieVillagerContact(victim,origin){
  return origin?.kind===KIND&&victim===origin.victim&&victim.species==="villager"&&!!origin.attacker;
}
function villagers(animals){
  // Animals creates a new active array every tick. Snapshot only villagers
  // once for this pass; validity & geometry are recomputed per action.
  const before=frameCache.get(animals);
  if(before?.frame===animals.active)return before.list;
  const list=[];
  for(const [id,m] of animals.all)if(m.species==="villager")list.push([id,m]);
  frameCache.set(animals,{frame:animals.active,list});
  return list;
}
function inReach(m,v){
  const reach=REACH+m.w*.5+v.w*.5;
  return Math.abs(m.x-v.x)<reach&&Math.abs(m.z-v.z)<reach&&m.y<v.y+v.h&&v.y<m.y+m.h;
}

export function tickZombieVillagerContact(animals,world,m,type,solid,rand=Math.random){
  if(!goodSource(m)||m.attackDelay>0||world.difficulty<1||world.entityPortals?.pending?.has(m))return null;
  const vType=animals.data.mobs.types.villager;
  if(!vType)return null;
  function usable(id,v){
    return animals.all.get(id)===v&&goodTarget(v)&&!world.entityPortals?.pending?.has(v)&&inReach(m,v)&&
      groundSight(world,solid,m.x,m.y+type.eye,m.z,v.x,v.y+vType.eye,v.z);
  }

  let opt=state.get(m);
  if(!opt)state.set(m,opt={target:null,select:true});
  if(opt.target&&!usable(...opt.target))opt.target=null;
  if(!opt.target){
    // Isolated branch only covers targets within actual reach; acquisition
    // follows the usual alternate selector cycle and one-in-five trial.
    const selecting=opt.select;opt.select=!selecting;
    if(!selecting)return null;
    let nearest=null,best=Infinity;
    for(const entry of villagers(animals)){
      const [id,v]=entry;
      if(!usable(id,v))continue;
      const d=(m.x-v.x)**2+(m.y+type.eye-v.y)**2+(m.z-v.z)**2;
      if(d<best){nearest=entry;best=d;}
    }
    if(!nearest||Math.floor(rand()*5)!==0)return null;
    opt.target=nearest;
  }
  const victim=opt.target[1],before=victim.health??vType.max_health;
  m.attackDelay=20;
  // ATTACK_DAMAGE against a naked villager is normally 3. Difficulty scaling
  // in Player.hurtServer must not leak into NPC-on-NPC melee.
  const damage=type.attack_damage;
  if(!(before>0)||!(damage>0)||victim.hurtTicks>0)return victim;
  victim.health=Math.max(0,before-damage);
  victim.lastHurt=damage;victim.hurtTicks=10;
  world.finishMobHit(victim,vType,{kind:KIND,attacker:m,victim});
  if(victim.health<=0)opt.target=null;
  return victim;
}
