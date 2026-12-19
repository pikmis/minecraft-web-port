import {tickCoveredIdleBoat} from "./boat-physics-worker.js";
import {boatPlacementEyeInMob} from "./boat-placement-worker.js";
import {tickHopperCart} from "./container-transfer.js";
import {ejectPlainMinecart,rememberMinecartHeading} from "./minecart-activator.js";
import {queueCartPortal} from "./portals.js";
import {tickEmptyCurrentBoat} from "./boat-empty-current-worker.js";
import {isRail as isRailBlock} from "./all-blocks.js";

import {tickEmptyDryBoatFall} from "./boat-fall-worker.js";

import {tickEmptyBubbleDownSurface,tickEmptyBubbleDown} from "./bubble-down-worker.js";
import {tickEmptyBubbleUp} from "./boat-bubble-up-worker.js";

function spend(t,left){
  if(t.creative)return;
  if(left){if(--t.equipment[4].n===0)t.equipment[4]=null;}
  else if(--t.counts[t.slot]===0){
    t.hotbar[t.slot]=null;t.components[t.slot]=null;t.damage[t.slot]=0;
  }
}
// EntityTypes.MINECART passenger attachment minus Avatar vehicle attachment.
const plainCart="minecraft:minecart",cartSeat=.1875-.6;
// Exact wet path for straight waterlogged rails in still full-source cells.
// Do not borrow the approximation for falling/fluid-flowing or interrupted tracks.
const cartWetSides=[[1,0],[-1,0],[0,1],[0,-1]];
function calmWaterRail(t,v){
  const track=railAtCart(t,v.x,v.y,v.z,isRailBlock);
  if(!track||track.id!=="minecraft:rail"&&track.id!=="minecraft:powered_rail"||
     track.shape!=="north_south"&&track.shape!=="east_west"||
     !t.isWaterlogged?.(track.x,track.y,track.z)||!t.inWater?.(v.y+.2,v.x,v.z))return false;
  const y=track.y,conductors=t.data.conductorBlocks;
  const loaded=(x,z)=>!t.noise||t.noise.hasBlockColumn(x,z);
  const full=(x,z)=>{
    if(!loaded(x,z)||t.flow?.has(x+","+y+","+z)||t.bubbleColumnStateAt?.(x,y,z))return false;
    const id=t.block(x,y,z);
    return id==="minecraft:water"?t.amount(x,y,z)===8:isRailBlock(id)&&t.isWaterlogged?.(x,y,z);
  };
  for(const a of [-.49,.49])for(const b of [-.49,.49]){
    const x=Math.floor(v.x+a),z=Math.floor(v.z+b);
    if(!full(x,z))return false;
    for(const [dx,dz] of cartWetSides){
      const i=x+dx,j=z+dz;
      if(!loaded(i,j)||!(full(i,j)||conductors?.includes(t.block(i,y,j))))return false;
    }
  }
  return true;
}
export function mountedControlledMinecart(t){
  const v=t.riding;
  if(v?.id!==plainCart||v.type!=="minecart"||!t.vehicles.includes(v)||t.flying||t.spectator)return null;
  let wet=false;
  for(const a of [-.49,.49])for(const b of [-.49,.49]){
    const x=v.x+a,z=v.z+b,y=Math.floor(v.y+.02);
    if(t.noise&&!t.noise.hasBlockColumn(x,z))return null;
    if(t.block(Math.floor(x),y,Math.floor(z))==="minecraft:lava")return null;
    wet ||= !!(t.inWater?.(v.y+.02,x,z)||t.inWater?.(v.y+.2,x,z)||t.isWaterlogged?.(Math.floor(x),y,Math.floor(z)));
  }
  return !wet||calmWaterRail(t,v)?v:null;
}
function putCartRider(t,v){
  if(t.riding!==v)return;
  t.x=v.x;t.y=v.y+cartSeat;t.z=v.z;t.dx=t.dy=t.dz=0;t.grounded=false;t.fallDistance=0;
}
// ServerPlayer RootVehicle links to an entity in this same save. The port
// serializes that entity once in vehicles; its snapshot index is the link.
export function saveRidingMinecart(t){
  const v=mountedControlledMinecart(t);
  return v&&t.health>0?t.vehicles.indexOf(v):undefined;
}
export function restoreRidingMinecart(t,i){
  if(!Number.isSafeInteger(i)||i<0||!Array.isArray(t.vehicles)||t.riding||!(t.health>0))return false;
  const v=t.vehicles[i];
  if(v?.id!==plainCart||v.type!=="minecart"||![t.x,t.y,t.z,v.x,v.y,v.z].every(Number.isFinite))return false;
  // Never attach a legacy, edited or mismatched record to a different cart.
  const delta=[t.x-v.x,t.y-(v.y+cartSeat),t.z-v.z];
  if(delta.some(d=>!Number.isFinite(d)||Math.abs(d)>1e-5))return false;
  t.riding=v;
  if(mountedControlledMinecart(t)!==v){t.riding=null;return false;}
  putCartRider(t,v);return true;
}
// Java RootVehicle reattaches the single player after a same-level reload.
function boatMatchesSeat(t,v){
  return !t.spectator&&!t.flying&&t.health>0&&v?.type==="boat"&&
    typeof v.id==="string"&&v.id.startsWith("minecraft:")&&isBoatItem(v.id)&&
    [v.x,v.y,v.z].every(Number.isFinite)&&t.x===v.x&&t.y===v.y&&t.z===v.z;
}
export function saveRidingBoat(t){
  const v=t.riding;
  if(!Array.isArray(t.vehicles)||!boatMatchesSeat(t,v))return;
  const i=t.vehicles.indexOf(v);
  return i>=0?i:undefined;
}
export function restoreRidingBoat(t,i){
  if(t.riding||!Array.isArray(t.vehicles)||!Number.isSafeInteger(i)||i<0)return false;
  const v=t.vehicles[i];
  if(!boatMatchesSeat(t,v))return false;
  // The hull is already saved once in vehicles. Keep the saved player speed and pose.
  t.riding=v;return true;
}
function mount(t,v){
  t.riding=v;
  if(mountedControlledMinecart(t))putCartRider(t,v);
  else{t.x=v.x;t.y=v.y;t.z=v.z;}
  t.old=[t.x,t.y,t.z];t.swingStart=t.time;
}
// ServerPlayer.getLastClientMoveIntent rotates the normalized key vector with
// 26.4 Mth quantized float sine/cosine, independent of walking/sprint speed.
const sinScale=10430.378350470453,f32=Math.fround;
function cartSinSample(i){
  i&=65535;
  if(i===0||i===32768)return 0;
  if(i===16384)return 1;
  if(i===49152)return -1;
  return f32(Math.sin(i/sinScale));
}
function cartInput(t){
  const k=t.keys,l=Number(k.has("KeyA"))-Number(k.has("KeyD")),f=Number(k.has("KeyW"))-Number(k.has("KeyS"));
  if(!l&&!f)return null;
  const a=f32(f32(t.yaw)*f32(Math.PI/180)),i=Math.floor(Math.abs(a)*sinScale+.5);
  const sy=(a<0?-1:1)*cartSinSample(i),cy=cartSinSample(i+16384),n=Math.hypot(l,f);
  return [(l/n*cy-f/n*sy)*.001,(f/n*cy+l/n*sy)*.001];
}
const isBoatItem=id=>id.endsWith("_boat")||id.endsWith("_raft");
function buildVehicle(id,boat,p,yaw,components){
  const v={type:boat?"boat":"minecart",id,x:p[0],y:p[1],z:p[2],yaw,
    components:structuredClone(components),dx:0,dz:0};
  if(id.includes("chest_"))v.slots=Array(27).fill(null);
  if(id==="minecraft:hopper_minecart")v.slots=Array(5).fill(null);
  if(id==="minecraft:command_block_minecart")v.command=components?.entity_data?.Command??"";
  return v;
}
const isAir=id=>id==="minecraft:air"||id==="minecraft:cave_air"||id==="minecraft:void_air";
const boatYaw={south:0,west:90,north:180,east:270,up:270,down:270};
function slopeAt(t,cell){
  const state=t.blockStateEdits.get(cell.join())??t.noise?.nativeState?.(...cell);
  return !!state?.properties?.includes("shape=ascending_");
}
export function dispenseVehicle(t,stack,pos,direction,facing){
  const id=stack.id,boat=isBoatItem(id);
  if(!boat&&!id.endsWith("minecart"))return false;
  const [dx,dy,dz]=direction,front=pos.map((v,i)=>v+direction[i]),below=[front[0],front[1]-1,front[2]];
  const frontId=t.block(...front);
  let loc,yaw=0;
  if(boat){
    const wet=cell=>t.block(...cell)==="minecraft:water"||t.isWaterlogged?.(...cell);
    const afloat=wet(front);
    if(!afloat&&(!isAir(frontId)||!wet(below)))return false;
    const reach=.5625+1.375/2;
    loc=[pos[0]+.5+dx*reach,pos[1]+.5+dy*1.125+(afloat?1:0),pos[2]+.5+dz*reach];
    yaw=boatYaw[facing]??0;
  }else{
    let low;
    if(isRailBlock(frontId))low=slopeAt(t,front)?.6:.1;
    else if(isAir(frontId)&&isRailBlock(t.block(...below)))low=dy!==-1&&slopeAt(t,below)?-.4:-.9;
    else return false;
    loc=[pos[0]+.5+dx*1.125,pos[1]+dy+low,pos[2]+.5+dz*1.125];
  }
  t.vehicles.push(buildVehicle(id,boat,loc,yaw,stack.components));
  return true;
}
export function placeVehicle(t,id,left,hit,rail){
  if(hit&&id.endsWith("_cushion")){
    if(hit.before[1]!==hit.cell[1]+1||t.block(...hit.before)!=="minecraft:air")return false;
    const x=hit.cell[0]+.5,y=hit.cell[1]+(hit.localY??1),z=hit.cell[2]+.5;
    if(t.vehicles.some(v=>v.type==="cushion"&&v.x===x&&v.z===z&&Math.abs(v.y-y)<.25))return false;
    t.vehicles.push({type:"cushion",id,x,y,z,yaw:90*Math.round(t.yaw/90)});
    spend(t,left);t.swingStart=t.time;t.localSound("entity.cushion.place",[x,y,z],.75,.8);return true;
  }
  const boat=isBoatItem(id);
  if(!hit||!boat&&!(id.endsWith("minecart")&&rail(hit.id)))return false;
  if(boat&&hit.id==="minecraft:water"&&boatPlacementEyeInMob(t))return false;
  const [x,y,z]=hit.cell;
  const comp=left?t.equipment[4]?.components:t.components[t.slot];
  const slope=!boat&&slopeAt(t,hit.cell);
  const p=boat?(hit.point??[x+.5,y+(hit.localY??1),z+.5]):[x+.5,y+1/16+(slope?.5:0),z+.5];
  if(!p.every(Number.isFinite)||boat&&!t.canPlaceBoat(p))return false;
  const v=buildVehicle(id,boat,p,t.yaw,comp);
  if(!boat&&t.vehicles.some(m=>m.type==="minecart"&&Math.hypot(m.x-v.x,m.y-v.y,m.z-v.z)<.75))return false;
  t.vehicles.push(v);
  spend(t,left);
  t.swingStart=t.time;
  return true;
}
export function pickVehicle(t,range){
  const yaw=t.yaw*Math.PI/180,pitch=t.pitch*Math.PI/180;
  const look=[-Math.sin(yaw)*Math.cos(pitch),-Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)];
  let nearest=null;
  for(const v of t.vehicles){
    if(t.riding===v)continue;
    let lo=0,hi=range;
    const pos=[v.x-t.x,v.y+(v.type==="cushion" ? .125 : .35)-t.y-t.eyeHeight,v.z-t.z];
    for(let i=0;i<3;i++){
      const extent=i===1 ? (v.type==="cushion" ? .125 : .4) : v.type==="boat" ? .69 : .49;
      if(Math.abs(look[i])<1e-8){if(Math.abs(pos[i])>extent)hi=-1;continue;}
      const a=(pos[i]-extent)/look[i],b=(pos[i]+extent)/look[i];
      lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));
    }
    if(lo<=hi){nearest=v;range=lo;}
  }
  return nearest;
}
export function vehicleAction(t,v,attack){
  if(attack){
    v.damage=(v.damage??0)+10*(t.data.melee[t.hotbar[t.slot]]?.[0]??1);
    if(v.type==="cushion"||v.damage>40||t.creative){
      if(v.type==="cushion")t.localSound("entity.cushion.break",[v.x,v.y,v.z],1,1);
      t.vehicles.splice(t.vehicles.indexOf(v),1);
      const drops=[...(v.slots??[])];
      if(!t.creative)drops.push({id:v.id,n:1,components:v.components});
      for(const s of drops)if(s)for(let i=0;i<s.n;i++)t.drops.push({id:s.id,damage:s.damage,components:s.components,
        x:v.x,y:v.y+.25,z:v.z,dx:0,dy:.2,dz:0,age:0,bob:0});
    }
  }else if(v.type==="cushion"){
    if(t.crouched)return false;
    mount(t,v);t.y+=.25;t.localSound("entity.cushion.sit",[v.x,v.y,v.z],1,1);
  }else if(v.slots&&(v.type==="minecart"||t.crouched||t.keys.has("ShiftLeft")||t.keys.has("ShiftRight"))){
    t.vehicleInventory=v;
  }else if(v.type==="boat"||v.id===plainCart){
    if(v.id===plainCart&&(t.keys.has("ShiftLeft")||t.keys.has("ShiftRight")))return false;
    mount(t,v);
  }
  else if(v.id==="minecraft:furnace_minecart"){
    const id=t.hotbar[t.slot];
    if(t.data.furnaceMinecartFuel?.includes(id)&&(v.fuel??0)+3600<=32000){
      v.fuel=(v.fuel??0)+3600;spend(t,false);
      v.pushX=v.x-t.x;v.pushZ=v.z-t.z;
    }
  }else return false;
  t.swingStart=t.time;return true;
}
// MinecartFurnace.applyNaturalSlowdown for the default dry straight path.
// Native moves first. The .2 movement cap does not cap stored thrust.
function finishStraightDryFurnaceMotion(v){
  let px=v.pushX??0,pz=v.pushZ??0;
  const dx=v.dx??0,dz=v.dz??0,pp=px*px+pz*pz;
  if(pp>1e-7){
    const mm=dx*dx+dz*dz;
    if(pp>1e-4&&mm>.001){
      const along=(px*dx+pz*dz)/mm,x=dx*along,z=dz*along,len=Math.hypot(x,z),strength=Math.sqrt(pp);
      px=len<1e-5?0:x/len*strength;pz=len<1e-5?0:z/len*strength;
      v.pushX=px;v.pushZ=pz;
    }
    v.dx=(dx*.8+px)*.96;v.dz=(dz*.8+pz)*.96;
  }else{v.dx=dx*.98*.96;v.dz=dz*.98*.96;}
}
function tickFurnaceFuel(t,v){
  if(v.fuel>0)v.fuel--;
  if(!(v.fuel>0)){v.pushX=v.pushZ=0;return;}
  if(Math.random()<.25)t.fireParticle?.([v.x,v.y+.8,v.z],false,undefined,undefined,2.5);
}
// An unoccupied hull still falls and settles at the water surface after dispensing.
function floatIdleBoat(t,v){
  if(t.noise&&!t.noise.hasBlockColumn(Math.floor(v.x),Math.floor(v.z)))return;
  if(tickCoveredIdleBoat(t,v))return;
  if(tickEmptyCurrentBoat(t,v))return;
  if(tickEmptyBubbleDownSurface(t,v))return;
  if(tickEmptyDryBoatFall(t,v))return;
  const wet=(x,y,z)=>t.block(x,y,z)==="minecraft:water"||t.isWaterlogged?.(x,y,z);
  const old=v.y,down=Math.max(-.35,((v.dy??0)-.04)*.98),fall=old+down;
  const r=.6875;
  let waterTop=-Infinity;
  for(let x=Math.floor(v.x-r);x<v.x+r;x++)for(let z=Math.floor(v.z-r);z<v.z+r;z++)
    for(let y=Math.floor(old+.23);y>=Math.floor(fall)-1;y--){
      if(!wet(x,y,z))continue;
      const amount=t.amount(x,y,z);
      waterTop=Math.max(waterTop,y+(wet(x,y+1,z)?1:amount/9));
      break;
    }
  const proposed=waterTop>=fall?Math.min(old+.16,waterTop):fall;
  if(t.canPlaceBoat([v.x,proposed,v.z],v)){
    v.y=proposed;
    v.dy=proposed===fall?down:0;
  }else if(proposed<old){
    let low=proposed,high=old;
    for(let i=0;i<8;i++){
      const mid=(low+high)*.5;
      if(t.canPlaceBoat([v.x,mid,v.z],v))high=mid;
      else low=mid;
    }
    v.y=high;v.dy=0;
  }else v.dy=0;
}
// Stable Java OldMinecartBehavior track geometry. Exits below zero are the
// downhill end of a slope; the visual height is solved from getPos().
const west=[-1,0,0],eastExit=[1,0,0],north=[0,0,-1],south=[0,0,1];
const under=([x,,z])=>[x,-1,z];
const oldRailExits={
  north_south:[north,south],east_west:[west,eastExit],
  ascending_east:[under(west),eastExit],ascending_west:[west,under(eastExit)],
  ascending_north:[north,under(south)],ascending_south:[under(north),south],
  south_east:[south,eastExit],south_west:[south,west],north_west:[north,west],north_east:[north,eastExit]
};
function railAtCart(t,X,Y,Z,isRail){
  const x=Math.floor(X),z=Math.floor(Z);
  let y=Math.floor(Y),id=t.block(x,y-1,z);
  if(isRail(id))y--;else id=t.block(x,y,z);
  if(!isRail(id))return null;
  const raw=t.blockStateEdits.get([x,y,z].join())??t.noise?.nativeState?.(x,y,z);
  const props=raw?.id===id?(raw.properties??""):"";
  const shape=props.match(/(?:^|,)shape=(\w+)/)?.[1]??"north_south";
  const exits=oldRailExits[shape]??oldRailExits.north_south;
  return {x,y,z,id,props,shape,exits};
}
function railPoint(rail,X,Z){
  const {x,y,z,exits:[a,b]}=rail;
  const x0=x+.5+a[0]*.5,y0=y+1/16+a[1]*.5,z0=z+.5+a[2]*.5;
  const dx=(b[0]-a[0])*.5,dy=b[1]-a[1],dz=(b[2]-a[2])*.5;
  const p=dx===0?Z-z:dz===0?X-x:2*((X-x0)*dx+(Z-z0)*dz);
  return [x0+dx*p,y0+dy*p+(dy<0?1:dy>0?.5:0),z0+dz*p];
}
const slopeMotion={
  ascending_east:[-1,0],ascending_west:[1,0],ascending_north:[0,1],ascending_south:[0,-1]
};

