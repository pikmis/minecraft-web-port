// Narrow staged owner: one first native Holding waypoint from the cold,
// ordinary End fight. Never arm on a loaded/restored/compatible flyer.
// No registration or declaration of later Holding/Landing/Flaming behavior.
import {DRAGON_PATH_COLUMNS,buildDragonPathGraph,closestDragonPathNode} from "./dragon-phase-worker-pathgraph.js";
import {searchDragonPath} from "./dragon-phase-worker-pathsearch.js";
import {makeDragonNoLeavesHeightProvider} from "./dragon-phase-worker-heightmap.js";
import {makeDragonRouteCursor,stepDragonRouteCursor,dragonRouteRefresh} from "./dragon-phase-worker-route.js";
import {quietZeroCrystalHoldingDestination} from "./dragon-phase-worker-natural-entry.js";
import {stepNativeDragonClearTargetMotion,wrapNativeDragonYaw} from "./dragon-phase-worker-mover.js";
import {createDragonHeadPartBridge,projectNativeDragonHeadParts} from "./dragon-phase-worker-headpart.js";

const H="holding_pattern",air="minecraft:air",rad=Math.PI/180,f=Math.fround;
const same=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((x,j)=>x===b[j]);
const xyz=m=>[m.x,m.y,m.z],simple=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
const nativeYaw=dir=>wrapNativeDragonYaw(f(((dir/rad+360)%360+360)%360-180));
const pausePart=(stage,bridge,w,m)=>stage.status==="running"?bridge.readPreviousHead(w,m):null;
const torso=([x,y,z])=>[x-3,y,z-3,x+3,y+3,z+3]; // conservative cover (yaw offset ±.5; default body width 5)
const swept=(a,b)=>[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.min(a[2],b[2]),Math.max(a[3],b[3]),Math.max(a[4],b[4]),Math.max(a[5],b[5])];
function live(w,m){
  return w?.end===true&&w.creative===true&&w.difficulty===0&&w.health>0&&
    w.noise?.dimension==="minecraft:the_end"&&w.noise.generationVersion===2&&w.noise.closed===false&&
    m?.species==="ender_dragon"&&w.animals?.all?.get(m.spawnId)===m&&w.endFight?.killed===false&&
    w.endFight.dragon===m.spawnId&&!w.endFight.ritual&&!m.dragonDefeat&&!m.sitting&&!m.playerTarget&&
    m.dragonPhase==null&&m.goal==null&&!m.noAI&&!m.noAi&&!m.pushX&&!m.pushZ&&!m.lift&&!m.dy&&
    !(m.statusEffects&&Object.keys(m.statusEffects).length)&&!m.hurtTicks&&!m.fireTicks&&
    !w.entityPortals?.pending?.has(m)&&(m.health??200)===200&&simple(xyz(m))&&Number.isFinite(m.dir);
}

export function inspectContinuityAir(world,boxes){
  const n=world?.noise,visited=new Set(),covered=new Set();
  if(!n||n.minY!==0||n.maxY!==256||!Array.isArray(boxes)||!boxes.length||
     typeof world.block!=="function"||typeof n.nativeState!=="function"||typeof n.hasBlockColumn!=="function")
    return {status:"unknown",reads:0,cell:null};
  for(const a of boxes){
    if(!Array.isArray(a)||a.length!==6||!a.every(Number.isFinite)||
       a.slice(0,3).some((x,i)=>a[i+3]<x||a[i+3]-x>32||Math.abs(x)>1000))
      return {status:"unknown",reads:visited.size,cell:null};
    const b=a.map(Math.floor);
    for(let x=b[0];x<=b[3];x++)for(let y=b[1];y<=b[4];y++)for(let z=b[2];z<=b[5];z++){
      const c=[x,y,z],kc=(x>>4)+","+(z>>4),p=c.join(",");
      if(visited.has(p))continue;
      if(y<n.minY||y>=n.maxY)return {status:"unknown",reads:visited.size,cell:c};
      if(!covered.has(kc)){
        const chunk=n.chunks?.get(kc);
        if(!n.hasBlockColumn(x,z)||!ArrayBuffer.isView(chunk?.native?.indices)||
           chunk.native.indices.length<65536)return {status:"unknown",reads:visited.size,cell:c};
        covered.add(kc);
      }
      const raw=n.nativeState(x,y,z),now=world.block(x,y,z);
      if(typeof raw?.id!=="string"||typeof now!=="string")return {status:"unknown",reads:visited.size,cell:c};
      visited.add(p);
      if(raw.id!==air||now!==air||world.flow?.has(p)||world.isWaterlogged?.(x,y,z)!==false)
        return {status:"solid-or-fluid",reads:visited.size,cell:c};
    }
  }
  return {status:"clear",reads:visited.size,cell:null};
}

