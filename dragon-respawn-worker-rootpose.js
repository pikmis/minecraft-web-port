// Java Edition 26.4 EnderDragonRenderer.submit: the live history-derived
// pitch only. Existing entity origin, neutral mesh, yaw and bone poses stay.
import {liveDragonTailSample} from "./dragon-respawn-worker-tailpose.js";
const f=Math.fround,rad=f(Math.PI/180);

export function liveDragonRootPitch(m,partial){
  const front=liveDragonTailSample(m,5,partial);
  if(!front)return null; // no sample, not the live dragon, or defeated
  const rear=liveDragonTailSample(m,10,partial);
  const degrees=f(f(front.y-rear.y)*10);
  if(!degrees||!Number.isFinite(degrees))return null;
  const radians=f(degrees*rad);
  return {degrees,cos:Math.cos(radians),sin:Math.sin(radians)};
}

export function putLiveDragonPitchedVertex(out,at,pitch,side,up,back,x,y,z,cosYaw,sinYaw){
  // Native operation order is heading around Y, then pitch around X.
  // 'up' and 'back' are neutral positions relative to this entity's
  // origin after the mesh pose, rather than offsets from each bone hinge.
  const forward=up*pitch.sin+back*pitch.cos;
  out[at]=x+(-side*cosYaw+forward*sinYaw);
  out[at+1]=y+(up*pitch.cos-back*pitch.sin);
  out[at+2]=z+(-side*sinYaw-forward*cosYaw);
}
