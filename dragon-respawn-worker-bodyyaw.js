// Java Edition 26.4 EnderDragonRenderer.submit: rotate the live drawn
// dragon by the interpolated yaw sample seven ticks back. Never set dir.
import {liveDragonTailSample} from "./dragon-respawn-worker-tailpose.js";
const f=Math.fround,rad=f(Math.PI/180);

export function liveDragonBodyYaw(m,partial){
  const sample=liveDragonTailSample(m,7,partial);
  if(!sample)return null; // unseeded/new or defeated dragon: keep the old render basis
  const yaw=sample.yaw,angle=f(-yaw*rad);
  // Renderer calls rotate Y by -yaw. The port's body helper writes
  // (-x*C + z*S, -x*S - z*C), so use -cos and +sin of this angle.
  return {yaw,C:-Math.cos(angle),S:Math.sin(angle)};
}
