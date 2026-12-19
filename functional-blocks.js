import {useDisc} from "./jukebox.js";
import {dispenseProjectile} from "./enchant-combat.js";
import {waterBottleToMud} from "./item-results.js";
import {insertAt} from "./container-transfer.js";
import {dispenseArmorStand} from "./placed-entities.js";
import {dispenseVehicle} from "./vehicles.js";
const FUNCTIONAL=new Set([
  "minecraft:note_block","minecraft:jukebox","minecraft:ender_chest",
  "minecraft:enchanting_table","minecraft:brewing_stand","minecraft:hopper",
  "minecraft:dispenser","minecraft:dropper","minecraft:piston","minecraft:sticky_piston",
  "minecraft:crafter"
]);
const IMMOVABLE=new Set([
  "minecraft:bedrock","minecraft:obsidian","minecraft:crying_obsidian","minecraft:respawn_anchor",
  "minecraft:ender_chest","minecraft:enchanting_table","minecraft:beacon","minecraft:spawner",
  "minecraft:trial_spawner","minecraft:vault","minecraft:command_block","minecraft:chain_command_block",
  "minecraft:repeating_command_block","minecraft:structure_block","minecraft:jigsaw","minecraft:reinforced_deepslate",
  "minecraft:barrier","minecraft:light","minecraft:end_portal_frame","minecraft:end_portal","minecraft:end_gateway",
  "minecraft:piston_head","minecraft:moving_piston"
]);
const isStickyCube=id=>id==="minecraft:slime_block"||id==="minecraft:honey_block";
const isDestroyable=id=>id==="minecraft:redstone_wire"||id==="minecraft:repeater"||id==="minecraft:comparator"||id.endsWith("_torch")||id.endsWith("_carpet")||id.endsWith("_banner")||id.endsWith("_sign")||id.endsWith("_coral")||id.endsWith("_coral_fan")||id==="minecraft:snow"||id==="minecraft:short_grass"||id==="minecraft:tall_grass"||id==="minecraft:fern"||id==="minecraft:dandelion"||id==="minecraft:poppy";
export const isFunctional=id=>FUNCTIONAL.has(id);
export const isPiston=id=>id==="minecraft:piston"||id==="minecraft:sticky_piston";
export const isDispenser=id=>id==="minecraft:dispenser"||id==="minecraft:dropper";
export const isCrafter=id=>id==="minecraft:crafter";

const FACING_OFFSETS={north:[0,0,-1],south:[0,0,1],east:[1,0,0],west:[-1,0,0],up:[0,1,0],down:[0,-1,0]};
const OPPOSITE={north:"south",south:"north",east:"west",west:"east",up:"down",down:"up"};

export function funcProp(props,key){
  return String(props??"").split(",").find(p=>p.startsWith(key+"="))?.slice(key.length+1)??"";
}

export function functionalLight(id){
  if(id==="minecraft:ender_chest"||id==="minecraft:enchanting_table")return 7;
  if(id==="minecraft:brewing_stand")return 1;
  return 0;
}

export function functionalBoxes(id){
  if(id==="minecraft:enchanting_table")return [[0,0,0,1,12/16,1]];
  if(id==="minecraft:ender_chest")return [[1/16,0,1/16,15/16,14/16,15/16]];
  if(id==="minecraft:brewing_stand")return [[1/16,0,1/16,15/16,14/16,15/16]];
  if(id==="minecraft:hopper")return [[0,10/16,0,1,1,1],[4/16,4/16,4/16,12/16,10/16,12/16]];
  return [[0,0,0,1,1,1]];
}

export function placeFunctional(t,id,hit){
  const hFacing=OPPOSITE[["south","west","north","east"][Math.floor(t.yaw/90+.5)&3]];
  const [dx,dy,dz]=hit.before.map((v,i)=>v-hit.cell[i]);
  const lookFacing=t.pitch>45?"up":t.pitch<-45?"down":hFacing;
  if(id==="minecraft:note_block")return {id,properties:"instrument=harp,note=0,powered=false"};
  if(id==="minecraft:jukebox")return {id,properties:"has_record=false,playlist_mode=false"};
  if(id==="minecraft:ender_chest")return {id,properties:"facing="+hFacing+",waterlogged=false"};
  if(id==="minecraft:enchanting_table")return {id,properties:""};
  if(id==="minecraft:brewing_stand")return {id,properties:"has_bottle_0=false,has_bottle_1=false,has_bottle_2=false"};
  if(id==="minecraft:hopper"){
    const f=dy!==0?"down":dx>0?"west":dx<0?"east":dz>0?"north":"south";
    return {id,properties:"enabled=true,facing="+f};
  }
  if(isDispenser(id))return {id,properties:"facing="+lookFacing+",triggered=false"};
  if(isCrafter(id))return {id,properties:`crafting=false,orientation=${lookFacing}_up,triggered=false`};
  if(isPiston(id))return {id,properties:"extended=false,facing="+lookFacing};
  return {id,properties:""};
}

