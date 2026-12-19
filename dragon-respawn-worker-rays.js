// Java Edition 26.4: EnderDragonRenderer.submit/submitRays, DragonFlightHistory,
// additive_visual_effect/rendertype_lightning. Render-only; no death or ritual logic.
const rad=Math.PI/180,f=Math.fround,tau=f(2*Math.PI),quarter=f(Math.PI/2),halfSqrt3=f(Math.sqrt(3)/2);
const maxRays=60,stride=10,verticesPerRay=9,rayLayer=-24,historyLength=12;
const history=new WeakMap();

// The native renderer resets SingleThreadedRandomSource(432L) every frame.
// Cache its eight samples for each ray: six angles, length, radius.
const profile=(()=>{
  let seed=432n^25214903917n;
  const next=()=>{seed=(seed*25214903917n+11n)&281474976710655n;return Number(seed>>24n)/16777216;};
  return Array.from({length:maxRays},()=>Array.from({length:8},(_,i)=>i<6?f(next()*tau):next()));
})();
function javaYaw(m){
  return Number.isFinite(m.dragonDefeat?.yaw)?m.dragonDefeat.yaw*rad:(m.dir??0)+Math.PI;
}
export function rememberDragonRayPose(m){
  if(m.dragonDefeat?.phase==="death"||!Number.isFinite(m.y))return;
  const yaw=javaYaw(m);
  if(!Number.isFinite(yaw))return;
  let h=history.get(m);
  if(!h){
    h={y:new Float64Array(historyLength).fill(m.y),yaw:new Float64Array(historyLength).fill(yaw),head:-1};
    history.set(m,h);
  }
  h.head=(h.head+1)%historyLength;
  h.y[h.head]=m.y;h.yaw[h.head]=yaw;
}
// World body pose before the seeded ray rotations.
function xyz(x,y,z){
  const a=Math.sin(x),A=Math.cos(x),b=Math.sin(y),B=Math.cos(y),c=Math.sin(z),C=Math.cos(z);
  return [B*C,-B*c,b,A*c+a*b*C,A*C-a*b*c,-a*B,a*c-A*b*C,a*C+A*b*c,A*B];
}
function mul(a,b,out){
  for(let i=0;i<9;i+=3)for(let j=0;j<3;j++)
    out[i+j]=a[i]*b[j]+a[i+1]*b[j+3]+a[i+2]*b[j+6];
  return out;
}
// Match JOML's float half-angle and cosine reconstruction for the seeded
// quaternions. Near pi/2 a full-angle double matrix changes the last rays.
const fp=(a,b)=>f(a*b),add=(a,b)=>f(a+b);
function halfAngle(a){
  const h=f(a*.5),s=f(Math.sin(h)),mag=f(Math.sqrt(f(1-fp(s,s))));
  return [s,add(h,quarter)>=f(Math.PI)?-mag:mag]; // all source half-angles are in [0,5pi/4)
}
function quatXYZ(x,y,z){
  const [a,A]=halfAngle(x),[b,B]=halfAngle(y),[c,C]=halfAngle(z),bc=fp(B,C),BC=fp(b,c),bC=fp(b,C),Bc=fp(B,c);
  return [add(fp(a,bc),fp(A,BC)),add(fp(A,bC),-fp(a,Bc)),add(fp(A,Bc),fp(a,bC)),add(fp(A,bc),-fp(a,BC))];
}
function combine([x,y,z,w],[a,b,c,d]){
  return [
    add(fp(w,a),add(fp(x,d),add(fp(y,c),fp(-z,b)))),
    add(fp(w,b),add(fp(-x,c),add(fp(y,d),fp(z,a)))),
    add(fp(w,c),add(fp(x,b),add(fp(-y,a),fp(z,d)))),
    add(fp(w,d),add(fp(-x,a),add(fp(-y,b),fp(-z,c))))
  ];
}
function qmat([x,y,z,w]){
  const X=fp(x,x),Y=fp(y,y),Z=fp(z,z),W=fp(w,w);
  const xy=2*fp(x,y),xz=2*fp(x,z),yz=2*fp(y,z),zw=2*fp(z,w),yw=2*fp(y,w),xw=2*fp(x,w);
  return [add(add(add(W,X),-Z),-Y),add(xy,-zw),add(xz,yw),
    add(zw,xy),add(add(add(Y,-Z),W),-X),add(yz,-xw),
    add(xz,-yw),add(yz,xw),add(add(add(Z,-Y),-X),W)];
}
const rotations=profile.map(p=>quatXYZ(p[0],p[1],p[2]));
const mix=(old,now,part)=>Number.isFinite(old)?old+(now-old)*part:now;
export function writeDragonRayVertices(m,partial,out){
  if(m?.species!=="ender_dragon"||m.dragonDefeat?.phase!=="death"||!(m.dragonDefeat.ticks>0))return 0;
  partial=Number.isFinite(partial)?Math.min(1,Math.max(0,partial)):0;
  const time=f(f(m.dragonDefeat.ticks+partial)/200);
  const count=Math.floor(f(f(f(time+f(time*time))/2)*maxRays));
  if(!count)return 0;
  const over=time>f(.8)?Math.min(f(f(time-f(.8))/f(.2)),1):0;
  const coreAlpha=Math.floor(f(f(1-over)*255))/255;
  const h=history.get(m),at=n=>(h.head+historyLength-n)%historyLength;
  // Dead dragon model history interpolates with partialTicks=0, sampling delay+1.
  const yaw=h?h.yaw[at(8)]:javaYaw(m),pitch=h?f(f(h.y[at(6)]-h.y[at(11)])*10)*rad:0;
  const body=mul(xyz(0,-yaw,0),xyz(pitch,0,0),new Float64Array(9));
  // RotateY(-yaw) RotateX(pitch) Translate(0,0,1) Scale(-1,-1,1)
  // Translate(0,-1.501,0) Translate(0,-1,-2) -> transformed ray origin.
  const lift=f(f(1.501)+1);
  const x=mix(m.ox,m.x,partial)+body[1]*lift-body[2],
        y=mix(m.oy,m.y,partial)+body[4]*lift-body[5],
        z=mix(m.oz,m.z,partial)+body[7]*lift-body[8];
  for(let row=0;row<9;row+=3){body[row]*=-1;body[row+1]*=-1;}
  let a=0;
  const next=new Float64Array(9),points=new Float64Array(9);
  const required=Math.min(count,maxRays)*verticesPerRay*stride;
  if(out.length<required)throw RangeError("Dragon ray vertex buffer too small");
  const vertex=(x,y,z,inner)=>{
    out[a++]=x;out[a++]=y;out[a++]=z;out[a++]=0;out[a++]=0;out[a++]=rayLayer;
    out[a++]=1;out[a++]=inner?1:0;out[a++]=1;out[a++]=inner?coreAlpha:0;
  };
  for(let i=0;i<count&&i<maxRays;i++){
    const p=profile[i];
    // Native rotates the same pose for every ray (cumulative), not a new identity.
    const q=qmat(combine(rotations[i],quatXYZ(p[3],p[4],f(p[5]+f(time*quarter)))));
    for(let row=0;row<9;row+=3)for(let j=0;j<3;j++)
      next[row+j]=add(add(fp(body[row],q[j]),fp(body[row+1],q[j+3])),fp(body[row+2],q[j+6]));
    body.set(next);
    const length=f(f(f(p[6]*20)+5)+f(over*10)),radius=f(f(f(p[7]*2)+1)+f(over*2));
    const dx=f(halfSqrt3*radius),dz=f(radius/2);
    for(let k=0;k<3;k++){
      const u=k===0?-dx:k===1?dx:0,v=k===2?radius:-dz;
      points[k*3]=x+body[0]*u+body[1]*length+body[2]*v;
      points[k*3+1]=y+body[3]*u+body[4]*length+body[5]*v;
      points[k*3+2]=z+body[6]*u+body[7]*length+body[8]*v;
    }
    for(let k=0;k<3;k++){
      vertex(x,y,z,true);
      let j=k*3;vertex(points[j],points[j+1],points[j+2],false);
      j=((k+1)%3)*3;vertex(points[j],points[j+1],points[j+2],false);
    }
  }
  return a/stride;
}

