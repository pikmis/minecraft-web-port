// Java Edition 26.4 EnderDragonModel.setupAnim: flap-induced bob only.
// Normalize to the native zero-bob pose so the installed model origin and
// fixed source offsets remain unchanged. The caller's root pitch follows.
const f=Math.fround,tau=f(2*Math.PI),rad=f(Math.PI/180),sinScale=10430.378350470453;
function sin(x){
  const n=Math.round(Math.abs(x)*sinScale)&65535;
  const s=(n&16383)===0?(n===16384?1:n===49152?-1:0):f(Math.sin(n/sinScale));
  return Math.sign(x)*s;
}
export function liveDragonBodyBob(flapPose){
  if(!flapPose||!Number.isFinite(flapPose.phase))return null;
  const t=f(f(flapPose.phase*tau)-1),wave=f(sin(t)+1);
  const bounce=f(f(f(wave*wave)+f(wave*2))*f(.05));
  if(!bounce)return null;
  const angle=f(f(bounce*2)*rad);
  const cos=Math.cos(angle),s=-Math.sin(angle); // conjugate X rotation by the Y-up bake
  const lift=-(f(bounce-2)+2); // native Y is down; remove its neutral translation
  // The unposed Java model origin Y=0 exported as port Y=1.5 blocks.
  return {bounce,angle,lift,cos,s,dy:1.5*(1-cos)+lift,dz:-1.5*s};
}
