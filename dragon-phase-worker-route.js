// One explicitly requested, authoritative A* route. No automatic HoldingPattern
// entry, choice of destination, landing lottery, physics replacement or save state.
import {buildDragonPathGraph,closestDragonPathNode} from "./dragon-phase-worker-pathgraph.js";
import {searchDragonPath} from "./dragon-phase-worker-pathsearch.js";
import {makeDragonNoLeavesHeightProvider} from "./dragon-phase-worker-heightmap.js";
import {dragonFightCrystalSnapshot} from "./dragon-phase-worker-crystalcount.js";

const sessions=new WeakMap(),f=Math.fround,floats=16777216;
const vec=v=>Array.isArray(v)&&v.length===3&&
  Number.isFinite(v[0])&&Number.isFinite(v[1])&&Number.isFinite(v[2]);
const intVec=v=>vec(v)&&v.every(Number.isSafeInteger)&&v[1]>=0&&v[1]<=271;
const nodeIndex=v=>Number.isInteger(v)&&v>=0&&v<24;

// Native Path.advance() is called once when the path is found. A later
// advance is on issuing a target, not on reaching that target physically.
export function makeDragonRouteCursor(route){
  if(!Array.isArray(route?.points)||!Array.isArray(route?.indices)||!route.points.length||
    route.points.length!==route.indices.length||typeof route.partial!=="boolean")return null;
  const points=[],indices=[];
  for(const [i,p] of route.points.entries()){
    if(!intVec(p)||!nodeIndex(route.indices[i]))return null; // holding-style graph route, no approach final node
    points.push(Object.freeze([...p]));indices.push(route.indices[i]);
  }
  return Object.freeze({points:Object.freeze(points),indices:Object.freeze(indices),partial:route.partial,
    nextNodeIndex:1,target:null,issuedIndex:null});
}

export function dragonRouteRefresh(target,position,{horizontalCollision=false,verticalCollision=false}={}){
  if(!vec(position)||target!==null&&!vec(target))return null;
  let distanceSquared=0;
  if(target){
    const dx=position[0]-target[0],dy=position[1]-target[1],dz=position[2]-target[2];
    distanceSquared=dx*dx+dy*dy+dz*dz;
  }
  const reason=target===null?"no-target":distanceSquared<100?"near":distanceSquared>22500?"far":
    horizontalCollision===true?"horizontal-collision":verticalCollision===true?"vertical-collision":null;
  return {distanceSquared,reason};
}

export function stepDragonRouteCursor(cursor,position,options={},nextFloat){
  const guard=cursor&&dragonRouteRefresh(cursor.target,position,options);
  if(!guard)return {cursor,status:"invalid",distanceSquared:null,reason:null};
  const result=(status,c=cursor)=>({cursor:c,status,...guard});
  if(guard.reason===null)return result("hold");
  if(options.authority!==true)return result("unknown");
  const i=cursor.nextNodeIndex;
  if(i>=cursor.points.length)return result("exhausted");
  if(typeof nextFloat!=="function")return result("invalid");
  const roll=nextFloat(); // exactly Java RandomSource.nextFloat's 24-bit grid
  if(!Number.isFinite(roll)||roll<0||roll>=1||!Number.isInteger(roll*floats))return result("invalid");
  const [x,y,z]=cursor.points[i];
  const target=Object.freeze([x,f(f(y)+f(roll*20)),z]);
  return result("issued",Object.freeze({...cursor,target,issuedIndex:i,nextNodeIndex:i+1}));
}

function live(world,m){
  return world?.end===true&&m?.species==="ender_dragon"&&m.spawnId!=null&&
    world.endFight?.dragon===m.spawnId&&!world.endFight.killed&&!world.endFight.ritual&&
    world.animals?.all?.get(m.spawnId)===m&&!m.dragonDefeat&&!(m.health<=0)&&!m.sitting&&
    (m.dragonPhase==null||m.dragonPhase==="holding_pattern")&&!world.entityPortals?.pending?.has(m);
}
const position=m=>[m.x,m.y,m.z];

