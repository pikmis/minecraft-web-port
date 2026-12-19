// Java 26.4 EntityDimensions / VoxelShape horizontal clipping for an ordinary
// occupied hull already floating on source water. Keep established buoyancy.
import {surfaceBoatWaterLevel} from "./boat-surface-worker.js";
const R=1.375/2,H=.5625,EPS=1e-7,SPEED_EPS=Math.fround(1e-5),WATER="minecraft:water";

function ordinaryOccupiedSurface(t){
  if(t.riding?.type!=="boat"||t.flying||t.spectator||t.keys.has("ShiftLeft")||t.keys.has("ShiftRight"))return false;
  const level=surfaceBoatWaterLevel(t);
  if(level===null)return false;
  const fy=Math.floor(t.y),ty=Math.ceil(t.y+H);
  for(let x=Math.floor(t.x-R);x<t.x+R;x++)for(let z=Math.floor(t.z-R);z<t.z+R;z++)for(let y=fy;y<ty;y++){
    const block=t.block(x,y,z);
    if(t.isWaterlogged?.(x,y,z)||t.bubbleColumnStateAt?.(x,y,z)||block==="minecraft:lava")return false;
    if(block===WATER&&(t.flow?.has(x+","+y+","+z)||t.amount(x,y,z)!==8))return false;
  }
  return true;
}

/** One horizontal axis after the original vertical/axis-order dispatch. */
export function resolveWaterBoatAxis(t,axis,delta,solid,tall=()=>false){
  const before=[t.x,t.y,t.z];
  if((axis!==0&&axis!==2)||!before.every(Number.isFinite)||!Number.isFinite(delta)||Math.abs(delta)>1)return null;
  if(!delta)return 0;
  const lo=[t.x-R,t.y,t.z-R],hi=[t.x+R,t.y+H,t.z+R],min=lo.slice(),max=hi.slice();
  min[axis]+=Math.min(0,delta);max[axis]+=Math.max(0,delta);
  const x0=Math.floor(min[0]-EPS),x1=Math.ceil(max[0]+EPS),z0=Math.floor(min[2]-EPS),z1=Math.ceil(max[2]+EPS);
  const y0=Math.floor(min[1]-EPS),y1=Math.ceil(max[1]+EPS),orth=2-axis;
  let hit=delta;
  for(let x=x0;x<x1;x++)for(let z=z0;z<z1;z++){
    if(t.noise&&!t.noise.hasBlockColumn(x,z))return null;
    for(let y=y0-1;y<y1;y++){
      const id=t.block(x,y,z);
      if(id==="minecraft:rail"||id.endsWith("_rail"))continue;
      const gate=id.endsWith("_fence_gate")?t.gateBoxes?.(x,y,z,id):null;
      if(gate==null&&(y<y0&&!tall(id)||!solid(id)))continue;
      const p=[x,y,z];
      for(const b of gate??t.boxes(x,y,z,id)??[]){
        // Same epsilon shrink as VoxelShape for the two orthogonal axes.
        if(hi[1]-EPS<=y+b[1]||lo[1]+EPS>=y+b[4]||
           hi[orth]-EPS<=p[orth]+b[orth]||lo[orth]+EPS>=p[orth]+b[orth+3])continue;
        if(hit>0){
          const d=p[axis]+b[axis]-hi[axis];
          if(d>=-EPS)hit=Math.min(hit,d);
        }else if(hit<0){
          const d=p[axis]+b[axis+3]-lo[axis];
          if(d<=EPS)hit=Math.max(hit,d);
        }
      }
    }
  }
  return hit;
}

export function clipMountedWaterBoatHoriz(t,axis,delta,solid,tall){
  if(!ordinaryOccupiedSurface(t))return false;
  const d=resolveWaterBoatAxis(t,axis,delta,solid,tall);
  if(d===null)return false;
  const key=axis===0?"x":"z";
  t[key]+=d;
  // Default Entity restitution is zero; only the clipped component stops.
  if(Math.abs(delta-d)>=SPEED_EPS)t["d"+key]=0;
  return true;
}
