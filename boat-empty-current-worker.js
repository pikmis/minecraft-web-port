// Java 26.4 empty-hull drift on an already partially immersed,
// open horizontal single-layer current. The earlier covered-hull path,
// air entry, static-water settlement, collisions and occupied drive remain
// with their own handlers. Only commit an unobstructed native step.
import {passiveHullCurrent} from "./boat-current-worker.js";
import {surfaceBoatWaterLevel} from "./boat-surface-worker.js";

const H=.5625,DRAG=Math.fround(.9),finite=n=>Number.isFinite(n)?n:0;
function fluidPose(t,v){
  return {x:v.x,y:v.y,z:v.z,noise:t.noise,flow:t.flow,blockStateEdits:t.blockStateEdits,
    block:(x,y,z)=>t.block(x,y,z),amount:(x,y,z)=>t.amount(x,y,z),
    isWaterlogged:(x,y,z)=>t.isWaterlogged?.(x,y,z)};
}

function clearMotion(t,v,delta){
  const p=[v.x,v.y,v.z],first=Math.abs(delta[0])>=Math.abs(delta[2])?0:2;
  for(const axis of [1,first,2-first]){
    const distance=delta[axis],start=p[axis];
    if(!distance)continue;
    if(Math.abs(distance)>32)return null;
    const steps=Math.ceil(Math.abs(distance)/.25);
    for(let i=1;i<=steps;i++){
      p[axis]=start+(distance*i)/steps;
      if(!t.canPlaceBoat(p,v))return null;
    }
  }
  return p;
}

export function tickEmptyCurrentBoat(t,v){
  if(v?.type!=="boat"||v===t.riding||!t.flow?.size)return false;
  const pose=fluidPose(t,v),line=surfaceBoatWaterLevel(pose);
  if(line===null)return false;
  const flow=passiveHullCurrent(pose);
  if(!flow)return false;
  // Entity's water force happens before AbstractBoat.floatBoat. IN_WATER
  // then multiplies the horizontal velocity and applies vertical buoyancy.
  const dx=(finite(v.dx)+flow.x)*DRAG,dz=(finite(v.dz)+flow.z)*DRAG;
  const dy=(finite(v.dy)-.04+((line-v.y)/H)*(.04/.65))*.75;
  const next=clearMotion(t,v,[dx,dy,dz]);
  if(!next)return false;
  [v.x,v.y,v.z]=next;v.dx=dx;v.dy=dy;v.dz=dz;
  return true;
}
