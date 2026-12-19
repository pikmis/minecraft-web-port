// Transient battle observation for a future phase decision only.
// Not used by healing, ritual progression, rendering, movement or saves.
import {dragonFightCrystalSnapshot,dragonSpikeCrystalChunks} from "./dragon-phase-worker-crystalcount.js";

export const DRAGON_CRYSTAL_SCAN_TICKS=100;
const attendanceTicks=20;
const sessions=new WeakMap(),coord=(x,z)=>x+","+z;
const matchingFields=["x","z","y","r","cage"];
const booleanOrNull=x=>x===true||x===false?x:null;
const provedCount=n=>Number.isSafeInteger(n)&&n>=0?n:null;

export function newDragonFightCrystalClock(){
  return {ticksSinceScan:0,ticksSincePlayerScan:21,attending:null,count:null,scans:0,lastScan:null};
}

function scan(state,type,readCount){
  const count=provedCount(typeof readCount==="function"?readCount():null);
  return {...state,ticksSinceScan:0,count,scans:state.scans+1,lastScan:type};
}

// Call for one real tick (not an elapsed-time delta), or a post-removal
// event. A real native scan still resets the timer on any normal hit,
// even if we cannot publish a known count for that observation.
export function stepDragonFightCrystalClock(state,event,readCount){
  let next=event.coverage===true?state:
    state.count===null?state:{...state,count:null};
  switch(event.kind){
    case "coverage-lost":
      return next;
    case "ritual-abort":
      return next; // no native update or clock reset
    case "ambiguous-removal":
      return {...next,count:null,ticksSinceScan:0}; // require a new known scan
    case "ordinary-removal":
      return scan(next,"ordinary-removal",event.coverage===true?readCount:null);
    case "tick": {
      const elapsed=next.ticksSincePlayerScan+1;
      next={...next,ticksSincePlayerScan:elapsed};
      if(elapsed>=attendanceTicks){
        next.ticksSincePlayerScan=0;
        next.attending=booleanOrNull(typeof event.readAttendance==="function"?event.readAttendance():null);
      }
      if(next.attending!==true||event.arenaReady!==true||
        event.dragonKilled!==false||event.coverage!==true)return next;
      next.ticksSinceScan++;
      return next.ticksSinceScan<DRAGON_CRYSTAL_SCAN_TICKS?next:scan(next,"periodic",readCount);
    }
    default:
      return next;
  }
}

// Java 26.4's ordinary origin=0 loop checks one +8 row, not a 17x17
// square, and a separate central 3x3 with loaded entities. The browser
// readiness adapter has full decoded chunks, no native ticket stages.
const row=Object.freeze(Array.from({length:17},(_,i)=>Object.freeze([i-8,8])));
const center=Object.freeze([-1,0,1].flatMap(x=>[-1,0,1].map(z=>Object.freeze([x,z]))));
export const DRAGON_BROWSER_ARENA_CHUNKS=Object.freeze([...row,...center]);

function ordinaryEnd(world,n=world?.noise){
  return world?.end===true&&n?.dimension==="minecraft:the_end"&&n.generationVersion===2&&
    n.closed===false&&n.minY===0&&n.maxY===256&&world.maxY===256&&
    typeof n.hasBlockColumn==="function"&&typeof n.chunks?.get==="function";
}
function decodedChunk(n,x,z){
  const native=n.chunks.get(coord(x,z))?.native,idx=native?.indices;
  return n.hasBlockColumn(x*16,z*16)&&ArrayBuffer.isView(idx)&&
    idx.length>=65536&&idx.length%256===0&&Array.isArray(native.palette)&&native.palette.length>0;
}

export function browserDragonFightArenaReady(world){
  return ordinaryEnd(world)&&DRAGON_BROWSER_ARENA_CHUNKS.every(([a,b])=>decodedChunk(world.noise,a,b));
}

// Ordinary one-player End, sampled by the clock at Java's 20-tick
// cadence. Host adapters for other configurations must supply evidence.
export function browserDragonFightAttendance(world){
  if(!ordinaryEnd(world)||![world.health,world.x,world.y,world.z].every(Number.isFinite))return null;
  const dx=world.x,dy=world.y-128,dz=world.z;
  return world.health>0&&dx*dx+dy*dy+dz*dz<=192*192;
}

