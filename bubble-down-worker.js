// Java 26.4 magma/downward bubble state on a full source and the simple
// exposed-column effect for an empty boat. Upward blocks/timers remain in
// their tested module. No passenger, sound, renderer or swimming effects.
import {bubbleColumnStateAt as upState,saveBubbleColumns as saveUp} from "./bubble-block-worker.js";
import {coveredBoatStatus} from "./boat-physics-worker.js";
import {surfaceBoatWaterLevel} from "./boat-surface-worker.js";

const WATER="minecraft:water",MAGMA="minecraft:magma_block",AIR="minecraft:air",BUBBLE="minecraft:bubble_column";
const DOWN_STATE=Object.freeze({id:BUBBLE,properties:"drag=true",fluidState:Object.freeze({id:WATER,source:true,amount:8})});
const FORM_DELAY=20,COLUMN_DELAY=5;
const loc=(x,y,z)=>x+","+y+","+z;
const posPattern=/^-?\d+,-?\d+,-?\d+$/;
const store=t=>t.downBubbleColumns??(t.downBubbleColumns={down:new Set(),ticks:new Map()});
const validPos=k=>typeof k==="string"&&posPattern.test(k)&&k.split(",").every(v=>Number.isSafeInteger(Number(v)));

export function restoreDownBubbleColumns(t,save){
  const down=new Set(),ticks=new Map();
  if(Array.isArray(save?.down))for(const k of save.down)if(validPos(k))down.add(k);
  if(Array.isArray(save?.downTicks))for(const row of save.downTicks)if(Array.isArray(row)){
    const [key,due]=row;
    if(typeof key==="string"&&/^[wb]:/.test(key)&&validPos(key.slice(2))&&Number.isSafeInteger(due)&&due>=0)ticks.set(key,due);
  }
  t.downBubbleColumns={down,ticks};
}
export function saveBubbleColumnsWithDown(t){
  const up=saveUp(t),s=t.downBubbleColumns;
  if(!s||(s.down.size===0&&s.ticks.size===0))return up;
  return {...up??{up:[],ticks:[]},...(s.down.size?{down:[...s.down]}:{}),...(s.ticks.size?{downTicks:[...s.ticks]}:{})};
}
function sourceAt(t,x,y,z){
  const key=loc(x,y,z);
  if(t.block(x,y,z)!==WATER||t.flow?.has(key)||t.amount(x,y,z)!==8||t.isWaterlogged?.(x,y,z))return false;
  const raw=t.blockStateEdits?.get(key)??t.noise?.nativeState?.(x,y,z);
  return !(raw?.id===WATER&&typeof raw.properties==="string"&&/(?:^|,)level=[1-9]/.test(raw.properties));
}
function downState(t,x,y,z){
  return t.downBubbleColumns?.down.has(loc(x,y,z))&&sourceAt(t,x,y,z)?DOWN_STATE:null;
}
export function readBubbleColumnWithDown(t,x,y,z){
  return upState(t,x,y,z)??downState(t,x,y,z);
}
function schedule(t,kind,x,y,z){
  const due=t.time+(kind==="w"?FORM_DELAY:COLUMN_DELAY),key=kind+":"+loc(x,y,z),ticks=store(t).ticks;
  if((ticks.get(key)??Infinity)>due)ticks.set(key,due);
}
export function noteDownBubbleColumnBlock(t,x,y,z,oldId,id){
  const s=store(t),key=loc(x,y,z),above=loc(x,y+1,z);
  s.down.delete(key);
  if(s.down.has(above))schedule(t,"b",x,y+1,z);
  if(id===MAGMA&&oldId!==MAGMA&&sourceAt(t,x,y+1,z)&&!s.down.has(above))schedule(t,"w",x,y+1,z);
  if(id===WATER&&sourceAt(t,x,y,z)){
    if(t.block(x,y-1,z)===MAGMA)schedule(t,"w",x,y,z);
    else if(downState(t,x,y-1,z))schedule(t,"b",x,y-1,z);
  }
}
function updateColumn(t,s,x,start,z){
  const drag=t.block(x,start-1,z)===MAGMA||!!downState(t,x,start-1,z);
  for(let y=start;y<(t.maxY??320)&&sourceAt(t,x,y,z);y++){
    // The independently scheduled upward column keeps ownership of its own
    // positions. Opposite-direction replacements are not this simple case.
    if(upState(t,x,y,z))break;
    const k=loc(x,y,z),old=s.down.has(k);
    if(y!==start&&old===drag)break;
    if(drag)s.down.add(k);else s.down.delete(k);
  }
}
export function tickDownBubbleColumns(t){
  const s=t.downBubbleColumns;
  if(!s?.ticks.size)return;
  for(const [key,due] of s.ticks){
    if(due>t.time)continue;
    const [x,y,z]=key.slice(2).split(",").map(Number);
    if(t.noise&&!t.noise.hasBlockColumn(x,z))continue;
    if(t.chunks&&!t.chunks.has((x>>4)+","+(z>>4)))continue;
    s.ticks.delete(key);
    const bubble=s.down.has(loc(x,y,z));
    if((key[0]==="b")!==bubble)continue;
    if(!sourceAt(t,x,y,z)){
      if(bubble){s.down.delete(loc(x,y,z));if(s.down.has(loc(x,y+1,z)))schedule(t,"b",x,y+1,z);}
      continue;
    }
    updateColumn(t,s,x,y,z);
  }
}

