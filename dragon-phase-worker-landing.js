// Java Edition 26.4 DragonLandingPhase (server arrival only).
// This is an isolated phase-controller step; no hook into the current
// generic mob AI, no block/entity mutations, and no new persistent data.
export const DRAGON_LANDING="landing";
export const DRAGON_SITTING_SCANNING="sitting_scanning";

// Entering the native landing phase clears its old cached flight target.
export function beginDragonLanding(state={}){
  return {...state,phase:DRAGON_LANDING,flyTarget:null};
}

// readPodiumBlock must provide the already resolved, loaded
// MOTION_BLOCKING_NO_LEAVES heightmap BlockPos as [x,y,z]. It must use the
// fight origin, not the death destination's different heightmap rule.
export function stepDragonLanding(m,state,readPodiumBlock){
  if(state?.phase!==DRAGON_LANDING||m?.species!=="ender_dragon"||m.dragonDefeat||
     m.health<=0||!Number.isFinite(m.x)||!Number.isFinite(m.y)||!Number.isFinite(m.z))return state;
  let target=state.flyTarget;
  if(target==null){
    const block=typeof readPodiumBlock==="function"?readPodiumBlock():null;
    if(!Array.isArray(block)||block.length!==3||!block.every(Number.isSafeInteger))return state;
    target=Object.freeze([block[0]+.5,block[1],block[2]+.5]); // native atBottomCenterOf
  }

  const x=m.x-target[0],y=m.y-target[1],z=m.z-target[2];
  if(x*x+y*y+z*z<1){
    // Reset the old sitting-flaming phase's budget. Sitting-scanning.begin
    // starts at zero; a later driver owns its same-tick scan and later flight.
    return {...state,phase:DRAGON_SITTING_SCANNING,flyTarget:null,flameCount:0,scanTicks:0};
  }
  return target===state.flyTarget?state:{...state,flyTarget:target};
}