function metadataMatch(f,spikes){
  return Array.isArray(f?.spikes)&&f.spikes.length===spikes.length&&
    spikes.every((s,i)=>f.spikes[i]&&matchingFields.every(k=>s[k]===f.spikes[i][k]));
}

export function bindDragonFightCrystalCache(world,options={}){
  const f=world?.endFight,n=world?.noise;
  if(!ordinaryEnd(world)||!f||sessions.has(f)||typeof options.spikesForSeed!=="function"||
    typeof options.hasCompleteLedger!=="function"||
    options.readAttendance!=null&&typeof options.readAttendance!=="function"||
    options.readArenaReady!=null&&typeof options.readArenaReady!=="function")return false;
  const seed=n.seed;
  if(!(typeof seed==="bigint"||Number.isSafeInteger(seed)||typeof seed==="string"&&/^-?\d+$/.test(seed)))return false;
  const spikes=options.spikesForSeed(seed),required=dragonSpikeCrystalChunks(spikes);
  if(spikes?.length!==10||!required||!metadataMatch(f,spikes))return false;
  sessions.set(f,{world,f,n,options,spikes,required,round:f.dragon??null,
    clock:newDragonFightCrystalClock(),lastTick:null});
  return true;
}

function current(world){
  const f=world?.endFight,s=f&&sessions.get(f);
  return s&&s.world===world&&s.n===world.noise?s:null;
}
function coverage(s){
  const {world,f,n,options,required,spikes}=s,list=world.animals?.crystals;
  return ordinaryEnd(world,n)&&Array.isArray(list)&&metadataMatch(f,spikes)&&
    options.hasCompleteLedger(world,f,list)===true&&required.every(([a,b])=>decodedChunk(n,a,b));
}
function syncRound(s){
  const id=s.f.dragon??null;
  if(s.round!==id){
    s.round=id;
    s.clock=stepDragonFightCrystalClock(s.clock,{kind:"coverage-lost",coverage:false});
  }
}
function observe(s,event){
  syncRound(s);
  s.clock=stepDragonFightCrystalClock(s.clock,event,()=>dragonFightCrystalSnapshot(s.world,s.options)?.count??null);
}

export function tickDragonFightCrystalCache(world){
  const s=current(world);
  if(!s||!Number.isSafeInteger(world.time)||s.lastTick!==null&&world.time<=s.lastTick)return false;
  s.lastTick=world.time;
  observe(s,{kind:"tick",coverage:coverage(s),dragonKilled:s.f.killed,
    arenaReady:(s.options.readArenaReady??browserDragonFightArenaReady)(world,s.f),
    readAttendance:()=> (s.options.readAttendance??browserDragonFightAttendance)(world,s.f)});
  return true;
}

// The port calls crystalsRemoved *after* filtering the live ledger.
// Separate a confirmed all-ritual abort from an ordinary hit. A batched
// mixed/contradictory record cannot preserve native callback ordering;
// fail closed instead of silently publishing a stale number.
export function observeDragonFightCrystalRemoval(world,removed){
  const s=current(world),list=world?.animals?.crystals;
  if(!s||!Array.isArray(removed)||!removed.length)return false;
  const known=Array.isArray(list)&&removed.every(c=>c&&typeof c==="object"&&!list.includes(c));
  const ritual=removed.filter(c=>c?.ritual===true).length;
  const kind=!known?"ambiguous-removal":ritual===0?"ordinary-removal":
    s.f.ritual&&ritual===removed.length?"ritual-abort":"ambiguous-removal";
  observe(s,{kind,coverage:coverage(s)});
  return true;
}

export function dragonFightCrystalCacheState(world){
  const s=current(world);
  return s?{...s.clock,lastTick:s.lastTick}:null;
}

// The only gameplay-facing read. A snapshot from an old round, detached
// world, killed/ritual fight, or one lacking enough evidence is unusable.
export function dragonFightPhaseCrystalCount(world,dragon){
  const s=current(world);
  if(!s)return null;
  syncRound(s);
  if(!coverage(s)){
    observe(s,{kind:"coverage-lost",coverage:false});
    return null;
  }
  if(s.f.killed!==false||s.f.ritual||!dragon||dragon.species!=="ender_dragon"||
    dragon.dragonDefeat||dragon.health<=0||s.f.dragon!==dragon.spawnId||
    world.animals?.all?.get(dragon.spawnId)!==dragon)return null;
  return s.clock.count;
}
