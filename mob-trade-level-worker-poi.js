// Staged copy of the proven one-candidate POI path, now including only
// witnessed inexperienced-to-paid novice farmers whose actual site was lost.
// No general schedules, replacement job competition or leveling.
import {canStand,findGroundPath,stepGroundPath,stopGroundPath} from "./ground-nav.js";
import {farmerWorkWindow} from "./mob-trade-restock-worker.js";
import {knownNoviceFarmerForReplacement,recordLostBreadWorksite,mayReclaimBreadWorksite,finishReclaimBreadWorksite,supportedReplacementComposter} from "./mob-trade-level-worker-trade.js";
const NONE="minecraft:none",FARMER="minecraft:farmer",WORLD="minecraft:overworld",COMPOSTER="minecraft:composter";
const RANGE=12,WHO="portFarmerPoiV1",TIMEOUT=1200;
const cardinal=[[0,-1],[1,0],[0,1],[-1,0]];
const nextCheck=new WeakMap(),walk=new WeakMap();
const adult=m=>m?.species==="villager"&&!m.baby&&!(m.health<=0);
const stageRealm=t=>!!t&&!t.nether&&!t.end&&!t.void&&!t.noise&&t.edits instanceof Map;
export const stagedFarmerPoiActor=(world,m)=>stageRealm(world)&&adult(m)&&m[WHO]===true;
const pristine=m=>(m.villagerXp??0)===0&&(m.villagerData?.level??1)<=1&&m.tradeOffers==null;
const exact=(a,b)=>a?.length===3&&a.every((v,i)=>v===b[i]);
const globalKey=loc=>loc?.dimension===WORLD&&Array.isArray(loc.pos)&&loc.pos.length===3&&loc.pos.every(Number.isSafeInteger);
function goodBlock(t,loc){
  return globalKey(loc)&&loc.pos[1]>=t.source.minY&&loc.pos[1]<t.maxY&&t.block(...loc.pos)===COMPOSTER;
}
const timing=(world,m)=>world.time<=m.potentialJobSite?.started+TIMEOUT;
const work=world=>farmerWorkWindow(world.time+(world.dayShift??0));
function assignmentRange(m,p){
  const dx=p[0]+.5-m.x,dy=p[1]+.5-m.y,dz=p[2]+.5-m.z;
  return dx*dx+dy*dy+dz*dz<4; // AssignProfessionFromJobSite: strict center distance < 2.0
}
export function initStagedVillagerCareer(world,m,reason){
  if(!stageRealm(world)||m?.species!=="villager"||reason!=="egg"||m.villagerData)return;
  m.villagerData={profession:NONE,level:1};
  m[WHO]=true;
}
export function composterTicketHolders(world,p){
  const result=[];
  if(!goodBlock(world,{dimension:WORLD,pos:p}))return result;
  for(const other of world.animals.all.values()){
    if(!adult(other))continue;
    const job=other.jobSite,pending=other.potentialJobSite;
    if(globalKey(job)&&exact(job.pos,p)||globalKey(pending)&&exact(pending.pos,p)&&
       (pending[WHO]!==true||timing(world,other)))result.push(other);
  }
  return result;
}
function withinLocalScope(m,p){
  const a=p[0]-Math.floor(m.x),b=p[1]-Math.floor(m.y),c=p[2]-Math.floor(m.z);
  return a*a+b*b+c*c<=RANGE*RANGE;
}
function availableComposters(world,m,returning){
  const result=[],x=Math.floor(m.x),z=Math.floor(m.z);
  for(let cx=(x-RANGE)>>4;cx<=(x+RANGE)>>4;cx++)
    for(let cz=(z-RANGE)>>4;cz<=(z+RANGE)>>4;cz++)
      for(const [key,id] of world.edits.get(cx+","+cz)??[]){
        if(id!==COMPOSTER)continue;
        const p=key.split(",").map(Number),loc={dimension:WORLD,pos:p};
        if(!goodBlock(world,loc)||!withinLocalScope(m,p)||composterTicketHolders(world,p).length||returning&&!supportedReplacementComposter(world,loc))continue;
        result.push(loc);
        if(result.length>5)return []; // do not simulate general POI competition
      }
  return result;
}
function approach(world,solid,m,type,p){
  const targets=cardinal.map(([dx,dz])=>({x:p[0]+dx+.5,y:p[1],z:p[2]+dz+.5}))
    .sort((a,b)=>Math.hypot(m.x-a.x,m.y-a.y,m.z-a.z)-Math.hypot(m.x-b.x,m.y-b.y,m.z-b.z));
  // Exact same-level cardinal stand cells only, within the native POI's
  // Manhattan reach of 1. Never choose a mere closest-unreachable path.
  for(const target of targets){
    if(!canStand(world,solid,m,target.x,target.y,target.z))continue;
    const path=findGroundPath(world,solid,m,type,target,{exactY:true,chasing:false});
    if(path.reached)return {path,target,key:"staged-poi:"+p.join(",")};
  }
  return null;
}
function stop(m){
  walk.delete(m);stopGroundPath(m);m.goal=null;
}
function releasePotential(m){
  delete m.potentialJobSite;stop(m);
}
function releaseMissingJob(world,m){
  if(m.jobSite?.[WHO]!==true||goodBlock(world,m.jobSite))return;
  if(knownNoviceFarmerForReplacement(world,m)&&!recordLostBreadWorksite(world,m,m.jobSite))
    return; // native ValidateNearbyPoi did not validate the far/split-realm memory
  delete m.jobSite;stop(m);
  if(m.villagerData?.profession===FARMER&&pristine(m))
    m.villagerData={...m.villagerData,profession:NONE};
}
export function stepStagedFarmerPoi(world,solid,m,type,ground,rand=Math.random){
  if(!stagedFarmerPoiActor(world,m))return null;
  releaseMissingJob(world,m);
  const returning=mayReclaimBreadWorksite(world,m),initial=m.villagerData?.profession===NONE&&pristine(m);
  const known=m.potentialJobSite;
  if(known?.[WHO]===true&&(!goodBlock(world,known)||!timing(world,m)||m.jobSite||
     !returning&&!initial||returning&&!supportedReplacementComposter(world,known)||
     composterTicketHolders(world,known.pos).some(o=>o!==m)))releasePotential(m);
  if((!returning&&!initial)||m.jobSite||m.sleeping||m.sitting||!work(world))return null;
  if(m.potentialJobSite&&m.potentialJobSite[WHO]!==true)return null;

  if(!m.potentialJobSite){
    if(!ground)return null;
    const next=nextCheck.get(m);
    if(next===undefined){nextCheck.set(m,world.time+Math.floor(rand()*20));return null;}
    if(world.time<next)return null;
    nextCheck.set(m,world.time+20+Math.floor(rand()*20));
    let choice=null;
    for(const entry of availableComposters(world,m,returning)){
      const path=approach(world,solid,m,type,entry.pos);
      if(!path)continue;
      if(choice)return null; // deliberately scoped to one reachable candidate
      choice={entry,path};
    }
    if(!choice)return null;
    // The single-threaded real mob loop immediately exposes the reservation
    // to the next adult. Both pending and assigned memory persist normally.
    m.potentialJobSite={...choice.entry,[WHO]:true,started:world.time};
    walk.set(m,choice.path);
  }

  const pending=m.potentialJobSite;
  if(assignmentRange(m,pending.pos)){
    m.jobSite={dimension:WORLD,pos:pending.pos.slice(),[WHO]:true};
    // Native AssignProfessionFromJobSite always moves this memory, but
    // returns immediately if the body already has an established profession.
    if(returning)finishReclaimBreadWorksite(m);
    else m.villagerData={...m.villagerData,profession:FARMER};
    releasePotential(m);
    return {goal:null};
  }
  let route=walk.get(m);
  if(!route&&ground)route=approach(world,solid,m,type,pending.pos);
  if(!route)return {goal:null};
  walk.set(m,route);
  const goal=stepGroundPath(world,solid,m,type,route.target,ground,
    {key:route.key,initialPath:route.path,exactY:true,chasing:false,canRetarget:false});
  if(!goal)walk.delete(m);
  return {goal};
}
