import {EN,NE,OW,findFrame,frameBlocks,bodyCells,PLAYER_COOLDOWN,planExit,approximateExit,exitBottomCenter,relocateActor} from "./portal-plan.js";
import {NoiseSource} from "./noise.js";
import {FlatLevelSource} from "./level.js";
import {discardBubbleColumnCells} from "./bubble-block-worker.js";

export const PORTAL="minecraft:nether_portal";
export const END_PORTAL="minecraft:end_portal";
const AIR="minecraft:air",OBSIDIAN="minecraft:obsidian";
const border={minX:-29999984,maxX:29999984,minZ:-29999984,maxZ:29999984};
const chunk=(x,y,z)=>(x>>4)+","+(z>>4);
const axisOf=s=>s?.properties==="axis=z"?"z":"x";
const pose=axis=>({id:PORTAL,properties:"axis="+axis});
function grid(t){
  return {minY:t.source.minY,read(x,y,z){
    if(y<t.source.minY||y>=t.maxY||t.noise&&!t.noise.hasBlockColumn(x,z))return "unloaded";
    const id=t.block(x,y,z);
    return id===PORTAL?"portal:"+axisOf(t.blockStateEdits.get([x,y,z].join())):id.slice(10);
  }};
}
export function restorePortals(t,save){
  t.nether=t.noise?.dimension===NE||!!save?.nether&&!t.noise;
  t.end=t.noise?.dimension===EN||!!save?.end&&!t.noise;
  t.maxY=t.nether||t.end?256:t.data.dimension.min_y+t.data.dimension.height;
  t.otherRealm=save?.otherRealm;
  t.overworldRealm=save?.overworldRealm;
  t.endRealm=save?.endRealm;
  t.portalCooldown=save?.portalCooldown??0;
  t.entityPortals={pending:new WeakSet(),queue:[]};
  t.portalTime=0;t.insidePortal=false;t.portalRequest=null;
  t.frames=[];
  for(const f of save?.portalFrames??[]){
    if(!['x','z'].includes(f.axis)||!Array.isArray(f.min)||f.min.length!==3||!f.min.every(Number.isSafeInteger)||
       !Number.isInteger(f.w)||f.w<2||f.w>21||!Number.isInteger(f.h)||f.h<3||f.h>21)continue;
    const blocks=frameBlocks(f);
    if(!blocks.every(([p,v])=>v==='obsidian'||t.edits.get(chunk(...p))?.get(p.join())===PORTAL))continue;
    t.frames.push(f);
    for(const [p,v] of blocks)if(v!=='obsidian')t.blockStateEdits.set(p.join(),pose(f.axis));
  }
}
// All interior cells are edits. Even the far half of an unloaded frame
// can be invalidated without treating unloaded terrain as air.
function paint(t,f,lit){
  const dirty=new Set(),affected=new Set();
  for(const [p,v] of frameBlocks(f)){
    if(v==="obsidian")continue;
    const k=chunk(...p),at=p.join();
    if(!t.edits.has(k))t.edits.set(k,new Map());
    const changes=t.edits.get(k);
    if(!lit&&changes.get(at)!==PORTAL)continue;
    changes.set(at,lit?PORTAL:AIR);
    if(lit)t.blockStateEdits.set(at,pose(f.axis));
    else t.blockStateEdits.delete(at);
    if(t.chunks)t.patchBlock(...p,affected);
    for(const a of [-15,0,15])for(const b of [-15,0,15])dirty.add(chunk(p[0]+a,0,p[2]+b));
  }
  if(affected.size)t.flushBlockPatches(affected);
  for(const k of dirty)t.rebuildChanged(k,true);
}
export function updateFrame(t,x,y,z,id){
  if(!t.frames?.length)return;
  for(const f of [...t.frames]){
    const [a,b,c]=f.min;
    if(f.axis==="x"?c!==z:a!==x)continue;
    const u=f.axis==="x"?x-a:z-c,h=y-b;
    const inside=u>=0&&u<f.w,between=h>=0&&h<f.h;
    const edge=inside&&(h===-1||h===f.h)||between&&(u===-1||u===f.w);
    if((edge&&id!==OBSIDIAN)||(inside&&between&&id!==PORTAL)){
      t.frames.splice(t.frames.indexOf(f),1);
      paint(t,f,false);
    }
  }
}
export function ignite(t,hit,left,id){
  const tool=id==="minecraft:flint_and_steel";
  if(!hit?.before||(!tool&&id!=="minecraft:fire_charge")||t.block(...hit.before)!==AIR)return false;
  const frame=findFrame(grid(t),hit.before,"x","empty");
  if(!frame)return false;
  const {min,axis,w,h}=frame;
  t.frames.push({min,axis,w,h});
  paint(t,frame,true);
  return spendIgniter(t,left,id,hit.before);
}
export function spendIgniter(t,left,id,pos){
  const tool=id==="minecraft:flint_and_steel";
  t.localSound(tool?"item.flintandsteel.use":"item.firecharge.use",pos,1,
    tool ? .8+Math.random()*.4 : 1+(Math.random()-Math.random())*.2);
  t.swingStart=t.time;
  if(!t.creative){
    const stack=left?t.equipment[4]:{n:t.counts[t.slot],damage:t.damage[t.slot],components:t.components[t.slot]};
    if(tool){
      if(!stack.components?.["minecraft:unbreakable"]){
        stack.damage=(stack.damage??0)+1;
        if(stack.damage>=t.data.stats[id][1])stack.n=0;
      }
    }else stack.n--;
    if(left){if(!stack.n)t.equipment[4]=null;}
    else{
      t.damage[t.slot]=stack.n?stack.damage??0:0;t.counts[t.slot]=stack.n;
      if(!stack.n){t.hotbar[t.slot]=null;t.components[t.slot]=null;}
    }
  }
  return true;
}
export function tickPortal(t){
  if(t.portalRequest)return;
  const cells=bodyCells([t.x,t.y,t.z]);
  if(cells.some(p=>t.block(...p)===END_PORTAL)){
    if(!t.portalCooldown&&t.health>0){
      t.portalCooldown=PLAYER_COOLDOWN;
      t.portalTime=0;
      t.portalRequest={end:true};
      return;
    }
  }
  if(!t.frames?.length&&!t.portalCooldown&&!t.portalTime&&!t.insidePortal)return;
  t.portalCooldown=Math.max(0,t.portalCooldown-1);
  let frame;
  for(const p of cells){
    if(t.block(...p)!==PORTAL)continue;
    const axis=axisOf(t.blockStateEdits.get(p.join()));
    frame=findFrame(grid(t),p,axis);
    if(frame)break;
  }
  const old=t.insidePortal;
  t.insidePortal=false;
  if(!old)t.portalTime=Math.max(0,t.portalTime-4);
  else if(t.portalTime++>=(t.creative?0:80)){
    t.portalTime=0;t.portalCooldown=PLAYER_COOLDOWN;
    if(frame&&t.health>0)t.portalRequest=frame;
    return;
  }
  if(frame){
    if(t.portalCooldown)t.portalCooldown=PLAYER_COOLDOWN;
    else{
      if(!old&&!t.portalTime)t.localSound("block.portal.trigger",[t.x,t.y,t.z],1,1);
      t.insidePortal=true;
    }
  }
}

