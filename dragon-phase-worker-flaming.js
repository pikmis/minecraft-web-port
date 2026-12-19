// 26.4 first SittingFlaming cloud seam. No potion application, AEC
// registry write, bottling, fireball reuse or client mouth particles.
import {DRAGON_SITTING_FLAMING} from "./dragon-phase-worker-attacking.js";

const sessions=new WeakMap(),currentWorld=new WeakMap(),p=m=>[m.x,m.y,m.z];
const vec=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
const AIR=new Set(["minecraft:air","minecraft:cave_air","minecraft:void_air"]);

export const FLAMING_CLOUD_AGE=10;
export const FLAMING_END_AGE=200;
export const FLAMING_HEAD_SOURCE="26.4-authoritative-server-head-part";

// A readAir answer is the native isEmptyBlock predicate: water, lava,
// fire and non-colliding non-air states are not air. null means unknown.
export function planFlamingCloud(root,head,readAir){
  if(!vec(root)||!vec(head?.position)||head.height!==1||typeof readAir!=="function")return null;
  const [hx,hy,hz]=head.position,dx=hx-root[0],dz=hz-root[2],len=Math.sqrt(dx*dx+dz*dz);
  const x=hx+(len<Math.fround(1e-5)?0:dx/len)*5/2;
  const z=hz+(len<Math.fround(1e-5)?0:dz/len)*5/2;
  const initialY=hy+head.height*.5;
  if(Math.abs(initialY)>4096)return null;
  let y=initialY,fallBack=false,checked=0;
  while(true){
    const air=readAir(Math.floor(x),Math.floor(y),Math.floor(z));
    checked++;
    if(air===false)break;
    if(air!==true)return null;
    if(--y<0){y=initialY;fallBack=true;break;}
  }
  return {position:[x,Math.floor(y)+1,z],radius:5,duration:200,waitTime:20,reapplicationDelay:20,
    radiusOnUse:0,radiusPerTick:0,particle:"minecraft:dragon_breath",particlePower:1,
    potionDurationScale:.25,effect:"minecraft:instant_damage",initialY,fallBack,checked};
}

export function nativeEndFlamingAir(world,x,y,z){
  const n=world?.noise;
  if(world?.end!==true||world.maxY!==256||n?.dimension!=="minecraft:the_end"||
    n.generationVersion!==2||n.closed!==false||n.minY!==0||n.maxY!==256||typeof world.block!=="function"||
    ![x,y,z].every(Number.isSafeInteger)||!n.hasBlockColumn(x,z))return null;
  const c=n.chunks.get((x>>4)+","+(z>>4)),ix=c?.native?.indices;
  if(!ArrayBuffer.isView(ix)||ix.length<65536)return null;
  if(y<0||y>=256)return true; // known ordinary End build interval; native returns void air
  const block=world.block(x,y,z);
  if(typeof block!=="string"||!block.startsWith("minecraft:"))return null;
  return AIR.has(block);
}

export function stepFlamingCloudClock(state){
  if(state?.phase!==DRAGON_SITTING_FLAMING||!Number.isSafeInteger(state.flameTicks)||
    state.flameTicks<0||state.flameTicks>=FLAMING_END_AGE)return {state,event:null};
  const next={...state,flameTicks:state.flameTicks+1};
  return {state:next,event:next.flameTicks===FLAMING_CLOUD_AGE?"spawn":
    next.flameTicks===FLAMING_END_AGE?"phase-end":null};
}