// Minecart entity dimensions and swept block-shape clipping. The player
// collision method mutates camera/body state, so carts keep their own AABB.
const cartHalf=Math.fround(.98)/2,cartHeight=Math.fround(.7),cartEps=1e-7;
function moveCartAxis(t,v,axis,delta,solid){
  if(!delta)return 0;
  const lo=[v.x-cartHalf,v.y,v.z-cartHalf],hi=[v.x+cartHalf,v.y+cartHeight,v.z+cartHalf];
  const min=lo.slice(),max=hi.slice();
  if(delta>0)max[axis]+=delta;else min[axis]+=delta;
  let amount=delta;
  for(let x=Math.floor(min[0]);x<max[0];x++)
    for(let y=Math.floor(min[1])-1;y<max[1];y++)
      for(let z=Math.floor(min[2]);z<max[2];z++){
        const id=t.block(x,y,z),gate=id.endsWith("_fence_gate")?t.gateBoxes?.(x,y,z,id):null;
        if(!solid(id)&&gate==null)continue;
        for(const box of gate??t.boxes(x,y,z,id)){
          if(axis!==0&&(x+box[3]<=lo[0]+cartEps||x+box[0]>=hi[0]-cartEps)||
             axis!==1&&(y+box[4]<=lo[1]+cartEps||y+box[1]>=hi[1]-cartEps)||
             axis!==2&&(z+box[5]<=lo[2]+cartEps||z+box[2]>=hi[2]-cartEps))continue;
          const origin=axis===0?x:axis===1?y:z,start=origin+box[axis],end=origin+box[axis+3];
          if(delta>0&&start>=hi[axis]-cartEps)amount=Math.max(0,Math.min(amount,start-hi[axis]));
          if(delta<0&&end<=lo[axis]+cartEps)amount=Math.min(0,Math.max(amount,end-lo[axis]));
        }
      }
  if(t.noise&&axis!==1){
    const x=v.x+(axis===0?amount:0),z=v.z+(axis===2?amount:0);
    if([-cartHalf,cartHalf].some(dx=>[-cartHalf,cartHalf].some(dz=>!t.noise.hasBlockColumn(x+dx,z+dz))))amount=0;
  }
  v["xyz"[axis]]+=amount;
  return amount;
}
function moveCartHorizontal(t,v,dx,dz,solid){
  let x,z;
  if(Math.abs(dx)<Math.abs(dz)){
    z=moveCartAxis(t,v,2,dz,solid);x=moveCartAxis(t,v,0,dx,solid);
  }else{
    x=moveCartAxis(t,v,0,dx,solid);z=moveCartAxis(t,v,2,dz,solid);
  }
  if(Math.abs(x-dx)>cartEps)v.dx=0;
  if(Math.abs(z-dz)>cartEps)v.dz=0;
}
function cartSpeedCap(furnace,wet){return furnace?(wet?.15:.2):(wet?.2:.4);}
function tickLooseMinecart(t,v,solid,furnace){
  if(t.noise&&!t.noise.hasBlockColumn(v.x,v.z))return;
  const wet=!!t.inWater?.(v.y+.2,v.x,v.z),cap=cartSpeedCap(furnace,wet),scale=v.cartGrounded?.5:1;
  v.dx=Math.max(-cap,Math.min(cap,v.dx??0))*scale;
  v.dz=Math.max(-cap,Math.min(cap,v.dz??0))*scale;
  v.dy=((v.dy??0)-(wet?.005:.04))*scale;
  const dy=moveCartAxis(t,v,1,v.dy,solid),hit=Math.abs(dy-v.dy)>cartEps;
  v.cartGrounded=hit&&v.dy<0;
  if(hit)v.dy=0;
  const oldX=v.x,oldZ=v.z;
  moveCartHorizontal(t,v,v.dx,v.dz,solid);
  rememberMinecartHeading(v,v.x-oldX,v.z-oldZ);
  if(!v.cartGrounded){
    const airDrag=Math.fround(.95);
    v.dx*=airDrag;v.dy*=airDrag;v.dz*=airDrag;
  }
  if(Math.hypot(v.x-oldX,v.z-oldZ)>.001)v.yaw=Math.atan2(oldX-v.x,v.z-oldZ)*180/Math.PI;
}