function snapshot(world,options){
  const count=dragonFightCrystalSnapshot(world,options);
  if(!count)return null;
  const graph=buildDragonPathGraph(makeDragonNoLeavesHeightProvider(world,options.heightOptions));
  if(!graph)return null;
  return {graph,upperCrystals:count.count};
}

// Explicit request only. unknown/no-path/singleton return false without
// touching the stock goal, coordinates, phase, or consuming route RNG.
// m.goal is never used as storage for native nodes.
export function armDragonPathRoute(world,m,endIndex,options={}){
  if(!live(world,m)||!vec(position(m))||!nodeIndex(endIndex)||
    typeof options.nextFloat!=="function"||sessions.get(m)?.active)return false;
  const observed=snapshot(world,options);
  if(!observed)return false;
  const {graph,upperCrystals}=observed,startIndex=closestDragonPathNode(graph,m.x,m.y,m.z,upperCrystals);
  if(startIndex===null)return false;
  const found=searchDragonPath(graph,{startIndex,endIndex,upperCrystals});
  const cursor=makeDragonRouteCursor(found?.route);
  if(!cursor||cursor.points.length<2)return false;
  sessions.set(m,{active:true,status:"prepared",cursor,options,world,noise:world.noise,fight:world.endFight,
    startIndex,endIndex,upperCrystals,graph,lastTick:null,distanceSquared:null,reason:null,blocked:{}});
  return true;
}

export function dragonPathRouteState(m){
  const s=sessions.get(m);
  if(!s)return null;
  const {active,status,cursor,startIndex,endIndex,upperCrystals,graph,lastTick,distanceSquared,reason,blocked}=s;
  return {active,status,cursor,startIndex,endIndex,upperCrystals,graph,lastTick,distanceSquared,reason,blocked:{...blocked}};
}

// Invoked by the stock flyer immediately before movement. Supplying no
// native collision flag means the compatibility flyer is testing only
// the geometric guard; opt-in hosts may supply genuine H/V flags later.
// Blocked or unloaded movement is reported separately, never spoofed
// into the Java guard. No real phase transition is owned here.
export function beginDragonPathRouteTick(world,m){
  const s=sessions.get(m);
  if(!s?.active)return null;
  if(s.world!==world||s.noise!==world.noise||s.fight!==world.endFight||!live(world,m)||
    !Number.isSafeInteger(world.time)){
    s.active=false;s.status="fallback";s.reason="lost-owner";return null;
  }
  if(s.lastTick===world.time)return {target:null,duplicateTick:true};
  s.lastTick=world.time;s.blocked={};
  const p=position(m),collisions=s.options.readNativeCollisions?.(world,m)??{};
  const guard=dragonRouteRefresh(s.cursor.target,p,collisions);
  // Like native, don't re-plan a path already issued. Before any new
  // waypoint/retarget/completion, re-check count and that all graph heights
  // are still authoritative. A known edit need not replace a cached path.
  const authority=guard?.reason!=null&&snapshot(world,s.options)!==null;
  const event=stepDragonRouteCursor(s.cursor,p,{...collisions,authority},s.options.nextFloat);
  s.cursor=event.cursor;s.status=event.status;s.reason=event.reason;s.distanceSquared=event.distanceSquared;
  if(event.status==="unknown"||event.status==="invalid"){
    s.active=false;s.status="fallback";s.reason=event.status==="unknown"?"authority-unknown":"invalid-cursor";
    return null; // unmodified stock goal/flyer can run, no route draw on unknown
  }
  if(event.status==="exhausted"){
    s.active=false;
    // Do not move on the terminal tick; a later phase owner may take
    // this observation and make its own decision for that tick.
    return {target:null,exhausted:true};
  }
  return {target:s.cursor.target};
}

export function noteDragonPathRouteBlock(m,axis,kind){
  const s=sessions.get(m);
  if(s?.active&&(axis==="horizontal"||axis==="vertical")&&
    (kind==="solid"||kind==="unloaded"||kind==="occupied"))s.blocked[axis]=kind;
}
