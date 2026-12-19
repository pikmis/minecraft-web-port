// Java 26.4 AbstractBoat dry-bank dismount for the port's supported standing
// and crouching Survival poses. Existing water/blocked/crawl exits stay separate.
import {surfaceBoatWaterLevel} from "./boat-surface-worker.js";
const f=Math.fround,R=f(.6)/2,H=.5625,EPS=1e-7;
const TRIG=10430.378350470453,WATER="minecraft:water",LAVA="minecraft:lava";
const D=(f(1.375*f(Math.sqrt(2)))+f(.6)+f(1e-5))/2;
const POSES=[["standing",f(1.8)],["crouching",f(1.5)]];
function trig(a,cos){
  const i=Math.floor(Math.abs(a)*TRIG+(cos?16384:0)+.5)&65535;
  const n=i===0||i===32768?0:i===16384?1:i===49152?-1:f(Math.sin(i/TRIG));
  return cos||a>=0?n:-n;
}
export function boatDismountAim(v,yaw){
  const r=f(f(yaw)*f(Math.PI/180)),x=-trig(r,false),z=trig(r,true),scale=Math.max(Math.abs(x),Math.abs(z));
  return [v.x+x*D/scale,v.y+H,v.z+z*D/scale];
}
const wet=(t,x,y,z)=>t.block(x,y,z)===WATER||t.isWaterlogged?.(x,y,z);
const boxes=(t,x,y,z,solid)=>{
  const id=t.block(x,y,z),gate=id.endsWith("_fence_gate")?t.gateBoxes?.(x,y,z,id):null;
  return gate??(solid(id)?t.boxes(x,y,z,id)??[]:[]);
};
function floor(t,x,y,z,solid){
  const top=boxes(t,x,y,z,solid);
  if(top.length)return Math.max(...top.map(b=>b[4]));
  const lower=boxes(t,x,y-1,z,solid);
  if(!lower.length)return -Infinity;
  const h=Math.max(...lower.map(b=>b[4]));
  return h>=1?h-1:-Infinity;
}
function clear(t,x,y,z,h,solid,tall){
  const x0=Math.floor(x-R+EPS),x1=Math.ceil(x+R-EPS),z0=Math.floor(z-R+EPS),z1=Math.ceil(z+R-EPS);
  const y0=Math.floor(y+EPS),y1=Math.ceil(y+h-EPS);
  if(y<(t.source?.minY??-Infinity)||y+h>(t.maxY??Infinity))return false;
  for(let X=x0;X<x1;X++)for(let Z=z0;Z<z1;Z++){
    if(t.noise&&!t.noise.hasBlockColumn(X,Z))return false;
    for(let Y=y0-1;Y<y1;Y++){
      if(Y<y0&&!tall(t.block(X,Y,Z)))continue;
      for(const b of boxes(t,X,Y,Z,solid)){
        if(X+b[0]<x+R-EPS&&X+b[3]>x-R+EPS&&Y+b[1]<y+h-EPS&&Y+b[4]>y+EPS&&
           Z+b[2]<z+R-EPS&&Z+b[5]>z-R+EPS)return false;
      }
    }
  }
  return true;
}
function calm(t,v){
  const hull={x:v.x,y:v.y,z:v.z,block:(...xyz)=>t.block(...xyz),
              amount:(...xyz)=>t.amount(...xyz),isWaterlogged:(...xyz)=>t.isWaterlogged?.(...xyz)};
  if(surfaceBoatWaterLevel(hull)===null)return false;
  for(let x=Math.floor(v.x-1.375/2);x<v.x+1.375/2;x++)
    for(let z=Math.floor(v.z-1.375/2);z<v.z+1.375/2;z++){
      if(t.noise&&!t.noise.hasBlockColumn(x,z))return false;
      for(let y=Math.floor(v.y);y<Math.ceil(v.y+H);y++){
        const id=t.block(x,y,z);
        if(t.isWaterlogged?.(x,y,z)||t.bubbleColumnStateAt?.(x,y,z)||id===LAVA)return false;
        if(id===WATER&&(t.flow?.has(x+","+y+","+z)||t.amount(x,y,z)!==8))return false;
      }
    }
  return true;
}
export function boatShoreDismount(t,v,solid,tall=()=>false){
  if(v?.type!=="boat"||t.creative||t.flying||t.spectator||!(t.health>0)||
     ![v.x,v.y,v.z,t.yaw].every(Number.isFinite)||!calm(t,v))return null;
  const [x,top,z]=boatDismountAim(v,t.yaw),X=Math.floor(x),Y=Math.floor(top),Z=Math.floor(z);
  if(t.noise&&!t.noise.hasBlockColumn(X,Z)||wet(t,X,Y-1,Z))return null;
  const heights=[Y,Y-1].flatMap(y=>{
    const f0=floor(t,X,y,Z,solid);
    return Number.isFinite(f0)&&f0<1?[y+f0]:[];
  });
  for(const [pose,h] of POSES)for(const y of heights){
    const L=Math.floor(y);
    if(wet(t,X,L,Z)||t.block(X,L,Z)===LAVA)continue;
    if(clear(t,x,y,z,h,solid,tall))return {x,y,z,pose};
  }
  return null;
}
export function tryDismountBoatToShore(t,v,solid,tall){
  const where=boatShoreDismount(t,v,solid,tall);
  if(!where)return false;
  t.x=where.x;t.y=where.y;t.z=where.z;
  t.old=[t.x,t.y,t.z]; // Entity.dismountTo -> snapTo
  t.crouched=where.pose==="crouching";
  t.lastCameraHeight=t.cameraHeight=t.eyeHeight;
  return true;
}