// OldMinecartBehavior queries each entity after that entity moves. Keep both
// callbacks if the two expanded boxes still overlap. Only same-level ordinary
// empty carts already aligned on one dry straight line use this symmetry.
// A furnace/plain pair has its separate native asymmetry on the dry east/west line.
const cartContactReach=cartHalf*2+Math.fround(.2);
function pushAlignedEmptyCarts(t,v,rail,isRail){
  const east=rail?.shape==="east_west",north=rail?.shape==="north_south",engine=v.id==="minecraft:furnace_minecart";
  if((v.id!==plainCart&&!((east||north)&&engine))||v===t.riding||!(east||north)||
     rail.props.includes("waterlogged=true")||t.inWater?.(v.y+.2,v.x,v.z)||
     Math.abs(v.y-rail.y-1/16)>cartEps||Math.abs(east?v.z-rail.z-.5:v.x-rail.x-.5)>cartEps)return;
  for(const other of t.vehicles){
    const otherEngine=other.id==="minecraft:furnace_minecart";
    if(other===v||other===t.riding||other.type!=="minecart"||
       (other.id!==plainCart&&!(east&&!engine&&otherEngine))||t.entityPortals?.pending.has(other))continue;
    const x=other.x-v.x,z=other.z-v.z,d2=x*x+z*z;
    if(Math.abs(east?x:z)>=cartContactReach||Math.abs(east?z:x)>cartEps||
       Math.abs(other.y-v.y)>cartEps||d2<Math.fround(1e-4))continue;
    if(t.noise&&!t.noise.hasBlockColumn(other.x,other.z))continue;
    const second=railAtCart(t,other.x,other.y,other.z,isRail);
    if(second?.shape!==rail.shape||second.y!==rail.y||(east?second.z!==rail.z:second.x!==rail.x)||
       second.props.includes("waterlogged=true")||t.inWater?.(other.y+.2,other.x,other.z))continue;
    // The target receives entity.push(this) and tests ITS yaw. Before the
    // first >.001 squared movement, a Java cart faces x; save the last real
    // axial movement so a north/south receiver still obeys this test after F5.
    const heading=other.cartDismountForward;
    const valid=Array.isArray(heading)&&heading.length===2&&heading.every(Number.isInteger)&&Math.abs(heading[0])+Math.abs(heading[1])===1;
    if(valid?heading[east?0:1]===0:!east)continue;
    const length=Math.sqrt(d2),force=Math.min(1,1/length)*Math.fround(.1)*.5;
    const px=x/length*force,pz=z/length*force;
    const ax=v.dx??0,az=v.dz??0,bx=other.dx??0,bz=other.dz??0;
    if(engine){
      other.dx=bx*.2+(ax+px);other.dz=bz*.2+(az+pz);
      v.dx=ax*.95;v.dz=az*.95;
    }else if(otherEngine){
      v.dx=ax*.2+(bx-px);v.dz=az*.2+(bz-pz);
      other.dx=bx*.95;other.dz=bz*.95;
    }else{
      const mx=(ax+bx)*.5,mz=(az+bz)*.5;
      v.dx=ax*.2+(mx-px);v.dz=az*.2+(mz-pz);
      other.dx=bx*.2+(mx+px);other.dz=bz*.2+(mz+pz);
    }
  }
}

