// Sided inventories shared by DropperBlock, HopperBlockEntity and MinecartHopper.
import {stackPayloadEquals} from "./item-results.js";
import {canLoadDisc,loadDisc,readDisc,removeDisc} from "./jukebox.js";
import {fullFace} from "./shaped-blocks.js";

export const offsets={north:[0,0,-1],south:[0,0,1],east:[1,0,0],west:[-1,0,0],up:[0,1,0],down:[0,-1,0]};
export const opposite={north:"south",south:"north",east:"west",west:"east",up:"down",down:"up"};
const shifted=(a,b)=>a.map((v,i)=>v+b[i]);
const furnaceIds=new Set(["minecraft:furnace","minecraft:blast_furnace","minecraft:smoker"]);
const bottles=new Set(["minecraft:potion","minecraft:splash_potion","minecraft:lingering_potion","minecraft:glass_bottle"]);
export const stackLimit=(t,s)=>s.components?.max_stack_size??s.components?.["minecraft:max_stack_size"]??(t.data.stats[s.id]?.[0]??64);
const fuel=(t,s)=>!!t.data.fuel[s.id]||
  (s.components?.cooking_fuel??s.components?.["minecraft:cooking_fuel"])!=null;
const copy=(s,n)=>({id:s.id,n,damage:s.damage,components:structuredClone(s.components)});
const slotOrder=n=>Array.from({length:n},(_,i)=>i);
const describe=(box,kind=box?.container,cell=null)=>({box,kind,cell});

