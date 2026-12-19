// Special proof for the freshly reloaded, stationary ATTACKING save
// only. Java does not serialize yRotA; the new entity starts at zero.
// Neither perched phase changes it. No use in an ordinary landing.
import {dragonPortScanYaw} from "./dragon-phase-worker-scanning-target.js";
import {liveDragonTailSample} from "./dragon-respawn-worker-tailpose.js";
import {dragonSittingAttackState,DRAGON_SITTING_FLAMING} from "./dragon-phase-worker-attacking.js";
import {FLAMING_HEAD_SOURCE,getFlamingCloudWitness} from "./dragon-phase-worker-flaming.js";

const sessions=new WeakMap(),f=Math.fround,rad=f(Math.PI/180),scale=10430.378350470453;
const xyz=m=>[m.x,m.y,m.z],same=(a,b)=>a.every((v,i)=>v===b[i]);
const activeHealth=(w,m)=>m.health??w.data?.mobs?.types?.ender_dragon?.max_health;
const wave=i=>{
  const k=i&65535;
  if(k===0||k===32768)return 0;
  if(k===16384)return 1;
  if(k===49152)return -1;
  return f(Math.sin(k/scale));
};

export function nativeStationaryReloadedHead(root,yaw){
  if(!Array.isArray(root)||root.length!==3||!root.every(Number.isFinite)||!Number.isFinite(yaw))return null;
  const a=f(f(yaw)*rad),j=Math.abs(a)*scale;
  const s=wave(Math.trunc(j+.5))*(a<0?-1:1),c=wave(Math.trunc(j+16384+.5));
  // Flat recorded y history makes native tilt exactly zero; the body
  // has proved zero turn accumulator after native-equivalent reload.
  return [root[0]+f(s*6.5),root[1]-1,root[2]+f(-c*6.5)];
}

export function proveRestoredStationaryAttack(world,m,verifyFreshAttackReload){
  if(world?.end!==true||world.creative!==false||m?.species!=="ender_dragon"||
    m.dragonPhase!=="sitting_attacking"||m.goal!=null||m.dragonDefeat||!(activeHealth(world,m)>0)||
    world.endFight?.killed!==false||world.endFight.dragon!==m.spawnId||
    world.animals?.all?.get(m.spawnId)!==m||!Number.isSafeInteger(world.time)||
    !xyz(m).every(Number.isFinite)||dragonPortScanYaw(m.dir)===null||
    sessions.has(m)||typeof verifyFreshAttackReload!=="function"||
    verifyFreshAttackReload(world,m)!==true)return false;
  sessions.set(m,{world,source:world.noise,fight:world.endFight,root:xyz(m),dir:m.dir,
    yaw:dragonPortScanYaw(m.dir),last:world.time,seen:0,valid:true,head:null});
  return true;
}

function current(w,m){
  const s=sessions.get(m);
  return s&&s.world===w&&s.source===w.noise&&s.fight===w.endFight?s:null;
}
export function recordRestoredFlameHeadTick(world,m){
  const s=current(world,m);
  if(!s?.valid)return false;
  const attack=dragonSittingAttackState(m),flame=getFlamingCloudWitness(m),total=s.seen+1;
  const legitimate=total<=40?m.dragonPhase==="sitting_attacking"&&attack?.attackingTicks===total&&attack.lastServer===world.time:
    m.dragonPhase===DRAGON_SITTING_FLAMING&&attack?.attackingTicks===41&&
      flame?.flameTicks===total-40&&flame.lastTick===world.time;
  if(!legitimate||world.time!==s.last+1||!same(s.root,xyz(m))||m.dir!==s.dir||
    m.goal!=null||m.dragonDefeat||!(activeHealth(world,m)>0)||world.animals?.all?.get(m.spawnId)!==m){
    s.valid=false;s.head=null;return false;
  }
  s.last=world.time;s.seen=total;
  if(total>=11){
    const y5=liveDragonTailSample(m,5,1)?.y,y10=liveDragonTailSample(m,10,1)?.y;
    if(y5!==s.root[1]||y10!==s.root[1]){s.valid=false;s.head=null;return false;}
    s.head={source:FLAMING_HEAD_SOURCE,tick:world.time,height:1,
      position:nativeStationaryReloadedHead(s.root,s.yaw),stationaryPhysicalTicks:total};
  }
  return true;
}

export function readRestoredFlameHead(world,m){
  const s=current(world,m);
  return s?.valid&&s.head?.tick===world.time-1&&same(s.root,xyz(m))&&s.dir===m.dir?s.head:null;
}

// Optional disposable witness renderer only. This ring marks the true
// descriptor center/radius, not vanilla cloud particles or effects.
// Dots use the stock debris renderer and never enter Animals.clouds.
export function putRestoredFlameDebugPreview(world,visual){
  if(visual?.kind!=="flaming-preview-only"||visual.radius!==5||
    !Array.isArray(world?.debris)||!visual.position?.every(Number.isFinite))return null;
  const [x,y,z]=visual.position;
  const dots=Array.from({length:25},(_,i)=>{
    const angle=(i-1)*Math.PI*2/24,r=i?visual.radius:0;
    const pos=[x+Math.cos(angle)*r,y+.06,z+Math.sin(angle)*r];
    return {flamePreview:true,dragon:true,age:0,life:190,
      pos,old:pos.slice(),size:.13,vel:[0,0,0],red:.8,blue:.95};
  });
  const own=new Set(dots);
  world.debris.push(...dots);
  return ()=>{world.debris=world.debris.filter(d=>!own.has(d));};
}