export function tickVehicles(t,isRail,solid){
  for(const v of [...t.vehicles]){
    if(t.entityPortals?.pending.has(v))continue;
    if(v.type==="cushion"){
      if(!solid(t.block(Math.floor(v.x),Math.floor(v.y-.01),Math.floor(v.z)))){
        if(t.riding===v)t.riding=null;
        t.vehicles.splice(t.vehicles.indexOf(v),1);
        t.drops.push({id:v.id,x:v.x,y:v.y,z:v.z,dx:0,dy:.1,dz:0,age:0,bob:0});
      }
      continue;
    }
    if(v.damage>0)v.damage--;
    const rider=v===t.riding&&mountedControlledMinecart(t)===v;
    if(v===t.riding&&!rider){
      rememberMinecartHeading(v,t.x-v.x,t.z-v.z);
      v.x=t.x;v.y=t.y;v.z=t.z;v.yaw=t.yaw;
    }
    if(v.type==="boat"){
      if(v!==t.riding)floatIdleBoat(t,v);
      tickEmptyBubbleUp(t,v);
      tickEmptyBubbleDown(t,v);
      continue;
    }
    const track=railAtCart(t,v.x,v.y,v.z,isRail);
    const x=track?.x??Math.floor(v.x),y=track?.y??Math.floor(v.y),z=track?.z??Math.floor(v.z);
    const rail=track?.id,props=track?.props??"",active=rail==="minecraft:activator_rail"&&props.includes("powered=true");
    if(active&&v===t.riding&&!rider)ejectPlainMinecart(t,v,solid);
    if(v.id==="minecraft:tnt_minecart"){
      if(active&&v.fuse==null)v.fuse=80;
      if(v.fuse!=null&&--v.fuse<=0){
        t.vehicles.splice(t.vehicles.indexOf(v),1);
        t.animals.explode(v,t,solid,4+Math.random()*1.5*Math.min(5,Math.hypot(v.dx,v.dz)));continue;
      }
    }
    if(v.id==="minecraft:hopper_minecart"){
      if(rail==="minecraft:activator_rail")v.disabled=active;
      if(!v.disabled)tickHopperCart(t,v);
    }
    const furnace=v.id==="minecraft:furnace_minecart";
    if(furnace&&t.noise&&!t.noise.hasBlockColumn(x,z))continue;
    if(!track||v===t.riding&&!rider){
      if(v!==t.riding||rider)tickLooseMinecart(t,v,solid,furnace);
      if(rider)putCartRider(t,v);
      // Query once per tick: a second call would age the portal cooldown twice.
      if(t.entityPortals&&queueCartPortal(t,v))continue;
      if(furnace)tickFurnaceFuel(t,v);
      continue;
    }
    const {exits:[a,b],shape}=track;
    const wet=!!t.inWater?.(v.y+.2,v.x,v.z),cap=cartSpeedCap(furnace,wet);
    const dryStraightEngine=furnace&&!wet&&(shape==="east_west"||shape==="north_south");
    let vx=v.dx??0,vz=v.dz??0;
    const slide=slopeMotion[shape],gravity=.0078125*(wet?.2:1);
    if(slide){vx+=slide[0]*gravity;vz+=slide[1]*gravity;}
    const run=Math.hypot(b[0]-a[0],b[2]-a[2]),ux=(b[0]-a[0])/run,uz=(b[2]-a[2])/run;
    let speed=(vx*ux+vz*uz<0?-1:1)*Math.min(2,Math.hypot(vx,vz));
    if(furnace&&!dryStraightEngine){
      if(v.fuel>0){
        // Retain the push vector separately from transient rail velocity.
        v.pushX??=v.dx??0;v.pushZ??=v.dz??0;
        const forward=v.pushX*ux+v.pushZ*uz;
        speed=Math.max(-cap,Math.min(cap,(speed*.8+forward)*(wet?.1:1)));
      }else speed*=.98;
    }
    const powerTrack=rail==="minecraft:powered_rail",boost=powerTrack&&props.includes("powered=true");
    if(!rider){
      if(powerTrack&&!boost)speed=Math.abs(speed)<.03?0:speed*.5;
      v.dx=ux*speed;v.dz=uz*speed;
    }else{
      const intent=speed*speed<.01?cartInput(t):null;
      v.dx=ux*speed+(intent?.[0]??0);v.dz=uz*speed+(intent?.[1]??0);
      if(powerTrack&&!boost&&!intent){
        const brake=Math.hypot(v.dx,v.dz)<.03?0:.5;
        v.dx*=brake;v.dz*=brake;
      }
    }
    const [oldX,oldY,oldZ]=railPoint(track,v.x,v.z);
    v.x=oldX;v.y=y+(slide?1:0);v.z=oldZ;v.dy=0;v.cartGrounded=false;
    const passengerScale=rider ? .75 : 1;
    moveCartHorizontal(t,v,Math.max(-cap,Math.min(cap,v.dx*passengerScale)),Math.max(-cap,Math.min(cap,v.dz*passengerScale)),solid);
    const offsetX=Math.floor(v.x)-x,offsetZ=Math.floor(v.z)-z;
    for(const exit of [a,b])if(exit[1]&&offsetX===exit[0]&&offsetZ===exit[2])v.y+=exit[1];
    const next=railAtCart(t,v.x,v.y,v.z,isRail);
    if(next)v.y=railPoint(next,v.x,v.z)[1];
    rememberMinecartHeading(v,v.x-oldX,v.z-oldZ);
    if(t.entityPortals&&queueCartPortal(t,v))continue;

    if(dryStraightEngine)finishStraightDryFurnaceMotion(v);
    const currentSpeed=Math.hypot(v.dx,v.dz);
    const grade=next?(oldY-v.y)*.05:0;
    const kept=dryStraightEngine?currentSpeed+grade:
      rider?currentSpeed*.997*(wet?f32(.95):1)+grade:Math.max(0,currentSpeed*.96*(wet?.95:1)+grade);
    if(currentSpeed){
      if((next||rider)&&(offsetX||offsetZ)){v.dx=Math.abs(kept)*offsetX;v.dz=Math.abs(kept)*offsetZ;}
      else {v.dx*=kept/currentSpeed;v.dz*=kept/currentSpeed;}
    }
    if(boost){
      const speedLength=Math.hypot(v.dx,v.dz);
      if(speedLength>.01){v.dx+=v.dx*.06/speedLength;v.dz+=v.dz*.06/speedLength;}
      else if(shape==="east_west"||shape==="north_south"){
        const conductor=(x,y,z)=>{
          const id=t.block(x,y,z);
          return t.data.conductorBlocks?.includes(id)??solid(id);
        };
        if(conductor(x-ux,y,z-uz)){v.dx=ux*.02;v.dz=uz*.02;}
        else if(conductor(x+ux,y,z+uz)){v.dx=-ux*.02;v.dz=-uz*.02;}
      }
    }
    if(Math.hypot(v.x-oldX,v.z-oldZ)>.001)v.yaw=Math.atan2(oldX-v.x,v.z-oldZ)*180/Math.PI;
    // OldMinecartBehavior dispatches the original activator state after motion.
    if(rider){
      putCartRider(t,v);
      if(active)ejectPlainMinecart(t,v,solid);
    }
    if(!rider)pushAlignedEmptyCarts(t,v,next,isRail);
    if(furnace)tickFurnaceFuel(t,v);
  }
}
export function drawVehicles(t,submit,eye,far){
  for(const v of t.vehicles){
    if(Math.hypot(v.x-eye[0],v.z-eye[2])>far+2)continue;
    if(v.type==="cushion"){
      const l=10000+t.data.skins.indexOf("cushion/"+v.id.slice(10));
      const matrix=new DOMMatrix().translateSelf(v.x,v.y,v.z).rotateSelf(0,180-v.yaw,0).rotateSelf(180,0,0).translateSelf(0,-.25,0);
      for(const part of t.data.vehicleModels.cushion){
        const a=part[4];
        for(let i=0;i<a.length;i+=20)for(const j of [0,1,2,2,3,0]){
          const k=i+j*5,p=matrix.transformPoint({x:a[k],y:1.5-a[k+1],z:a[k+2]});
          submit(p.x,p.y,p.z,a[k+3]/4,a[k+4]/4,l,t.entityLight(v.x,v.y+.2,v.z));
        }
      }
      continue;
    }
    const boat=v.type==="boat",chest=boat&&!!v.slots,raft=v.id.endsWith("_raft");
    const kind=boat?(chest?"chest_":"")+(raft?"raft":"boat"):"minecart";
    const wood=v.id.slice(10).replace(/_(chest_)?(boat|raft)$/,"");
    const skin=boat?(chest?"chest_boat/":"boat/")+wood:"minecart/minecart";
    const layer=t.data.skins.indexOf(skin);
    if(layer<0)continue;
    const matrix=new DOMMatrix().translateSelf(v.x,v.y+.375,v.z)
      .rotateSelf(0,180-v.yaw,0).scaleSelf(-1,-1,1);
    if(boat)matrix.rotateSelf(0,90,0);
    const light=t.entityLight(v.x,v.y+.5,v.z);
    for(const part of t.data.vehicleModels[kind]){
      const a=part[4];
      for(let i=0;i<a.length;i+=20)for(const j of [0,1,2,2,3,0]){
        const k=i+j*5;
        const p=matrix.transformPoint({x:a[k],y:1.5-a[k+1],z:a[k+2]});
        submit(p.x,p.y,p.z,a[k+3]*(boat ? .5 : .25),a[k+4]*(boat?(chest ? .5 : .25):.125),10000+layer,light);
      }
    }
    if(!boat&&v.id!=="minecraft:minecart"){
      const id=v.id.replace("_minecart","");
      if(id==="minecraft:chest"){
        for(const [x,y,z,u,w,l,shade] of t.chestVertices())submit(v.x+x*.75,v.y+.4+y*.75,v.z+z*.75,u,w,l,light+.5*(1-shade));
      }else if(t.data.states[id]){
        const furnace=id==="minecraft:furnace",lit=(v.fuel??0)>0;
        const nativeProps="facing=north,lit="+lit;
        const props=furnace?(t.models.variants.has(id+"["+nativeProps+"]")?nativeProps:lit?"lit=true":""):"";
        const payloadPose=furnace?new DOMMatrix().translateSelf(v.x,v.y+.55,v.z).rotateSelf(0,180-v.yaw,0):null;
        for(const f of t.models.select(id,0,0,0,props)){
          const [a,b,c]=({east:[1,0,0],west:[-1,0,0],south:[0,0,1],north:[0,0,-1],up:[0,1,0],down:[0,-1,0]})[f.dir];
          for(const j of [0,1,2,2,1,3]){
            const u=j&1,w=j>>1,x=b?u-.5:a*.5+c*(u-.5),z=b?(w-.5)*b:c*.5-a*(u-.5);
            const y=(b?b*.5:.5-w)*.75;
            const p=payloadPose?.transformPoint({x:x*.75,y,z:z*.75});
            submit(p?.x??v.x+x*.75,p?.y??v.y+.55+y,p?.z??v.z+z*.75,u,w,f.layer,light);
          }
        }
      }
    }
  }
}
