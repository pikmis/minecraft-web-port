// Java Edition 26.4 DragonSittingScanningPhase, no melee or charge target.
// Other targeting/turning and vanilla takeoff navigation belong to the
// caller. This explicit transient owner never spawns or repositions a mob.
import {DRAGON_SITTING_SCANNING} from "./dragon-phase-worker-landing.js";
export const DRAGON_TAKEOFF="takeoff";
const sessions=new WeakMap(),idleLimit=100;
const live=(world,m)=>!!(world?.end&&m?.species==="ender_dragon"&&m.spawnId
  &&world.endFight?.dragon===m.spawnId&&!world.endFight.killed
  &&!m.dragonDefeat&&!(m.health<=0)&&!world.entityPortals?.pending?.has(m));

export function armDragonQuietScan(world,m,landed,{proveNoTargets,onTakeoff,onUncertain}={}){
  if(!live(world,m)||m.dragonPhase!==DRAGON_SITTING_SCANNING||sessions.has(m)||
    landed?.phase!==DRAGON_SITTING_SCANNING||landed.scanTicks!==0||
    typeof proveNoTargets!=="function"||typeof onTakeoff!=="function"||typeof onUncertain!=="function")return false;
  sessions.set(m,{world,state:{...landed},lastTick:null,proveNoTargets,onTakeoff,onUncertain});
  m.goal=null;
  m.dy=0;
  m.speed=0;
  return true;
}

export function dragonQuietScanActive(world,m){
  const job=sessions.get(m);
  if(!job||job.world!==world)return false;
  if(!live(world,m)||m.dragonPhase!==DRAGON_SITTING_SCANNING){sessions.delete(m);return false;}
  return true;
}

export function dragonQuietScanState(m){
  const job=sessions.get(m);
  return job?{...job.state}:null;
}

export function tickDragonQuietScan(world,m){
  if(!dragonQuietScanActive(world,m))return false;
  const job=sessions.get(m),tick=world.time;
  m.goal=null;
  m.dy=0;
  m.speed=0;
  // Count actual game ticks, not interpolation frames, wall time or
  // the time-number difference. Two drivers cannot count the same tick.
  if(!Number.isSafeInteger(tick)||job.lastTick===tick)return true;
  job.lastTick=tick;
  // A positive proof must exclude both the scan target and the possible
  // long-range charge target. An unsupported tick is handed to the caller
  // without incrementing; the receiving controller owns that tick.
  if(job.proveNoTargets(world,m)!==true){
    sessions.delete(m);
    job.onUncertain(m,job.state);
    return true;
  }

  const scanTicks=job.state.scanTicks+1;
  if(scanTicks<idleLimit){
    job.state={...job.state,scanTicks};
    return true;
  }
  const state={...job.state,phase:DRAGON_TAKEOFF,flyTarget:null,scanTicks};
  m.dragonPhase=state.phase;
  sessions.delete(m);
  job.onTakeoff(m,state);
  return true;
}

// Optional compatibility handoff: accept a known loaded upward and
// lateral waypoint from the caller. The installed ordinary flyer moves
// from it on following ticks; we do not choose a route or change physics.
export function queueDragonTakeoffWaypoint(world,m,point){
  if(!live(world,m)||m.dragonPhase!==DRAGON_TAKEOFF||
     !Array.isArray(point)||point.length!==3||!point.every(Number.isFinite))return false;
  const [x,y,z]=point;
  if(!(y>m.y)||Math.hypot(x-m.x,z-m.z)<.5||
     world.noise&&!world.noise.hasBlockColumn(x,z))return false;
  m.goal=[x,z,y];
  return true;
}
