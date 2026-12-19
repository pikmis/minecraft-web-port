// Java Edition 26.4 LivingEntity.applyItemBlocking, Entity.calculateViewVector,
// Mth lookups, BlocksAttacks.DamageReduction and AbstractArrow's hit source.
const F=Math.fround,RAD=F(Math.PI/180),SINE_INDEX=10430.378350470453;
const BLOCK_ANGLE=F(RAD*90),NORMALIZE_MIN=F(1e-5),EPS=1e-7;
function tableSine(i){
  // Read an entry from the equivalent 26.4 sin table on demand, including its exact axes.
  i&=65535;
  if(i===0||i===32768)return 0;
  if(i===16384)return 1;
  if(i===49152)return -1;
  return F(Math.sin(i/SINE_INDEX));
}
export function shieldSourceInFront(t,point){
  if(!Number.isFinite(point?.x)||!Number.isFinite(point?.z))return false;
  const x=point.x-t.x,z=point.z-t.z,n=Math.sqrt(x*x+z*z);
  const a=F(-F(t.yaw)*RAD),index=Math.abs(a)*SINE_INDEX;
  const viewX=(a<0?-1:1)*tableSine(Math.trunc(index+.5));
  const viewZ=tableSine(Math.trunc(index+16384+.5));
  const angle=Math.acos(n<NORMALIZE_MIN?0:x/n*viewX+z/n*viewZ);
  // Java rejects strictly greater angles. Due to the float limit, pi/2 itself
  // (sideways and a normalized zero horizontal vector) is always in the sector.
  return !(angle>BLOCK_ANGLE);
}
function clipEntry(from,delta,lo,hi){
  let nearest=1;
  for(let i=0;i<3;i++){
    const d=delta[i];
    if(Math.abs(d)<=EPS)continue;
    const k=(i+1)%3,l=(i+2)%3;
    const u=((d>0?lo[i]:hi[i])-from[i])/d;
    if(u<=0||u>=nearest)continue;
    const q=from[k]+u*delta[k],r=from[l]+u*delta[l];
    if(q>lo[k]-EPS&&q<hi[k]+EPS&&r>lo[l]-EPS&&r<hi[l]+EPS)nearest=u;
  }
  return nearest<1?{x:from[0]+delta[0]*nearest,y:from[1]+delta[1]*nearest,z:from[2]+delta[2]*nearest}:null;
}
export function shieldArrowHitSource(t,a,canReach){
  // The main browser collision decides whether damage happens. Only refine the
  // hit direction for a shield: exact segment entry, then age-inflated entry.
  // Stop the refinement at solid voxels rather than projecting through blocks.
  const from=[a.ox,a.oy,a.oz],delta=[a.vx,a.vy,a.vz],w=F(.6)/2;
  const lo=[t.x-w,t.y,t.z-w],hi=[t.x+w,t.y+F(t.bodyHeight),t.z+w];
  const exact=clipEntry(from,delta,lo,hi);
  if(exact&&canReach(exact))return exact;
  const margin=F(Math.max(0,Math.min(F(.3),F((a.age-2)/20))));
  if(margin>0){
    const outside=clipEntry(from,delta,lo.map(x=>x-margin),hi.map(x=>x+margin));
    if(outside&&canReach(outside))return outside;
  }
  // Existing browser-only collision (e.g. already inside an AABB): use its
  // accepted substep, never the arrow's preceding tick or the shooter's feet.
  return {x:a.x,y:a.y,z:a.z};
}
