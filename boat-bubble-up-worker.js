// Empty boat/raft, canonical upward top cell, real air above.
// Java 26.4 tests precise contact against the deflated hull. Only this
// simple exposed surface case is modeled; no inside/downward/entity effects.
import {coveredBoatStatus} from "./boat-physics-worker.js";

const R=.6875,H=.5625,MARGIN=Math.fround(1e-5);
const BUBBLE="minecraft:bubble_column",WATER="minecraft:water",AIR="minecraft:air";
const HOLD=60,UP=.6;
// Native saves Motion but not DATA_ID_BUBBLE_TIME. No timer goes on the hull.
const charge=new WeakMap();

export function exposedUpBubbleAtHull(t,v){
  if(typeof t.bubbleColumnStateAt!=="function"||coveredBoatStatus(t,v))return false;
  const x0=Math.floor(v.x-R+MARGIN),x1=Math.ceil(v.x+R-MARGIN);
  const y0=Math.floor(v.y+MARGIN),y1=Math.ceil(v.y+H-MARGIN);
  const z0=Math.floor(v.z-R+MARGIN),z1=Math.ceil(v.z+R-MARGIN);
  if(t.noise)for(let x=x0;x<x1;x++)for(let z=z0;z<z1;z++)
    if(!t.noise.hasBlockColumn(x,z))return false;
  for(let x=x0;x<x1;x++)for(let y=y0;y<y1;y++)for(let z=z0;z<z1;z++){
    const s=t.bubbleColumnStateAt(x,y,z);
    if(s?.id!==BUBBLE||s.properties!=="drag=false"||s.fluidState?.id!==WATER||
      s.fluidState.source!==true||s.fluidState.amount!==8)continue;
    if(t.block(x,y,z)!==WATER||t.amount(x,y,z)!==8||t.flow?.has(x+","+y+","+z))continue;
    if(t.block(x,y+1,z)===AIR&&!t.isWaterlogged?.(x,y+1,z))return true;
  }
  return false;
}
export function tickEmptyBubbleUp(t,v){
  if(v?.type!=="boat"||v===t.riding||!Number.isSafeInteger(t.time)||!exposedUpBubbleAtHull(t,v)){
    if(v)charge.delete(v);
    return false;
  }
  const old=charge.get(v),now=t.time;
  if(old?.world===t&&old.tick===now)return false;
  const n=old?.world===t&&old.tick===now-1?old.count+1:1;
  charge.set(v,{world:t,tick:now,count:n===HOLD?0:n});
  if(n!==HOLD)return false;
  // AbstractBoat.tickBubbleColumn runs after movement. This replaces dy,
  // not adds to it, and does not change this tick's position or x/z motion.
  v.dy=UP;return true;
}
