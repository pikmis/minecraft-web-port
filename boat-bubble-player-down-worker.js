// Java 26.4 Entity.handleOnInsideBubbleColumn in an ordinary submerged
// magma shaft: apply the impulse once per precisely intersected source cell.
const BUBBLE="minecraft:bubble_column",WATER="minecraft:water";
const HALF=Math.fround(.6)/2,EPS=Math.fround(1e-5),WATER_DRAG=Math.fround(.8);
const boxLo=n=>Math.floor(n-HALF+EPS),boxHi=n=>Math.ceil(n+HALF-EPS);

export function immersedDownBubbleContacts(t){
  if(typeof t.bubbleColumnStateAt!=="function"||!t.inWater(t.y+t.eyeHeight))return 0;
  const x0=boxLo(t.x),x1=boxHi(t.x),z0=boxLo(t.z),z1=boxHi(t.z),old=t.old;
  // A short in-column move only; do not approximate multi-axis swept or fast intersections.
  if(!old||boxLo(old[0])!==x0||boxHi(old[0])!==x1||boxLo(old[2])!==z0||boxHi(old[2])!==z1||
     Math.hypot(t.x-old[0],t.y-old[1],t.z-old[2])>0.9999900000002526)return 0;
  const y0=Math.floor(t.y+EPS),y1=Math.ceil(t.y+Math.fround(t.bodyHeight)-EPS);
  let count=0;
  for(let x=x0;x<x1;x++)for(let y=y0;y<y1;y++)for(let z=z0;z<z1;z++){
    const c=t.bubbleColumnStateAt(x,y,z);
    if(c?.id!==BUBBLE)continue;
    const fluid=c.fluidState;
    if(c.properties!=="drag=true"||fluid?.id!==WATER||fluid.source!==true||fluid.amount!==8)return 0;
    // Keep the exposed top, solid ceiling and neighboring mixed directions separate.
    if(t.block(x,y+1,z)!==WATER||t.bubbleColumnStateAt(x,y+1,z)?.properties==="drag=false")return 0;
    count++;
  }
  return count;
}

export function sinkInsideDownBubble(dy,count){
  for(let i=0;i<count;i++)dy=Math.max(-.3,dy-.03);
  return dy;
}

export function tickImmersedDownBubblePlayer(t,wet,sprinting,postMoveDy,travelDy){
  if(!wet||sprinting||t.creative||t.flying||t.riding||t.grounded||!(t.health>0)||
     !Number.isFinite(postMoveDy)||!Number.isFinite(travelDy)||
     t.statusEffects?.["minecraft:slow_falling"]?.duration>0||t.statusEffects?.["minecraft:levitation"]?.duration>0)return false;
  const count=immersedDownBubbleContacts(t);
  if(!count)return false;
  // Use native float WATER drag and default fluid gravity only for this branch.
  const slowed=postMoveDy*WATER_DRAG,g=.08/16;
  const dy=travelDy<=0&&Math.abs(slowed-.005)>=.003&&Math.abs(slowed-g)<.003?-.003:slowed-g;
  t.dy=sinkInsideDownBubble(dy,count);
  t.fallDistance=0;
  return true;
}
