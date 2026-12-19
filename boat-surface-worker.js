// Java 26.4 AbstractBoat.checkInWater and the IN_WATER vertical branch of
// floatBoat. Only ridden hulls already floating at the surface use this;
// entry from air, fully submerged hulls, land, and horizontal drive are separate.
const WATER="minecraft:water",BUBBLES="minecraft:bubble_column";
const R=.6875,H=.5625,EPS=.001,F=Math.fround;
const wet=(t,x,y,z)=>{
  const id=t.block(x,y,z);
  return id===WATER||id===BUBBLES||t.isWaterlogged?.(x,y,z);
};
function highestFace(t,x0,y0,z0){
  let face=-Infinity;
  for(let x=Math.floor(x0-R);x<Math.ceil(x0+R);x++)
    for(let y=Math.floor(y0);y<Math.ceil(y0+EPS);y++)
      for(let z=Math.floor(z0-R);z<Math.ceil(z0+R);z++)
        if(wet(t,x,y,z)){
          const h=wet(t,x,y+1,z)?1:F(t.amount(x,y,z)/9);
          face=Math.max(face,F(y+h));
        }
  return face;
}
export function surfaceBoatWaterLevel(t){
  // isUnderwater precedes checkInWater and compares the top + .001.
  if(t.y+H+EPS<highestFace(t,t.x,t.y+H,t.z))return null;
  const level=highestFace(t,t.x,t.y,t.z);
  return t.y<level?level:null;
}
export function mountedSurfaceBoatVelocity(t,dismount=false){
  if(dismount||t.flying||t.riding?.type!=="boat")return null;
  const level=surfaceBoatWaterLevel(t);
  if(level===null)return null;
  const buoyancy=(level-t.y)/H,dy=Number.isFinite(t.dy)?t.dy:0;
  return (dy-.04+buoyancy*(.04/.65))*.75;
}
