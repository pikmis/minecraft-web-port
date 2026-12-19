// Java 26.4 AbstractBoat.getGroundFriction/floatBoat/controlBoat, for a
// dry hull being ridden. Unridden hulls, water, air, and other vehicle kinds
// stay on their existing paths. The current rider-camera/hull yaw link stays.
const R=.6875,H=.5625,EPS=.001,F=Math.fround,SHAPE_EPS=1e-7;
const id=n=>"minecraft:"+n;
const slippery=new Set(["ice","packed_ice","frosted_ice","brittle_ice"].map(id));
const grip=i=>slippery.has(i)?F(.98):i===id("blue_ice")?F(.989):i===id("slime_block")?F(.8):F(.6);
const wet=(t,x,y,z)=>{
  const i=t.block(x,y,z);
  return i===id("water")||i===id("bubble_column")||t.isWaterlogged?.(x,y,z);
};

export function groundBoatFriction(t,x,y,z,solid){
  const lo=[x-R,y-EPS,z-R],hi=[x+R,y,z+R],min=lo.map(v=>Math.floor(v)-1),max=hi.map(v=>Math.ceil(v)+1);
  let sum=0,count=0;
  for(let X=min[0];X<max[0];X++)for(let Z=min[2];Z<max[2];Z++){
    const edges=Number(X===min[0]||X===max[0]-1)+Number(Z===min[2]||Z===max[2]-1);
    if(edges===2)continue;
    for(let Y=min[1];Y<max[1];Y++){
      if(edges&&(Y===min[1]||Y===max[1]-1))continue;
      const i=t.block(X,Y,Z);
      if(i===id("lily_pad")||i===id("rail")||i.endsWith("_rail"))continue;
      const gate=i.endsWith("_fence_gate")?t.gateBoxes?.(X,Y,Z,i):null;
      if(gate==null&&!solid(i))continue;
      if((gate??t.boxes(X,Y,Z,i)??[]).some(b=>X+b[0]<hi[0]-SHAPE_EPS&&X+b[3]>lo[0]+SHAPE_EPS&&
        Y+b[1]<hi[1]-SHAPE_EPS&&Y+b[4]>lo[1]+SHAPE_EPS&&Z+b[2]<hi[2]-SHAPE_EPS&&Z+b[5]>lo[2]+SHAPE_EPS)){
        sum=F(sum+grip(i));count++;
      }
    }
  }
  return F(sum/count);
}

function hullHasWater(t){
  for(const [plane,threshold] of [[t.y,t.y],[t.y+H,t.y+H+EPS]])
    for(let x=Math.floor(t.x-R);x<t.x+R;x++)for(let y=Math.floor(plane);y<Math.ceil(plane+EPS);y++)
      for(let z=Math.floor(t.z-R);z<t.z+R;z++)
        if(wet(t,x,y,z)&&threshold<F(y+(wet(t,x,y+1,z)?1:F(t.amount(x,y,z)/9))))return true;
  return false;
}

const rotations=new WeakMap();
export function mountedDryBoatFriction(t,solid,dismount=false){
  const v=t.riding;
  if(v?.type!=="boat")return 0;
  const friction=dismount||t.flying||hullHasWater(t)?0:groundBoatFriction(t,t.x,t.y,t.z,solid);
  // A legacy pose can already overlap a side wall: let legacy movement get
  // the old save out rather than trapping the rider in a new collision check.
  if(!(friction>0)||!t.canPlaceBoat([t.x,t.y,t.z],v)){rotations.delete(v);return 0;}
  return friction;
}

const TRIG=10430.378350470453,DEG=F(Math.PI/180);
function quantizedTrig(a,cos){
  const i=Math.floor(Math.abs(a)*TRIG+(cos?16384:0)+.5)&65535;
  const value=i===0||i===32768?0:i===16384?1:i===49152?-1:F(Math.sin(i/TRIG));
  return cos||a>=0?value:-value;
}
export function dryBoatDriveVector(dx,dz,yaw,rotation,friction,k){
  const l=k.has("KeyA"),r=k.has("KeyD"),up=k.has("KeyW"),down=k.has("KeyS");
  rotation=F(rotation*friction);
  if(l)rotation=F(rotation-1);
  if(r)rotation=F(rotation+1);
  let push=r!==l&&!up&&!down?F(.005):0;
  if(up)push=F(push+F(.04));
  if(down)push=F(push-F(.005));
  yaw=F(yaw+rotation);
  const a=F(yaw*DEG);
  return {dx:dx*friction+F(quantizedTrig(-a,false)*push),
    dz:dz*friction+F(quantizedTrig(a,true)*push),yaw,rotation};
}

function slide(t,v,axis,delta){
  if(!delta)return;
  // A horizontal hull step must not skip collision space or unloaded terrain.
  const key=axis===0?"x":"z",from=t[key],dir=Math.sign(delta),total=Math.min(32,Math.abs(delta));
  const next=[t.x,t.y,t.z];
  const canAdvance=d=>{
    next[axis]=from+dir*d;
    return (!t.noise||[-R,R].every(x=>[-R,R].every(z=>t.noise.hasBlockColumn(next[0]+x,next[2]+z))))&&t.canPlaceBoat(next,v);
  };
  let clear=0;
  for(let d=Math.min(.25,total);;d=Math.min(d+.25,total)){
    if(!canAdvance(d)){
      let block=d;
      for(let i=0;i<20;i++){const m=(clear+block)*.5;if(canAdvance(m))clear=m;else block=m;}
      t[key]=from+dir*clear;t["d"+key]=0;return;
    }
    clear=d;
    if(d===total){t[key]=from+dir*total;return;}
  }
}

export function driveBoatOnLand(t,friction,k){
  const v=t.riding;
  const next=dryBoatDriveVector(t.dx,t.dz,t.yaw,rotations.get(v)??0,friction,k);
  rotations.set(v,next.rotation);
  t.dx=next.dx;t.dz=next.dz;t.yaw=next.yaw;
  t.dy=0;t.grounded=true;
  const first=Math.abs(t.dx)>=Math.abs(t.dz)?0:2;
  for(const axis of [first,2-first])slide(t,v,axis,axis===0?t.dx:t.dz);
  // Full-block slow surfaces apply their native post-move factor, separate
  // from friction; the rider's enchanted boots do not change the hull.
  const x=Math.floor(t.x),y=Math.floor(t.y),z=Math.floor(t.z);
  const here=t.block(x,y,z),below=t.block(x,Math.floor(t.y-F(.500001)),z);
  const slow=i=>i===id("soul_sand")||i===id("honey_block");
  if(slow(here)||here!==id("water")&&here!==id("bubble_column")&&slow(below)){t.dx*=F(.4);t.dz*=F(.4);}
}