const roster=w=>Array.isArray(w?.animals?.crystals)?w.animals.crystals:null;
const snapshotCrystals=w=>{
  const r=roster(w);
  return r?.length===10&&r.every(c=>c?.spike===true&&!c.ritual&&simple(xyz(c)))?
    r.map(c=>({ref:c,xyz:xyz(c)})):null;
};
const sameCrystals=(w,s)=>{
  const r=roster(w);
  return r?.length===s.length&&s.every((c,i)=>r[i]===c.ref&&same(xyz(r[i]),c.xyz)&&r[i].spike===true&&!r[i].ritual);
};
const unclaimed=Object.freeze({claimed:false,status:"not-owned"});
const movingParts=a=>a&&[a.head.bounds,a.neck.bounds];
const noNearbyLiving=(w,m,p)=>![...w.animals.all.values()].some(e=>e!==m&&simple(xyz(e))&&
  Math.abs(p[0]-e.x)<17&&Math.abs(p[1]-e.y)<14&&Math.abs(p[2]-e.z)<17);

export function createDragonColdHoldingOwner({proveColdBirth,nextInt,nextFloat}={}){
  const sessions=new WeakMap(),supplied=[proveColdBirth,nextInt,nextFloat].every(x=>typeof x==="function");
  function bind(w,m){
    if(!supplied||sessions.has(m)||!live(w,m)||m.renderAge!=null||!same(xyz(m),[0,128,0])||
       !Number.isSafeInteger(w.time)||proveColdBirth(w,m)!==true)return false;
    const crystals=snapshotCrystals(w),yaw=nativeYaw(m.dir),height=makeDragonNoLeavesHeightProvider(w);
    const heights=DRAGON_PATH_COLUMNS.map(([x,z])=>height(x,z));
    const graph=heights.every(Number.isSafeInteger)?buildDragonPathGraph((x,z)=>{
      const i=DRAGON_PATH_COLUMNS.findIndex(p=>p[0]===x&&p[1]===z);
      return heights[i];
    }):null;
    if(!graph||!crystals||yaw===null)return false;
    const s={world:w,source:w.noise,fight:w.endFight,epoch:{},started:w.time,last:w.time,dir:m.dir,
      status:"ready",done:0,graph,heights,crystals,history:[],choice:null,cursor:null,
      physics:{root:xyz(m),delta:[0,0,0],yaw,yRotA:0},prior:null,post:null,before:null};
    s.bridge=createDragonHeadPartBridge({
      provesNewActorNativeInit:(world,a,fr)=>s.done===0&&s.before===fr&&fr.tick===s.started+1&&world===s.world&&a===m,
      readBeforePhase:(world,a)=>world===s.world&&a===m?s.before:null,
      readAfterMovement:(world,a)=>world===s.world&&a===m?s.post:null,
    });
    sessions.set(m,s);
    return true;
  }
  function stop(s,w,reason,detail=null){
    s.status="stopped";s.last=w.time;s.reason=reason;s.detail=detail;s.before=s.post=s.prior=null;
    return {claimed:true,status:s.status,reason,detail,tick:s.last,completed:s.done};
  }
  function state(m){
    const s=sessions.get(m);
    return s?{status:s.status,last:s.last,started:s.started,done:s.done,reason:s.reason??null,
      detail:s.detail??null,choice:s.choice,graph:s.graph,heights:s.heights,target:s.cursor?.target??null}:null;
  }
  function tick(w,m){
    const s=sessions.get(m);
    if(!s)return unclaimed;
    if(s.status==="stopped")return s.last===w.time?{claimed:true,status:"duplicate-stop"}:unclaimed;
    if(w.time===s.last)return {claimed:true,status:"duplicate"};
    // Fresh native fight phase cache starts at 0, not a spatial zero count.
    // In this short window, true clock <100 and no crystal callbacks, exit
    // portal or owner change can replace it. Anything else is an abort.
    if(!live(w,m)||s.world!==w||s.source!==w.noise||s.fight!==w.endFight||
       !sameCrystals(w,s.crystals)||w.time!==s.last+1||w.time-s.started>=40||m.renderAge!==s.done+1||
       !same(xyz(m),s.physics.root)||m.dir!==s.dir||!noNearbyLiving(w,m,s.physics.root))
      return stop(s,w,"continuity-or-cold-fight-lost");
    s.status="running";
    const k=s.physics;
    s.before={...k,yaw:wrapNativeDragonYaw(k.yaw),epoch:s.epoch,tick:w.time,noAI:false};
    if(!s.bridge.begin(w,m))return stop(s,w,"physical-parts-begin-refused");
    const previous=pausePart(s,s.bridge,w,m);
    if(s.done?(previous?.tick!==s.last||!same(previous.position,s.prior.head.position)):previous!==null)
      return stop(s,w,"previous-physical-head-unknown");
    const d=dragonRouteRefresh(s.cursor?.target??null,k.root);
    if(!d)return stop(s,w,"target-distance-unknown");
    if(s.done===0){
      const startIndex=closestDragonPathNode(s.graph,...k.root,0),roll=nextInt(8);
      const dest=quietZeroCrystalHoldingDestination(startIndex,false,roll);
      if(!dest)return stop(s,w,"invalid-first-holding-choice");
      const query={startIndex,endIndex:dest.endIndex,upperCrystals:0};
      const found=searchDragonPath(s.graph,query)?.route;
      const cursor=makeDragonRouteCursor(found);
      if(!cursor||cursor.points.length<2)return stop(s,w,"native-first-path-unavailable",{query,found});
      let spent;
      const event=stepDragonRouteCursor(cursor,k.root,{authority:true},()=>spent=nextFloat());
      if(event.status!=="issued")return stop(s,w,"native-first-target-unavailable",{query,status:event.status});
      s.choice={query,roll8:roll,rollY:spent,clockwise:dest.clockwise,route:found,issueIndex:event.cursor.issuedIndex};
      s.cursor=event.cursor;
    }else if(d.reason!==null){
      return stop(s,w,"native-would-retarget",d);
    }
    const target=s.cursor.target;
    const result=stepNativeDragonClearTargetMotion({...k,target,inWall:false,phase:H});
    if(!result)return stop(s,w,"native-mover-refused");
    const history=[...s.history,k.root[1]],sample=i=>history[Math.max(0,history.length-1-i)];
    const preflight=projectNativeDragonHeadParts({...result,y0:sample(0),y5:sample(5),y10:sample(10),sitting:false});
    if(!preflight)return stop(s,w,"part-preflight-invalid");
    const limits=[swept(torso(k.root),torso(result.root))];
    for(const [i,box] of movingParts(preflight).entries()){
      const priorBox=movingParts(s.prior)?.[i];
      limits.push(priorBox?swept(priorBox,box):box);
    }
    const lane=inspectContinuityAir(w,limits);
    if(lane.status!=="clear")return stop(s,w,"wall-proof-"+lane.status,lane);
    // Only the owner applies computed motion. No fixture goal, position, or
    // dragonPhase is supplied. Attack consumers remain disconnected.
    const beforeBody={x:m.x,y:m.y,z:m.z,ox:m.ox,oy:m.oy,oz:m.oz,dir:m.dir,oldDir:m.oldDir};
    [m.ox,m.oy,m.oz]=k.root;m.oldDir=m.dir;
    [m.x,m.y,m.z]=result.root;m.dir=(result.yaw-180)*rad;
    s.post={...result,root:xyz(m),epoch:s.epoch,tick:w.time,noAI:false,sitting:false,phase:H,motion:"native-kinematics"};
    const parts=s.bridge.finish(w,m);
    if(!parts||!same(parts.head.position,preflight.head.position)||!same(parts.neck.position,preflight.neck.position)){
      Object.assign(m,beforeBody);
      return stop(s,w,"physical-parts-post-commit-mismatch");
    }
    s.prior=parts;s.before=s.post=null;s.dir=m.dir;s.history=history;s.last=w.time;s.done++;
    s.physics={root:xyz(m),delta:result.delta,yaw:result.yaw,yRotA:result.yRotA};
    return {claimed:true,status:"moved",tick:s.last,number:s.done,before:k,result,after:xyz(m),
      prior:previous,head:parts.head,neck:parts.neck,lane,distanceSquared:d.distanceSquared};
  }
  function readPrior(w,m){
    const s=sessions.get(m);
    return s?pausePart(s,s.bridge,w,m):null;
  }
  return Object.freeze({bind,tick,state,readPrior});
}
