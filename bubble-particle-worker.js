// Java 26.4 BubbleColumnBlock.animateTick -> BubbleColumnUpParticle.
// Particle positions/age are transient. The canonical block state owns emission.
import {currentDownOrigin,makeCurrentDownVisual,stepCurrentDownVisual} from "./bubble-down-particle-worker.js";
const WATER="minecraft:water",BUBBLE="minecraft:bubble_column";
const f=Math.fround, EPS=1e-7,STOP=f(1e-5),FLOAT_GRID=16777216;
const unit=rand=>Math.floor(rand()*FLOAT_GRID)/FLOAT_GRID;
// Client animateTick must not consume the shared gameplay random stream.
// Emissions and their pops share one locally seeded stream per active world.
const bubbleVisualStreams=new WeakMap();
function bubbleVisualRandom(t){
  const key=t.upBubbleColumns??t;
  let r=bubbleVisualStreams.get(key);
  if(!r){
    let state=crypto.getRandomValues(new Uint32Array(1))[0]||0x6d2b79f5;
    r=()=>{state^=state<<13;state^=state>>>17;state^=state<<5;return (state>>>0)/4294967296;};
    bubbleVisualStreams.set(key,r);
  }
  return r;
}
const texture=(t,name)=>t.data.particleSprites.indexOf("particle/"+name);
const eye=t=>[t.x,t.y+(t.cameraHeight??t.eyeHeight),t.z];

export function columnBubbleVisible(mode,pos,camera,rand=Math.random){
  // addAlwaysVisibleParticle bypasses neither range nor all particle settings.
  if(mode===2){if(Math.floor(rand()*10)!==0)return false;mode=1;}
  if(mode===1&&Math.floor(rand()*3)===0)return false;
  return (pos[0]-camera[0])**2+(pos[1]-camera[1])**2+(pos[2]-camera[2])**2<=1024;
}

