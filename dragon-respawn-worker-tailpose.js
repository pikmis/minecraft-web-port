// Java Edition 26.4: live EnderDragon.aiStep, DragonFlightHistory and the
// 12 tail segments of EnderDragonModel.setupAnim. No movement or save changes.
const history=new WeakMap(),f=Math.fround,rad=Math.PI/180,radians=f(rad),tau=f(2*Math.PI);
const mul=(a,b)=>f(a*b),add=(a,b)=>f(a+b),sub=(a,b)=>f(a-b);
const alive=m=>m.species==="ender_dragon"&&!m.dragonDefeat&&!(m.health<=0);
const wrap=a=>{const x=a%360;return x>=180?x-360:x< -180?x+360:x};
const frame=p=>Number.isFinite(p)?f(Math.min(1,Math.max(0,p))):0;
const parts=new Map(Array.from({length:12},(_,i)=>["/tail"+i,i]));

// Sample real height and heading once per live tick, before flight moves.
// Port heading is +Z-forward, whereas Java's dragon moves forward in -Z.
// This 64-entry history is transient and seeded like the native ring.
export function tickLiveDragonTailHistory(m){
  if(!alive(m)||!Number.isFinite(m.y)||!Number.isFinite(m.dir))return;
  const yaw=wrap(f(wrap(m.dir/rad+180)));
  let h=history.get(m);
  if(!h){
    h={y:new Float64Array(64).fill(m.y),yaw:new Float32Array(64).fill(yaw),head:-1};
    history.set(m,h);
  }
  h.head=(h.head+1)&63;
  h.y[h.head]=m.y;
  h.yaw[h.head]=yaw;
}

function read(h,delay,partial){
  const a=(h.head-delay-1)&63,b=(h.head-delay)&63;
  return {y:h.y[a]+partial*(h.y[b]-h.y[a]),
    yaw:add(h.yaw[a],mul(partial,wrap(sub(h.yaw[b],h.yaw[a]))))};
}

export function liveDragonTailSample(m,delay,partial){
  const h=alive(m)&&history.get(m);
  return h&&Number.isInteger(delay)&&delay>=0&&delay<63?read(h,delay,frame(partial)):null;
}

const sinScale=10430.378350470453;
function sinTable(index){
  const i=index&65535;
  if((i&16383)===0)return i===16384?1:i===49152?-1:0;
  return f(Math.sin(i/sinScale));
}
const sin=x=>Math.sign(x)*sinTable(Math.round(Math.abs(x)*sinScale));
const cos=x=>sinTable(Math.round(Math.abs(x)*sinScale)+16384);

function zyx(x,y,z){
  const a=Math.sin(x),A=Math.cos(x),b=Math.sin(y),B=Math.cos(y),c=Math.sin(z),C=Math.cos(z);
  return [C*B,C*b*a-c*A,C*b*A+c*a,c*B,c*b*a+C*A,c*b*A-C*a,-b,B*a,B*A];
}

export function liveDragonTailPose(m,flapPose,partial){
  const h=flapPose&&Number.isFinite(flapPose.phase)&&alive(m)&&history.get(m);
  if(!h)return null;
  partial=frame(partial);
  const a=read(h,5,partial),b=read(h,10,partial),start=read(h,11,partial);
  const rollYaw=wrap(add(a.yaw,mul(wrap(sub(a.yaw,b.yaw)),.5)));
  const flap=mul(flapPose.phase,tau);
  let x=0,y=10,z=60,sway=0; // native tail0 attachment in model pixels
  const bones=[];
  for(let i=0;i<12;i++){
    const p=read(h,12+i,partial);
    sway=add(sway,mul(sin(add(mul(i,f(.45)),flap)),f(.05)));
    const rx=add(sway,mul(mul(mul(f(p.y-start.y),radians),1.5),5));
    const ry=mul(add(mul(wrap(sub(p.yaw,start.yaw)),1.5),180),radians);
    const rz=mul(mul(wrap(sub(p.yaw,rollYaw)),radians),1.5);
    // Port's draw has the native flat heading rotation once +180 is
    // removed from dir, but its baked mesh only reflects Y. For animated
    // pivots reflect X and Y as the native renderer does, so the turn
    // trails the right side. Conjugate rotations to retain winding/UVs.
    bones.push({x:-x/16,y:1.5-y/16,z:z/16,r:zyx(-rx,-ry,rz),matrix:null});
    const cx=cos(rx);
    y=add(y,mul(sin(rx),10));
    z=sub(z,mul(mul(cos(ry),cx),10));
    x=sub(x,mul(mul(sin(ry),cx),10));
  }
  return bones;
}

export function liveDragonTailAffine(pose,path,px,py,pz){
  const bone=pose?.[parts.get(path)];
  if(!bone)return null;
  // Each exported path's two cubes share one pivot.
  if(bone.matrix)return bone.matrix;
  const {x,y,z,r}=bone;
  return bone.matrix=[r[0],r[1],r[2],x-r[0]*px-r[1]*py-r[2]*pz,
    r[3],r[4],r[5],y-r[3]*px-r[4]*py-r[5]*pz,
    r[6],r[7],r[8],z-r[6]*px-r[7]*py-r[8]*pz];
}
