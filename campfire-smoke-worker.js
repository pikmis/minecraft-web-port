// 26.4 CampfireBlockEntity.particleTick and CampfireSmokeParticle.
// Main plume only, from existing ordinary campfire state. Not saved or cooked.
const CAMPFIRE="minecraft:campfire",HAY="minecraft:hay_block",F=Math.fround;
const radius=.125,gravity=F(3e-6),eps=F(1e-5),max=4096,smokeLayer=-1030;
const rndSign=r=>r()<.5?-1:1;
const tri=[0,1,2,2,1,3];

export function resetCampfireSmoke(t){
  const fires=new Map();
  for(const [key,state] of t.blockStateEdits)if(state.id===CAMPFIRE)fires.set(key,key.split(",").map(Number));
  const layers=t.data.particleSprites.map((v,i)=>v.startsWith("particle/big_smoke_")?i:-1).filter(i=>i>=0);
  const reuse=t.campfireSmoke;
  t.campfireSmoke={fires,particles:[],layers,buffer:reuse?.buffer,vertices:reuse?.vertices};
}
export function indexCampfireSmoke(t,x,y,z,id){
  const fires=t.campfireSmoke?.fires;if(!fires)return;
  const pos=[x,y,z],key=pos.join(",");
  if(id===CAMPFIRE)fires.set(key,pos);else fires.delete(key);
}
function move(t,solid,p){
  if(p.stopped)return;
  const {pos,vel}=p,r=radius;
  const lo=[pos[0]-r,pos[1],pos[2]-r],hi=[pos[0]+r,pos[1]+2*r,pos[2]+r];
  const min=lo.map((v,i)=>Math.floor(v+Math.min(0,vel[i]))),last=hi.map((v,i)=>v+Math.max(0,vel[i]));
  const shapes=[];
  for(let x=min[0];x<last[0];x++)for(let y=min[1];y<last[1];y++)for(let z=min[2];z<last[2];z++){
    const id=t.block(x,y,z);
    if(solid(id))for(const b of t.boxes(x,y,z,id))shapes.push([x+b[0],y+b[1],z+b[2],x+b[3],y+b[4],z+b[5]]);
  }
  for(const i of Math.abs(vel[0])<Math.abs(vel[2])?[1,2,0]:[1,0,2]){
    let d=vel[i];const j=(i+1)%3,k=(i+2)%3;
    for(const b of shapes){
      if(hi[j]<=b[j]||lo[j]>=b[j+3]||hi[k]<=b[k]||lo[k]>=b[k+3])continue;
      if(d>0&&hi[i]<=b[i])d=Math.min(d,b[i]-hi[i]);
      if(d<0&&lo[i]>=b[i+3])d=Math.max(d,b[i+3]-lo[i]);
    }
    if(i===1&&Math.abs(vel[i])>=eps&&Math.abs(d)<eps)p.stopped=true;
    if(i!==1&&d!==vel[i])vel[i]=0;
    lo[i]+=d;hi[i]+=d;pos[i]+=d;
  }
}
function create(fx,pos,key,signal,r){
  const [x,y,z]=pos;
  const at=[x+.5+r()/3*rndSign(r),y+r()+r(),z+.5+r()/3*rndSign(r)];
  const size=F(3*F(2*F(F(.1)*F(.5+F(.5*F(r()))))));
  const life=(signal?280:80)+Math.floor(r()*50),alpha=F(signal?.95:.90);
  const vel=[0,.07+F(F(r())/500),0],layer=fx.layers[Math.floor(r()*fx.layers.length)];
  return {signal,cell:key,pos:at,old:at.slice(),born:at[1],vel,life,age:0,alpha,size,layer};
}
export function tickCampfireSmoke(t,solid,r=Math.random){
  const fx=t.campfireSmoke;
  if(!fx?.layers.length)return;
  let keep=0;
  for(const p of fx.particles){
    if(p.age++>=p.life||p.alpha<=0)continue;
    p.old[0]=p.pos[0];p.old[1]=p.pos[1];p.old[2]=p.pos[2];
    p.vel[0]+=F(F(r())/5000)*rndSign(r);p.vel[2]+=F(F(r())/5000)*rndSign(r);p.vel[1]-=gravity;
    move(t,solid,p);
    if(p.age>=p.life-60&&p.alpha>F(.01))p.alpha=F(p.alpha-F(.015));
    fx.particles[keep++]=p;
  }
  fx.particles.length=keep;
  for(const [key,pos] of fx.fires){
    const [x,y,z]=pos,dx=x+.5-t.x,dy=y+.5-t.y,dz=z+.5-t.z;
    if(dx*dx+dy*dy+dz*dz>=64*64||t.noise&&!t.noise.hasBlockColumn(x,z))continue;
    if(t.block(x,y,z)!==CAMPFIRE){fx.fires.delete(key);continue;}
    const props=t.blockStateEdits.get(key)?.properties??"";
    if(/(?:^|,)lit=false(?:,|$)/.test(props)||t.isWaterlogged?.(x,y,z)||r()>=F(.11))continue;
    // In vanilla placement and a changed DOWN neighbor set the same property.
    const signal=t.block(x,y-1,z)===HAY,n=2+Math.floor(r()*2);
    for(let i=0;i<n&&fx.particles.length<max;i++){
      if(t.allowParticle&&!t.allowParticle())continue;
      fx.particles.push(create(fx,pos,key,signal,r));
    }
  }
}
export function drawCampfireSmoke(t,gl,eye,right,up,part){
  const fx=t.campfireSmoke;
  if(!fx?.particles.length)return;
  const sprites=[];
  for(const p of fx.particles){
    if(p.alpha<=0)continue;
    const pos=p.old.map((v,i)=>v+(p.pos[i]-v)*part);
    const dist=(pos[0]-eye[0])**2+(pos[1]-eye[1])**2+(pos[2]-eye[2])**2;
    if(dist<64*64)sprites.push({p,pos,dist});
  }
  if(!sprites.length)return;
  sprites.sort((a,b)=>b.dist-a.dist);
  const n=sprites.length*60;
  if(!fx.vertices||fx.vertices.length<n)fx.vertices=new Float32Array(2**Math.ceil(Math.log2(n)));
  const out=fx.vertices;
  let a=0;
  for(const {p,pos} of sprites){
    const alpha=Math.floor(F(p.alpha*255))/255;
    const layer=smokeLayer-p.layer,light=t.entityLight(...pos)-.5*alpha;
    for(const i of tri){
      const u=i&1,v=i>>1,sx=(2*u-1)*p.size,sy=(1-2*v)*p.size;
      for(let j=0;j<3;j++)out[a++]=pos[j]+sx*right[j]+sy*up[j];
      out[a++]=u;out[a++]=v;out[a++]=layer;
      out[a++]=1;out[a++]=1;out[a++]=1;out[a++]=light;
    }
  }
  // Existing world VBO and alpha-blending conventions; called after terrain geometry.
  fx.buffer??=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,fx.buffer);
  gl.bufferData(gl.ARRAY_BUFFER,out,gl.STREAM_DRAW,0,a);
  for(let i=0;i<3;i++)gl.vertexAttribPointer(i,i===2?4:3,gl.FLOAT,false,40,i*12);
  gl.drawArrays(gl.TRIANGLES,0,a/10);
}