// An entity waits only for the target plan, not for the player's portal timer.
const ITEM_BODY=Object.freeze({width:.25,height:.25});
const CART_BODY=Object.freeze({width:Math.fround(.98),height:Math.fround(.7)});
const ENTITY_COOLDOWN=300;
// VehicleEntity overrides the ordinary 300-tick delay in Java Edition.
const CART_COOLDOWN=10;
const rad=Math.PI/180;
function queuePortal(t,actor,dimensions,kind){
  const work=t.entityPortals;
  if(work.pending.has(actor))return true;
  if(actor.portalCooldown>0)actor.portalCooldown--;
  const feet=[actor.x,actor.y,actor.z];
  if(!feet.every(Number.isFinite)||![dimensions.width,dimensions.height].every(v=>Number.isFinite(v)&&v>0&&v<=21))return false;
  function enqueue(frame){
    if(actor.portalCooldown>0){actor.portalCooldown=kind==="cart"?CART_COOLDOWN:ENTITY_COOLDOWN;return false;}
    if(kind==="mob"&&Array.from(t.animals.all.values()).some(m=>m.leash?.kind==="mob"&&m.leash.id===actor.spawnId))return false;
    work.pending.add(actor);work.queue.push({actor,frame,dimensions,kind});
    return true;
  }
  for(const p of bodyCells(feet,dimensions)){
    const id=t.block(...p);
    if(id===END_PORTAL){
      const below=feet[1]-p[1];
      if(below+dimensions.height>6/16&&below<12/16)return enqueue({end:true});
      continue;
    }
    if(id!==PORTAL||t.end||!t.frames.length)continue;
    const axis=axisOf(t.blockStateEdits.get(p.join())),normal=axis==="x"?2:0;
    const offset=feet[normal]-p[normal],radius=dimensions.width/2;
    // NetherPortalBlock is a four-voxel plane. Being in its block cell is not enough.
    if(offset+radius<=6/16||offset-radius>=10/16)continue;
    const frame=findFrame(grid(t),p,axis);
    if(frame)return enqueue(frame);
  }
  return false;
}
export function queueDropPortal(t,d){
  return !d.xp&&!!d.id&&queuePortal(t,d,ITEM_BODY,"drop");
}
export function queueMobPortal(t,m){
  if(!m.spawnId||m.health<=0||m.leash||m.leashed||t.riding?.spawnId===m.spawnId||
     m.species==="ender_dragon"||m.species==="wither")return false;
  return queuePortal(t,m,{width:m.w,height:m.h},"mob");
}
export function queueCartPortal(t,v){
  return v.type==="minecart"&&v!==t.riding&&v!==t.vehicleInventory&&queuePortal(t,v,CART_BODY,"cart");
}
export async function planEntityPortal(data,from,source,request,seed){
  const {actor:a,frame,dimensions,kind}=request,living=kind==="mob",cart=kind==="cart";
  const old={x:a.x,y:a.y,z:a.z,dx:living?(a.pushX??0):(a.dx??0),dy:a.dy??0,
    dz:living?(a.pushZ??0):(a.dz??0),yaw:living?(a.dir??0)/rad:cart?(a.yaw??0):0,pitch:0};
  const next=await destination(data,{...from,player:old},source,{...frame,item:true,dimensions,living,cart},seed);
  const fields=Object.fromEntries(realmFields.map(k=>[k,next[k]]));
  const {x,y,z,dx,dy,dz,yaw}=next.player;
  if(living){
    const inhabitants=[...(next.animals??[])];
    const spawnId=inhabitants.some(([id])=>id===a.spawnId)?"portal:"+crypto.randomUUID():a.spawnId;
    const moved={...a,x,y,z,ox:x,oy:y,oz:z,dir:yaw*rad,oldDir:yaw*rad,neck:0,oldNeck:0,
      dy,pushX:dx,pushZ:dz,spawnId,portalCooldown:ENTITY_COOLDOWN,goal:null,speed:0};
    for(const k of ["playerTarget","targetMemory","nav","path","follow","shelter","alert","chase"])delete moved[k];
    inhabitants.push([spawnId,moved]);fields.animals=inhabitants;
  }else if(cart){
    const moved={...a,x,y,z,dx,dy,dz,yaw,portalCooldown:CART_COOLDOWN};
    if(a.id==="minecraft:furnace_minecart"&&yaw!==old.yaw){moved.pushX=-(a.pushZ??0);moved.pushZ=a.pushX??0;}
    fields.vehicles=[...(next.vehicles??[]),moved];
  }else fields.drops=[...(next.drops??[]),{...a,x,y,z,dx,dy,dz,portalCooldown:ENTITY_COOLDOWN}];
  return fields;
}

