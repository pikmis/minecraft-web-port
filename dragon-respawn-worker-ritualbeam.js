// Java Edition 26.4, EndCrystalRenderer -> EnderDragonRenderer.submitCrystalBeams:
// the narrow target ring is opaque black, the wide crystal ring opaque white.
// Each UV wrapping split must sample the same continuous axial interpolation.
export function ritualBeamColor(distance,length){
  const level=length>0?Math.max(0,Math.min(1,distance/length)):0;
  return [level,level,level];
}
