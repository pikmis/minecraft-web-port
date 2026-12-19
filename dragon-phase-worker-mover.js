// Java 26.4 target-motion arithmetic for an isolated, proven clear lane.
// Only the holding-pattern / final-landing speeds and a *resolved*
// post-phase target. This does not select phases, place actors, derive
// collision flags, or treat a compatible path as native.
const f=Math.fround,RAD=f(Math.PI/180),DEG=f(180/f(Math.PI)),EPS=f(1e-5),SIN_SCALE=10430.378350470453;
const asBits=new DataView(new ArrayBuffer(8));
const biasBits=4805340802404319232n,magic=6910469410427058090n;
asBits.setBigInt64(0,biasBits);
const FRAC_BIAS=asBits.getFloat64(0);
const asinTab=Array.from({length:257},(_,i)=>Math.asin(i/256));
const cosTab=asinTab.map(a=>Math.cos(a));
const vec=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
const finite32=x=>Number.isFinite(x)&&f(x)===x;
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const clamp=(x,lo,hi)=>Math.min(Math.max(x,lo),hi);
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
const minus=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const norm=v=>{
  const d=Math.sqrt(dot(v,v));
  return d<EPS?[0,0,0]:[v[0]/d,v[1]/d,v[2]/d];
};
export function wrapNativeDragonYaw(a){
  if(!finite32(a))return null;
  const r=f(a%360);
  return r>=180?f(r-360):r< -180?f(r+360):r;
}
function wave(i){
  const k=i&65535;
  if(k===0||k===32768)return 0;
  if(k===16384)return 1;
  if(k===49152)return -1;
  return f(Math.sin(k/SIN_SCALE));
}
function trig(angle){
  const n=Math.abs(angle)*SIN_SCALE;
  if(!Number.isFinite(n)||n>Number.MAX_SAFE_INTEGER-16385)return null;
  return [wave(Math.trunc(n+.5))*(angle<0?-1:1),wave(Math.trunc(n+16384+.5))];
}
function nativeAtan2(y,x){
  const squared=x*x+y*y,negativeY=y<0,negativeX=x<0;
  if(!Number.isFinite(squared))return NaN;
  if(negativeY)y=-y;
  if(negativeX)x=-x;
  const steep=y>x;
  if(steep)[x,y]=[y,x];
  asBits.setFloat64(0,squared);
  asBits.setBigInt64(0,magic-(asBits.getBigInt64(0)>>1n));
  const inv=asBits.getFloat64(0);
  const inverseSqrt=inv*(1.5-(.5*squared)*inv*inv);
  x*=inverseSqrt;
  y*=inverseSqrt;
  const biased=FRAC_BIAS+y;
  asBits.setFloat64(0,biased);
  const index=asBits.getInt32(4);
  const phi=asinTab[index],c=cosTab[index],s=biased-FRAC_BIAS;
  const sd=y*c-x*s;
  let theta=phi+(6+sd*sd)*sd*.16666666666666666;
  if(steep)theta=Math.PI/2-theta;
  if(negativeX)theta=Math.PI-theta;
  if(negativeY)theta=-theta;
  return theta;
}

export function stepNativeDragonClearTargetMotion(frame){
  const {root,delta,yaw,yRotA,inWall,phase,target}=frame??{};
  if(!vec(root)||!vec(delta)||!vec(target)||!finite32(yaw)||!finite32(yRotA)||inWall!==false||
     (phase!=="holding_pattern"&&phase!=="landing"))return null;
  const [x,y,z]=minus(target,root),to=[x,y,z],d2=dot(to,to);
  if(!Number.isFinite(d2)||(phase==="landing"&&d2<1))return null;
  const max=phase==="landing"?1.5:f(.6),horizontal=Math.sqrt(x*x+z*z);
  const toY=horizontal>0?clamp(y/horizontal,-max,max):y;
  const accelerated=add(delta,[0,toY*.1,0]),vy=accelerated[1];
  const d=wrapNativeDragonYaw(yaw),theta=trig(f(d*RAD));
  if(!theta||!Number.isFinite(vy))return null;
  const [s0,c0]=theta,aim=norm(to),dir=norm([s0,vy,-c0]);
  const toward=Math.max(f(f(f(dot(dir,aim))+.5)/1.5),0);
  let turned=d,momentum=yRotA,turnDelta=null,turnSpeed=null;
  if(Math.abs(x)>EPS||Math.abs(z)>EPS){
    const targetAngle=f(nativeAtan2(x,z));
    const yawError=wrapNativeDragonYaw(f(f(180-f(targetAngle*DEG))-d));
    if(yawError===null)return null;
    turnDelta=clamp(yawError,-50,50);
    const rotSpeed=f(f(Math.sqrt(delta[0]*delta[0]+delta[2]*delta[2]))+1);
    const capped=Math.min(rotSpeed,40);
    turnSpeed=phase==="landing"?f(capped/rotSpeed):f(f(f(.7)/capped)/rotSpeed);
    momentum=f(f(yRotA*f(.8))+f(turnDelta*turnSpeed));
    turned=f(d+f(momentum*f(.1)));
  }
  const span=f(2/(d2+1)),speed=f(f(.06)*f(f(toward*span)+f(1-span)));
  const newTheta=trig(f(turned*RAD));
  if(!newTheta)return null;
  const [s1,c1]=newTheta;
  // Exact Entity.getInputVector applied to (0,0,-1).
  const zx=0*speed,zz=-1*speed;
  const stride=[zx*c1-zz*s1,zx,zz*c1+zx*s1];
  const move=add(accelerated,stride),next=add(root,move);
  const actual=norm(move),slide=.8+.15*(dot(actual,dir)+1)/2;
  const carry=[move[0]*slide,move[1]*f(.91),move[2]*slide];
  if(!vec(next)||!vec(carry)||!vec(move))return null;
  return {root:next,delta:carry,yaw:turned,yRotA:momentum,move,stride,turnDelta,turnSpeed};
}
