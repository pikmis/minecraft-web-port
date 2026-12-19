// Java 26.4 LevelEvent 2017, singleBlockTeleportationParticles and PortalParticle.
// Shared block-to-block trace for events 2017 (fruit) and 2015 (egg).
import {bubbleVisualRandom} from "./bubble-particle-worker.js";
const f=Math.fround;
const nextF=rand=>Math.floor(rand()*16777216)/16777216;
const clampOffset=d=>Math.max(-127,Math.min(127,d));
const lerp=(a,b,t)=>a+(b-a)*t;
const speed=rand=>f(f(nextF(rand)-.5)*f(.2));

export function chorusTracePackets(oldPose,newPose,rand,keep=()=>true){
  if(![...oldPose,...newPose].every(Number.isFinite))return [];
  const from=oldPose.map(Math.floor),to=newPose.map((v,i)=>from[i]+clampOffset(Math.floor(v)-from[i]));
  const packets=[];
  for(let i=0;i<128;i++){
    const d=rand(),vel=[speed(rand),speed(rand),speed(rand)];
    const origin=[
      lerp(to[0],from[0],d)+(rand()-.5)+.5,
      lerp(to[1],from[1],d)+rand()-.5,
      lerp(to[2],from[2],d)+(rand()-.5)+.5
    ];
    if(keep(origin))packets.push({origin,vel});
  }
  return packets;
}

export function makeChorusTraceParticle({origin,vel},layers,rand){
  const layer=layers[Math.floor(rand()*layers.length)];
  nextF(rand); // Particle base lifetime, then SingleQuadParticle's first size.
  nextF(rand);
  const size=f(f(.1)*f(f(nextF(rand)*f(.2))+.5));
  const br=f(f(nextF(rand)*f(.6))+f(.4));
  const life=40+Math.floor(f(nextF(rand)*10));
  return {blockPortalTrace:true,portal:true,origin,pos:origin.slice(),old:origin.slice(),vel,age:0,life,size,layer,
    portalRGB:[f(br*f(.9)),f(br*f(.3)),br]};
}

export function emitBlockPortalTrace(t,from,to,rand,portalEvent=2017){
  const mode=t.data.video.particles;
  if(mode===2)return;
  const layers=Array.from({length:8},(_,i)=>t.data.particleSprites.indexOf("particle/generic_"+i)).filter(i=>i>=0).map(i=>-30-i);
  if(!layers.length)return;
  rand??=bubbleVisualRandom(t);
  const camera=[t.x,t.y+(t.cameraHeight??t.eyeHeight),t.z];
  const packets=chorusTracePackets(from,to,rand,p=>{
    if(mode===1&&Math.floor(rand()*3)===0)return false; // regular addParticle, not always shown
    return (p[0]-camera[0])**2+(p[1]-camera[1])**2+(p[2]-camera[2])**2<=1024;
  });
  for(const p of packets){
    const particle=makeChorusTraceParticle(p,layers,rand);
    particle.portalEvent=portalEvent;
    if(portalEvent===2017)particle.chorusTrace=true;
    t.debris.push(particle);
  }
}
export const emitChorusTrace=emitBlockPortalTrace;

export function stepChorusTrace(p){
  const age=f(p.age/p.life),d=f(1-f(f(-age)+f(f(age*age)*2)));
  for(let i=0;i<3;i++)p.pos[i]=p.origin[i]+p.vel[i]*d;
  p.pos[1]+=f(1-age);
  return true;
}

export function chorusTraceSize(p,part){
  const inv=f(1-f(f(p.age+f(part))/p.life));
  return f(p.size*f(1-f(inv*inv)));
}

export function chorusTraceLight(p,packed){
  const age=f(p.age/p.life),sq=f(age*age),emitted=Math.floor(f(f(sq*sq)*240));
  // Existing port vertices encode 6 bits each (60=max) of block and sky light.
  const block=Math.floor(Math.min(240,(packed>>4)*16+emitted)/4);
  return block*64+(packed&15)*4;
}