const R=.6875,H=.5625,MARGIN=Math.fround(1e-5),HOLD=60,DOWN=-.7;
const charge=new WeakMap();
export function exposedDownBubbleAtHull(t,v){
  if(typeof t.bubbleColumnStateAt!=="function"||coveredBoatStatus(t,v))return false;
  const x0=Math.floor(v.x-R+MARGIN),x1=Math.ceil(v.x+R-MARGIN),y0=Math.floor(v.y+MARGIN),y1=Math.ceil(v.y+H-MARGIN),
    z0=Math.floor(v.z-R+MARGIN),z1=Math.ceil(v.z+R-MARGIN);
  if(t.noise)for(let x=x0;x<x1;x++)for(let z=z0;z<z1;z++)
    if(!t.noise.hasBlockColumn(x,z))return false;
  let down=false;
  for(let x=x0;x<x1;x++)for(let y=y0;y<y1;y++)for(let z=z0;z<z1;z++){
    const s=t.bubbleColumnStateAt(x,y,z);
    if(s?.id!==BUBBLE||s.fluidState?.id!==WATER||s.fluidState.source!==true||s.fluidState.amount!==8||!sourceAt(t,x,y,z))continue;
    if(t.block(x,y+1,z)!==AIR||t.isWaterlogged?.(x,y+1,z))continue;
    if(s.properties==="drag=false")return false; // mixed-direction footprint is out of scope
    if(s.properties==="drag=true")down=true;
  }
  return down;
}
const finite=n=>Number.isFinite(n)?n:0;
export function tickEmptyBubbleDownSurface(t,v){
  if(v?.type!=="boat"||v===t.riding||!exposedDownBubbleAtHull(t,v))return false;
  const pose={x:v.x,y:v.y,z:v.z,block:(x,y,z)=>t.block(x,y,z),amount:(x,y,z)=>t.amount(x,y,z),
    isWaterlogged:(x,y,z)=>t.isWaterlogged?.(x,y,z)};
  const level=surfaceBoatWaterLevel(pose);
  if(level===null)return false;
  // The legacy idle surface snap would erase a negative impulse. For the
  // exposed down column use native IN_WATER vertical motion; once covered,
  // the existing submerged path owns the hull again.
  const dy=(finite(v.dy)-.04+((level-v.y)/H)*(.04/.65))*.75;
  if(Math.abs(dy)>4)return false;
  const steps=Math.max(1,Math.ceil(Math.abs(dy)/.25));
  for(let i=1;i<=steps;i++)if(!t.canPlaceBoat([v.x,v.y+dy*i/steps,v.z],v))return false;
  v.y+=dy;v.dy=dy;return true;
}
export function tickEmptyBubbleDown(t,v){
  if(v?.type!=="boat"||v===t.riding||!Number.isSafeInteger(t.time)||!exposedDownBubbleAtHull(t,v)){
    if(v)charge.delete(v);
    return false;
  }
  const old=charge.get(v),now=t.time;
  if(old?.world===t&&old.tick===now)return false;
  const n=old?.world===t&&old.tick===now-1?old.count+1:1;
  charge.set(v,{world:t,tick:now,count:n===HOLD?0:n});
  if(n!==HOLD)return false;
  // Native first calls ejectPassengers (empty here), then adds to dy after
  // movement. Motion saves normally; the charge never goes on the hull.
  v.dy=finite(v.dy)+DOWN;return true;
}
