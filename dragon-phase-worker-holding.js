// Java Edition 26.4 DragonHoldingPatternPhase: only the zero-crystal,
// completed-path lottery. No path builder, tracker, RNG, movement, or
// phase entry is installed. The future driver owns the supplied values.
export const DRAGON_HOLDING_PATTERN="holding_pattern";
export const DRAGON_LANDING_APPROACH="landing_approach";

const vector=x=>Array.isArray(x)&&x.length===3&&x.every(Number.isFinite);

// Return null if this narrow branch did not consume a draw. A non-null
// result consumes exactly one draw, including on failure. The caller must
// continue native targeting/path replacement on a miss, not retry this
// same old path as a fresh trial at the next tick.
export function zeroCrystalHoldingLanding(tick,nextInt){
  if(tick?.phase!==DRAGON_HOLDING_PATTERN||tick.fightActive!==true||
     tick.spikeCrystals!==0||typeof nextInt!=="function")return null;
  const {path,position,target,horizontalCollision,verticalCollision}=tick;
  // The actual dragon graph reconstructs non-empty Path instances.
  // Never treat a generic mob having no goal as a completed path.
  if(!path||!Number.isSafeInteger(path.nodeCount)||path.nodeCount<1||
     !Number.isSafeInteger(path.nextNodeIndex)||path.nextNodeIndex<path.nodeCount)return null;
  if(!vector(position)||target!==null&&!vector(target))return null;

  let distance=0;
  if(target!==null){
    const x=position[0]-target[0],y=position[1]-target[1],z=position[2]-target[2];
    distance=x*x+y*y+z*z;
  }
  if(!(distance<100||distance>22500||horizontalCollision===true||verticalCollision===true))return null;
  const bound=3,roll=nextInt(bound);
  if(!Number.isInteger(roll)||roll<0||roll>=bound)throw RangeError("Dragon random source must yield an index in [0,3)");
  return {bound,roll,requestedPhase:roll===0?DRAGON_LANDING_APPROACH:null};
}