export function drawDragonDeathRays(t,gl,partial){
  if(!t.end||!t.endFight?.dragon)return 0;
  const m=t.animals.all.get(t.endFight.dragon);
  if(m?.dragonDefeat?.phase!=="death"||!(m.dragonDefeat.ticks>0))return 0;
  // Do not cull at the dragon model's bounding box: a ray can extend beyond it.
  const data=t.dragonRayVertices??=new Float32Array(maxRays*verticesPerRay*stride);
  const count=writeDragonRayVertices(m,partial,data);
  if(!count)return 0;
  // Called within Terrain's depth-tested translucent pass (depth writes already off).
  // WebGL has no Java's OIT subpasses; additive rays don't occlude other surfaces.
  gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE,gl.ZERO,gl.ONE);
  gl.frontFace(gl.CCW);gl.enable(gl.CULL_FACE);
  try{
    t.dragonRayBuffer??=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,t.dragonRayBuffer);
    gl.bufferData(gl.ARRAY_BUFFER,data,gl.STREAM_DRAW,0,count*stride);
    for(let i=0;i<3;i++)gl.vertexAttribPointer(i,i===2?4:3,gl.FLOAT,false,40,i*12);
    gl.drawArrays(gl.TRIANGLES,0,count);
  }finally{
    gl.disable(gl.CULL_FACE);gl.frontFace(gl.CW);
    gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  }
  return count;
}
