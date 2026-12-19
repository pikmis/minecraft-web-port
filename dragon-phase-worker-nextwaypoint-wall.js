// Optional staged owner for precisely one pristine, native-tagged seed123
// obsidian spike. No breakable blocks, destructive checks, unknown columns,
// injected collisions, or live registration. Data source binding is explicit.
import {stepNativeDragonClearTargetMotion} from "./dragon-phase-worker-mover.js";
const f=Math.fround,RAD=f(Math.PI/180),SIN_SCALE=10430.378350470453,WALL=f(.8);
const obsidian="minecraft:obsidian",air="minecraft:air";
function wave(k){
  k&=65535;
  if(k===0||k===32768)return 0;
  if(k===16384)return 1;
  if(k===49152)return -1;
  return f(Math.sin(k/SIN_SCALE));
}
export function nativeBodyWallBox({root,yaw}={}){
  if(!Array.isArray(root)||root.length!==3||!root.every(Number.isFinite)||!Number.isFinite(yaw)||f(yaw)!==yaw)return null;
  const a=f(yaw*RAD),j=Math.abs(a)*SIN_SCALE;
  if(j>Number.MAX_SAFE_INTEGER-16385)return null;
  const ss=wave(Math.trunc(j+.5))*(a<0?-1:1),cc=wave(Math.trunc(j+16384+.5));
  const [x,y,z]=[root[0]+f(ss*.5),root[1],root[2]+f(-cc*.5)];
  return [x-2.5,y,z-2.5,x+2.5,y+3,z+2.5];
}
const originalSite=Object.freeze({x:-34,z:24,y:94,r:4,cage:false});
export function nativeOneSpikeSite(w){
  if(w?.end!==true||w?.noise?.dimension!=="minecraft:the_end"||w.noise.generationVersion!==2||w.noise.closed!==false||
     String(w.noise.seed)!=="123"||w.endFight?.killed!==false||w.endFight.ritual||w.endFight.spikes?.length!==10)return null;
  const found=w.endFight.spikes.filter(s=>Object.keys(originalSite).every(k=>s[k]===originalSite[k]));
  return found.length===1?originalSite:null;
}
export function inspectNativeOneSpikeWall(w,parts){
  const n=w?.noise,site=nativeOneSpikeSite(w),columns=new Set(),hits=[],seen=new Set(),cells=[];
  if(!site||n.minY!==0||n.maxY!==256||!Array.isArray(parts)||parts.length!==3||
     typeof w.block!=="function"||typeof n.nativeState!=="function"||typeof n.hasBlockColumn!=="function")
     return {status:"unknown",inWall:null,reads:0,cell:null};
  for(const a of parts){
    if(!Array.isArray(a)||a.length!==6||!a.every(Number.isFinite)||
       a.slice(0,3).some((x,i)=>a[i+3]<x||a[i+3]-x>8||Math.abs(x)>1000))
      return {status:"unknown",inWall:null,reads:seen.size,cell:null};
    const b=a.map(Math.floor);
    for(let x=b[0];x<=b[3];x++)for(let y=b[1];y<=b[4];y++)for(let z=b[2];z<=b[5];z++){
      const c=[x,y,z],kc=(x>>4)+","+(z>>4),p=c.join(",");
      if(seen.has(p))continue;
      if(y<n.minY||y>=n.maxY)return {status:"unknown",inWall:null,reads:seen.size,cell:c};
      if(!columns.has(kc)){
        const chunk=n.chunks?.get(kc);
        if(!n.hasBlockColumn(x,z)||!ArrayBuffer.isView(chunk?.native?.indices)||
           chunk.native.indices.length<65536)return {status:"unknown",inWall:null,reads:seen.size,cell:c};
        columns.add(kc);
      }
      const raw=n.nativeState(x,y,z)?.id,now=w.block(x,y,z);
      if(typeof raw!=="string"||typeof now!=="string"||w.flow?.has(p)||w.isWaterlogged?.(x,y,z)!==false)
        return {status:"unknown",inWall:null,reads:seen.size,cell:c,raw,now};
      seen.add(p);
      if(raw===air&&now===air){cells.push([...c,0]);continue;}
      const dx=x-site.x,dz=z-site.z;
      // The exact source tag/feature eligibility is checked by the Java
      // fixture: this real pristine obsidian is immune for any grief rule.
      if(raw===obsidian&&now===obsidian&&!w.edits?.get(kc)?.has(p)&&!w.blockStateEdits?.has(p)&&
         y<site.y&&Math.abs(dx)<=site.r&&Math.abs(dz)<=site.r&&dx*dx+dz*dz<=site.r*site.r+1){
        hits.push(c);
        cells.push([...c,1]);
        continue;
      }
      return {status:"unsupported-cell",inWall:null,reads:seen.size,cell:c,raw,now};
    }
  }
  return {status:hits.length?"immune-spike":"clear",inWall:hits.length!==0,reads:seen.size,cell:hits[0]??null,hits,cells};
}

export function stepNativeOneSpikeMotion(frame){
  if(frame?.inWall!==true&&frame?.inWall!==false)return null;
  const q=stepNativeDragonClearTargetMotion({...frame,inWall:false});
  if(!q||!frame.inWall)return q;
  // EnderDragon.move gets a scaled *copy*. The later drag runs against
  // getDeltaMovement() (unscaled). H/V flags still belong to noPhysics.
  const root=frame.root.map((x,j)=>x+q.move[j]*WALL);
  return {...q,root};
}