export function useFunctional(t,hit){
  const id=hit?.id;
  if(!isFunctional(id))return false;
  const key=hit.cell.join(),raw=t.blockStateEdits?.get(key);
  if(id==="minecraft:note_block"){
    const note=(Number(funcProp(raw?.properties,"note")||0)+1)%25;
    const inst=funcProp(raw?.properties,"instrument")||"harp";
    const pow=funcProp(raw?.properties,"powered")||"false";
    t.blockStateEdits.set(key,{id,properties:`instrument=${inst},note=${note},powered=${pow}`});
    t.patchBlock(...hit.cell);
    t.swingStart=t.time;
    return true;
  }
  if(id==="minecraft:jukebox")return useDisc(t,hit.cell);
  return false;
}

export function matchCrafterRecipe(grid,recipes){
  const dim=3,cells=grid.flatMap((s,i)=>s?[i]:[]);
  if(!cells.length)return null;
  const xs=cells.map(i=>i%dim),ys=cells.map(i=>Math.floor(i/dim));
  const x=Math.min(...xs),y=Math.min(...ys),width=Math.max(...xs)-x+1,height=Math.max(...ys)-y+1;
  for(const [w,slots,id,n,components,kind] of recipes??[]){
    if(w){
      if(width!==w||slots.length!==w*height)continue;
      const match=mirror=>slots.every((choices,i)=>{
        const col=mirror?w-1-(i%w):i%w;
        const stack=grid[(y+Math.floor(i/w))*dim+x+col];
        return choices?choices.includes(stack?.id):!stack;
      });
      if(!match(false)&&!match(true))continue;
    }else{
      if(slots.length!==cells.length)continue;
      const match=(i,used)=>i===slots.length||cells.some(k=>!(used&(1<<k))&&slots[i].includes(grid[k].id)&&match(i+1,used|(1<<k)));
      if(!match(0,0))continue;
    }
    if(kind==="crafting_transmute"){
      const from=grid.find(s=>s&&slots[0].includes(s.id)&&s.id!==id);
      if(!from)continue;
      return {...from,id,n};
    }
    if(kind==="crafting_decorated_pot")return {id,n,components:{sides:grid.filter(Boolean).map(s=>s.id)}};
    if(kind==="crafting_imbue")return {id,n,components:grid[4]?.components};
    return {id,n,components};
  }
  return null;
}

function moveBlockWithState(t,from,to){
  const id=t.block(...from);
  const fKey=from.join(",");
  const st=t.blockStateEdits.get(fKey);
  t.setBlock(...to,id,true,undefined,undefined,st?{...st}:undefined);
  t.setBlock(...from,"minecraft:air",true);
}

