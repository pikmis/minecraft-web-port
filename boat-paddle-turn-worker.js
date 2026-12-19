// Combine the previously verified calm-water straight and solo-turn paths.
// The turn owns one angular-velocity state; resolve its new heading first,
// then add longitudinal thrust in that heading to the *old* damped velocity.
import {dryBoatDriveVector as driveVector} from "./boat-ice-worker.js";
import {mountedStillBoatPaddle as straightPaddle} from "./boat-paddle-worker.js";
import {mountedStillBoatSteer as soloSteer} from "./boat-steer-worker.js";

const DRAG=Math.fround(.9);
const hasStroke=k=>k.has("KeyW")||k.has("KeyS");
const hasTurn=k=>k.has("KeyA")||k.has("KeyD");
const strokeKeys=k=>({has:key=>(key==="KeyW"||key==="KeyS")&&k.has(key)});
const turnKeys=k=>({has:key=>(key==="KeyA"||key==="KeyD")&&k.has(key)});

function mountedStillBoatPaddle(t,keys,hasSurface){
  // Let the same source-water gate admit a simultaneous forward/turn stroke,
  // but leave the ordinary A/D-only and W/S-only call paths alone.
  return straightPaddle(t,hasStroke(keys)&&hasTurn(keys)?strokeKeys(keys):keys,hasSurface);
}
function mountedStillBoatSteer(t,keys,hasSurface,stroke){
  if(!stroke||!hasStroke(keys))return soloSteer(t,keys,hasSurface,stroke);
  // Pass only the turn input to the established angular state. This keeps
  // angular coast when A/D is released and W remains held. The solo turn's
  // provisional .005 impulse is not applied on a longitudinal stroke.
  const turn=soloSteer(t,turnKeys(keys),hasSurface,stroke);
  if(!turn)return null;
  const {dx,dz}=driveVector(t.dx,t.dz,turn.yaw,0,DRAG,strokeKeys(keys));
  // The straight path supplies a fresh frame; both seams now see the same
  // amended velocity and no base-player boost or second water drag is added.
  stroke.dx=dx;stroke.dz=dz;
  return {...turn,dx,dz};
}

export const combinedCalmBoatDrive=Object.freeze({mountedStillBoatPaddle,mountedStillBoatSteer});
