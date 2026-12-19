// Staged contract. The current browser flyer is not a native-frame source.
// Do not bind a visual pose or compatibility LANDING to this bridge.
const f=Math.fround,RAD=f(Math.PI/180),SIN_SCALE=10430.378350470453;
export const DRAGON_COMBAT_HEAD_SOURCE="26.4-authoritative-server-head-part";
const same=(a,b)=>a.every((x,i)=>x===b[i]);
const vector=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
const finite32=x=>Number.isFinite(x)&&f(x)===x;
const copy=p=>Object.freeze(p.slice());
function wrap(yaw){
  const n=f(yaw%360);
  return n>=180?f(n-360):n< -180?f(n+360):n;
}
function wave(i){
  const k=i&65535;
  if(k===0||k===32768)return 0;
  if(k===16384)return 1;
  if(k===49152)return -1;
  return f(Math.sin(k/SIN_SCALE));
}
function trig(angle){
  const n=Math.abs(angle)*SIN_SCALE;
  if(!Number.isFinite(n)||n>Number.MAX_SAFE_INTEGER-16385)return null;
  return [wave(Math.trunc(n+.5))*(angle<0?-1:1),wave(Math.trunc(n+16384+.5))];
}
function scaledPart(root,ss,cc,ssTilt,ccTilt,offset,distance,width,height){
  const position=copy([
    root[0]+f(f(ss*distance)*ccTilt),
    root[1]+f(offset+f(ssTilt*distance)),
    root[2]+f(f(-cc*distance)*ccTilt),
  ]);
  if(!vector(position))return null;
  const [x,y,z]=position,w=width/2;
  return Object.freeze({position,width,height,
    bounds:copy([x-w,y,z-w,x+w,y+height,z+w])});
}

// Straight application of tickPart + scalable default dimensions. The
// tight input is server physics, not a way to infer its unknown fields.
export function projectNativeDragonHeadParts(frame){
  const {root,yaw,yRotA,y0,y5,y10,sitting}=frame??{};
  if(!vector(root)||![yaw,yRotA].every(finite32)||
     ![y0,y5,y10].every(Number.isFinite)||typeof sitting!=="boolean")return null;
  const tilt=f(f(f(y5-y10)*10)*RAD),t=trig(tilt);
  const a=f(f(yaw*RAD)-f(yRotA*f(.01))),d=trig(a);
  const yOffset=sitting?-1:f(y5-y0);
  if(!t||!d||!Number.isFinite(yOffset))return null;
  const head=scaledPart(root,...d,...t,yOffset,6.5,1,1);
  const neck=scaledPart(root,...d,...t,yOffset,5.5,3,3);
  return head&&neck?Object.freeze({head,neck}):null;
}

const noTurnPerch=new Set(["sitting_scanning","sitting_attacking","sitting_flaming"]);
const alive=(w,m)=>Boolean(w?.end===true&&w?.noise&&m?.species==="ender_dragon"&&
  w.endFight?.killed===false&&w.endFight.dragon===m.spawnId&&w.animals?.all?.get(m.spawnId)===m&&
  !m.dragonDefeat&&!w.entityPortals?.pending?.has(m)&&(m.health??w.data?.mobs?.types?.ender_dragon?.max_health)>0);
function physics(x,tick){
  return x&&x.tick===tick&&typeof x.epoch==="object"&&x.epoch!==null&&
    x.noAI===false&&vector(x.root)&&vector(x.delta)&&finite32(x.yaw)&&finite32(x.yRotA);
}
const saved=s=>Object.freeze({...s,root:copy(s.root),delta:copy(s.delta)});

// A private bridge for an actual movement owner. No stock code supplies
// these callbacks. Never invent frames from compatibility positions, a
// stationary interval, rendering, a phase label or a raw browser save.
export function createDragonHeadPartBridge(nativeOwner){
  const records=new WeakMap();
  const pre=nativeOwner?.readBeforePhase,post=nativeOwner?.readAfterMovement,
    prove=nativeOwner?.provesNewActorNativeInit;
  const supplied=[pre,post,prove].every(k=>typeof k==="function");
  const record=m=>records.get(m);
  const sameContext=(s,w,m)=>alive(w,m)&&s?.world===w&&s.noise===w.noise&&s.fight===w.endFight;
  const stop=s=>{if(s){s.broken=true;s.committed=s.pending=s.previous=null;}return null;};
  function begin(w,m){
    const s=record(m),tick=w?.time;
    if(s?.broken)return null;
    if(!supplied||!alive(w,m)||!Number.isSafeInteger(tick))return stop(s);
    if(s&&!sameContext(s,w,m))return stop(s);
    if(s?.pending)return s.pending.tick===tick?null:stop(s);
    if(s&&s.committed?.tick+1!==tick)return stop(s);
    const raw=pre(w,m);
    if(!physics(raw,tick)||raw.yaw!==wrap(raw.yaw)||!same(raw.root,[m.x,m.y,m.z]))return stop(s);
    if(!s){
      if(raw.yRotA!==0||prove(w,m,raw)!==true)return null;
    }else{
      const k=s.committed.physics;
      if(raw.epoch!==k.epoch||raw.yRotA!==k.yRotA||raw.yaw!==wrap(k.yaw)||
        !same(raw.root,k.root)||!same(raw.delta,k.delta))return stop(s);
    }
    const a=s??{world:w,noise:w.noise,fight:w.endFight,history:Array(64).fill(raw.root[1]),slot:-1,
      committed:null,pending:null,previous:null,broken:false};
    a.previous=a.committed;
    a.pending=saved(raw);
    a.slot=(a.slot+1)&63;
    a.history[a.slot]=raw.root[1]; // entry Y, not the current tick's moved Y
    if(!s)records.set(m,a);
    return a.pending;
  }
  function finish(w,m){
    const s=record(m),tick=w?.time,b=s?.pending;
    if(s?.broken||!b)return null;
    if(!sameContext(s,w,m)||b.tick!==tick)return stop(s);
    const a=post(w,m,b);
    if(!physics(a,tick)||a.epoch!==b.epoch||!same(a.root,[m.x,m.y,m.z])||
       typeof a.sitting!=="boolean"||typeof a.phase!=="string")return stop(s);
    // Cold-init continuity does NOT imply later zero velocity/yRotA. A
    // supported no-fly-target, no-turn perch must carry previous physics.
    if(a.motion==="sitting-hold"){
      if(!a.sitting||!noTurnPerch.has(a.phase)||a.target!==null||a.scanningTurn!==false||
        a.yaw!==b.yaw||a.yRotA!==b.yRotA||!same(a.root,b.root)||!same(a.delta,b.delta))return stop(s);
    }else if(a.motion!=="native-kinematics")return stop(s);
    const y=n=>s.history[(s.slot-n)&63];
    const parts=projectNativeDragonHeadParts({...a,y0:y(0),y5:y(5),y10:y(10)});
    if(!parts)return stop(s);
    s.committed=Object.freeze({tick,physics:saved(a),...parts});
    s.pending=null;
    return s.committed;
  }
  function readPreviousHead(w,m){
    const s=record(m),p=s?.previous;
    return Number.isSafeInteger(w?.time)&&s?.pending?.tick===w.time&&p?.tick===w.time-1&&sameContext(s,w,m)
      ?Object.freeze({source:DRAGON_COMBAT_HEAD_SOURCE,tick:p.tick,...p.head}):null;
  }
  return Object.freeze({begin,finish,readPreviousHead});
}
