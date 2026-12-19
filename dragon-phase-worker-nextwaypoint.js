// Narrow step for the *second* issue on one already owned native Path.
// Never choose another Path, reset movement, or inspect a consumed-path
// landing/strafe lottery; that belongs to a later refresh/offered phase.
import {dragonRouteRefresh,stepDragonRouteCursor} from "./dragon-phase-worker-route.js";

export function advanceReachedHoldingWaypoint(cursor,position,authority,nextFloat){
  const guard=cursor&&dragonRouteRefresh(cursor.target,position);
  if(!guard||authority!==true||typeof nextFloat!=="function")return {status:"unknown"};
  if(guard.reason===null)return {status:"hold",distanceSquared:guard.distanceSquared};
  if(guard.reason!=="near")return {status:"unsupported-refresh",reason:guard.reason,distanceSquared:guard.distanceSquared};
  if(cursor.nextNodeIndex>=cursor.points.length)return {status:"consumed-path",distanceSquared:guard.distanceSquared};
  if(cursor.issuedIndex!==1||cursor.nextNodeIndex!==2)return {status:"not-first-issued-path",distanceSquared:guard.distanceSquared};
  let used=null;
  const event=stepDragonRouteCursor(cursor,position,{authority:true},()=>used=nextFloat());
  if(event.status!=="issued")return {status:"invalid-next-issue",distanceSquared:guard.distanceSquared};
  return {status:"issued",cursor:event.cursor,previousTarget:cursor.target,target:event.cursor.target,
    nodeIndex:event.cursor.indices[event.cursor.issuedIndex],roll:used,distanceSquared:guard.distanceSquared,
    nextIndex:event.cursor.nextNodeIndex,pathIsDone:event.cursor.nextNodeIndex>=event.cursor.points.length};
}
