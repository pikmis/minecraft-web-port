// Java Edition 26.4: live neck/head in EnderDragonModel.setupAnim.
// This reads tailpose's existing flight history and livepose's flap clock.
// The body/root and the dragon's movement remain owned by the caller.
import {liveDragonTailSample} from "./dragon-respawn-worker-tailpose.js";
import {liveDragonJawAffine} from "./dragon-respawn-worker-headpose.js";

const f=Math.fround,rad=f(Math.PI/180),tau=f(2*Math.PI),sinScale=10430.378350470453;
const mul=(a,b)=>f(a*b),add=(a,b)=>f(a+b),sub=(a,b)=>f(a-b);
const wrap=a=>{const x=a%360;return x>=180?x-360:x< -180?x+360:x};
const sitting=new Set(["sitting_scanning","sitting_attacking","sitting_flaming"]);
const parts=new Map(Array.from({length:5},(_,i)=>["/neck"+i,i]));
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
const roll=(yaw,reference)=>mul(mul(-wrap(sub(yaw,reference)),rad),1.5);
const altitudePitch=dy=>mul(mul(mul(dy,rad),1.5),5);
// Match the tail's native-to-port heading basis; preserve the baked winding.
const part=(x,y,z,rx,ry,rz)=>({x:-x/16,y:1.5-y/16,z:z/16,r:zyx(-rx,-ry,rz),matrix:null});

export function liveDragonNeckPose(m,flapPose,partial){
  if(!flapPose||!Number.isFinite(flapPose.phase))return null;
  // Landing/launch use a separate podium-distance rule. The current port
  // has no live controller/distance for those phases, keep the old pose there.
  if(m.dragonPhase==="landing"||m.dragonPhase==="takeoff")return null;
  const start=liveDragonTailSample(m,6,partial);
  if(!start)return null;
  const sample=delay=>liveDragonTailSample(m,delay,partial);
  const a=sample(5),b=sample(10),current=sample(0);
  const rollYaw=wrap(add(a.yaw,mul(wrap(sub(a.yaw,b.yaw)),.5)));
  const flap=mul(flapPose.phase,tau),perched=sitting.has(m.dragonPhase);
  let x=0,y=20,z=-12; // native attachment of neck0 in model pixels
  const neck=[];
  for(let i=0;i<5;i++){
    const p=i===0?a:sample(5-i);
    const rx=add(mul(cos(add(mul(i,f(.45)),flap)),f(.15)),altitudePitch(perched?i:f(p.y-start.y)));
    const ry=mul(mul(wrap(sub(p.yaw,start.yaw)),rad),1.5);
    neck.push(part(x,y,z,rx,ry,roll(p.yaw,rollYaw)));
    const cx=cos(rx);
    x=sub(x,mul(mul(sin(ry),cx),10));
    y=add(y,mul(sin(rx),10));
    z=sub(z,mul(mul(cos(ry),cx),10));
  }
  const head=part(x,y,z,altitudePitch(perched?6:0),mul(wrap(sub(current.yaw,start.yaw)),rad),mul(-wrap(sub(current.yaw,rollYaw)),rad));
  return {neck,head,flapPose,jaw:null};
}

function affine(p,px,py,pz){
  if(p.matrix)return p.matrix;
  const {x,y,z,r}=p;
  return p.matrix=[r[0],r[1],r[2],x-r[0]*px-r[1]*py-r[2]*pz,
    r[3],r[4],r[5],y-r[3]*px-r[4]*py-r[5]*pz,
    r[6],r[7],r[8],z-r[6]*px-r[7]*py-r[8]*pz];
}
function combine(a,b){
  const out=[];
  for(let i=0;i<12;i+=4){
    for(let j=0;j<4;j++)out[i+j]=a[i]*b[j]+a[i+1]*b[4+j]+a[i+2]*b[8+j]+(j===3?a[i+3]:0);
  }
  return out;
}

export function liveDragonNeckAffine(pose,path,px,py,pz){
  if(!pose)return null;
  if(path==="/head")return affine(pose.head,px,py,pz);
  if(path==="/head/jaw"){
    // Relative baked jaw hinge is (0,-4,-8)/16 from head. Reuse its
    // tested local pitch (no old parent yaw) and attach the entire head pose.
    return pose.jaw??=combine(affine(pose.head,px,py+.25,pz+.5),liveDragonJawAffine(pose.flapPose,path,px,py,pz,0));
  }
  const p=pose.neck[parts.get(path)];
  return p?affine(p,px,py,pz):null;
}