function baseQuad(rand){
  unit(rand); // Particle's original lifetime is overwritten by the subclass.
  return f(f(f(.1)*f(f(unit(rand)*.5)+.5))*2);
}
export function makeRisingBubbleVisual(pos,layer,rand=Math.random){
  const size=f(baseQuad(rand)*f(f(unit(rand)*f(.6))+f(.2)));
  const jitter=()=>f(f(unit(rand)*2-1)*f(.02));
  const vel=[jitter(),.04*f(.2)+jitter(),jitter()];
  const life=Math.floor(40/(unit(rand)*.8+.2));
  return {bubbleColumnFX:1,waterFX:true,pos:pos.slice(),old:pos.slice(),vel,age:0,life,size,radius:f(.02)/2,layer:-30-layer};
}
export function makeBubblePopVisual(pos,layer,rand=Math.random){
  return {bubbleColumnFX:2,waterFX:true,pos:pos.slice(),old:pos.slice(),vel:[0,0,0],age:0,life:4,
          size:baseQuad(rand),radius:f(.2)/2,popLayer:layer,layer:-30-layer};
}
export function columnBubbleOrigins(x,y,z,rand=Math.random){
  return [[x+.5,y,z+.5],[x+unit(rand),y+unit(rand),z+unit(rand)]];
}
export function emitBubbleColumnVisuals(t,rand=bubbleVisualRandom(t)){
  const known=t.upBubbleColumns?.up,down=t.downBubbleColumns?.down,layer=texture(t,"bubble");
  if(!(known?.size||down?.size)||layer<0)return;
  const [xt,yt,zt]=[t.x,t.y,t.z].map(Math.floor),camera=eye(t),mode=t.data.video.particles;
  const draw=r=>Math.floor(rand()*r)-Math.floor(rand()*r);
  // ClientLevel.animateTick: paired triangular offset draws, including repeats.
  for(let i=0;i<667;i++)for(const r of [16,32]){
    const x=xt+draw(r),y=yt+draw(r),z=zt+draw(r);
    const key=x+","+y+","+z;
    if(!known?.has(key)&&!down?.has(key))continue;
    const c=t.bubbleColumnStateAt?.(x,y,z);
    if(c?.id!==BUBBLE||c.fluidState?.id!==WATER||c.fluidState.source!==true)continue;
    if(c.properties==="drag=true"){
      const pos=currentDownOrigin(x,y,z);
      if(columnBubbleVisible(mode,pos,camera,rand))t.debris.push(makeCurrentDownVisual(pos,layer,rand));
      continue;
    }
    if(c.properties!=="drag=false")continue;
    for(const pos of columnBubbleOrigins(x,y,z,rand))
      if(columnBubbleVisible(mode,pos,camera,rand))t.debris.push(makeRisingBubbleVisual(pos,layer,rand));
  }
}
function move(t,p,solid){
  if(p.stoppedByCollision)return;
  const {pos,vel,radius:r}=p;
  const lo=[pos[0]-r,pos[1],pos[2]-r],hi=[pos[0]+r,pos[1]+2*r,pos[2]+r];
  const min=lo.map((v,i)=>Math.floor(v+Math.min(0,vel[i])-EPS));
  const max=hi.map((v,i)=>Math.ceil(v+Math.max(0,vel[i])+EPS));
  const shapes=[];
  for(let x=min[0];x<max[0];x++)for(let y=min[1];y<max[1];y++)for(let z=min[2];z<max[2];z++){
    const id=t.block(x,y,z);
    if(solid(id))for(const b of t.boxes(x,y,z,id))
      shapes.push([x+b[0],y+b[1],z+b[2],x+b[3],y+b[4],z+b[5]]);
  }
  for(const i of Math.abs(vel[0])<Math.abs(vel[2])?[1,2,0]:[1,0,2]){
    const original=vel[i],j=(i+1)%3,k=(i+2)%3;
    let d=original;
    for(const b of shapes){
      if(hi[j]-EPS<=b[j]||lo[j]+EPS>=b[j+3]||hi[k]-EPS<=b[k]||lo[k]+EPS>=b[k+3])continue;
      if(d>0&&hi[i]<=b[i]+EPS)d=Math.min(d,b[i]-hi[i]);
      if(d<0&&lo[i]>=b[i+3]-EPS)d=Math.max(d,b[i+3]-lo[i]);
    }
    if(i===1){
      p.onGround=original!==d&&original<0;
      if(Math.abs(original)>=STOP&&Math.abs(d)<STOP)p.stoppedByCollision=true;
    }else if(d!==original)vel[i]=0;
    lo[i]+=d;hi[i]+=d;pos[i]+=d;
  }
}
// Existing tickDebris has advanced age and captured old; keep its actual render path.
export function stepBubbleColumnDebris(t,p,trails,solid,rand=bubbleVisualRandom(t)){
  if(p.bubbleColumnFX===3)return stepCurrentDownVisual(t,p);
  if(p.bubbleColumnFX===2){
    p.vel[1]-=f(.008);move(t,p,solid);
    p.layer=-30-p.popLayer-p.age;
    return true;
  }
  p.vel[1]-=.04*f(-.125);move(t,p,solid);
  for(let i=0;i<3;i++)p.vel[i]*=f(.85);
  if(p.onGround){p.vel[0]*=f(.7);p.vel[2]*=f(.7);}
  const [x,y,z]=p.pos.map(Math.floor);
  // Native checks the cell's FluidTags.WATER, not the fractional waterline
  // or whether the originating column still exists.
  if(t.block(x,y,z)===WATER||t.isWaterlogged?.(x,y,z))return true;
  if(unit(rand)<.5){
    const layer=texture(t,"bubble_pop_0");
    if(layer>=0&&columnBubbleVisible(t.data.video.particles,p.pos,eye(t),rand))
      trails.push(makeBubblePopVisual(p.pos,layer,rand));
  }
  return false;
}
export {bubbleVisualRandom,move as moveBubbleVisual};
