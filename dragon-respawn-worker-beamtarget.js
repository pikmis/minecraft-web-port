// Java Edition 26.4: EndCrystalRenderer first translates to Vec3.atCenterOf
// (beamTarget). EnderDragonRenderer.submitCrystalBeams then translates the
// geometry by +2 on Y. Only the ritual's explicit target needs this offset;
// the crystal endpoint already incorporates +2 into the existing bob.
export function ritualBeamStart([x,y,z]){
  return [x+.5,y+2.5,z+.5];
}
