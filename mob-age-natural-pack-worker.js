// Minimal ordinary-zombie group on top of the existing surface spawnNight route.
// Vanilla 26.4 NaturalSpawner: fixed start Y, count attempts, nextInt(6) difference
// for lateral candidates, cap 4 accepted, first accepted initializes ZombieGroupData.
// This is NOT a replacement for the port's global cadence/cap or a server scheduler.
import {createZombieGroupAge} from "./mob-age-group-worker.js";
const zombie="minecraft:zombie", air="minecraft:air";
const groupsAt=(w,chunk,x,z)=>w.data.biomes[chunk?.surfaceBiomes[(x&15)*16+(z&15)]??w.activeBiome]
  ?.attributes?.["minecraft:gameplay/natural_mob_spawns"]?.argument?.spawns_by_category?.monster;
const MAX_ZOMBIE_CLUSTER=4;

function validColumn(w,solid,group,type,x,y,z){
  const key=(x>>4)+","+(z>>4),chunk=w.noise?.chunks.get(key);
  if(!w.chunks.has(key)||w.noise&&!chunk)return false;
  // SpawnerData equality in Java uses type and count, not the weight.
  if(!groupsAt(w,chunk,x,z)?.some(g=>g.type===group.type&&g.count===group.count))return false;
  if(y<=w.source.minY||y+type.h>w.maxY)return false;
  if(Math.hypot(x+.5-w.x,y-w.y,z+.5-w.z)<=24||
    Math.hypot(x+.5-w.spawn[0],y-w.spawn[1],z+.5-w.spawn[2])<24)return false;
  const floor=w.block(x,y-1,z);
  if(!solid(floor)||floor.endsWith("_leaves")||floor.includes("glass")||floor.endsWith("_slab")||floor.endsWith("_stairs"))return false;
  const radius=Math.floor(type.w/2+.5);
  for(let i=-radius;i<=radius;i++)for(let j=-radius;j<=radius;j++)
    for(let k=0;k<type.h;k++)if(w.block(x+i,y+k,z+j)!==air)return false;
  return true;
}

function occupied(animals,x,y,z,type){
  for(const other of animals.all.values()){
    if(other.removed||other.health<=0||!(other.w>0&&other.h>0))continue;
    const reach=(other.w+type.w)*.5;
    if(Math.abs(other.x-x)<reach&&Math.abs(other.z-z)<reach&&other.y<y+type.h&&other.y+other.h>y)return true;
  }
  return false;
}

// null means this adapter does not support the definition: keep the old single path.
// 0 is a supported pack with no successful candidates, so do not reroll or fall back.
export function spawnNightZombiePack(animals,w,solid,{group,type,start,budget,limits,maxLight},random=Math.random){
  const attempts=group?.count;
  if(group?.type!==zombie||!Number.isSafeInteger(attempts)||attempts<=0||attempts>64)return null;
  const limit=Math.min(MAX_ZOMBIE_CLUSTER,budget);
  if(limit<=0)return 0;
  let [x,y,z]=start,accepted=0;
  const groupAge=createZombieGroupAge(random),step=()=>Math.floor(random()*6)-Math.floor(random()*6);
  for(let i=0;i<attempts&&accepted<limit;i++){
    if(i>0){x+=step();z+=step();}
    if(!validColumn(w,solid,group,type,x,y,z))continue;
    const packed=w.packedAt(x,y,z),sky=packed&15;
    if(sky>Math.floor(random()*32)||(packed>>4)>maxLight||
      sky-w.skyDarken>limits.min_inclusive+Math.floor(random()*(limits.max_inclusive-limits.min_inclusive+1)))continue;
    if(occupied(animals,x+.5,y,z+.5,type))continue;
    if(animals.spawn("zombie",x+.5,y,z+.5,random()*2*Math.PI,"night",groupAge))accepted++;
  }
  return accepted;
}