const realmFields=["edits","halves","stairs","blockStateEdits","portalFrames","flow","fluidTicks","bubbleColumns","animals",
  "deadAnimals","vehicles","pots","signTexts","signStyles","shelfItems","placedEntities","waterlogged",
  "vaults","mobArrows","jukeboxes","frostTicks","eyes","endFight","crystals","clouds","chests","furnaces","campfireCooking","drops","xpOrbs","falling","gravityTicks","dispenseTicks","weather","mobInhabitedHistory"];
export function realmSource(save,seed,normal,target){
  const dim=target===true||target===NE?NE:target===EN?EN:OW;
  if(!normal&&dim===OW)return null;
  return new NoiseSource(seed,{generationVersion:dim!==OW?2:save.state.generationVersion??1,
    structures:!!save.state.structures,bonusChest:!!save.state.bonus,dimension:dim});
}
function blockInfo(data,id,properties=""){
  const flags=data.portalFlags[id];
  if(flags===undefined)throw Error("Unknown portal block "+id);
  return {id,properties,portalFloor:!!(flags&1),portalReplaceable:!!(flags&2),motionBlocking:!!(flags&4)};
}
// v1 and Flat have no native state palette. Supply their own actual blocks
// and Java default flags instead of generating a v2 Overworld underneath them.
function planningSource(data,source,settings){
  if(source?.generationVersion===2)return source;
  const flat=!source&&new FlatLevelSource({dimension:data.dimension,settings});
  const cache=new Map();
  return {generationVersion:2,dimension:OW,minY:data.dimension.min_y,maxY:data.dimension.min_y+data.dimension.height,
    abort:source?.abort??new AbortController(),chunks:source?.chunks??new Map(),
    load:async coords=>{if(source)await source.load(coords,true);},
    hasBlockColumn:(x,z)=>!source||source.hasBlockColumn(x,z),
    nativeState(x,y,z){
      let id=source?source.block(x,y,z):flat.layers[y-flat.minY]??AIR;
      if(flat&&settings.biome==="minecraft:the_void"&&y===flat.minY+3&&Math.max(Math.abs(x-8),Math.abs(z-8))<=16)
        id=x===8&&z===8?"minecraft:cobblestone":"minecraft:stone";
      if(!cache.has(id))cache.set(id,blockInfo(data,id));
      return cache.get(id);
    }};
}
export async function destination(data,from,source,entry,seed){
  if(entry?.end){
    const entering=!from.end;
    const next={...from,nether:false,end:entering,ridingMinecart:undefined,ridingBoat:undefined,portalCooldown:PLAYER_COOLDOWN,state:{...from.state,resolvedSeed:seed},player:{...from.player}};
    const fromBag={};
    for(const field of realmFields)fromBag[field]=from[field];
    if(entering){
      if(from.nether){next.otherRealm=fromBag;next.overworldRealm=from.otherRealm;}
      else{next.overworldRealm=fromBag;next.otherRealm=from.otherRealm;}
      next.endRealm=from.endRealm;
      for(const field of realmFields)next[field]=from.endRealm?.[field];
      const changes=new Map((next.edits??[]).map(([k,v])=>[k,new Map(v)])),overwritten=new Set();
      for(let px=98;px<=102;px++)for(let pz=-2;pz<=2;pz++){
        const k=chunk(px,48,pz);
        if(!changes.has(k))changes.set(k,new Map());
        for(let py=48;py<=51;py++){
          const key=px+","+py+","+pz;
          changes.get(k).set(key,py===48?OBSIDIAN:AIR);overwritten.add(key);
        }
      }
      next.bubbleColumns=discardBubbleColumnCells(next.bubbleColumns,overwritten,next.player.time);
      next.edits=[...changes].map(([k,v])=>[k,[...v]]);
      Object.assign(next.player,{x:100.5,y:entry.item?50:49,z:0.5,
        dx:entry.item?from.player.dx:0,dy:entry.item?from.player.dy:0,dz:entry.item?from.player.dz:0,grounded:false,fallDistance:0});
    }else{
      next.endRealm=fromBag;
      const owBag=from.overworldRealm??from.otherRealm;
      for(const field of realmFields)next[field]=owBag?.[field];
      next.otherRealm=from.nether?from.otherRealm:from.otherRealm;
      // Non-player entities return to shared spawn, not the player's bed.
      const [sx,sy,sz]=(entry.item?from.spawn:from.bedSpawn??from.spawn)??[0.5,-60,0.5];
      Object.assign(next.player,{x:sx,y:sy,z:sz,
        dx:entry.item?from.player.dx:0,dy:entry.item?from.player.dy:0,dz:entry.item?from.player.dz:0,grounded:false,fallDistance:0});
    }
    if(source&&!entry.item)await source.init(next);
    return next;
  }
  const nether=!from.nether,otherRealm={};
  // Passenger snapshot indexes never address vehicles in another realm.
  const next={...from,nether,end:false,otherRealm,ridingMinecart:undefined,ridingBoat:undefined,portalCooldown:PLAYER_COOLDOWN,state:{...from.state,resolvedSeed:seed},player:{...from.player}};
  for(const field of realmFields){
    otherRealm[field]=from[field];
    next[field]=from.otherRealm?.[field];
  }
  if(!entry){
    [next.player.x,next.player.y,next.player.z]=from.spawn;
    if(source)await source.init(next);
    return next;
  }
  const a=from.player,feet=[a.x,a.y,a.z];
  const near=approximateExit(nether?OW:NE,nether?NE:OW,feet,border);
  const target=planningSource(data,source,from.state.flatSettings);
  const changes=new Map((next.edits??[]).map(([k,v])=>[k,new Map(v)]));
  const overlay=new Map();
  for(const map of changes.values())for(const [k,id] of map)overlay.set(k,blockInfo(data,id));
  const frames=next.portalFrames=[...(next.portalFrames??[])];
  for(const f of frames)for(const [p,v] of frameBlocks(f)){
    if(v!=="obsidian"&&overlay.get(p.join())?.id===PORTAL)overlay.get(p.join()).properties="axis="+f.axis;
  }
  const exit=await planExit(target,near,entry.axis,border,overlay);
  if(!exit)throw Error("No suitable portal exit");
  const changed=new Set();
  for(const [p,v] of exit.blocks){
    const k=chunk(...p),key=p.join();
    const id=v==="obsidian"?OBSIDIAN:v==="air"?AIR:PORTAL;
    if(!changes.has(k))changes.set(k,new Map());
    changes.get(k).set(key,id);changed.add(key);
    overlay.set(key,blockInfo(data,id,"axis="+exit.axis));
  }
  if(changed.size){
    frames.push({min:exit.min,w:exit.w,h:exit.h,axis:exit.axis});
    for(const field of ["halves","stairs","blockStateEdits","flow","fluidTicks","gravityTicks","dispenseTicks","chests","furnaces","campfireCooking","shelfItems"])
      if(next[field])next[field]=next[field].filter(([k])=>!changed.has(k));
    if(next.waterlogged)next.waterlogged=next.waterlogged.filter(k=>!changed.has(k));
    next.bubbleColumns=discardBubbleColumnCells(next.bubbleColumns,changed,next.player.time);
  }
  next.edits=[...changes].map(([k,v])=>[k,[...v]]);
  const dimensions=entry.dimensions??(entry.item?ITEM_BODY:undefined);
  let dest=exitBottomCenter(entry,exit,feet,dimensions,entry.living??!entry.item);
  // Keep the entire arrival box clear; an offset cart near the edge can safely use the plane centre.
  const fits=at=>bodyCells(at,dimensions).every(p=>overlay.get(p.join())?.id===PORTAL);
  if(entry.cart&&!fits(dest))dest=exitBottomCenter(entry,exit,feet,dimensions,true);
  if(!fits(dest))throw Error("Obstructed portal exit");
  const actor=relocateActor({yaw:a.yaw,pitch:a.pitch,velocity:[a.dx,a.dy,a.dz]},dest,entry.axis!==exit.axis);
  const [x,y,z]=dest,[dx,dy,dz]=actor.velocity;
  Object.assign(next.player,{x,y,z,dx,dy,dz,yaw:actor.yaw,pitch:actor.pitch,grounded:false,fallDistance:0});
  if(source&&!entry.item)await source.init(next);
  return next;
}

