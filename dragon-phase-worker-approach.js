// Opt-in browser compatibility driver for an already commanded LANDING.
// Vanilla has a separate path graph, velocity/turning model and noPhysics.
// Here we deliberately retain the browser's collision tests and movement
// caps: stand over the loaded target column, then descend without damage.
import {DRAGON_LANDING,beginDragonLanding,stepDragonLanding} from "./dragon-phase-worker-landing.js";

const sessions=new WeakMap(),turnCap=Math.PI/6,alignTolerance=1e-4;
const live=(world,m)=>!!(world?.end&&m?.species==="ender_dragon"&&m.spawnId
  &&world.endFight?.dragon===m.spawnId&&!world.endFight.killed
  &&!m.dragonDefeat&&!(m.health<=0)&&!world.entityPortals?.pending?.has(m));

export function armDragonApproach(world,m,{readPodiumBlock,onArrival,flameCount=0,scanTicks=0}={}){
  if(!live(world,m)||sessions.has(m)||typeof readPodiumBlock!=="function"||typeof onArrival!=="function")return false;
  if(m.dragonPhase!=null&&m.dragonPhase!=="landing_approach"&&m.dragonPhase!==DRAGON_LANDING)return false;
  const state=beginDragonLanding({flameCount,scanTicks});
  sessions.set(m,{world,state,readPodiumBlock,onArrival,status:"waiting-target"});
  m.dragonPhase=DRAGON_LANDING;
  // Only an explicit phase owner can claim the existing generic goal.
  m.goal=null;
  return true;
}

export function dragonApproachActive(world,m){
  const job=sessions.get(m);
  if(!job||job.world!==world)return false;
  if(!live(world,m)||m.dragonPhase!==DRAGON_LANDING){sessions.delete(m);return false;}
  return true;
}

export function dragonApproachState(m){
  const job=sessions.get(m);
  return job?{...job.state,status:job.status}:null;
}

export function tickDragonApproach(world,m,maxHorizontal,canFlyTo){
  if(!dragonApproachActive(world,m))return false;
  const job=sessions.get(m),state=stepDragonLanding(m,job.state,job.readPodiumBlock);
  job.state=state;
  m.goal=null;
  m.dy=0;
  let horizontal=0;
  const handled=status=>{
    job.status=status;
    const speed=m.speed??0;
    m.speed=speed+(Math.min(horizontal*4,1)-speed)*.4;
    m.walk=(m.walk??0)+m.speed;
    return true;
  };

  if(state.phase!==DRAGON_LANDING){
    m.dragonPhase=state.phase;
    sessions.delete(m);
    // The caller must take ownership of the next phase. Nothing here
    // implements time spent perched, and we never let generic AI run
    // on the transition tick itself.
    handled("arrived");
    job.onArrival(m,state);
    return true;
  }
  if(!state.flyTarget)return handled("waiting-target");
  if(!Number.isFinite(m.x)||!Number.isFinite(m.y)||!Number.isFinite(m.z))return handled("waiting-position");
  if(typeof canFlyTo!=="function")return handled("waiting-collision");

  const [tx,ty,tz]=state.flyTarget,dx=tx-m.x,dz=tz-m.z,distance=Math.hypot(dx,dz);
  if(m.y<ty)return handled("below-target");
  if(distance>alignTolerance){
    const targetDir=Math.atan2(-dx,dz),dir=Number.isFinite(m.dir)?m.dir:targetDir;
    const turn=Math.atan2(Math.sin(targetDir-dir),Math.cos(targetDir-dir));
    m.dir=dir+Math.min(turnCap,Math.max(-turnCap,turn));
    if(Math.abs(turn)>turnCap+1e-12)return handled("turning");
    if(!Number.isFinite(maxHorizontal)||maxHorizontal<=0)return handled("waiting-speed");
    const amount=Math.min(maxHorizontal,distance),x=m.x+dx*amount/distance,z=m.z+dz*amount/distance;
    if(!canFlyTo(x,m.y,z,true))return handled("blocked-align");
    m.x=x;m.z=z;horizontal=amount;
    return handled("aligning");
  }

  const y=Math.max(ty,m.y-.1); // existing browser falling-flight cap
  if(!canFlyTo(m.x,y,m.z,false))return handled("blocked-descent");
  m.y=y;
  // The strict arrival check reads this new position on the next tick.
  return handled("descending");
}
