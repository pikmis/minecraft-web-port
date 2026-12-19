// Narrow staged natural choice: ordinary End, single Creative/no combat target,
// proved zero cached spike crystals, native initial HoldingPattern then real LandingApproach.
// The browser flyer/landing compatibility movement remains. Not attached to the live game.
import {bindDragonFightCrystalCache,dragonFightCrystalCacheState,dragonFightPhaseCrystalCount,tickDragonFightCrystalCache} from "./dragon-phase-worker-fightcount-cache.js";
import {makeDragonNoLeavesHeightProvider} from "./dragon-phase-worker-heightmap.js";
import {buildDragonPathGraph,closestDragonPathNode} from "./dragon-phase-worker-pathgraph.js";
import {searchDragonPath} from "./dragon-phase-worker-pathsearch.js";
import {makeDragonRouteCursor,dragonRouteRefresh,stepDragonRouteCursor} from "./dragon-phase-worker-route.js";
import {DRAGON_HOLDING_PATTERN,DRAGON_LANDING_APPROACH,zeroCrystalHoldingLanding} from "./dragon-phase-worker-holding.js";
import {armDragonApproach} from "./dragon-phase-worker-approach.js";

const H=DRAGON_HOLDING_PATTERN,A=DRAGON_LANDING_APPROACH;
const sessions=new WeakMap(),actors=new WeakMap();
const pos=m=>[m.x,m.y,m.z];
const floorMod12=n=>(n%12+12)%12;

// The attached-fight HoldingPattern uses >=0 here, not >0 like some
// other phases. Hence this native candidate is in the outer ring even
// when A* can only expand middle/inner nodes. Partial paths are real.
export function quietZeroCrystalHoldingDestination(start,clockwise,roll8){
  if(!Number.isInteger(start)||start<0||start>=24||typeof clockwise!=="boolean"||
    !Number.isInteger(roll8)||roll8<0||roll8>=8)return null;
  let dest=start;
  if(!roll8){clockwise=!clockwise;dest+=6;}
  dest+=clockwise?1:-1;
  return {endIndex:floorMod12(dest),clockwise};
}

// The older pure cursor accepts graph nodes only. This thin adapter
// preserves the actual distinct appended podium node produced by A*;
// no caller can fabricate an already-finished Path or a direct landing.
export function makeQuietLandingApproachCursor(route,podium){
  if(route?.indices?.at(-1)!==-1||route.points?.length<2||!Array.isArray(podium)||podium.length!==3||
    !podium.every(Number.isSafeInteger)||podium[1]<0||podium[1]>256||
    !route.points.at(-1)?.every((v,i)=>v===podium[i]))return null;
  const base=makeDragonRouteCursor({...route,points:route.points.slice(0,-1),indices:route.indices.slice(0,-1)});
  if(!base)return null;
  return Object.freeze({...base,points:Object.freeze([...base.points,Object.freeze([...podium])]),
    indices:Object.freeze([...base.indices,-1])});
}

function compatible(world,m){
  return world?.end===true&&world.creative===true&&m?.species==="ender_dragon"&&
    world.endFight?.killed===false&&!world.endFight.ritual&&world.endFight.dragon===m.spawnId&&
    world.animals?.all?.get(m.spawnId)===m&&!(m.health<=0)&&!m.dragonDefeat&&!m.sitting&&!m.playerTarget&&
    pos(m).every(Number.isFinite)&&!world.entityPortals?.pending?.has(m);
}
const current=world=>{
  const f=world?.endFight,s=f&&sessions.get(f);
  return s&&s.world===world&&s.source===world.noise?s:null;
};
const signal=(s,kind,data={})=>s.options.onEvent?.({kind,tick:s.world.time,...data});

