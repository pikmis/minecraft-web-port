// Staged-only continuation of the actual seed123 LandingApproach cursor.
// This admits exactly the second pristine pillar [12,39], not all obsidian.
// No game registration, block modification, or ownership of LANDING.
import {dragonRouteRefresh,stepDragonRouteCursor} from "./dragon-phase-worker-route.js";
import {nativeOneSpikeSite} from "./dragon-phase-worker-nextwaypoint-wall.js";

const site=Object.freeze({x:12,z:39,y:100,r:4,cage:false});
const obsidian="minecraft:obsidian",air="minecraft:air";
const exactPath=Object.freeze([14,13,1,0,-1]);
const xyz=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
const same=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((v,i)=>v===b[i]);
export function nativeApproachTowerSite(w){
  if(!nativeOneSpikeSite(w))return null;
  const matching=w.endFight.spikes.filter(s=>s.x===site.x&&s.z===site.z);
  return matching.length===1&&Object.keys(site).every(k=>matching[0][k]===site[k])?site:null;
}

export function inspectNativeApproachTowerWall(w,parts){
  const n=w?.noise,binding=nativeApproachTowerSite(w),columns=new Set(),hits=[],seen=new Set(),cells=[];
  if(!binding||n.minY!==0||n.maxY!==256||!Array.isArray(parts)||parts.length!==3||
     typeof w.block!=="function"||typeof n.nativeState!=="function"||typeof n.hasBlockColumn!=="function"||
     typeof w.isWaterlogged!=="function"||!(w.edits instanceof Map)||!(w.blockStateEdits instanceof Map)||
     !(w.flow instanceof Map))
    return {status:"unknown",inWall:null,reads:0,cell:null};
  for(const a of parts){
    if(!Array.isArray(a)||a.length!==6||!a.every(Number.isFinite)||
       a.slice(0,3).some((x,i)=>a[i+3]<x||a[i+3]-x>8||Math.abs(x)>1000))
      return {status:"unknown",inWall:null,reads:seen.size,cell:null};
    const b=a.map(Math.floor);
    for(let x=b[0];x<=b[3];x++)for(let y=b[1];y<=b[4];y++)for(let z=b[2];z<=b[5];z++){
      const c=[x,y,z],kc=(x>>4)+","+(z>>4),p=c.join(",");
      if(seen.has(p))continue;
      if(y<n.minY||y>=n.maxY)return {status:"unknown",inWall:null,reads:seen.size,cell:c};
      if(!columns.has(kc)){
        const chunk=n.chunks?.get(kc);
        if(!n.hasBlockColumn(x,z)||!ArrayBuffer.isView(chunk?.native?.indices)||
           chunk.native.indices.length<65536)return {status:"unknown",inWall:null,reads:seen.size,cell:c};
        columns.add(kc);
      }
      const state=n.nativeState(x,y,z),raw=state?.id,now=w.block(x,y,z);
      if(typeof raw!=="string"||typeof now!=="string"||state.properties!==""||
         w.flow.has(p)||w.isWaterlogged(x,y,z)!==false)
        return {status:"unknown",inWall:null,reads:seen.size,cell:c,raw,now};
      seen.add(p);
      if(w.edits.get(kc)?.has(p)||w.blockStateEdits.has(p))
        return {status:"edited-cell",inWall:null,reads:seen.size,cell:c,raw,now};
      if(raw===air&&now===air){cells.push([...c,0]);continue;}
      const dx=x-site.x,dz=z-site.z;
      if(raw===obsidian&&now===obsidian&&y<site.y&&Math.abs(dx)<=site.r&&Math.abs(dz)<=site.r&&
         dx*dx+dz*dz<=site.r*site.r+1){
        hits.push(c);cells.push([...c,1]);continue;
      }
      return {status:"unsupported-cell",inWall:null,reads:seen.size,cell:c,raw,now};
    }
  }
  return {status:hits.length?"immune-approach-tower":"clear",inWall:hits.length!==0,reads:seen.size,cell:hits[0]??null,hits,cells};
}

export function inspectApproachTowerCursor(entry,root,flags){
  const c=entry?.cursor,points=c?.points;
  if(entry?.phase!=="landing_approach"||entry.committed!==true||!Object.isFrozen(c)||!same(c?.indices,exactPath)||
     !Array.isArray(points)||points.length!==exactPath.length||points.some(p=>!xyz(p)||!p.every(Number.isSafeInteger))||
     c.partial!==false||!same(points.at(-1),entry?.query?.finalNode)||!same(entry?.route?.indices,c.indices)||
     !Array.isArray(entry.route.points)||entry.route.points.length!==points.length||!entry.route.points.every((p,i)=>same(p,points[i]))||
     !xyz(c.target)||!same(c.target,entry.target)||!Number.isInteger(c.issuedIndex)||c.issuedIndex<1||
     c.nextNodeIndex!==entry.nextNodeIndex||c.nextNodeIndex!==c.issuedIndex+1||
     c.indices[c.issuedIndex]!==entry.issuedNode||c.nextNodeIndex>=points.length)
    return {status:"unknown-approach-cursor"};
  if(flags?.authority!==true||typeof flags.horizontalCollision!=="boolean"||typeof flags.verticalCollision!=="boolean")
    return {status:"unknown-approach-flags"};
  const guard=dragonRouteRefresh(c.target,root,flags);
  if(!guard)return {status:"unknown-approach-position"};
  const nextNode=c.indices[c.nextNodeIndex];
  return {status:guard.reason===null?"hold":nextNode===-1?"native-landing-boundary":"nonterminal-refresh",
    ...guard,target:c.target,issuedNode:c.indices[c.issuedIndex],nextNode,nextNodeIndex:c.nextNodeIndex};
}

export function issueApproachTowerNode(entry,root,flags,nextFloat){
  const d=inspectApproachTowerCursor(entry,root,flags);
  if(d.status!=="nonterminal-refresh")return {status:d.status,guard:d,untouched:true};
  if(typeof nextFloat!=="function")return {status:"native-rng-unavailable",guard:d,untouched:true};
  const source=entry.cursor;
  let roll;
  const issued=stepDragonRouteCursor(source,root,flags,()=>roll=nextFloat());
  const c=issued.cursor;
  if(issued.status!=="issued"||c.points!==source.points||c.indices!==source.indices||c.nextNodeIndex!==source.nextNodeIndex+1||
     c.nextNodeIndex>=c.points.length)return {status:"native-advance-refused",guard:d,roll};
  const updated=Object.freeze({...entry,cursor:c,target:c.target,issuedNode:c.indices[c.issuedIndex],nextNodeIndex:c.nextNodeIndex});
  return {status:"advanced",guard:d,entry:updated,roll};
}
