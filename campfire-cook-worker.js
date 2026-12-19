// Java 26.4 CampfireBlock and CampfireBlockEntity. Renderer-independent
// cooking state shared by both ordinary and soul campfires.
import {isCampfire} from "./shaped-blocks.js";
const SLOTS=4;
const keyOf=pos=>pos.join(",");
const coordinate=/^-?\d+,-?\d+,-?\d+$/;
const resource=/^[a-z0-9_.-]+:[a-z0-9_./-]+$/;
const damage=n=>Number.isSafeInteger(n)&&n>=0?n:0;
const cloneComponents=c=>c&&typeof c==="object"&&!Array.isArray(c)?structuredClone(c):null;
function readSlot(row){
  const stack=row?.stack,total=row?.total;
  if(!stack||typeof stack.id!=="string"||!resource.test(stack.id)||stack.n!==1||!Number.isSafeInteger(total)||total<=0)return null;
  const progress=Number.isSafeInteger(row.progress)?Math.max(0,Math.min(total-1,row.progress)):0;
  return {stack:{id:stack.id,n:1,damage:damage(stack.damage),components:cloneComponents(stack.components)},total,progress};
}
export function restoreCampfireCooking(saved){
  const result=new Map();
  if(!Array.isArray(saved))return result;
  for(const entry of saved){
    if(!Array.isArray(entry)||typeof entry[0]!=="string"||!coordinate.test(entry[0])||!Array.isArray(entry[1])||
      !entry[0].split(",").map(Number).every(Number.isSafeInteger))continue;
    const slots=Array.from({length:SLOTS},(_,i)=>readSlot(entry[1][i]));
    if(slots.some(Boolean))result.set(entry[0],slots);
  }
  return result;
}
const isShifting=t=>t.keys?.has("ShiftLeft")||t.keys?.has("ShiftRight");
export function useCampfireFood(t,hit,left,id){
  const recipe=t.data.campfireCooking?.[id];
  if(!isCampfire(hit?.id)||!recipe||isShifting(t))return false;
  const key=keyOf(hit.cell),off=t.equipment[4],n=left?off?.n:t.counts[t.slot];
  if(!(n>0))return true;
  let slots=t.campfireCooking.get(key);
  if(!slots)t.campfireCooking.set(key,slots=Array(SLOTS).fill(null));
  const index=slots.indexOf(null);
  if(index<0)return true; // recognized campfire food consumes the interaction, not the stack
  slots[index]={stack:{id,n:1,damage:damage(left?off.damage:t.damage[t.slot]),
    components:cloneComponents(left?off.components:t.components[t.slot])},total:recipe[1],progress:0};
  if(!t.creative){
    if(left){if(--off.n===0)t.equipment[4]=null;}
    else if(--t.counts[t.slot]===0){t.hotbar[t.slot]=null;t.damage[t.slot]=0;t.components[t.slot]=null;}
  }
  t.swingStart=t.time;
  return true;
}
function drop(t,[x,y,z],stack){
  t.drops.push({...stack,x:x+.5,y:y+.5,z:z+.5,age:0,dx:0,dz:0,dy:.2,bob:0});
}
export function spillCampfireFood(t,x,y,z){
  const pos=[x,y,z],key=keyOf(pos),slots=t.campfireCooking?.get(key);
  if(!slots)return;
  t.campfireCooking.delete(key);
  for(const slot of slots)if(slot)drop(t,pos,slot.stack);
}
function lit(t,key,x,y,z){
  const state=t.blockStateEdits?.get(key)??t.noise?.nativeState(x,y,z);
  const props=state?.properties??"";
  return !/(?:^|,)lit=false(?:,|$)/.test(props)&&
    !/(?:^|,)waterlogged=true(?:,|$)/.test(props)&&!t.waterlogged?.has(key);
}
export function tickCampfireCooking(t){
  for(const [key,slots] of t.campfireCooking){
    const pos=key.split(",").map(Number),[x,y,z]=pos;
    if(t.noise&&!t.noise.hasBlockColumn(x,z))continue;
    if(!isCampfire(t.block(x,y,z))){t.campfireCooking.delete(key);continue;}
    const hot=lit(t,key,x,y,z);
    for(let i=0;i<slots.length;i++){
      const row=slots[i];
      if(!row)continue;
      if(!hot){row.progress=Math.max(0,row.progress-2);continue;}
      if(++row.progress<row.total)continue;
      const r=t.data.campfireCooking?.[row.stack.id];
      slots[i]=null;
      drop(t,pos,r?{id:r[0],n:r[2]}:row.stack);
    }
    if(!slots.some(Boolean))t.campfireCooking.delete(key);
  }
}
