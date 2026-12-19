// Minecraft Java 26.4 TrapDoorBlock: native state is read, never inferred below a local edit.
import { bakeChoice } from "./native-icicle.js";
const ns="minecraft:";
const directions=["south","west","north","east"];
const bool=(value)=>value==="true"?true:value==="false"?false:null;
const cell=(x,y,z)=>x+","+y+","+z;
const box=a=>Object.freeze([Object.freeze(a)]);
const shape={
  bottom:box([0,0,0,1,3/16,1]),top:box([0,13/16,0,1,1,1]),
  north:box([0,0,13/16,1,1,1]),south:box([0,0,0,1,1,3/16]),
  east:box([0,0,0,3/16,1,1]),west:box([13/16,0,0,1,1,1]),
};
const fields=new Set(["facing","half","open","powered","waterlogged"]);
export const trapdoorSupported=(data,id)=>Object.hasOwn(data?.trapdoors?.states??{},id);
export function createTrapdoor(id,facing,floorHalf,open=false,powered=false,waterlogged=false) {
  if(typeof id!=="string"||!id.startsWith(ns)||!directions.includes(facing)||
     (floorHalf!=="bottom"&&floorHalf!=="top")||[open,powered,waterlogged].some(v=>typeof v!=="boolean"))return null;
  return {id,facing,half:floorHalf,open,powered,waterlogged};
}
export function parseTrapdoor(id,properties) {
  if(typeof properties!=="string")return null;
  const props=new Map();
  for(const entry of properties.split(",")){
    const pair=entry.split("=");
    if(pair.length!==2||!fields.has(pair[0])||props.has(pair[0]))return null;
    props.set(...pair);
  }
  return createTrapdoor(id,props.get("facing"),props.get("half"),
    bool(props.get("open")),bool(props.get("powered")),bool(props.get("waterlogged")));
}
export const trapdoorKey=s=>"facing="+s.facing+",half="+s.half+",open="+s.open;
export const trapdoorProperties=s=>trapdoorKey(s)+",powered="+s.powered+",waterlogged="+s.waterlogged;

export function trapdoorAt(world,x,y,z,id=world.block(x,y,z)) {
  if(!id?.endsWith("_trapdoor")||!trapdoorSupported(world.data,id))return null;
  if(world.noise&&!world.noise.hasBlockColumn(x,z))return null;
  const key=cell(x,y,z),edited=world.blockStateEdits?.get(key);
  if(edited?.id===id){
    const checked=parseTrapdoor(id,edited.properties);
    if(checked)return checked;
  }
  if(world.edits?.get((x>>4)+","+(z>>4))?.has(key)||world.platform?.(x,y,z)!=null)return null;
  const state=world.noise?.nativeState?.(x,y,z);
  return state?.id===id?parseTrapdoor(id,state.properties):null;
}
export function writeTrapdoorState(map,x,y,z,state) {
  if(!state)return map.delete(cell(x,y,z));
  map.set(cell(x,y,z),{id:state.id,properties:trapdoorProperties(state)});
  return true;
}
export function readSavedTrapdoors(rows,data,map=new Map()) {
  if(!Array.isArray(rows))return map;
  for(const row of rows){
    if(!Array.isArray(row)||row.length!==2)continue;
    const [key,raw]=row;
    if(typeof key!=="string"||!/^(-?\d+,){2}-?\d+$/.test(key)||!raw||!trapdoorSupported(data,raw.id))continue;
    const [x,y,z]=key.split(",").map(Number);
    if(![x,y,z].every(Number.isSafeInteger)||cell(x,y,z)!==key)continue;
    const state=parseTrapdoor(raw.id,raw.properties);
    if(state)writeTrapdoorState(map,x,y,z,state);
  }
  return map;
}
export function placedTrapdoor(id,{playerFacing,face,localY,replacing=false,hasSignal=false,waterSource=false}) {
  const facingIndex=directions.indexOf(playerFacing);
  if(facingIndex<0||!["down","up",...directions].includes(face)||!Number.isFinite(localY))return null;
  const side=!replacing&&directions.includes(face);
  return createTrapdoor(id,side?face:directions[(facingIndex+2)&3],side?(localY>.5?"top":"bottom"):(face==="up"?"bottom":"top"),hasSignal,hasSignal,waterSource);
}
export function trapdoorManualUse(data,state) {
  const meta=data.trapdoors?.types?.[state.id];
  return meta?.canOpenByHand===true?{...state,open:!state.open}:null;
}
export function trapdoorSignal(state,hasSignal) {
  // Native helper for a future real power source. Do not call on an assumed false tick.
  return state.powered===hasSignal?state:{...state,powered:hasSignal,open:hasSignal};
}
export const trapdoorBox=s=>shape[s.open?s.facing:s.half];
export const trapdoorLightDampening=s=>s.waterlogged?1:0;
export const trapdoorSound=(data,state)=>data.trapdoors?.types?.[state.id]?.[state.open?"openSound":"closeSound"];
export const trapdoorIsPathfindable=(state,kind)=>kind==="land"||kind==="air"?state.open:kind==="water"&&state.waterlogged;
const quadCache=new WeakMap();
export function trapdoorQuads(data,state) {
  const variant=trapdoorKey(state);
  const choice=data.trapdoors?.states?.[state.id]?.variants?.[variant];
  if(!choice)return null;
  let cache=quadCache.get(data);
  if(!cache)quadCache.set(data,cache=new Map());
  const key=state.id+"["+variant+"]";
  if(!cache.has(key)){
    const result=bakeChoice(data.models,choice).map(q=>{
      const layer=data.textures.indexOf(q.texture);
      if(layer<0)throw Error("Trapdoor texture missing: "+q.texture);
      return {...q,verts:[q.vertices[0],q.vertices[1],q.vertices[2],q.vertices[5]],layer};
    });
    cache.set(key,result);
  }
  return cache.get(key);
}
