// Java 26.4 AbstractBoat.isUnderwater / floatBoat: unoccupied hull covered by water.
// Dry, partially immersed, and first air-entry ticks retain the existing surface path.
const WATER="minecraft:water",R=.6875,H=.5625,EPS=.001;
const cameFromAir=new WeakSet();
const wet=(t,x,y,z)=>t.block(x,y,z)===WATER||t.isWaterlogged?.(x,y,z);
function surface(t,x,y,z){
  if(!wet(t,x,y,z))return -Infinity;
  // FlowingFluid.getHeight is float; Java's subsequent int + float is also float.
  const h=wet(t,x,y+1,z)?1:Math.fround(t.amount(x,y,z)/9);
  return Math.fround(y+h);
}
function classify(t,v,atTop){
  const level=v.y+(atTop?H:0),threshold=level+(atTop?EPS:0);
  let result=null;
  for(let x=Math.floor(v.x-R);x<Math.ceil(v.x+R);x++)
    for(let y=Math.floor(level);y<Math.ceil(level+EPS);y++)
      for(let z=Math.floor(v.z-R);z<Math.ceil(v.z+R);z++){
        if(!(threshold<surface(t,x,y,z)))continue;
        if(!atTop)return "IN_WATER";
        // Full-strength falling water (amount 8 but a flow entry) is not a source.
        if(t.flow?.has(x+","+y+","+z)&&t.block(x,y,z)===WATER)return "UNDER_FLOWING_WATER";
        result="UNDER_WATER";
      }
  return result;
}
export function coveredBoatStatus(t,v){return classify(t,v,true);}
export function tickCoveredIdleBoat(t,v){
  const mode=coveredBoatStatus(t,v);
  if(!mode){
    if(!classify(t,v,false)&&t.canPlaceBoat([v.x,v.y-.001,v.z],v))cameFromAir.add(v);
    else cameFromAir.delete(v);
    return false;
  }
  if(cameFromAir.delete(v))return false;
  const old=Number.isFinite(v.dy)?v.dy:0;
  // Java stores buoyancy from the float literal 0.01F, not the double 0.01.
  const dy=mode==="UNDER_FLOWING_WATER"?old-7e-4:
    (old-.04+Math.fround(.01)*(.04/.65))*.75;
  // Use the port's actual block and entity collision shapes (including slabs);
  // sample through the path so even a fast motion cannot jump a blocking voxel.
  const bound=Math.max(1,(t.maxY??320)-(t.source?.minY??-64)+1);
  const target=v.y+Math.max(-bound,Math.min(bound,dy));
  const start=v.y,n=Math.max(1,Math.ceil(Math.abs(target-start)/.25));
  let clear=start;
  for(let i=1;i<=n;i++){
    const next=start+(target-start)*i/n;
    if(t.canPlaceBoat([v.x,next,v.z],v)){clear=next;continue;}
    let blocked=next;
    for(let j=0;j<20;j++){
      const mid=(clear+blocked)/2;
      if(t.canPlaceBoat([v.x,mid,v.z],v))clear=mid;else blocked=mid;
    }
    v.y=clear;v.dy=0;return true;
  }
  v.y=target;v.dy=dy;return true;
}
