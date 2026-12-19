// Staged geometric prerequisite, not Villager Brain/POI acquisition or restock.
// Only an already identified stock adult farmer with a supplied real claim.
import {canStand,findGroundPath,stepGroundPath,stopGroundPath} from "./ground-nav.js";
const FARMER="minecraft:farmer",COMPOSTER="minecraft:composter",OVERWORLD="minecraft:overworld";
const WORK_START=2000,WORK_END=9000,DAY=24000,CENTER_DISTANCE=1.73;
const RANGE=12,RETRY=20; // bounded staged navigation only, not a work/restock schedule
const nav=new WeakMap();
const dimension=t=>t.end?"minecraft:the_end":t.nether?"minecraft:the_nether":OVERWORLD;

export function farmerWorkWindow(time){
  if(!Number.isFinite(time))return false;
  const phase=((time%DAY)+DAY)%DAY;
  return phase>=WORK_START&&phase<WORK_END;
}
export function withinFarmerWorkCenter(m,cell){
  const dx=cell[0]+.5-m.x,dy=cell[1]+.5-m.y,dz=cell[2]+.5-m.z;
  return dx*dx+dy*dy+dz*dz<CENTER_DISTANCE*CENTER_DISTANCE;
}
export function currentFarmerComposter(world,m){
  const job=m.jobSite,cur=dimension(world);
  if(m.species!=="villager"||m.baby||m.health<=0||m.sitting||m.sleeping||m.villagerData?.profession!==FARMER||
     cur!==OVERWORLD||job?.dimension!==cur||!farmerWorkWindow(world.time+(world.dayShift??0)))return null;
  const pos=job.pos;
  if(!Array.isArray(pos)||pos.length!==3||!pos.every(Number.isSafeInteger)||
     pos[1]<world.source.minY||pos[1]>=world.maxY||
     (world.noise&&!world.noise.hasBlockColumn(pos[0],pos[2]))||world.block(...pos)!==COMPOSTER)return null;
  return pos;
}
export function isFarmerAtWorkingComposter(world,m){
  const pos=currentFarmerComposter(world,m);
  return !!pos&&withinFarmerWorkCenter(m,pos);
}
function adjacentRoute(world,solid,m,type,[x,y,z]){
  const choices=[];
  for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){
    if(!dx&&!dz)continue;
    const target={x:x+dx+.5,y,z:z+dz+.5};
    if(canStand(world,solid,m,target.x,y,target.z))choices.push(target);
  }
  choices.sort((a,b)=>Math.hypot(m.x-a.x,m.y-a.y,m.z-a.z)-Math.hypot(m.x-b.x,m.y-b.y,m.z-b.z));
  for(const target of choices){
    const path=findGroundPath(world,solid,m,type,target,{exactY:true,chasing:false});
    if(path.reached)return {path,target};
  }
  return null;
}
export function stepFarmerComposterApproach(world,solid,m,type,ground,cell){
  const old=nav.get(m);
  if(!cell){
    if(old){nav.delete(m);stopGroundPath(m);m.goal=null;}
    return null;
  }
  const key="staged-farmer:"+cell.join(",");
  if(withinFarmerWorkCenter(m,cell)){
    if(old?.route)stopGroundPath(m);
    nav.set(m,{key,route:null,atSite:true});
    return {goal:null};
  }
  if(Math.abs(cell[0]+.5-m.x)>RANGE||Math.abs(cell[2]+.5-m.z)>RANGE||Math.abs(cell[1]+.5-m.y)>RANGE){
    if(old?.route)stopGroundPath(m);
    nav.set(m,{key,route:null,ago:0});
    return {goal:null};
  }
  let memo=old?.key===key&&!old.atSite?old:null;
  if(!memo){
    if(old?.route)stopGroundPath(m);
    memo={key,route:null,ago:0};nav.set(m,memo);
  }
  if(!memo.route&&ground&&memo.ago--<=0){
    memo.route=adjacentRoute(world,solid,m,type,cell);memo.ago=RETRY;
  }
  if(!memo.route)return {goal:null};
  const {path,target}=memo.route;
  const goal=stepGroundPath(world,solid,m,type,target,ground,{key,initialPath:path,exactY:true,chasing:false,canRetarget:false});
  if(!goal){memo.route=null;memo.ago=0;}
  return {goal};
}
