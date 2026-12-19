// Java 26.4 BoatItem.use: a pickable living mob whose box contains the
// camera makes the hand action PASS, independently of the proposed hull.
const f=Math.fround;
export function boatPlacementEyeInMob(t){
  const px=t.x,py=t.y+f(t.eyeHeight),pz=t.z;
  if(![px,py,pz].every(Number.isFinite))return false;
  for(const m of t.animals?.active??[]){
    if(!m||m.removed||m.health<=0||m.species==="ender_dragon"||
       ![m.x,m.y,m.z,m.w,m.h].every(Number.isFinite)||m.w<=0||m.h<=0)continue;
    const r=f(m.w)/2,h=f(m.h);
    // Ordinary living mobs inherit native getPickRadius()==0. The containing
    // raw box necessarily passes the swept, inflated player broad-phase.
    if(px>=m.x-r&&px<m.x+r&&py>=m.y&&py<m.y+h&&pz>=m.z-r&&pz<m.z+r)return true;
  }
  return false;
}
