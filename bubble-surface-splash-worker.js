// Java 26.4 Entity.sendBubbleColumnParticles for an ordinary player at an open
// upward cap. No movement, rider behavior, audio, or block animation here.
import {bubbleVisualRandom,moveBubbleVisual,columnBubbleVisible} from "./bubble-particle-worker.js";
const WATER="minecraft:water",LAVA="minecraft:lava",BUBBLE="minecraft:bubble_column";
const AIR=new Set(["minecraft:air","minecraft:cave_air","minecraft:void_air"]);
const f=Math.fround,R=f(.6)/2,EPS=f(1e-5);
const rnd=rand=>Math.floor(rand()*16777216)/16777216;
const quad=rand=>f(f(f(.1)*f(f(rnd(rand)*.5)+.5))*2);
const jitter=(rand,amp)=>f(f(rnd(rand)*2-1)*f(amp));

export function exposedUpPlayerCells(t,wasRider,vx,vz){
  if(wasRider||t.riding||t.creative||t.flying||!(t.health>0)||!t.upBubbleColumns?.up.size||
     t.inWater(t.y+t.eyeHeight)||!t.old)return [];
  const target=[t.x,t.y,t.z],old=t.old,delta=target.map((n,i)=>n-old[i]);
  if(Math.hypot(...delta)>0.9999900000002526)return []; // complex fast sweeps are separate
  const cells=new Map(),at=old.slice(),h=f(t.bodyHeight);
  const append=()=>{
    for(let x=Math.floor(at[0]-R+EPS);x<Math.ceil(at[0]+R-EPS);x++)
      for(let y=Math.floor(at[1]+EPS);y<Math.ceil(at[1]+h-EPS);y++)
        for(let z=Math.floor(at[2]-R+EPS);z<Math.ceil(at[2]+R-EPS);z++){
          const key=x+","+y+","+z;
          if(cells.has(key)||!t.upBubbleColumns.up.has(key))continue;
          const state=t.bubbleColumnStateAt?.(x,y,z);
          if(state?.id!==BUBBLE||state.properties!=="drag=false"||!state.fluidState?.source)continue;
          if(AIR.has(t.block(x,y+1,z))&&!t.isWaterlogged?.(x,y+1,z))cells.set(key,[x,y,z]);
        }
  };
  if(delta.every(d=>!d))append();
  else for(const i of Math.abs(vx)<Math.abs(vz)?[1,2,0]:[1,0,2]){
    if(delta[i]){at[i]=target[i];append();}
  }
  return [...cells.values()];
}

// ClientboundLevelParticlesPacket.DEFAULT, count=1. Native draws six Gaussian
// samples even if some variances are zero.
export function surfaceGaussian(rand){
  let pending=null;
  return ()=>{
    if(pending!==null){const v=pending;pending=null;return v;}
    let x,y,s;
    do{x=2*rand()-1;y=2*rand()-1;s=x*x+y*y;}while(s===0||s>=1);
    const m=Math.sqrt(-2*Math.log(s)/s);
    pending=y*m;return x*m;
  };
}
export function surfaceParticlePackets([x,y,z],rand,gauss=surfaceGaussian(rand)){
  const out=[];
  for(let i=0;i<2;i++)for(const kind of [1,2]){
    const x0=x+rand(),z0=z+rand(),bubble=kind===2;
    const pos=[x0+gauss()*0,y+1+gauss()*(bubble?f(.01):0),z0+gauss()*0];
    const speed=bubble?f(.2):f(1);
    const vel=[gauss()*speed,gauss()*speed,gauss()*speed];
    out.push({kind,pos,vel});
  }
  return out;
}

export function makeSurfaceContactParticle({kind,pos,vel:aux},layer,rand){
  rnd(rand); // base Particle lifetime is overwritten
  let size,vel,radius;
  if(kind===2){
    size=f(quad(rand)*f(f(rnd(rand)*f(.6))+f(.2)));
    vel=aux.map(v=>v*f(.2)+jitter(rand,.02));
    radius=f(.02)/2;
  }else{
    // Particle(...,0,0,0) -> SingleQuadParticle -> WaterDropParticle.
    const x=jitter(rand,.4),y=jitter(rand,.4),z=jitter(rand,.4);
    const speed=f(f(f(rnd(rand)+rnd(rand))+1)*f(.15)),len=Math.sqrt(x*x+y*y+z*z)||1;
    size=quad(rand);
    vel=[x/len*speed*f(.4)*f(.3),f(f(rnd(rand)*f(.2))+f(.1)),z/len*speed*f(.4)*f(.3)];
    radius=f(.01)/2;
  }
  const life=Math.floor(8/(rnd(rand)*.8+.2));
  if(kind===1&&aux[1]===0&&(aux[0]!==0||aux[2]!==0)){vel[0]=aux[0];vel[1]=.1;vel[2]=aux[2];}
  return {bubbleSurfaceFX:kind,waterFX:true,age:0,life,size,radius,pos:pos.slice(),old:pos.slice(),vel,layer:-30-layer};
}
export function emitSurfaceBubbleContact(t,wasRider,vx,vz,rand){
  const mode=t.data.video.particles;
  if(mode===2)return; // regular server particle packet, not addAlwaysVisibleParticle
  const cells=exposedUpPlayerCells(t,wasRider,vx,vz);
  if(!cells.length)return;
  rand??=bubbleVisualRandom(t);
  const gauss=surfaceGaussian(rand),camera=[t.x,t.y+(t.cameraHeight??t.eyeHeight),t.z],sprites=t.data.particleSprites;
  const splash=sprites.indexOf("particle/splash_0"),bubble=sprites.indexOf("particle/bubble");
  if(splash<0||bubble<0)return;
  for(const cell of cells)for(const p of surfaceParticlePackets(cell,rand,gauss)){
    if(!columnBubbleVisible(mode,p.pos,camera,rand))continue;
    const layer=p.kind===2?bubble:splash+Math.floor(rand()*4);
    t.debris.push(makeSurfaceContactParticle(p,layer,rand));
  }
}
function fluidType(t,x,y,z){
  const b=t.block(x,y,z);
  return b===WATER||b===LAVA?b:t.isWaterlogged?.(x,y,z)?WATER:null;
}
export function stepSurfaceContactParticle(t,p,solid,rand){
  const bubble=p.bubbleSurfaceFX===2;
  p.vel[1]+=bubble?.002:-f(.04);
  moveBubbleVisual(t,p,solid);
  const drag=f(bubble?.85:.98);
  for(let i=0;i<3;i++)p.vel[i]*=drag;
  const [x,y,z]=p.pos.map(Math.floor),fluid=fluidType(t,x,y,z);
  if(bubble)return fluid===WATER;
  if(p.onGround){
    if(rnd(rand??bubbleVisualRandom(t))<.5)return false;
    p.vel[0]*=f(.7);p.vel[2]*=f(.7);
  }
  let height=0;
  if(fluid)height=fluidType(t,x,y+1,z)===fluid?1:f((t.isWaterlogged?.(x,y,z)?8:t.amount(x,y,z))/9);
  const id=t.block(x,y,z),lx=p.pos[0]-x,lz=p.pos[2]-z;
  if(solid(id))for(const b of t.boxes(x,y,z,id))
    if(lx>=b[0]&&lx<b[3]&&lz>=b[2]&&lz<b[5])height=Math.max(height,b[4]);
  return !(height>0&&p.pos[1]<y+height);
}
