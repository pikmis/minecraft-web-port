// Read-only continuation between two real Approach target issues. Meaning
// of "refresh" is geometric/native flags, not the current Path's age.
import {dragonRouteRefresh} from "./dragon-phase-worker-route.js";
const vec=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
const same=(a,b)=>a===b||vec(a)&&vec(b)&&a.every((x,j)=>x===b[j]);
export function inspectRetainedApproach(entry,root,provenFlags){
  const c=entry?.cursor;
  if(entry?.phase!=="landing_approach"||entry.committed!==true||!Array.isArray(c?.indices)||
     !Array.isArray(c.points)||c.indices.length!==c.points.length||c.issuedIndex!==1||
     c.nextNodeIndex!==2||c.nextNodeIndex!==entry.nextNodeIndex||c.nextNodeIndex>=c.points.length||
     c.indices[c.issuedIndex]!==entry.issuedNode||!same(c.target,entry.target)||!vec(c.target))
    return {status:"unknown-approach-cursor"};
  if(provenFlags?.authority!==true||typeof provenFlags.horizontalCollision!=="boolean"||
     typeof provenFlags.verticalCollision!=="boolean")return {status:"unknown-approach-authority"};
  const r=dragonRouteRefresh(c.target,root,provenFlags);
  if(!r)return {status:"unknown-approach-position"};
  return {status:r.reason===null?"retain-first-real-approach-target":"approach-next-real-node-required",...r,
    target:c.target,issuedNode:c.indices[c.issuedIndex],nextNodeIndex:c.nextNodeIndex,
    nextNode:c.indices[c.nextNodeIndex],pathDone:false,terminalIssued:false};
}
