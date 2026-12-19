// Java 26.4 AbstractBoat.floatBoat dry descent: default gravity .04,
// no vertical .98 multiplier/terminal clamp, plain landing clips Y without
// destroying the hull. Fluids, upward impulses, and special surfaces keep
// their existing paths. This changes neither horizontal nor ridden movement.
const R=.6875,H=.5625,EPS=.001;
const fluids=new Set(["minecraft:water","minecraft:lava","minecraft:bubble_column","minecraft:powder_snow"]);
function dryPath(t,v,nextY){
  for(let x=Math.floor(v.x-R);x<v.x+R;x++)for(let z=Math.floor(v.z-R);z<v.z+R;z++){
    if(t.noise&&!t.noise.hasBlockColumn(x,z))return false;
    for(let y=Math.floor(nextY)-1;y<Math.ceil(v.y+H)+1;y++){
      const id=t.block(x,y,z);
      if(fluids.has(id)||id==="minecraft:slime_block"||id==="minecraft:honey_block"||
        id.endsWith("_bed")||t.isWaterlogged?.(x,y,z))return false;
    }
  }
  return true;
}
export function tickEmptyDryBoatFall(t,v){
  if(v?.type!=="boat"||v===t.riding)return false;
  const old=Number.isFinite(v.dy)?v.dy:0;
  if(old>0)return false;
  const dy=old-.04,nextY=v.y+dy;
  const bound=(t.maxY??320)-(t.source?.minY??-64)+1;
  if(-dy>bound||!Number.isFinite(nextY))return false;
  const clear=y=>t.canPlaceBoat([v.x,y,v.z],v);
  if(!clear(v.y)||!clear(v.y-EPS)||!dryPath(t,v,nextY))return false;
  const n=Math.max(1,Math.ceil(-dy/.25));
  let high=v.y;
  for(let i=1;i<=n;i++){
    const probe=v.y+dy*i/n;
    if(clear(probe)){high=probe;continue;}
    let low=probe;
    for(let j=0;j<20;j++){
      const m=(high+low)*.5;
      if(clear(m))high=m;else low=m;
    }
    v.y=high;v.dy=0;return true;
  }
  v.y=nextY;v.dy=dy;return true;
}