// ClientLevel.animateTick, NetherPortalBlock.animateTick and PortalParticle.
export function animatePortals(t){
  const [x,y,z]=[t.x,t.y,t.z].map(Math.floor),rand=Math.random;
  if(!t.frames.some(f=>Math.abs(f.min[0]-x)<32+f.w&&Math.abs(f.min[1]-y)<32+f.h&&Math.abs(f.min[2]-z)<32+f.w))return;
  for(const radius of [16,32]){
    const delta=()=>Math.floor(rand()*radius)-Math.floor(rand()*radius);
    for(let i=0;i<667;i++){
      const a=x+delta(),b=y+delta(),c=z+delta();
      const state=t.blockStateEdits.get(a+","+b+","+c);
      if(state?.id!==PORTAL)continue;
      if(rand()<.01)t.localSound("block.portal.ambient",[a+.5,b+.5,c+.5],.5,.8+.4*rand());
      const axis=axisOf(state)==="x"?2:0;
      for(let j=0;j<4;j++){
        if(!t.allowParticle())continue;
        const origin=[a+rand(),b+rand(),c+rand()],vel=origin.map(()=>.5*(rand()-.5)),sign=rand()<.5?-1:1;
        origin[axis]=(axis===0?a:c)+.5+.25*sign;
        vel[axis]=rand()*2*sign;
        t.debris.push({portal:true,origin,pos:origin.slice(),old:origin.slice(),vel,age:0,
          life:40+Math.floor(rand()*10),size:.1*(rand()*.2+.5),gray:rand()*.6+.4,
          layer:-30-t.data.particleSprites.indexOf("particle/generic_"+Math.floor(rand()*8))});
      }
    }
  }
}
