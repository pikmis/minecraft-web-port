// 26.4 SittingAttacking only: server post-increment and the separate
// client growl rule. No Flaming body, particle, cloud, damage or AI.
import {DRAGON_SITTING_ATTACKING} from "./dragon-phase-worker-scanning-target.js";
export const DRAGON_SITTING_FLAMING="sitting_flaming";
export const ATTACK_ROAR_ID="entity.ender_dragon.growl";
const f=Math.fround,floats=16777216,rad=Math.PI/180;
const alive=(w,m)=>w?.end===true&&w.endFight?.killed===false&&w.endFight.dragon===m?.spawnId&&
  m?.species==="ender_dragon"&&w.animals?.all?.get(m.spawnId)===m&&m.dragonPhase===DRAGON_SITTING_ATTACKING&&
  !m.dragonDefeat&&!(m.health<=0)&&m.goal==null&&[m.x,m.y,m.z].every(Number.isFinite);
const sessions=new WeakMap();

export function beginDragonSittingAttack(flameCount=0){
  return Number.isSafeInteger(flameCount)&&flameCount>=0?
    {phase:DRAGON_SITTING_ATTACKING,attackingTicks:0,flameCount}:null;
}
export function stepDragonSittingAttack(state){
  if(state?.phase!==DRAGON_SITTING_ATTACKING||!Number.isSafeInteger(state.attackingTicks)||
    state.attackingTicks<0||state.attackingTicks>40)return state;
  return {...state,attackingTicks:state.attackingTicks+1,
    phase:state.attackingTicks>=40?DRAGON_SITTING_FLAMING:DRAGON_SITTING_ATTACKING};
}

export function nativeDragonAttackRoar(position,roll){
  if(!Array.isArray(position)||position.length!==3||!position.every(Number.isFinite)||
    !Number.isFinite(roll)||roll<0||roll>=1||!Number.isInteger(roll*floats))return null;
  return {event:ATTACK_ROAR_ID,position:[...position],source:"hostile",rawVolume:2.5,
    pitch:f(f(.8)+f(f(.3)*roll)),distanceDelay:false,attenuationDistance:40};
}

// Browser projection of the native linear cutoff/reference distance,
// clamped source volume, and camera stereo balance. Browser stereo
// panning is not a claim of OpenAL listener/HRTF output parity.
export function dragonAttackRoarMix(cue,eye,yaw){
  if(cue?.event!==ATTACK_ROAR_ID||!Array.isArray(eye)||eye.length!==3||
    !eye.every(Number.isFinite)||!Number.isFinite(yaw))return null;
  const [dx,dy,dz]=cue.position.map((v,i)=>v-eye[i]),range=cue.attenuationDistance;
  const d=Math.hypot(dx,dy,dz);
  if(!(d<range))return null;
  const a=yaw*rad,pan=d?Math.max(-1,Math.min(1,-(dx*Math.cos(a)+dz*Math.sin(a))/d)):0;
  return [cue.event,Math.min(1,cue.rawVolume)*Math.max(0,1-d/range),cue.pitch,pan];
}

function begin(w,m,opts){
  if(!alive(w,m)||sessions.has(m)||typeof opts?.nextClientFloat!=="function"||
    typeof opts.acceptFlamingBoundary!=="function"||opts.onRoar!=null&&typeof opts.onRoar!=="function")return false;
  sessions.set(m,{w,source:w.noise,fight:w.endFight,opts,clock:beginDragonSittingAttack(),
    status:"armed",lastServer:null,lastClient:null,roars:0,active:true,handoff:null});
  return true;
}
export function armDragonSittingAttack(w,m,confirmed,opts={}){
  return confirmed?.phase===DRAGON_SITTING_ATTACKING&&Number.isSafeInteger(confirmed.scanTicks)&&
    confirmed.scanTicks>=26&&confirmed.tickNewPhaseNow===true&&confirmed.flameCount===0&&begin(w,m,opts);
}
export function restoreKnownDragonSittingAttack(w,m,hasVerifiedSavedPhase,opts={}){
  return typeof hasVerifiedSavedPhase==="function"&&hasVerifiedSavedPhase(w,m)===true&&begin(w,m,opts);
}
export function dragonSittingAttackOwned(w,m){
  const s=sessions.get(m);
  return Boolean(s?.active&&s.w===w&&s.source===w.noise&&s.fight===w.endFight&&alive(w,m));
}
export function dragonSittingAttackState(m){
  const s=sessions.get(m);
  return s?{...s.clock,status:s.status,lastServer:s.lastServer,lastClient:s.lastClient,
    roars:s.roars,active:s.active,handoff:s.handoff}:null;
}

// A client tick observes a phase, not a render frame or a raw elapsed
// server count. On the local single-player bridge below this is called
// after the server phase change. No assumption about multiplayer
// delivery timing goes into the growl rule, and it uses distinct RNG.
export function tickDragonAttackClient(w,m,playCue){
  const s=sessions.get(m),tick=w.time;
  if(!dragonSittingAttackOwned(w,m)||s.status==="flame-owner-needed"||
    !Number.isSafeInteger(tick)||s.lastClient===tick)return false;
  s.lastClient=tick;
  const cue=nativeDragonAttackRoar([m.x,m.y,m.z],s.opts.nextClientFloat());
  if(!cue)return false;
  const eye=[w.x,w.y+(Number.isFinite(w.cameraHeight)?w.cameraHeight:w.eyeHeight),w.z];
  const mix=dragonAttackRoarMix(cue,eye,w.yaw);
  s.roars++;
  s.opts.onRoar?.(cue,mix,tick);
  if(mix&&typeof playCue==="function")playCue(...mix);
  return true;
}

export function tickDragonSittingAttack(w,m,playCue){
  if(!dragonSittingAttackOwned(w,m))return false;
  const s=sessions.get(m),tick=w.time;
  if(!Number.isSafeInteger(tick)||s.lastServer===tick||s.status==="flame-owner-needed")return true;
  s.lastServer=tick;
  const next=stepDragonSittingAttack(s.clock);
  if(next.phase===DRAGON_SITTING_FLAMING){
    const transition={...next,firstFlameCount:next.flameCount+1,flameTicksAtBegin:0,
      tickNewPhaseNow:true,nativeFirstFlameTick:1,tick:w.time};
    s.handoff=transition;
    if(s.opts.acceptFlamingBoundary(m,transition)!==true){
      s.clock={...next,phase:DRAGON_SITTING_ATTACKING};
      s.status="flame-owner-needed";
      return true; // Freeze the unsupported boundary, not the stock generic AI.
    }
    s.clock=next;s.status="flaming-handoff";s.active=false;m.dragonPhase=next.phase;
    return true; // exact state handoff, no simulation of Flaming tick 1+
  }
  s.clock=next;s.status="roaring";
  tickDragonAttackClient(w,m,playCue);
  return true;
}