function sameFight(w,m){
  return w?.end===true&&w.endFight?.killed===false&&w.endFight.dragon===m?.spawnId&&
    m?.species==="ender_dragon"&&w.animals?.all?.get(m.spawnId)===m&&!(m.health<=0)&&!m.dragonDefeat;
}
function current(w,m){
  const s=sessions.get(m);
  return s&&s.world===w&&s.source===w.noise&&s.fight===w.endFight?s:null;
}
export function armFlamingCloudWitness(world,dragon,options={}){
  if(!sameFight(world,dragon)||dragon.dragonPhase!=="sitting_attacking"||sessions.has(dragon)||
    options.readHeadPart!=null&&typeof options.readHeadPart!=="function"||
    options.publishVisual!=null&&typeof options.publishVisual!=="function")return false;
  const s={world,source:world.noise,fight:world.endFight,dragon,options,state:null,status:"awaiting-flaming",
    lastTick:null,spawnTick:null,descriptor:null,dispose:null,active:false};
  sessions.set(dragon,s);currentWorld.set(world,s);return true;
}
export function getFlamingCloudWitness(dragon){
  const s=sessions.get(dragon);
  return s?{...s.state,status:s.status,lastTick:s.lastTick,spawnTick:s.spawnTick,
    descriptor:s.descriptor,active:s.active}:null;
}
function end(s,status){
  if(s.dispose){const dispose=s.dispose;s.dispose=null;dispose();}
  s.active=false;s.status=status;
}
export function sweepFlamingCloudWitness(world){
  const s=world&&currentWorld.get(world);
  if(!s||!s.active)return false;
  if(!current(world,s.dragon)||!sameFight(world,s.dragon)){
    end(s,"owner-gone");return true;
  }
  if(s.dragon.dragonPhase!==DRAGON_SITTING_FLAMING){
    end(s,"phase-left");return true;
  }
  return false;
}
export function flamingCloudWitnessOwned(world,dragon){
  const s=current(world,dragon);
  return Boolean(s?.active&&sameFight(world,dragon)&&dragon.dragonPhase===DRAGON_SITTING_FLAMING);
}
export function beginFlamingAfterWarmup(world,dragon,handoff){
  const s=current(world,dragon);
  if(!s||s.state||!sameFight(world,dragon)||dragon.dragonPhase!==DRAGON_SITTING_FLAMING||
    handoff?.phase!==DRAGON_SITTING_FLAMING||handoff.attackingTicks!==41||handoff.firstFlameCount!==1||
    handoff.flameTicksAtBegin!==0||handoff.tickNewPhaseNow!==true||handoff.tick!==world.time)return false;
  s.active=true;s.state={phase:DRAGON_SITTING_FLAMING,flameCount:1,flameTicks:0};
  s.status="warming";return tickFlamingCloudWitness(world,dragon);
}

export function tickFlamingCloudWitness(world,dragon){
  if(!flamingCloudWitnessOwned(world,dragon))return false;
  const s=current(world,dragon),tick=world.time;
  if(!Number.isSafeInteger(tick)||s.lastTick===tick||s.state.flameTicks>=FLAMING_END_AGE)return true;
  s.lastTick=tick;
  const event=stepFlamingCloudClock(s.state);
  s.state=event.state;
  if(event.event==="phase-end"){
    if(s.dispose){const f=s.dispose;s.dispose=null;f();}
    s.status="phase-end-owner-needed"; // no stock flyer or improvised next phase
    return true;
  }
  if(event.event!=="spawn")return true;
  s.spawnTick=tick;
  const head=s.options.readHeadPart?.(world,dragon);
  if(head?.source!==FLAMING_HEAD_SOURCE||head.tick!==tick-1||!vec(head.position)||head.height!==1){
    s.status="missing-authoritative-head";
    return true; // once only at native age 10; never deliver a late invented cloud
  }
  const plan=planFlamingCloud(p(dragon),head,(x,y,z)=>nativeEndFlamingAir(world,x,y,z));
  if(!plan){s.status="spawn-column-unknown";return true;}
  s.descriptor=plan;
  if(typeof s.options.publishVisual!=="function"){s.status="visual-owner-needed";return true;}
  // Pass only non-damaging visual metadata, with a required disposal
  // handle. Never add to Animals.clouds or enable player inventory use.
  const visual={kind:"flaming-preview-only",position:[...plan.position],radius:plan.radius,
    waitTime:plan.waitTime,particle:plan.particle,particlePower:plan.particlePower};
  const dispose=s.options.publishVisual(visual,dragon);
  if(typeof dispose!=="function"){s.status="visual-sink-rejected";return true;}
  s.dispose=dispose;s.status="visual-published";
  return true;
}
