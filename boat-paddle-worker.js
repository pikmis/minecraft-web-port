// Exact straight-line W/S thrust and coasting on a calm source-water surface.
// A/D, the existing yaw link, current/bubble effects, and vertical forces
// are deliberately outside this scoped controller.
import {dryBoatDriveVector as driveVector} from "./boat-ice-worker.js";

const R=.6875,H=.5625,WATER="minecraft:water",BUBBLES="minecraft:bubble_column";
const WATER_DRAG=Math.fround(.9);
function ordinaryStillWaterAtHull(t){
  let hasSource=false;
  for(let x=Math.floor(t.x-R);x<t.x+R;x++)for(let y=Math.floor(t.y);y<Math.ceil(t.y+H);y++)
    for(let z=Math.floor(t.z-R);z<t.z+R;z++){
      const id=t.block(x,y,z);
      if(id===BUBBLES||t.isWaterlogged?.(x,y,z))return false;
      if(id!==WATER)continue;
      if(t.flow?.has(x+","+y+","+z)||t.amount(x,y,z)!==8)return false;
      hasSource=true;
    }
  return hasSource;
}
export function mountedStillBoatPaddle(t,keys,hasSurface){
  // Surface physics already handles dismount/flying/air/submerged eligibility.
  // Leave the separate turning route and existing swept collision unchanged.
  if(!hasSurface||t.riding?.type!=="boat"||keys.has("KeyA")||keys.has("KeyD")||!ordinaryStillWaterAtHull(t))return null;
  const {dx,dz}=driveVector(t.dx,t.dz,t.yaw,0,WATER_DRAG,keys);
  return {dx,dz};
}