export function bindQuietNaturalDragonEntry(world,options={}){
  const f=world?.endFight,m=f&&world.animals?.all?.get(f.dragon);
  if(!compatible(world,m)||m.dragonPhase!=null||sessions.has(f)||
    typeof options.nextInt!=="function"||typeof options.nextFloat!=="function"||
    options.onEvent!=null&&typeof options.onEvent!=="function"||
    !bindDragonFightCrystalCache(world,options))return false;
  const s={world,f,source:world.noise,m,options,clockwise:false,phase:"waiting",cursor:null,target:null,
    graph:null,lastTick:null,blocked:{},height:makeDragonNoLeavesHeightProvider(world,options.heightOptions)};
  sessions.set(f,s);actors.set(m,s);
  return true; // no phase, goal, position or RNG mutation here
}

export function tickQuietPreDragonFightCache(world){
  return current(world)?tickDragonFightCrystalCache(world):false;
}
export function quietNaturalEntryState(world){
  const s=current(world);
  return s?{phase:s.phase,target:s.target,cursor:s.cursor,clockwise:s.clockwise,
    lastTick:s.lastTick,blocked:{...s.blocked},cache:dragonFightCrystalCacheState(world)}:null;
}
export function noteQuietDragonRouteBlock(m,axis,kind){
  const s=actors.get(m);
  if(s?.phase===H||s?.phase===A)s.blocked[axis]=kind;
}

function stop(s,reason){
  if(s.m.dragonPhase===H||s.m.dragonPhase===A)delete s.m.dragonPhase;
  s.phase="stopped";s.target=null;signal(s,"fallback",{reason});
  return null;
}
function build(s,phase,query,podium=null){
  const {route}=searchDragonPath(s.graph,query)??{route:null};
  s.cursor=phase===H?makeDragonRouteCursor(route):makeQuietLandingApproachCursor(route,podium);
  signal(s,"route",{phase,query,route,graph:s.graph,cursorReady:!!s.cursor});
  return s.cursor;
}

function issue(s,guard){
  const at=pos(s.m),rolls=[];
  const event=stepDragonRouteCursor(s.cursor,at,{authority:true},()=>{
    const r=s.options.nextFloat();rolls.push(r);return r;
  });
  if(event.status!=="issued"||rolls.length!==1)return stop(s,"invalid-native-waypoint");
  s.cursor=event.cursor;s.target=event.cursor.target;
  const next=s.cursor.nextNodeIndex;
  signal(s,"waypoint",{phase:s.phase,position:at,target:s.target,roll:rolls[0],
    reason:guard.reason,distanceSquared:guard.distanceSquared,index:s.cursor.indices[next-1],
    nextNodeIndex:next,nodeCount:s.cursor.points.length});
  return {target:s.target};
}

function tickHolding(s,guard){
  if(s.cursor&&s.cursor.nextNodeIndex>=s.cursor.points.length){
    // Native reads the true podium first, then asks this exact branch.
    const podiumY=s.height(0,0);
    if(!Number.isSafeInteger(podiumY))return stop(s,"podium-unknown");
    const previous=s.cursor,target=s.target,p=pos(s.m);
    const decision=zeroCrystalHoldingLanding({phase:H,fightActive:true,spikeCrystals:0,position:p,target,
      path:{nodeCount:previous.points.length,nextNodeIndex:previous.nextNodeIndex}},s.options.nextInt);
    if(!decision)return stop(s,"invalid-holding-completion");
    signal(s,"holding-complete",{position:p,target,distanceSquared:guard.distanceSquared,
      nodeCount:previous.points.length,nextNodeIndex:previous.nextNodeIndex,partial:previous.partial,...decision});
    if(decision.requestedPhase===A){
      s.phase=A;s.m.dragonPhase=A;s.target=null;s.cursor=null;
      // Java ticks the new phase before movement on this transition tick.
      return tickApproach(s,dragonRouteRefresh(null,p),[0,podiumY,0],true);
    }
    // Quiet one-player Creative case has no candidate to strafe. On a
    // missed landing roll, replace the path this tick; never retry the
    // same exhausted cursor as a new lottery.
  }
  if(!s.cursor||s.cursor.nextNodeIndex>=s.cursor.points.length){
    const startIndex=closestDragonPathNode(s.graph,...pos(s.m),0);
    const roll=s.options.nextInt(8),dest=quietZeroCrystalHoldingDestination(startIndex,s.clockwise,roll);
    if(!dest)return stop(s,"invalid-native-route-choice");
    s.clockwise=dest.clockwise;
    signal(s,"holding-choice",{startIndex,...dest,bound:8,roll});
    build(s,H,{startIndex,endIndex:dest.endIndex,upperCrystals:0});
    if(!s.cursor)return {target:s.target}; // native retries null path when the guard next runs
  }
  if(s.cursor.nextNodeIndex>=s.cursor.points.length)return {target:s.target};
  return issue(s,guard);
}

