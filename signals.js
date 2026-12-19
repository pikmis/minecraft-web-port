import {gateAt,gateFacing,writeGateState,gateSounds,gateAllowsUse} from "./fence-gates.js";
import {frameAnalog} from "./placed-entities.js";
import {stackLimit} from "./container-transfer.js";
import {trapdoorAt,trapdoorSignal,writeTrapdoorState,trapdoorSound} from "./trapdoors.js";
import {doorAt,serializeDoor,fullFace,shapeKind,tallBarrier} from "./shaped-blocks.js";
import {isPiston,isDispenser,isCrafter,triggerFunctional} from "./functional-blocks.js";
const offsets={north:[0,0,-1],south:[0,0,1],east:[1,0,0],west:[-1,0,0],floor:[0,1,0],ceiling:[0,-1,0]};
const sides=Object.values(offsets),redstone="minecraft:redstone_block";
const add=(a,b)=>a.map((v,i)=>v+b[i]);

// DetectorRailBlock: .2-inset search bounding box, 20-tick pressed check, and
// container analog output independent of the rail's 0/15 neighbor signal.
const DETECTOR="minecraft:detector_rail",DETECTOR_PERIOD=20;
const linkedRail=id=>id==="minecraft:powered_rail"||id==="minecraft:activator_rail";
const railStateChange=id=>linkedRail(id)||id===DETECTOR||id==="minecraft:rail";
const detectorState=(t,pos)=>t.blockStateEdits?.get(pos.join())??t.noise?.nativeState?.(...pos);
function detectorOn(t,pos){
  const raw=detectorState(t,pos);
  return raw?.id===DETECTOR&&raw.properties?.includes("powered=true");
}
function detectorSignal(t,cell,id){
  if(id===DETECTOR)return detectorOn(t,cell);
  const above=[cell[0],cell[1]+1,cell[2]];
  return t.block(...above)===DETECTOR&&detectorOn(t,above)&&
    (t.data.conductorBlocks?.includes(id)??fullFace(t,...cell,id));
}
function detectorContains([x,y,z],v){
  return v.type==="minecart"&&v.x+.49>x+.2&&v.x-.49<x+.8&&
    v.z+.49>z+.2&&v.z-.49<z+.8&&v.y+.7>y&&v.y<y+.8;
}
function detectorAnalog(t,pos){
  if(!detectorOn(t,pos))return 0;
  let cart=null;
  for(const v of t.vehicles??[]){
    if(!detectorContains(pos,v))continue;
    if(v.id==="minecraft:command_block_minecart")return 0; // Command execution is not implemented.
    if(v.slots?.length&&!cart)cart=v;
  }
  if(!cart)return 0;
  let fill=0;
  for(const s of cart.slots)if(s?.n>0){
    fill=Math.fround(fill+Math.fround(s.n/Math.max(1,Math.min(64,stackLimit(t,s)))));
  }
  fill=Math.fround(fill/cart.slots.length);
  return Math.min(15,Math.floor(Math.fround(fill*14))+Number(fill>0));
}
export function restoreDetectorRails(t){
  t.activeDetectorRails=new Set([...t.blockStateEdits].filter(([,raw])=>raw.id===DETECTOR&&raw.properties.includes("powered=true")).map(([k])=>k));
}
function notifyDetector(t,pos){
  notify(t,pos);
  notify(t,[pos[0],pos[1]-1,pos[2]]);
}
function checkDetector(t,pos,pressed){
  const [x,y,z]=pos,key=pos.join(),below=t.block(x,y-1,z);
  if(!fullFace(t,x,y-1,z,below,true))pressed=false;
  const raw=detectorState(t,pos),was=detectorOn(t,pos);
  const active=t.activeDetectorRails??=new Set();
  if(pressed||was){
    const props=raw?.properties??"powered=false,shape=north_south,waterlogged=false";
    t.blockStateEdits.set(key,{...raw,id:DETECTOR,
      properties:props.replace(/powered=(true|false)/,"powered="+pressed),detectorTicks:pressed?DETECTOR_PERIOD:0});
  }
  if(pressed)active.add(key);else active.delete(key);
  if(was!==pressed)t.patchBlock(...pos);
  if(was||pressed)notifyDetector(t,pos);
}
export function tickDetectorRails(t){
  const active=t.activeDetectorRails??=new Set();
  for(const key of [...active]){
    const pos=key.split(",").map(Number),[x,,z]=pos;
    if(!t.chunks.has((x>>4)+","+(z>>4)))continue;
    if(t.block(...pos)!==DETECTOR){active.delete(key);continue;}
    const raw=t.blockStateEdits.get(key);
    if(raw?.detectorTicks>1){raw.detectorTicks--;continue;}
    checkDetector(t,pos,(t.vehicles??[]).some(v=>detectorContains(pos,v)));
  }
  const touched=new Set();
  for(const v of t.vehicles??[]){
    if(v.type!=="minecart")continue;
    for(let x=Math.floor(v.x-.49);x<=Math.floor(v.x+.49);x++)
      for(let y=Math.floor(v.y-.8);y<=Math.floor(v.y+.7);y++)
        for(let z=Math.floor(v.z-.49);z<=Math.floor(v.z+.49);z++){
          const pos=[x,y,z],key=pos.join();
          if(touched.has(key)||active.has(key)||!detectorContains(pos,v)||t.block(...pos)!==DETECTOR)continue;
          touched.add(key);
          if(detectorOn(t,pos)){active.add(key);continue;}
          checkDetector(t,pos,true);
        }
  }
}
export const control=id=>id==="minecraft:lever"||id?.endsWith("_button")||id?.endsWith("_pressure_plate");
export const isLamp=id=>id==="minecraft:redstone_lamp"||id?.endsWith("copper_bulb");
export const isRedstoneWire=id=>id==="minecraft:redstone_wire";
export const isRepeater=id=>id==="minecraft:repeater";
export const isComparator=id=>id==="minecraft:comparator";
export const isRedstoneTorch=id=>id==="minecraft:redstone_torch"||id==="minecraft:redstone_wall_torch";
export const isObserver=id=>id==="minecraft:observer";
const receiver=id=>isLamp(id)||id.endsWith("_door")||id.endsWith("_fence_gate")||id.endsWith("_trapdoor")||isPiston(id)||isDispenser(id)||isCrafter(id)||id==="minecraft:note_block"||id==="minecraft:hopper"||id==="minecraft:powered_rail"||id==="minecraft:activator_rail"||id==="minecraft:comparator"||isRedstoneTorch(id)||id==="minecraft:tnt";
function read(t,cell,id){
  const raw=t.blockStateEdits?.get(cell.join())??t.noise?.nativeState?.(...cell);
  if(raw?.id!==id)return null;
  const p=Object.fromEntries(raw.properties.split(",").map(k=>k.split("=")));
  const face=p.face??"floor",facing=p.facing??"north";
  const delta=offsets[face==="wall"?facing:face];
  if(!delta)return null;
  return {id,face,facing,value:p.powered==="true"?15:Number(p.power??0),support:cell.map((v,i)=>v-delta[i]),delay:raw.delay??0};
}
function encode(t,d){
  const def=t.data.dimensionStates[d.id];
  const prefix=def.shapeKind==="plate"?"":"face="+d.face+",facing="+d.facing+",";
  return {id:d.id,properties:prefix+(def.weight?"power="+d.value:"powered="+!!d.value),delay:d.delay};
}
function supported(t,d){
  const [x,y,z]=d.support,id=t.block(x,y,z);
  if(d.id.endsWith("_pressure_plate")&&tallBarrier(id))return true;
  if(d.face==="ceiling"&&id.endsWith("_slab"))return t.halves.get(d.support.join())!=="top";
  return fullFace(t,x,y,z,id,d.face==="floor");
}
export function placeControl(t,id,cell,hit){
  const [x,y,z]=hit.before.map((v,i)=>v-hit.cell[i]);
  const face=id.endsWith("_pressure_plate")?"floor":y>0?"floor":y<0?"ceiling":"wall";
  const facing=face!=="wall"?gateFacing(t.yaw):x>0?"east":x<0?"west":z>0?"south":"north";
  const support=cell.map((v,i)=>v-offsets[face==="wall"?facing:face][i]);
  const d={id,face,facing,support,value:0,delay:0};
  return supported(t,d)?encode(t,d):null;
}
export function controlBoxes(t,id,cell){
  const d=read(t,cell,id);
  if(!d)return [];
  if(id.endsWith("_pressure_plate"))return [[1/16,0,1/16,15/16,d.value?1/32:1/16,15/16]];
  const lever=id==="minecraft:lever",size=lever?6:d.value?1:2;
  const axis=d.face!=="wall"?1:offsets[d.facing][0]?0:2;
  const widths=axis===1?(offsets[d.facing][0]?[lever?8:4,size,6]:[6,size,lever?8:4]):[6,lever?8:4,6];
  const lo=widths.map(w=>8-w/2),hi=widths.map(w=>8+w/2);
  lo[axis]=d.support[axis]<cell[axis]?0:16-size;hi[axis]=lo[axis]+size;
  return [[...lo,...hi].map(v=>v/16)];
}
function powered(t,pos){
  return sides.some(dir=>{
    const cell=add(pos,dir),id=t.block(...cell);
    if(id===redstone||id==="minecraft:jukebox"&&t.jukeboxes?.get(cell.join())?.playing||detectorSignal(t,cell,id))return true;
    if(isRedstoneTorch(id)){
      const raw=t.blockStateEdits?.get(cell.join())?.properties??"";
      if(raw.includes("lit=false"))return false;
      if(id==="minecraft:redstone_torch"&&cell[1]===pos[1]+1&&cell[0]===pos[0]&&cell[2]===pos[2])return false;
      if(id==="minecraft:redstone_wall_torch"){
        const f=raw.match(/facing=(\w+)/)?.[1],d=offsets[f];
        if(d&&cell[0]-d[0]===pos[0]&&cell[1]===pos[1]&&cell[2]-d[2]===pos[2])return false;
      }
      return true;
    }
    if(isObserver(id)){
      const raw=t.blockStateEdits?.get(cell.join())?.properties??"";
      const p=Object.fromEntries(raw.split(",").map(k=>k.split("=")));
      if(p.powered!=="true")return false;
      const front=offsets[p.facing];
      return front&&cell[0]-front[0]===pos[0]&&cell[1]-front[1]===pos[1]&&cell[2]-front[2]===pos[2];
    }
    if(isRedstoneWire(id)){
      const raw=t.blockStateEdits?.get(cell.join())?.properties??"";
      const m=raw.match(/power=(\d+)/);
      return m&&Number(m[1])>0;
    }
    if(isRepeater(id)||isComparator(id)){
      const raw=t.blockStateEdits?.get(cell.join())?.properties??"";
      const p=Object.fromEntries(raw.split(",").map(k=>k.split("=")));
      if(p.powered!=="true")return false;
      const out=offsets[p.facing];
      return out&&cell[0]-out[0]===pos[0]&&cell[1]-out[1]===pos[1]&&cell[2]-out[2]===pos[2];
    }
    if(control(id))return !!read(t,cell,id)?.value;
    if(!fullFace(t,...cell,id)||id.includes("glass"))return false;
    return sides.some(delta=>{
      const at=add(cell,delta),source=t.block(...at);
      if(!control(source))return false;
      const d=read(t,at,source);
      return d?.value&&d.support.join()===cell.join();
    });
  });
}
function refreshLinkedRails(t,start,id){
  const states=new Map(),source=new Map();
  const read=pos=>{
    const key=pos.join();
    if(states.has(key))return states.get(key);
    const raw=t.block(...pos)===id?(t.blockStateEdits.get(key)??t.noise?.nativeState?.(...pos)):null;
    const shape=raw?.properties?.match(/(?:^|,)shape=(\w+)/)?.[1];
    const state=shape?{pos,raw,shape,axis:/east|west/.test(shape)?"x":"z"}:null;
    states.set(key,state);return state;
  };
  const direct=state=>{
    const key=state.pos.join();
    if(!source.has(key))source.set(key,powered(t,state.pos));
    return source.get(key);
  };
  function walk(root,forward,visit){
    const queue=[[root,0]],seen=new Set([root.pos.join()]);
    for(let i=0;i<queue.length;i++){
      const [current,depth]=queue[i];
      if(depth&&visit(current))return true;
      if(depth===8)continue;
      const dx=current.axis==="x"?(forward?-1:1):0,dz=current.axis==="z"?(forward?1:-1):0;
      const high=current.shape==="ascending_"+(dx<0?"west":dx>0?"east":dz<0?"north":"south");
      const [x,y,z]=current.pos;
      const next=[[x+dx,y+Number(high),z+dz]];
      if(!high)next.push([x+dx,y-1,z+dz]);
      for(const pos of next){
        const key=pos.join();
        if(seen.has(key))continue;
        seen.add(key);
        const dst=read(pos);
        if(dst?.axis===current.axis)queue.push([dst,depth+1]);
      }
    }
    return false;
  }
  const first=read(start);
  if(!first)return;
  // Calculate from actual neighbor sources, not cached POWERED bits. This
  // removes power along the entire run when the last input is disconnected.
  const affected=new Set([first]);
  for(const f of [true,false])walk(first,f,state=>{affected.add(state);return false;});
  for(const state of affected){
    const on=direct(state)||walk(state,true,direct)||walk(state,false,direct);
    if(on===state.raw.properties.includes("powered=true"))continue;
    t.blockStateEdits.set(state.pos.join(),{...state.raw,id,
      properties:state.raw.properties.replace(/powered=(true|false)/,"powered="+on)});
    t.patchBlock(...state.pos);
  }
}
function lightLamp(t,pos,id){
  const key=pos.join(),bulb=id.endsWith("copper_bulb");
  const old=t.blockStateEdits.get(key)??t.noise?.nativeState?.(...pos);
  const on=powered(t,pos),wasLit=!!old?.properties.includes("lit=true");
  const rising=on&&!old?.properties.includes("powered=true");
  if(!bulb&&!on&&wasLit){
    if(!old.delay)t.blockStateEdits.set(key,{id,properties:"lit=true",delay:4});
    (t.controls??=new Set()).add(key);
    return;
  }
  const lit=bulb?wasLit!==rising:on;
  const properties="lit="+lit+(bulb?",powered="+on:"");
  if(bulb&&rising)t.localSound(lit?"block.copper_bulb.turn_on":"block.copper_bulb.turn_off",pos,1,1);
  t.controls?.delete(key);
  t.blockStateEdits.set(key,{id,properties});
  if(properties!==old?.properties){
    t.patchBlock(...pos);t.refreshLight(pos[0],pos[2],15);
  }
}
function refresh(t,pos){
  const id=t.block(...pos);
  if(!receiver(id))return;
  if(isLamp(id))return lightLamp(t,pos,id);
  if(isPiston(id)||isDispenser(id)||isCrafter(id)||id==="minecraft:note_block")return triggerFunctional(t,pos,powered(t,pos));
  if(id==="minecraft:hopper"){
    const key=pos.join(),raw=t.blockStateEdits.get(key)??t.noise?.nativeState?.(...pos);
    const enabled=!powered(t,pos),props=raw?.properties??"enabled=true,facing=down";
    if(enabled!==!props.includes("enabled=false")){
      const facing=props.match(/facing=(\w+)/)?.[1]??"down";
      t.blockStateEdits.set(key,{id,properties:`enabled=${enabled},facing=${facing}`});
      t.patchBlock(...pos);
    }
    return;
  }
  if(linkedRail(id))return refreshLinkedRails(t,pos,id);
  if(id==="minecraft:tnt"){
    if(powered(t,pos))t.explodeAt?.(...pos,4);
    return;
  }
  if(isRedstoneTorch(id)){
    const key=pos.join(),raw=t.blockStateEdits.get(key);
    if(!raw)return;
    const f=raw.properties.match(/facing=(\w+)/)?.[1];
    const sup=id==="minecraft:redstone_torch"?[pos[0],pos[1]-1,pos[2]]:add(pos,offsets[f]?.map(v=>-v)??[0,0,1]);
    const should=!powered(t,sup),was=!raw.properties.includes("lit=false");
    if(should!==was){
      raw.properties=f?`facing=${f},lit=${should}`:`lit=${should}`;
      t.patchBlock(...pos);t.refreshLight(pos[0],pos[2],7);
      notify(t,pos);
      for(const dir of sides){const at=add(pos,dir);if(isRedstoneWire(t.block(...at)))updateWireNetwork(t,at);}
    }
    return;
  }
  if(isComparator(id)){
    const key=pos.join(),raw=t.blockStateEdits.get(key);
    if(!raw)return;
    const p=Object.fromEntries(raw.properties.split(",").map(k=>k.split("=")));
    const f=p.facing??"north",mode=p.mode??"compare",back=offsets[f];
    if(!back)return;
    const inPos=add(pos,back),inKey=inPos.join(),inId=t.block(...inPos);
    const box=t.chests?.get(inKey)??t.furnaces?.get(inKey);
    let rear=0;
    if(inId==="minecraft:crafter"&&box?.slots)rear=box.slots.filter((s,i)=>s||box.disabledSlots?.[i]).length;
    else if(box?.slots?.length){
      let sum=0;
      for(const s of box.slots)if(s)sum+=s.n/(t.data.stats?.[s.id]?.[0]??64);
      rear=sum>0?Math.floor((sum/box.slots.length)*14)+1:0;
    }else if(inId==="minecraft:end_portal_frame")rear=(t.blockStateEdits.get(inKey)??t.noise?.nativeState(...inPos))?.properties?.includes("eye=true")?15:0;
    else if(inId==="minecraft:jukebox")rear=t.data.songs[t.jukeboxes?.get(inKey)?.item?.id]?.comparator_output??0;
    else if(inId===DETECTOR)rear=detectorAnalog(t,inPos);
    else if(inId===redstone||detectorSignal(t,inPos,inId))rear=15;
    else if(control(inId))rear=read(t,inPos,inId)?.value??0;
    else if(isRedstoneWire(inId))rear=Number((t.blockStateEdits.get(inKey)?.properties??"").match(/power=(\d+)/)?.[1]??0);
    else if(t.data.conductorBlocks?.includes(inId)){
      const far=add(inPos,back);
      rear=t.block(...far)===DETECTOR?detectorAnalog(t,far):(frameAnalog(t,far,back)??0);
    }
    const sideDirs=f==="north"||f==="south"?[[1,0,0],[-1,0,0]]:[[0,0,1],[0,0,-1]];
    let side=0;
    for(const sd of sideDirs){
      const sp=add(pos,sd),sid=t.block(...sp);
      if(sid===redstone||sid===DETECTOR&&detectorOn(t,sp))side=15;
      else if(isRedstoneWire(sid))side=Math.max(side,Number((t.blockStateEdits.get(sp.join())?.properties??"").match(/power=(\d+)/)?.[1]??0));
      else if(control(sid))side=Math.max(side,read(t,sp,sid)?.value??0);
    }
    const outVal=mode==="subtract"?Math.max(0,rear-side):(rear>=side?rear:0);
    const should=outVal>0,was=p.powered==="true",changed=(raw.power??0)!==outVal;
    raw.power=outVal;
    if(should!==was){
      raw.properties=`facing=${f},mode=${mode},powered=${should}`;
      t.patchBlock(...pos);
    }
    if(changed||should!==was){
      notify(t,pos);
      for(const dir of sides){const at=add(pos,dir);if(isRedstoneWire(t.block(...at)))updateWireNetwork(t,at);}
    }
    return;
  }
  const [x,y,z]=pos;
  const gate=id.endsWith("_fence_gate"),trap=id.endsWith("_trapdoor");
  const old=gate?gateAt(t,...pos,id):trap?trapdoorAt(t,...pos,id):doorAt(t,...pos,id);
  if(!old)return;
  const cells=gate||trap?[pos]:[pos,[x,y+(old.half==="upper"?-1:1),z]];
  if(cells.some(at=>t.block(...at)!==id))return;
  const on=cells.some(at=>powered(t,at));
  if(on===old.powered)return;
  const state=trap?trapdoorSignal(old,on):{...old,powered:on,open:on};
  if(gate)writeGateState(t.blockStateEdits,...pos,state);
  else if(trap)writeTrapdoorState(t.blockStateEdits,...pos,state);
  else for(const at of cells){
    const half=at[1]===Math.min(y,cells[1][1])?"lower":"upper";
    t.blockStateEdits.set(at.join(),serializeDoor({...state,half}));
  }
  if(old.open!==on){
    const sound=gate?gateSounds(id)+(on?".open":".close"):trap?trapdoorSound(t.data,state):t.data.dimensionStates[id][on?"openSound":"closeSound"];
    if(sound)t.localSound(sound,pos,1,.9+Math.random()*.1);
  }
  t.patchBlock(...pos);t.refreshLight(x,z,1);
}
let notifyDepth=0;
export function notify(t,pos){
  if(notifyDepth>=16)return;
  notifyDepth++;
  try{
    for(const delta of sides){
      const adjacent=add(pos,delta);
      refresh(t,adjacent);
      if(isRedstoneWire(t.block(...adjacent)))updateWireNetwork(t,adjacent);
      for(const dir of sides)refresh(t,add(adjacent,dir));
    }
  }finally{notifyDepth--;}
}
function setPower(t,pos,d,value,delay){
  d.value=value;d.delay=delay;
  t.blockStateEdits.set(pos.join(),encode(t,d));
  const def=t.data.dimensionStates[d.id];
  const type=def.shapeKind==="plate"?def.weight?"metal_pressure_plate":def.wood?"wooden_pressure_plate":"stone_pressure_plate":
    def.duration===30?"wooden_button":"stone_button";
  t.localSound(d.id==="minecraft:lever"?"block.lever.click":"block."+type+".click_"+(value?"on":"off"),pos,.3,value?.6:.5);
  t.patchBlock(...pos);t.refreshLight(pos[0],pos[2],1);notify(t,pos);
}
export function switchControl(t,hit){
  if(!hit||!control(hit.id)||hit.id.endsWith("_pressure_plate"))return false;
  if(!gateAllowsUse(t.keys.has("ShiftLeft")||t.keys.has("ShiftRight"),t.hotbar[t.slot],t.equipment[4]?.id))return false;
  const d=read(t,hit.cell,hit.id);
  if(!d)return false;
  if(d.value&&hit.id!=="minecraft:lever")return true;
  setPower(t,hit.cell,d,d.value?0:15,t.data.dimensionStates[d.id].duration??0);
  t.swingStart=t.time;
  return true;
}
export function useRepeater(t,hit){
  const raw=t.blockStateEdits?.get(hit.cell.join());
  if(!raw||raw.id!=="minecraft:repeater")return false;
  const p=Object.fromEntries(raw.properties.split(",").map(k=>k.split("=")));
  const next=(Number(p.delay??1)%4)+1;
  raw.properties=`delay=${next},facing=${p.facing??"north"},locked=${p.locked??"false"},powered=${p.powered??"false"}`;
  t.patchBlock(...hit.cell);
  t.swingStart=t.time;
  return true;
}
function updateWireNetwork(t,start){
  const seen=new Set(),queue=[start],wires=[];
  while(queue.length){
    const pos=queue.shift(),k=pos.join();
    if(seen.has(k)||t.block(...pos)!=="minecraft:redstone_wire")continue;
    seen.add(k);wires.push(pos);
    for(const [dx,dy,dz] of [[1,0,0],[-1,0,0],[0,0,1],[0,0,-1]]){
      for(const oy of [0,1,-1]){
        const n=[pos[0]+dx,pos[1]+oy,pos[2]+dz];
        if(!seen.has(n.join())&&t.block(...n)==="minecraft:redstone_wire")queue.push(n);
      }
    }
  }
  if(!wires.length)return;
  const powerMap=new Map(),pq=[];
  for(const pos of wires){
    let p=0;
    for(const dir of sides){
      const cell=add(pos,dir),id=t.block(...cell);
      if(id===redstone||id==="minecraft:jukebox"&&t.jukeboxes?.get(cell.join())?.playing||detectorSignal(t,cell,id)){p=15;break;}
      if(isRedstoneTorch(id)&&!(t.blockStateEdits?.get(cell.join())?.properties??"").includes("lit=false")){p=15;break;}
      if(isObserver(id)){
        const rp=Object.fromEntries((t.blockStateEdits?.get(cell.join())?.properties??"").split(",").map(k=>k.split("=")));
        const front=offsets[rp.facing];
        if(rp.powered==="true"&&front&&cell[0]-front[0]===pos[0]&&cell[1]-front[1]===pos[1]&&cell[2]-front[2]===pos[2])p=15;
      }
      if(control(id))p=Math.max(p,read(t,cell,id)?.value??0);
      if(isRepeater(id)||isComparator(id)){
        const rp=Object.fromEntries((t.blockStateEdits?.get(cell.join())?.properties??"").split(",").map(k=>k.split("=")));
        const out=offsets[rp.facing];
        if(rp.powered==="true"&&out&&cell[0]-out[0]===pos[0]&&cell[1]-out[1]===pos[1]&&cell[2]-out[2]===pos[2])
          p=Math.max(p,isComparator(id)?(t.blockStateEdits?.get(cell.join())?.power??15):15);
      }
    }
    powerMap.set(pos.join(),p);
    if(p>0)pq.push([pos,p]);
  }
  while(pq.length){
    const [pos,p]=pq.shift();
    if(p<=1)continue;
    for(const [dx,dy,dz] of [[1,0,0],[-1,0,0],[0,0,1],[0,0,-1]]){
      for(const oy of [0,1,-1]){
        const n=[pos[0]+dx,pos[1]+oy,pos[2]+dz],nk=n.join();
        if(seen.has(nk)&&(powerMap.get(nk)??0)<p-1){
          powerMap.set(nk,p-1);pq.push([n,p-1]);
        }
      }
    }
  }
  for(const pos of wires){
    const k=pos.join(),p=powerMap.get(k)??0;
    const conn=dir=>{
      const [dx,dz]=dir==="north"?[0,-1]:dir==="south"?[0,1]:dir==="east"?[1,0]:[-1,0];
      const n=[pos[0]+dx,pos[1],pos[2]+dz],nid=t.block(...n);
      if(nid==="minecraft:redstone_wire"||control(nid)||nid===DETECTOR||nid===redstone||isRepeater(nid)||isComparator(nid)||isRedstoneTorch(nid)||isObserver(nid))return "side";
      if(t.block(pos[0]+dx,pos[1]+1,pos[2]+dz)==="minecraft:redstone_wire")return "up";
      if(t.block(pos[0]+dx,pos[1]-1,pos[2]+dz)==="minecraft:redstone_wire")return "side";
      return "none";
    };
    const props=`east=${conn("east")},north=${conn("north")},power=${p},south=${conn("south")},west=${conn("west")}`;
    const raw=t.blockStateEdits.get(k);
    if(raw?.properties!==props){
      t.blockStateEdits.set(k,{id:"minecraft:redstone_wire",properties:props});
      t.patchBlock(...pos);
    }
    for(const dir of sides){
      const at=add(pos,dir),aid=t.block(...at);
      if(receiver(aid))refresh(t,at);
      if(isRepeater(aid)){
        (t.controls??=new Set()).add(at.join());
        const r=t.blockStateEdits.get(at.join());
        if(r&&!r.delay){
          const rp=Object.fromEntries(r.properties.split(",").map(x=>x.split("=")));
          r.delay=Number(rp.delay??1)*2;
        }
      }
    }
  }
}
export function updateControls(t,pos,old,id){
  if(control(old)||isLamp(old)||isRepeater(old)||isComparator(old)||isObserver(old))t.controls?.delete(pos.join());
  if(control(id)||isRepeater(id))(t.controls??=new Set()).add(pos.join());
  if(old===DETECTOR&&id!==DETECTOR){t.activeDetectorRails?.delete(pos.join());notifyDetector(t,pos);}
  if(id===DETECTOR&&old!==DETECTOR)checkDetector(t,pos,(t.vehicles??[]).some(v=>detectorContains(pos,v)));
  if(receiver(id))refresh(t,pos);
  if(isRedstoneWire(id)||isRedstoneWire(old))updateWireNetwork(t,pos);
  for(const dir of sides){
    const at=add(pos,dir);
    if(isRedstoneWire(t.block(...at)))updateWireNetwork(t,at);
    if(isComparator(t.block(...at))||isRedstoneTorch(t.block(...at))||t.block(...at)==="minecraft:tnt")refresh(t,at);
    if(isObserver(t.block(...at))){
      const r=t.blockStateEdits.get(at.join());
      const f=r?.properties?.match(/facing=(\w+)/)?.[1];
      const front=offsets[f];
      if(front&&at[0]+front[0]===pos[0]&&at[1]+front[1]===pos[1]&&at[2]+front[2]===pos[2]){
        r.properties=`facing=${f},powered=true`;r.delay=2;
        (t.controls??=new Set()).add(at.join());
        t.patchBlock(...at);notify(t,at);
        for(const d2 of sides){const w=add(at,d2);if(isRedstoneWire(t.block(...w)))updateWireNetwork(t,w);}
      }
    }
    if(isRepeater(t.block(...at))){
      (t.controls??=new Set()).add(at.join());
      const r=t.blockStateEdits.get(at.join());
      if(r&&!r.delay){
        const rp=Object.fromEntries(r.properties.split(",").map(x=>x.split("=")));
        r.delay=Number(rp.delay??1)*2;
      }
    }
  }
  if(control(old)||control(id)||old===redstone||id===redstone||railStateChange(old)||railStateChange(id)||isRepeater(old)||isRepeater(id)||isComparator(old)||isComparator(id)||isRedstoneTorch(old)||isRedstoneTorch(id))notify(t,pos);
  if(!t.controls?.size)return;
  for(const delta of sides){
    const at=add(pos,delta);
    if(!t.controls.has(at.join()))continue;
    const neighbor=t.block(...at);
    if(!control(neighbor))continue;
    const d=read(t,at,neighbor);
    if(d&&d.support.join()===pos.join()&&!supported(t,d)){
      t.setBlock(...at,"minecraft:air",true);
      t.looseItem(at,d.id);
    }
  }
}
export function tickControls(t){
  for(const key of t.controls??[]){
    const pos=key.split(",").map(Number),[x,y,z]=pos;
    if(!t.chunks.has((x>>4)+","+(z>>4)))continue;
    const raw=t.blockStateEdits.get(key);
    if(!raw||raw.id==="minecraft:lever")continue;
    if(raw.delay>0&&--raw.delay>0)continue;
    if(isLamp(raw.id)){
      t.controls.delete(key);
      if(!powered(t,pos)){
        raw.properties="lit=false";
        t.patchBlock(...pos);t.refreshLight(x,z,15);
      }
      continue;
    }
    if(isObserver(raw.id)){
      t.controls.delete(key);
      const f=raw.properties.match(/facing=(\w+)/)?.[1]??"north";
      raw.properties=`facing=${f},powered=false`;
      t.patchBlock(...pos);notify(t,pos);
      for(const d2 of sides){const w=add(pos,d2);if(isRedstoneWire(t.block(...w)))updateWireNetwork(t,w);}
      continue;
    }
    if(isRepeater(raw.id)){
      const rp=Object.fromEntries(raw.properties.split(",").map(k=>k.split("=")));
      const back=offsets[rp.facing??"north"];
      const inPos=[x+back[0],y+back[1],z+back[2]];
      const inId=t.block(...inPos);
      const should=inId===redstone||detectorSignal(t,inPos,inId)||(control(inId)&&!!read(t,inPos,inId)?.value)||(isRedstoneWire(inId)&&Number((t.blockStateEdits.get(inPos.join())?.properties??"").match(/power=(\d+)/)?.[1]??0)>0);
      const isOn=rp.powered==="true";
      if(should!==isOn){
        raw.properties=`delay=${rp.delay??1},facing=${rp.facing??"north"},locked=${rp.locked??"false"},powered=${should}`;
        t.patchBlock(...pos);
        notify(t,pos);
        for(const dir of sides){const at=add(pos,dir);if(isRedstoneWire(t.block(...at)))updateWireNetwork(t,at);}
      }
      continue;
    }
    if(!control(raw.id))continue;
    const d=read(t,pos,raw.id);
    if(!d)continue;
    const def=t.data.dimensionStates[d.id];
    if(def.shapeKind==="button"){
      if(d.value)setPower(t,pos,d,0,0);
      continue;
    }
    const inside=(X,Y,Z,w,h)=>X+w/2>x+.0625&&X-w/2<x+.9375&&Z+w/2>z+.0625&&Z-w/2<z+.9375&&Y+h>y&&Y<y+.25;
    let n=Number(inside(t.x,t.y,t.z,.6,t.bodyHeight));
    for(const m of t.animals.active)if(m.health!==0&&inside(m.x,m.y,m.z,m.w,m.h))n++;
    for(const e of t.placedEntities??[])if(e.id==="minecraft:armor_stand"&&inside(e.x,e.y,e.z,.5,1.975))n++;
    if(def.wood||def.weight)for(const item of t.drops)if(inside(item.x,item.y,item.z,.25,.25))n++;
    const value=def.weight?Math.ceil(15*Math.min(n,def.weight)/def.weight):n?15:0;
    const delay=value?(def.weight?10:20):0;
    if(value!==d.value)setPower(t,pos,d,value,delay);
    else raw.delay=delay;
  }
}
