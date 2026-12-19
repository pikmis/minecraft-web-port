// Java 26.4 Minecart.activateMinecart and AbstractMinecart's dry dismount
// search. Covers the standing and crouching poses that this player supports.
const CART="minecraft:minecart",EPS=1e-7;
const climbable=new Set(["minecraft:ladder","minecraft:vine","minecraft:scaffolding","minecraft:weeping_vines","minecraft:weeping_vines_plant","minecraft:twisting_vines","minecraft:twisting_vines_plant","minecraft:cave_vines","minecraft:cave_vines_plant"]);
export function rememberMinecartHeading(v,dx,dz){
  if(v.id!==CART||!Number.isFinite(dx)||!Number.isFinite(dz)||dx*dx+dz*dz<=.001)return;
  v.cartDismountForward=Math.abs(dx)>Math.abs(dz)?[Math.sign(dx),0]:[0,Math.sign(dz)];
}
function floorShapes(t,x,y,z,solid){
  const id=t.block(x,y,z);
  if(climbable.has(id))return [];
  if(id.endsWith("_trapdoor")){
    const state=t.blockStateEdits?.get([x,y,z].join())??t.noise?.nativeState?.(x,y,z);
    if(state?.properties?.match(/(?:^|,)open=true(?:,|$)/))return [];
  }
  const gate=id.endsWith("_fence_gate")?t.gateBoxes?.(x,y,z,id):null;
  return gate??(solid(id)?t.boxes(x,y,z,id):[]);
}
function floorHeight(t,x,y,z,solid){
  const box=shape=>shape.reduce((a,b)=>Math.max(a,b[4]),-Infinity);
  const same=box(floorShapes(t,x,y,z,solid));
  if(same!==-Infinity)return same;
  const below=box(floorShapes(t,x,y-1,z,solid));
  return below>=1?below-1:-Infinity;
}
function candidate(t,x,y,z,height){
  // Stay within the loaded, dry normal player-collision case.
  if(y<(t.source?.minY??-64)||y+height>(t.maxY??320)||
     Math.abs(x)>=29999984||Math.abs(z)>=29999984)return false;
  if(t.noise?.hasBlockColumn&&[-.3,.3].some(dx=>[-.3,.3].some(dz=>!t.noise.hasBlockColumn(x+dx,z+dz))))return false;
  const xx=Math.floor(x),yy=Math.floor(y+EPS),zz=Math.floor(z);
  if(t.inWater?.(y+EPS,x,z)||t.block(xx,yy,zz)==="minecraft:lava"||t.isWaterlogged?.(xx,yy,zz))return false;
  return !t.intersectsBlocks(x-t.x,z-t.z,y,y+height);
}
export function ejectPlainMinecart(t,v,solid){
  if(t.riding!==v||v.id!==CART)return false;
  // OldMinecartBehavior.getMotionDirection for a new stationary cart faces west.
  const stored=v.cartDismountForward;
  const [fx,fz]=Array.isArray(stored)&&stored.length===2&&stored.every(Number.isInteger)&&Math.abs(stored[0])+Math.abs(stored[1])===1?stored:[-1,0];
  const rx=-fz,rz=fx;
  const order=[[rx,rz],[-rx,-rz],[-fx+rx,-fz+rz],[-fx-rx,-fz-rz],[fx+rx,fz+rz],[fx-rx,fz-rz],[-fx,-fz],[fx,fz]];
  const X=Math.floor(v.x),Y=Math.floor(v.y),Z=Math.floor(v.z);
  function put(x,y,z,crouched){
    t.riding=null;
    t.x=x;t.y=y;t.z=z;t.old=[x,y,z];t.crouched=crouched;t.fallDistance=0;
    t.cameraHeight=t.lastCameraHeight=t.eyeHeight;
    return true;
  }
  for(const height of [1.8,1.5]){
    for(const dy of [0,1,-1])for(const [dx,dz] of order){
      const x=X+dx,y=Y+dy,z=Z+dz,floor=floorHeight(t,x,y,z,solid);
      if(Number.isFinite(floor)&&floor<1&&candidate(t,x+.5,y+floor,z+.5,height))
        return put(x+.5,y+floor,z+.5,height<1.8);
    }
  }
  const top=v.y+Math.fround(.7);
  for(const height of [1.8,1.5])if(candidate(t,v.x,top,v.z,height))return put(v.x,top,v.z,height<1.8);
  // Don't reposition the player into a collision when the unsupported swim pose is required.
  return false;
}