function at(t,cell,exclusion){
  const key=cell.join(),id=t.block(...cell);
  if(id==="minecraft:jukebox")return [describe(null,id,cell)];
  if(furnaceIds.has(id)){
    const box=t.furnaces?.get(key);
    return box?[describe(box,"furnace",cell)]:[];
  }
  const box=t.chests?.get(key);
  const type=box&&(box.shulker??box.container??(box.barrel?"minecraft:barrel":"minecraft:chest"));
  if(box?.slots&&id===type){
    const part=describe(box,type,cell),other=t.chests.get(box.partner);
    if(other?.partner===key){
      const otherPart=describe(other,type,box.partner.split(",").map(Number));
      return box.half<0?[part,otherPart]:[otherPart,part];
    }
    return [part];
  }
  // Loot in a generated chest may not be loaded yet. Never overwrite it.
  if(id==="minecraft:chest"||id==="minecraft:trapped_chest"||
     id==="minecraft:copper_chest"||id.endsWith("_copper_chest"))return [];
  const matches=(t.vehicles??[]).filter(v=>{
    if(!v.slots||v===exclusion)return false;
    const inset=v.type==="boat"?.69:.49;
    return v.x+inset>cell[0]&&v.x-inset<cell[0]+1&&v.z+inset>cell[2]&&v.z-inset<cell[2]+1&&
      v.y+.7>cell[1]&&v.y<cell[1]+1;
  });
  return matches.length?[describe(matches.length===1?matches[0]:matches[Math.floor(Math.random()*matches.length)])]:null;
}
function slotsFor(part,face){
  if(part.kind==="furnace")return face==="up"?[0]:face==="down"?[2,1]:[1];
  if(part.kind==="minecraft:brewing_stand")return face==="up"?[3]:face==="down"?[0,1,2,3]:[0,1,2,4];
  return slotOrder(part.box.slots.length);
}
function allowInsert(t,part,i,stack,current){
  const id=stack.id;
  if(part.kind==="minecraft:crafter"){
    const {slots,disabledSlots}=part.box;
    if(disabledSlots?.[i])return false;
    if(!current)return true;
    return !slots.some((s,j)=>j>i&&!disabledSlots?.[j]&&(!s||s.n<current.n&&stackPayloadEquals(s,current)));
  }
  if(part.kind==="furnace")return i!==2&&(i!==1||fuel(t,stack)||id==="minecraft:bucket"&&current?.id!==id);
  if(part.kind==="minecraft:brewing_stand"){
    if(i<3)return !current&&bottles.has(id);
    if(i===3)return Object.keys(t.data.brewing).some(k=>k.endsWith("|"+id));
    return id==="minecraft:blaze_powder"||!!(stack.components?.brewing_fuel??stack.components?.["minecraft:brewing_fuel"]);
  }
  return !part.box.shulker||id!=="minecraft:shulker_box"&&!id.endsWith("_shulker_box");
}
function allowExtract(t,part,i,stack,face){
  if(part.kind==="furnace"&&face==="down"&&i===1)
    return t.data.furnaceFuelBottom?.includes(stack.id)??["minecraft:bucket","minecraft:water_bucket"].includes(stack.id);
  if(part.kind==="minecraft:brewing_stand"&&i===3)return stack.id==="minecraft:glass_bottle";
  return true;
}
function changed(t,part){if(part.cell)t.notifyDispense?.(part.cell);}
function insert(t,parts,stack,count,face,source){
  let remaining=count;
  const limit=stackLimit(t,stack);
  for(const part of parts){
    const box=part.box;
    if(part.kind==="minecraft:jukebox"){
      if(canLoadDisc(t,part.cell,stack)){loadDisc(t,part.cell,copy(stack,1));remaining--;}
    }else if(box!==source){
      const slots=box.slots;
      const wasEmpty=slots.every(v=>!v);
      const before=remaining;
      for(const i of slotsFor(part,face)){
        const current=slots[i];
        if(!allowInsert(t,part,i,stack,current)||current&&!stackPayloadEquals(current,stack))continue;
        const size=Math.max(0,Math.min(remaining,limit-(current?.n??0)));
        if(size===0)continue;
        if(current)current.n+=size;
        else slots[i]=copy(stack,size);
        remaining-=size;
        if(!remaining)break;
      }
      if(remaining<before){
        if(wasEmpty&&part.kind==="minecraft:hopper"&&(box.cooldown??0)<=8){
          const alreadyTicked=source?.container==="minecraft:hopper"&&(box.tickedAt??-1)>=(source.tickedAt??0);
          box.cooldown=alreadyTicked?7:8;
        }
        changed(t,part);
      }
    }
    if(!remaining)break;
  }
  return count-remaining;
}
// null means there is no inventory there, so a dropper can eject as an item entity.
export function insertAt(t,stack,cell,face){
  const target=at(t,cell);
  return target?insert(t,target,stack,1,face,null)>0:null;
}
function pull(t,parts,target){
  const {box}=target;
  for(const part of parts){
    if(part.kind==="minecraft:jukebox"){
      const record=readDisc(t,part.cell);
      if(record&&box.slots.some(v=>!v)&&insert(t,[target],record,1,null,null)>0){
        removeDisc(t,part.cell);
        return true;
      }
    }else if(part.box!==box){
      const slots=part.box.slots;
      for(const i of slotsFor(part,"down")){
        const s=slots[i];
        if(!(s?.n>0)||!allowExtract(t,part,i,s,"down"))continue;
        if(insert(t,[target],s,1,null,part.box)>0){
          if(--s.n<=0)slots[i]=null;
          changed(t,part);
          return true;
        }
      }
    }
  }
  return false;
}
function takeDrop(t,target,overlaps){
  for(let i=0;i<t.drops.length;i++){
    const d=t.drops[i];
    if(!d.id||!overlaps(d))continue;
    const size=d.n??1;
    const moved=insert(t,[target],d,size,null,null);
    if(moved>0){
      if(moved===size)t.drops.splice(i,1);
      else d.n=size-moved;
      return true;
    }
  }
  return false;
}
export function tickHopper(t,box,cell){
  box.tickedAt=t.time;
  if(box.cooldown>0)box.cooldown--;
  const props=t.blockStateEdits.get(cell.join())?.properties??"";
  if(box.cooldown>0||props.includes("enabled=false"))return;
  const facing=props.match(/facing=(\w+)/)?.[1]??"down";
  const target=at(t,shifted(cell,offsets[facing]??offsets.down));
  let pushed=false;
  if(target)for(let i=0;i<box.slots.length;i++){
    const s=box.slots[i];
    if(s?.n>0&&insert(t,target,s,1,opposite[facing]??"up",box)>0){
      if(--s.n<=0)box.slots[i]=null;
      pushed=true;break;
    }
  }
  const station=describe(box,box.container,cell);
  const above=shifted(cell,offsets.up),inlet=at(t,above),lid=t.block(...above);
  // Java sends before pulling, so a new input cannot leave this hopper on the same tick.
  const pulled=inlet?pull(t,inlet,station):
    (!fullFace(t,...above,lid)||t.data.hopperPullThrough?.includes(lid))&&
      takeDrop(t,station,d=>Math.abs(d.x-cell[0]-.5)<.625&&Math.abs(d.z-cell[2]-.5)<.625&&
        d.y+.25>cell[1]+11/16&&d.y<cell[1]+2);
  if(pushed||pulled){box.cooldown=8;changed(t,station);}
}
export function tickHopperCart(t,v){
  const station=describe(v);
  const inlet=at(t,[Math.floor(v.x),Math.floor(v.y+1.5),Math.floor(v.z)],v);
  if(inlet&&pull(t,inlet,station))return;
  if(!inlet&&takeDrop(t,station,d=>Math.abs(d.x-v.x)<.625&&Math.abs(d.z-v.z)<.625&&
    d.y+.25>v.y+.6875&&d.y<v.y+2))return;
  takeDrop(t,station,d=>Math.abs(d.x-v.x)<.87&&Math.abs(d.z-v.z)<.87&&d.y+.25>v.y&&d.y<v.y+.7);
}
