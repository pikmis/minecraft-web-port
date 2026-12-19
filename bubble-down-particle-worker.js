// Java 26.4 WaterCurrentDownParticle, driven by canonical magma-column samples.
// It uses the original bubble sprite and the existing opaque debris draw.
const WATER="minecraft:water",f=Math.fround,SCALE=10430.378350470453;
const unit=rand=>Math.floor(rand()*16777216)/16777216;
function trig(angle,cos){
  const i=Math.floor(Math.abs(angle)*SCALE+(cos?16384:0)+.5)&65535;
  const n=i===0||i===32768?0:i===16384?1:i===49152?-1:f(Math.sin(i/SCALE));
  return cos||angle>=0?n:-n;
}
export function currentDownOrigin(x,y,z){return [x+.5,y+.8,z];}
export function makeCurrentDownVisual(pos,layer,rand=Math.random){
  unit(rand); // Particle first assigns a lifetime that this constructor replaces.
  const quad=f(f(f(.1)*f(f(unit(rand)*.5)+.5))*2);
  const life=Math.floor(f(unit(rand)*60))+30;
  const size=f(quad*f(f(unit(rand)*f(.6))+f(.2)));
  return {bubbleColumnFX:3,waterFX:true,age:0,life,size,angle:0,
          pos:pos.slice(),old:pos.slice(),vel:[0,-.05,0],layer:-30-layer};
}
// tickDebris has already updated age and taken the previous render position.
export function stepCurrentDownVisual(t,p){
  const {pos,vel,angle}=p;
  vel[0]=(vel[0]+f(.5*trig(angle,true)))*.07;
  vel[2]=(vel[2]+f(.5*trig(angle,false)))*.07;
  // Native hasPhysics=false; no drag or gravity is applied to y in this tick.
  for(let i=0;i<3;i++)pos[i]+=vel[i];
  const [x,y,z]=pos.map(Math.floor);
  p.angle=f(angle+f(.08));
  return t.block(x,y,z)===WATER||!!t.isWaterlogged?.(x,y,z);
}