function ejectOne(t,s,pos,direction,n=1){
  // DropItemDispenseBehavior splits one full stack, including its components.
  const [dx,dy,dz]=direction;
  const [x,y,z]=pos.map((v,i)=>v+.5+.7*direction[i]);
  const pow=.2+Math.random()*.1, jiggle=()=>.0172275*6*(Math.random()-Math.random());
  t.drops.push({...structuredClone(s),n,x,y:y-(dy?.125:.15625),z,age:0,bob:0,
    dx:dx*pow+jiggle(),dy:.2+jiggle(),dz:dz*pow+jiggle()});
}
function glassRemainder(t,box,idx,pos,direction){
  const glass={id:"minecraft:glass_bottle",n:1};
  if(--box.slots[idx].n<=0){box.slots[idx]=glass;return;}
  const existing=box.slots.find(s=>s?.id===glass.id&&s.n<64&&!s.damage&&!Object.keys(s.components??{}).length);
  if(existing){existing.n++;return;}
  const free=box.slots.findIndex(s=>!s);
  if(free>=0)box.slots[free]=glass;
  else ejectOne(t,glass,pos,direction);
}
function placeDispensedPowderSnow(t,front){
  const [x,y,z]=front;
  if(!(y>=t.source?.minY&&y<t.maxY)||
      (t.noise&&!t.noise.hasBlockColumn?.(x,z))||t.block(x,y,z)!=="minecraft:air")return false;
  t.setBlock(x,y,z,"minecraft:powder_snow",true);
  return t.block(x,y,z)==="minecraft:powder_snow";
}
function collectDispensedPowderSnow(t,front,pick){
  const [x,y,z]=front;
  const limit=pick.components?.max_stack_size??pick.components?.["minecraft:max_stack_size"]??(t.data?.stats?.[pick.id]?.[0]??16);
  if(!Number.isInteger(pick.n)||pick.n<1||!Number.isInteger(limit)||pick.n>limit||
      !(y>=t.source?.minY&&y<t.maxY)||
      (t.noise&&!t.noise.hasBlockColumn?.(x,z))||t.block(x,y,z)!=="minecraft:powder_snow")return false;
  t.setBlock(x,y,z,"minecraft:air",true);
  return t.block(x,y,z)==="minecraft:air";
}
function fireDispenser(t,pos,id,f){
  const key=pos.join();
  const direction=FACING_OFFSETS[f]??[0,0,-1];
  const [dx,dy,dz]=direction;
  const front=pos.map((v,i)=>v+direction[i]);
  const box=t.chests?.get(key);
  const nonEmpty=box?.slots?.map((s,i)=>[s,i]).filter(([s])=>s);
  if(nonEmpty?.length){
    const [pick,idx]=nonEmpty[Math.floor(Math.random()*nonEmpty.length)];
    const inserted=id==="minecraft:dropper"?insertAt(t,pick,front,OPPOSITE[f]):null;
    if(inserted!==null){
      // Java stops on a full destination; there is no fallback entity or launch sound.
      if(inserted&&--pick.n<=0)box.slots[idx]=null;
    }else if(id==="minecraft:dispenser"&&pick.id==="minecraft:armor_stand"){
      const yaw={south:0,west:90,north:180,east:270,up:270,down:270}[f]??180;
      if(dispenseArmorStand(t,pick,front,yaw)&&--pick.n<=0)box.slots[idx]=null;
      t.localSound?.("block.dispenser.dispense",pos,1,1);
    }else if(id==="minecraft:dispenser"&&dispenseVehicle(t,pick,pos,direction,f)){
      if(--pick.n<=0)box.slots[idx]=null;
      t.localSound?.("block.dispenser.dispense",pos,1,1);
    }else if(id==="minecraft:dispenser"&&dispenseProjectile(t,pick,pos,direction)){
      t.localSound?.("block.dispenser.launch",pos.map((v,i)=>v+.5+[dx,dy,dz][i]*.5),1,1.2);
      if(--pick.n<=0)box.slots[idx]=null;
    }else if(id==="minecraft:dispenser"&&(pick.id==="minecraft:water_bucket"||pick.id==="minecraft:lava_bucket")&&t.block(...front)==="minecraft:air"){
      t.setBlock(...front,pick.id==="minecraft:water_bucket"?"minecraft:water":"minecraft:lava",true);
      box.slots[idx]={id:"minecraft:bucket",n:1};
    }else if(id==="minecraft:dispenser"&&pick.id==="minecraft:powder_snow_bucket"&&pick.n===1&&placeDispensedPowderSnow(t,front)){
      box.slots[idx]={id:"minecraft:bucket",n:1};
    }else if(id==="minecraft:dispenser"&&pick.id==="minecraft:bucket"&&(t.block(...front)==="minecraft:water"||t.block(...front)==="minecraft:lava")){
      const filled=t.block(...front)==="minecraft:water"?"minecraft:water_bucket":"minecraft:lava_bucket";
      t.setBlock(...front,"minecraft:air",true);
      box.slots[idx]={id:filled,n:1};
    }else if(id==="minecraft:dispenser"&&pick.id==="minecraft:bucket"&&collectDispensedPowderSnow(t,front,pick)){
      const center=p=>p.map(v=>v+.5), cuePos=center(pos);
      t.localSound?.("block.dispenser.powder_snow_collect_fill",center(front),1,1);
      const filled={id:"minecraft:powder_snow_bucket",n:1};
      if(--pick.n===0)box.slots[idx]=filled;
      else{
        const free=box.slots.findIndex(s=>!s);
        if(free>=0)box.slots[free]=filled;
        else{
          ejectOne(t,filled,pos,direction);
          t.localSound?.("block.dispenser.powder_snow_collect_click",cuePos,1,1);
        }
      }
      t.localSound?.("block.dispenser.powder_snow_collect_click",cuePos,1,1);
    }else{
      if(id==="minecraft:dispenser"&&pick.id==="minecraft:potion"&&waterBottleToMud(t,front,pick.components,pos))
        glassRemainder(t,box,idx,pos,direction);
      else{
        ejectOne(t,pick,pos,direction);
        if(--pick.n<=0)box.slots[idx]=null;
      }
      t.localSound?.("block.dispenser.dispense",pos,1,1);
    }
  }else{
    t.localSound?.("block.dispenser.fail",pos,1,1);
  }
  t.notifyDispense?.(pos);
}
function fireCrafter(t,pos,raw){
  const key=pos.join(),box=t.chests?.get(key);
  const res=box&&matchCrafterRecipe(box.slots,t.data.recipes);
  if(!res){t.localSound?.("block.crafter.fail",pos,1,1);return;}
  const orientation=funcProp(raw.properties,"orientation")||"north_up";
  const f=orientation.split("_")[0],direction=FACING_OFFSETS[f]??FACING_OFFSETS.north;
  const front=pos.map((v,i)=>v+direction[i]),side=OPPOSITE[f]??"south";
  const trigger=funcProp(raw.properties,"triggered")==="true";
  box.craftingUntil=t.time+6;
  raw.properties="crafting=true,orientation="+orientation+",triggered="+trigger;
  t.patchBlock(...pos);
  const remainder=out=>{
    let n=out.n;
    while(n>0&&insertAt(t,out,front,side)===true)n--;
    if(n){ejectOne(t,out,pos,direction,n);return true;}
    return false;
  };
  let dropped=remainder(res);
  for(let i=0;i<box.slots.length;i++){
    const s=box.slots[i];
    if(!s)continue;
    const back=t.data.crafterRemainders?.[s.id];
    if(back&&remainder({id:back,n:1}))dropped=true;
    if(--s.n<=0)box.slots[i]=null;
  }
  if(dropped)t.localSound?.("block.crafter.craft",pos,1,1);
  t.notifyDispense?.(pos);
}
export function tickCrafter(t,box,cell){
  if(box.craftingUntil==null||t.time<box.craftingUntil)return;
  delete box.craftingUntil;
  const raw=t.blockStateEdits.get(cell.join());
  if(raw?.id==="minecraft:crafter"&&funcProp(raw.properties,"crafting")==="true"){
    raw.properties=raw.properties.replace("crafting=true","crafting=false");
    t.patchBlock(...cell);
  }
}
export function tickDispensers(t){
  for(const [key,pending] of [...t.dispenseTicks]){
    const pos=key.split(",").map(Number);
    if(t.noise?.hasBlockColumn&&!t.noise.hasBlockColumn(pos[0],pos[2]))continue;
    if(--pending.delay>0)continue;
    t.dispenseTicks.delete(key);
    const raw=t.blockStateEdits.get(key);
    if(raw?.id===pending.id&&t.block(...pos)===pending.id){
      if(isCrafter(pending.id))fireCrafter(t,pos,raw);
      else fireDispenser(t,pos,pending.id,funcProp(raw.properties,"facing")||"north");
    }
  }
}
export function triggerFunctional(t,pos,on){
  const key=pos.join(),id=t.block(...pos),raw=t.blockStateEdits?.get(key);
  if(!raw||raw.id!==id)return;
  if(id==="minecraft:note_block"){
    const note=funcProp(raw.properties,"note")||"0";
    const inst=funcProp(raw.properties,"instrument")||"harp";
    if((funcProp(raw.properties,"powered")==="true")!==on){
      raw.properties=`instrument=${inst},note=${note},powered=${on}`;
      t.patchBlock(...pos);
    }
    return;
  }
  if(isDispenser(id)){
    const f=funcProp(raw.properties,"facing")||"north";
    const was=funcProp(raw.properties,"triggered")==="true";
    if(was!==on){
      if(on&&!t.dispenseTicks.has(key))t.dispenseTicks.set(key,{id,delay:4});
      raw.properties=`facing=${f},triggered=${on}`;
      t.patchBlock(...pos);
    }
    return;
  }
  if(isCrafter(id)){
    const ori=funcProp(raw.properties,"orientation")||"north_up";
    const was=funcProp(raw.properties,"triggered")==="true";
    if(was!==on){
      if(on&&!t.dispenseTicks.has(key))t.dispenseTicks.set(key,{id,delay:4});
      const craft=on&&funcProp(raw.properties,"crafting")==="true";
      raw.properties="crafting="+craft+",orientation="+ori+",triggered="+on;
      t.patchBlock(...pos);
    }
    return;
  }
  if(isPiston(id)){
    const f=funcProp(raw.properties,"facing")||"north";
    const ext=funcProp(raw.properties,"extended")==="true";
    const [dx,dy,dz]=FACING_OFFSETS[f]??[0,0,-1];
    const front=[pos[0]+dx,pos[1]+dy,pos[2]+dz];
    const pType=id==="minecraft:sticky_piston"?"sticky":"normal";
    if(on&&!ext){
      // PistonStructureResolver: push chain + sticky slime/honey branches up to 12 blocks, destroy fragile blocks
      const toPush=[],toDestroy=[],seen=new Set(),destroySeen=new Set();
      const addLine=(startPos)=>{
        const sid=t.block(...startPos);
        if(sid==="minecraft:air")return true;
        if(IMMOVABLE.has(sid)||(isPiston(sid)&&t.blockStateEdits.get(startPos.join(","))?.properties?.includes("extended=true")))return false;
        const line=[];
        let cur=[...startPos];
        for(let i=0;i<=12;i++){
          const cid=t.block(...cur),ck=cur.join(",");
          if(cid==="minecraft:air")break;
          if(seen.has(ck))return true;
          if(isDestroyable(cid)){if(!destroySeen.has(ck)){destroySeen.add(ck);toDestroy.push(cur);}break;}
          if(IMMOVABLE.has(cid)||(isPiston(cid)&&t.blockStateEdits.get(ck)?.properties?.includes("extended=true")))return false;
          if(toPush.length+line.length>=12)return false;
          line.push(cur);
          if(!isStickyCube(cid))break;
          cur=[cur[0]+dx,cur[1]+dy,cur[2]+dz];
        }
        // Check ahead of non-sticky end of line
        let ahead=[...startPos];
        for(let i=0;i<13;i++){
          const ak=ahead.join(","),aid=t.block(...ahead);
          if(aid==="minecraft:air")break;
          if(isDestroyable(aid)){if(!destroySeen.has(ak)){destroySeen.add(ak);toDestroy.push(ahead);}break;}
          if(IMMOVABLE.has(aid)||(isPiston(aid)&&t.blockStateEdits.get(ak)?.properties?.includes("extended=true")))return false;
          if(!seen.has(ak)&&!line.some(p=>p.join(",")===ak)){
            if(toPush.length+line.length>=12)return false;
            line.push(ahead);
          }
          ahead=[ahead[0]+dx,ahead[1]+dy,ahead[2]+dz];
        }
        for(const p of line){seen.add(p.join(","));toPush.push(p);}
        return true;
      };
      if(!addLine(front))return;
      for(let idx=0;idx<toPush.length;idx++){
        const p=toPush[idx],pid=t.block(...p);
        if(!isStickyCube(pid))continue;
        for(const [ox,oy,oz] of Object.values(FACING_OFFSETS)){
          if(ox===dx&&oy===dy&&oz===dz)continue;
          const nb=[p[0]+ox,p[1]+oy,p[2]+oz],nk=nb.join(","),nid=t.block(...nb);
          if(nk===key||nid==="minecraft:air"||seen.has(nk))continue;
          if(isStickyCube(nid)&&nid!==pid)continue; // slime & honey do not stick to each other
          if(!addLine(nb))return;
        }
      }
      for(const dp of toDestroy){
        const did=t.block(...dp);
        t.setBlock(...dp,"minecraft:air",true);
        t.looseItem(dp,t.data?.loots?.[did]??did);
      }
      for(let i=toPush.length-1;i>=0;i--){
        const c=toPush[i],dst=[c[0]+dx,c[1]+dy,c[2]+dz];
        moveBlockWithState(t,c,dst);
      }
      t.setBlock(...front,"minecraft:piston_head",true,undefined,undefined,{id:"minecraft:piston_head",properties:`facing=${f},short=false,type=${pType}`});
      raw.properties=`extended=true,facing=${f}`;
      t.patchBlock(...pos);
    }else if(!on&&ext){
      raw.properties=`extended=false,facing=${f}`;
      if(t.block(...front)==="minecraft:piston_head")t.setBlock(...front,"minecraft:air",true);
      if(id==="minecraft:sticky_piston"){
        const next=[front[0]+dx,front[1]+dy,front[2]+dz];
        const pulled=t.block(...next);
        if(pulled!=="minecraft:air"&&!IMMOVABLE.has(pulled)&&!(isPiston(pulled)&&t.blockStateEdits.get(next.join(","))?.properties?.includes("extended=true"))&&t.block(...front)==="minecraft:air"){
          moveBlockWithState(t,next,front);
        }
      }
      t.patchBlock(...pos);
    }
  }
}
