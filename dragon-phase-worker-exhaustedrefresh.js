// Read-only gate. A consumed native Path can still have a live target.
// Detect the later refresh, but never read the podium, sample crystals,
// choose another path or run Landing/strafe on that tick.
import {dragonRouteRefresh} from "./dragon-phase-worker-route.js";

export function inspectConsumedHoldingRefresh(cursor,root,provenFlags){
  const n=cursor?.points?.length;
  if(!Number.isSafeInteger(n)||n<2||cursor.nextNodeIndex!==n||cursor.issuedIndex!==n-1||cursor.target==null)
    return {status:"not-owned-consumed-path"};
  if(provenFlags?.authority!==true||typeof provenFlags.horizontalCollision!=="boolean"||
     typeof provenFlags.verticalCollision!=="boolean")return {status:"unknown"};
  const r=dragonRouteRefresh(cursor.target,root,provenFlags);
  if(!r)return {status:"unknown"};
  return {status:r.reason===null?"retain-target":"consumed-path-refresh",...r,
    nextIndex:n,finalIssuedIndex:cursor.issuedIndex,target:cursor.target};
}
