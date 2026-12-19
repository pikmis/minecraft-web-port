// Java Edition 26.4: EnderDragon.aiStep flap time and the two articulated
// sections per wing in EnderDragonModel.setupAnim. Does not change AI or other bones.
const cycle=new WeakMap(),f=Math.fround,tau=f(Math.PI*2),sinScale=10430.378350470453;
const sitting=new Set(["sitting_scanning","sitting_attacking","sitting_flaming"]);
const alive=m=>m.species==="ender_dragon"&&!m.dragonDefeat&&!(m.health<=0);
const displacement=(a,b)=>Number.isFinite(a)&&Number.isFinite(b)?a-b:0;

export function tickLiveDragonWingPose(m){
  if(!alive(m))return;
  const before=cycle.get(m)?.current??0;
  // The port has position deltas, not the native dragon controller's velocity.
  const dx=displacement(m.x,m.ox),dy=displacement(m.y,m.oy),dz=displacement(m.z,m.oz);
  const base=f(f(.2)/f(f(f(Math.hypot(dx,dz))*10)+1));
  const flap=f(base*f(2**dy));
  const increment=sitting.has(m.dragonPhase)?f(.1):m.inWall?f(flap*.5):flap;
  const proposed=f(before+increment);
  // A teleported animation origin is not a physical vertical movement.
  const current=Number.isFinite(proposed)?proposed:before;
  cycle.set(m,{before,current});
  return current;
}

// Mth.sin/cos quantize to 65536 entries; compute only the sampled index.
function sineIndex(n){
  const i=n&65535;
  if((i&16383)===0)return i===16384?1:i===49152?-1:0;
  return f(Math.sin(i/sinScale));
}
const sin=x=>Math.sign(x)*sineIndex(Math.round(Math.abs(x)*sinScale));
const cos=x=>sineIndex(Math.round(Math.abs(x)*sinScale)+16384);
export function liveDragonWingPose(m,partial){
  if(!alive(m))return null;
  const {before,current}=cycle.get(m)??{before:0,current:0};
  partial=Number.isFinite(partial)?f(Math.min(1,Math.max(0,partial))):0;
  const phase=f(before+f(partial*f(current-before))),angle=f(phase*tau);
  return {phase,x:f(f(.125)-f(cos(angle)*f(.2))),y:-.25,
    z:-f(f(sin(angle)+f(.125))*f(.8)),tip:f(f(sin(f(angle+2))+.5)*.75),parts:new Map()};
}

// The baked port mesh stores Y up: export used (x,1.5-y,z). Conjugating
// native Rz*Ry*Rx by that reflection negates X and Z rotation angles.
function zyx(x,y,z){
  const a=Math.sin(x),A=Math.cos(x),b=Math.sin(y),B=Math.cos(y),c=Math.sin(z),C=Math.cos(z);
  return [C*B,C*b*a-c*A,C*b*A+c*a,c*B,c*b*a+C*A,c*b*A-C*a,-b,B*a,B*A];
}
export function liveDragonWingAffine(pose,path,x,y,z){
  if(!pose)return null;
  const left=path==="/body/left_wing"||path==="/body/left_wing/left_wing_tip",
        right=path==="/body/right_wing"||path==="/body/right_wing/right_wing_tip";
  if(!left&&!right)return null;
  const found=pose.parts.get(path);
  if(found)return found;
  const side=left?1:-1,child=path.endsWith("_tip"),r=zyx(-pose.x,pose.y*side,-pose.z*side);
  // Native tip is 56 pixels down its parent bone; its hinge moves with the parent.
  const offset=child?side*3.5:0;
  const tipAngle=child?-pose.tip*side:0,T=Math.cos(tipAngle),s=Math.sin(tipAngle);
  const o=[x-offset+r[0]*offset,y+r[3]*offset,z+r[6]*offset],matrix=new Float64Array(12);
  for(let i=0;i<3;i++){
    const j=i*3,a=i*4;
    matrix[a]=r[j]*T+r[j+1]*s;matrix[a+1]=-r[j]*s+r[j+1]*T;matrix[a+2]=r[j+2];
    matrix[a+3]=o[i]-matrix[a]*x-matrix[a+1]*y-matrix[a+2]*z;
  }
  pose.parts.set(path,matrix);
  return matrix;
}