function tickApproach(s,guard,podium=null,sameTickAsHolding=false){
  if(!s.cursor||s.cursor.nextNodeIndex>=s.cursor.points.length){
    const y=podium?.[1]??s.height(0,0);
    if(!Number.isSafeInteger(y))return stop(s,"podium-unknown");
    const startIndex=closestDragonPathNode(s.graph,...pos(s.m),0);
    const endIndex=closestDragonPathNode(s.graph,40,y,0,0);
    if(!build(s,A,{startIndex,endIndex,upperCrystals:0,finalNode:[0,y,0]},[0,y,0]))
      return stop(s,"native-approach-path-unavailable");
    // A one-leg Approach could transition on its first same-world-tick
    // callback; Java then still uses the second phase's target that tick.
    // This compatibility slice only supports a real multileg Approach.
    if(sameTickAsHolding&&s.cursor.points.length<3)return stop(s,"single-leg-approach-outside-slice");
  }
  const motion=issue(s,guard);
  if(!motion)return null;
  if(s.cursor.nextNodeIndex<s.cursor.points.length)return motion;
  const final=s.cursor.points.at(-1);
  if(s.cursor.indices.at(-1)!==-1||s.cursor.issuedIndex!==s.cursor.points.length-1)
    return stop(s,"native-terminal-not-issued");
  if(!armDragonApproach(s.world,s.m,{
    readPodiumBlock:()=>{const y=s.height(0,0);return Number.isSafeInteger(y)?[0,y,0]:null;},
    onArrival:(m,next)=>{s.phase="arrived";signal(s,"arrived",{position:pos(m),state:next});}
  }))return stop(s,"landing-handoff-unavailable");
  s.phase="landing";
  signal(s,"landing-entered",{position:pos(s.m),terminalNode:final,issuedTarget:s.target,
    nextNodeIndex:s.cursor.nextNodeIndex,nodeCount:s.cursor.points.length});
  // The actual compatibility LANDING driver owns movement this tick.
  return {target:null};
}

export function beginQuietNaturalDragonTick(world,m){
  const s=current(world);
  if(!s||s.m!==m||s.phase==="stopped"||s.phase==="landing"||s.phase==="arrived")return null;
  if(s.lastTick===world.time)return {target:null};
  if(!Number.isSafeInteger(world.time))return null;
  s.lastTick=world.time;s.blocked={};
  if(!compatible(world,m)||(s.phase==="waiting"?m.dragonPhase!=null:m.dragonPhase!==s.phase)||
    dragonFightPhaseCrystalCount(world,m)!==0){
    return s.phase==="waiting"?null:stop(s,"quiet-zero-authority-lost");
  }
  const guard=dragonRouteRefresh(s.target,pos(m));
  if(!guard)return stop(s,"invalid-position");
  if(guard.reason===null)return {target:s.target};
  const verified=buildDragonPathGraph(s.height);
  if(!verified)return s.phase==="waiting"?null:stop(s,"heightmap-unknown");
  s.graph??=verified; // native graph is cached once built, not replanned for existing nodes
  if(s.phase==="waiting"){
    s.phase=H;m.dragonPhase=H;signal(s,"holding-start",{position:pos(m),cache:dragonFightCrystalCacheState(world)});
  }
  return s.phase===H?tickHolding(s,guard):tickApproach(s,guard);
}
