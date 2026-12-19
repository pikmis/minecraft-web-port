// Java Edition 26.4: EnderDragonModel rotates the jaw child around X using
// the same flap phase as the wings. Preserve this port's heading and head pose.
const f=Math.fround,tau=f(Math.PI*2),sinScale=10430.378350470453;

export function liveDragonJawAngle(pose){
  if(!pose)return 0;
  const phase=f(pose.phase*tau),n=Math.round(Math.abs(phase)*sinScale)&65535;
  const s=(n&16383)===0?(n===16384?1:n===49152?-1:0):f(Math.sin(n/sinScale));
  return f(f(1+Math.sign(phase)*s)*f(.2));
}

export function liveDragonJawAffine(pose,path,x,y,z,headYaw){
  if(!pose||path!=="/head/jaw")return null;
  // Baked Y-up coordinates invert the native jaw X rotation. The hinge
  // is .5 blocks forward of the head pivot (jaw child offset dz=-8/16).
  // Apply local jaw pitch first, then the existing parent head yaw.
  const a=-liveDragonJawAngle(pose),c=Math.cos(a),s=Math.sin(a),C=Math.cos(headYaw),S=Math.sin(headYaw);
  const jx=x+.5*S,jz=z+.5-.5*C;
  const r01=-S*s,r02=-S*c,r21=C*s,r22=C*c;
  return [C,r01,r02,jx-C*x-r01*y-r02*z,
    0,c,-s,y-c*y+s*z,S,r21,r22,jz-S*x-r21*y-r22*z];
}
