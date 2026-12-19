// Java 26.4 solo paddle turns on a calm water surface (no W/S).
// Reuse the native float/trig controller and the still-water eligibility test.
// Keep the browser port's existing rider-camera relation; no current/vertical change.
import {dryBoatDriveVector as driveVector} from "./boat-ice-worker.js";
import {mountedStillBoatPaddle} from "./boat-paddle-worker.js";

const DRAG=Math.fround(.9),NO_KEYS=new Set();
// Entity saves yaw but AbstractBoat does not save deltaRotation. Keep it
// runtime-only, with identity tracking to prevent leaking to another hull.
const turns=new WeakMap();
export function mountedStillBoatSteer(t,keys,hasSurface,straight){
  const boat=t.riding,last=turns.get(t);
  if(!hasSurface||boat?.type!=="boat"||keys.has("KeyW")||keys.has("KeyS")){
    turns.delete(t);return null;
  }
  const rotation=last?.boat===boat?last.rotation:0;
  if(!rotation&&!keys.has("KeyA")&&!keys.has("KeyD")){
    turns.delete(t);return null;
  }
  if(!straight&&!mountedStillBoatPaddle(t,NO_KEYS,true)){
    turns.delete(t);return null;
  }
  const next=driveVector(t.dx,t.dz,t.yaw,rotation,DRAG,keys);
  turns.set(t,{boat,rotation:next.rotation});
  return next;
}
