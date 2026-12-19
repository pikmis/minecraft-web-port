// Sparse browser blockstate overlays. Block ids and existing saves stay format 1.
import { bakeChoice } from "./native-icicle.js";
const prefix="minecraft:";
const directions=["south","west","north","east"];
const bool=(x)=>x==="true"?true:x==="false"?false:null;
const coords=(x,y,z)=>x+","+y+","+z;
const empty=Object.freeze([]);
const freezeBoxes=a=>Object.freeze(a.map(Object.freeze));
const westEast=freezeBoxes([[.375,0,0,.625,1.5,1]]);
const northSouth=freezeBoxes([[0,0,.375,1,1.5,.625]]);
const shape=(axisX,h,base=0)=>freezeBoxes(axisX?[[.375,base,0,.625,h,1]]:[[0,base,.375,1,h,.625]]);
const outlineX=shape(true,1), outlineZ=shape(false,1), wallX=shape(true,13/16), wallZ=shape(false,13/16);
const supportX=shape(true,1.5,5/16),supportZ=shape(false,1.5,5/16);
const tau=Math.PI/2;
const axisX=facing=>facing==="east"||facing==="west";
export const gateFacing=yaw=>directions[Math.floor(yaw/90+.5)&3];
export const gateSupported=(data,id)=>Object.hasOwn(data?.fenceGates?.states??{},id);
export function createGate(id,facing,open=false,in_wall=false,powered=false) {
  if(typeof id!=="string"||!id.startsWith(prefix)||!directions.includes(facing)||
     [open,in_wall,powered].some(v=>typeof v!=="boolean"))return null;
  return {id,facing,open,in_wall,powered};
}
export function parseGate(id,properties) {
  if(typeof properties!=="string")return null;
  const fields={};
  for(const entry of properties.split(",")){
    const [k,v]=entry.split("=");
    if((k==="open"||k==="in_wall"||k==="powered"||k==="facing")&&!Object.hasOwn(fields,k))fields[k]=v;
    else if(Object.hasOwn(fields,k))return null;
  }
  return createGate(id,fields.facing,bool(fields.open),bool(fields.in_wall),bool(fields.powered));
}
export const gateKey=s=>"facing="+s.facing+",in_wall="+s.in_wall+",open="+s.open;
export const gateProperties=s=>gateKey(s)+",powered="+s.powered;
export function gateAt(world,x,y,z,id=world.block(x,y,z)) {
  if(!id?.endsWith("_fence_gate")||!gateSupported(world.data,id))return null;
  if(world.noise&&!world.noise.hasBlockColumn(x,z))return null;
  const key=coords(x,y,z),edited=world.blockStateEdits?.get(key);
  if(edited?.id===id){
    const checked=parseGate(id,edited.properties);
    if(checked)return checked;
  }
  // Old saves only stored ids. Do not revive a native generated swing
  // under an edit with the same id but an unknown saved orientation.
  if(world.edits?.get((x>>4)+","+(z>>4))?.has(key))return null;
  if(world.platform?.(x,y,z)!=null)return null;
  const state=world.noise?.nativeState?.(x,y,z);
  return state?.id===id?parseGate(id,state.properties):null;
}
export function writeGateState(map,x,y,z,state) {
  if(!state)return map.delete(coords(x,y,z));
  map.set(coords(x,y,z),{id:state.id,properties:gateProperties(state)});
  return true;
}
export function savedGateStates(rows,data) {
  const valid=new Map();
  if(!Array.isArray(rows))return valid;
  for(const row of rows){
    if(!Array.isArray(row)||row.length!==2)continue;
    const [cell,raw]=row;
    if(typeof cell!=="string"||!/^(-?\d+,){2}-?\d+$/.test(cell)||!raw||!gateSupported(data,raw.id))continue;
    let [x,y,z]=cell.split(",").map(Number);
    if(![x,y,z].every(Number.isSafeInteger)||coords(x,y,z)!==cell)continue;
    const pose=parseGate(raw.id,raw.properties);
    if(pose)writeGateState(valid,x,y,z,pose);
  }
  return valid;
}
export function gateInWall(world,x,y,z,facing) {
  const xAxis=axisX(facing),dx=xAxis?0:1,dz=xAxis?1:0;
  const wall=id=>world.data.fenceGates.walls.includes(id);
  return wall(world.block(x-dx,y,z-dz))||wall(world.block(x+dx,y,z+dz));
}
export function placeGate(world,id,x,y,z,facing) {
  // The browser has no redstone level. Only new manual placements default to
  // false; existing native or saved powered bits are preserved.
  return createGate(id,facing,false,gateInWall(world,x,y,z,facing),false);
}
export function updateGateWall(world,x,y,z,state) {
  const in_wall=gateInWall(world,x,y,z,state.facing);
  return in_wall===state.in_wall?state:{...state,in_wall};
}
export const gateAllowsUse=(secondary,main,off)=>!(secondary&&(main||off));
export function toggleGate(state,playerFacing) {
  const previous=directions.indexOf(state.facing),looking=directions.indexOf(playerFacing);
  if(looking<0||previous<0)return null;
  return {...state,open:!state.open,facing:!state.open&&((previous+2)&3)===looking?playerFacing:state.facing};
}
export const gateCollision=s=>s.open?empty:axisX(s.facing)?westEast:northSouth;
export const gateSupport=s=>s.open?empty:axisX(s.facing)?supportX:supportZ;
export const gateOutline=s=>axisX(s.facing)?(s.in_wall?wallX:outlineX):(s.in_wall?wallZ:outlineZ);
export function gateSounds(id) {
  const wood=id.slice(10,-"_fence_gate".length);
  return (wood==="bamboo"?"block.bamboo_wood_fence_gate":wood==="cherry"?"block.cherry_wood_fence_gate":
    wood==="crimson"||wood==="warped"?"block.nether_wood_fence_gate":"block.fence_gate");
}
const shapeCache=new WeakMap();
export function gateQuads(data,state) {
  const variant=gateKey(state);
  const choice=data.fenceGates?.states?.[state.id]?.variants?.[variant];
  if(!choice)return null;
  let cache=shapeCache.get(data);
  if(!cache)shapeCache.set(data,cache=new Map());
  const key=state.id+"["+variant+"]";
  if(!cache.has(key)){
    const result=bakeChoice(data.models,choice).map(q=>{
      const layer=data.textures.indexOf(q.texture);
      if(layer<0)throw Error("Fence gate texture missing: "+q.texture);
      const verts=lockGateUV(q,choice);
      return {...q,verts,layer};
    });
    cache.set(key,result);
  }
  return cache.get(key);
}
// Variant.SimpleModelState under Y-only rotations, see BlockMath and the
// native matrix fixture. The inverse local transform is identity on sides.
export function lockedGateUV(u,v,dir,choice) {
  if(!choice.uvlock||!choice.y||(dir!=="up"&&dir!=="down"))return [u,v];
  const cos=Math.cos(choice.y/90*tau),sin=Math.sin(choice.y/90*tau)*(dir==="up"?-1:1);
  return [.5+cos*(u-.5)+sin*(v-.5),.5-sin*(u-.5)+cos*(v-.5)];
}
function lockGateUV(q,choice) {
  const quad=[q.vertices[0],q.vertices[1],q.vertices[2],q.vertices[5]];
  if(!choice.uvlock||!choice.y||(q.dir!=="up"&&q.dir!=="down"))return quad;
  return quad.map(([x,y,z,u,v])=>[x,y,z,...lockedGateUV(u,v,q.dir,choice)]);
}
