// Java 26.4 Entity.handleOnInsideBubbleColumn, in a simple upward shaft.
// Apply AFTER survival water travel, once per precisely intersected source
// cell. No exposed-surface, mixed/downward, breathing, audio or particles.
const BUBBLE="minecraft:bubble_column",WATER="minecraft:water";
const R=Math.fround(.6)/2,EPS=Math.fround(1e-5),WATER_DRAG=Math.fround(.8);
const lo=n=>Math.floor(n-R+EPS),hi=n=>Math.ceil(n+R-EPS);

export function immersedUpBubbleContacts(t){
  if(typeof t.bubbleColumnStateAt!=="function"||!t.inWater(t.y+t.eyeHeight))return 0;
  const x0=lo(t.x),x1=hi(t.x),z0=lo(t.z),z1=hi(t.z);
  const old=t.old;
  // This case samples precise target cells. Swept multi-axis boundary
  // intersections and fast travel are outside this isolated shaft path.
  if(old&&(lo(old[0])!==x0||hi(old[0])!==x1||lo(old[2])!==z0||hi(old[2])!==z1||Math.abs(old[1]-t.y)>=1-EPS))return 0;
  const low=Math.floor(t.y+EPS),high=Math.ceil(t.y+Math.fround(t.bodyHeight)-EPS);
  let count=0;
  for(let x=x0;x<x1;x++)for(let y=low;y<high;y++)for(let z=z0;z<z1;z++){
    const s=t.bubbleColumnStateAt(x,y,z);
    if(s?.id!==BUBBLE)continue;
    if(s.properties!=="drag=false"||s.fluidState?.id!==WATER||s.fluidState.source!==true||
      s.fluidState.amount!==8||t.block(x,y,z)!==WATER||t.amount(x,y,z)!==8||t.flow?.has(x+","+y+","+z))return 0;
    // Leave the entire exposed/surface or mixed-direction tick alone.
    if(t.block(x,y+1,z)!==WATER||t.bubbleColumnStateAt(x,y+1,z)?.properties==="drag=true")return 0;
    count++;
  }
  return count;
}

export function liftInsideUpBubble(dy,count){
  for(let i=0;i<count;i++)dy=Math.min(.7,dy+.06);
  return dy;
}
export function tickImmersedUpBubblePlayer(t,wet,sprinting,postMoveDy,travelDy){
  if(!wet||sprinting||t.creative||t.flying||t.riding||!Number.isFinite(postMoveDy)||!Number.isFinite(travelDy)||
    t.statusEffects?.["minecraft:slow_falling"]?.duration>0||t.statusEffects?.["minecraft:levitation"]?.duration>0)return false;
  const n=immersedUpBubbleContacts(t);
  if(!n)return false;
  // Only for this ordinary default-gravity water path: use Java's FLOAT
  // Water drag and getFluidFallingAdjustedMovement before applying the
  // block effect. Unrelated water travel is not changed.
  const slowed=postMoveDy*WATER_DRAG,gravity=.08/16;
  const dy=travelDy<=0&&Math.abs(slowed-.005)>=.003&&Math.abs(slowed-gravity)<.003?-.003:slowed-gravity;
  t.dy=liftInsideUpBubble(dy,n);
  t.fallDistance=0;
  return true;
}
