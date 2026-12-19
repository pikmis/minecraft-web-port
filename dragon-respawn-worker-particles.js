// Java Edition 26.4: EnderDragon.tickDeath, HugeExplosionSeedParticle,
// HugeExplosionParticle, ParticleTypes and ParticleResources. Client-only;
// no collision, block effects, damage or save state.
import {tickDragonDefeat} from "./dragon-respawn-worker-death.js";

const emissionTicks=8,sprites=16,verticesPerQuad=6,floatsPerVertex=10,triangles=[0,1,2,2,1,3];
const f=Math.fround,float24=(r)=>Math.floor(r()*16777216)/16777216;

export function tickDragonDefeatWithParticles(t,m,finalize,random=Math.random){
  const d=m.dragonDefeat;
  if(t.end&&d?.phase==="death"&&d.ticks>=179&&d.ticks<=199&&
     m.species==="ender_dragon"&&t.endFight?.dragon===m.spawnId){
    const fx=t.dragonExplosionFX??={emitters:[],particles:[],vertices:null};
    // Dragon emits at the old position, before moving up on this tick.
    fx.emitters.push({x:m.x+(float24(random)-.5)*8,y:m.y+2+(float24(random)-.5)*4,
      z:m.z+(float24(random)-.5)*8,age:0});
  }
  return tickDragonDefeat(t,m,finalize);
}

export function tickDragonExplosionFX(t,random=Math.random){
  const fx=t.dragonExplosionFX;
  if(!fx)return;
  const {emitters,particles}=fx;
  // Terrain processes particles before the world ticks mobs. Each seed
  // therefore produces its first six quads on the next particle-engine tick.
  let alive=0;
  for(const p of particles){if(p.age++<p.life)particles[alive++]=p;}
  particles.length=alive;
  let seeds=0;
  for(const e of emitters){
    const size=2-e.age/emissionTicks;
    for(let i=0;i<6;i++){
      const x=e.x+(random()-random())*4,y=e.y+(random()-random())*4,z=e.z+(random()-random())*4;
      const life=6+Math.floor(random()*4);
      const shade=f(f(float24(random)*f(.6))+f(.4)),gray=Math.floor(f(shade*255))/255;
      // Java marks both explosion types overrideLimiter; no particle-density
      // option or 32-block creation cutoff is applied here.
      particles.push({x,y,z,age:0,life,size,gray});
    }
    if(++e.age<emissionTicks)emitters[seeds++]=e;
  }
  emitters.length=seeds;
  if(!particles.length&&!emitters.length)t.dragonExplosionFX=null;
}

export function drawDragonExplosionFX(t,gl,right,up,light){
  const fx=t.dragonExplosionFX;
  if(!fx?.particles.length)return 0;
  // The ordered sixteen images are appended to (not interleaved with) old particle layers.
  const layer0=t.data.particleSprites.indexOf("particle/explosion_0");
  if(layer0<0)return 0;
  const count=fx.particles.length*verticesPerQuad*floatsPerVertex;
  if(!fx.vertices||fx.vertices.length<count)fx.vertices=new Float32Array(2**Math.ceil(Math.log2(count)));
  const out=fx.vertices;
  let a=0;
  for(const p of fx.particles){
    const layer=-30-layer0-Math.floor(p.age*(sprites-1)/p.life);
    for(const i of triangles){
      const u=i&1,v=i>>1,sx=(2*u-1)*p.size,sy=(1-2*v)*p.size;
      out[a++]=p.x+sx*right[0]+sy*up[0];out[a++]=p.y+sx*right[1]+sy*up[1];out[a++]=p.z+sx*right[2]+sy*up[2];
      out[a++]=u;out[a++]=v;out[a++]=layer;
      out[a++]=p.gray;out[a++]=p.gray;out[a++]=p.gray;out[a++]=light;
    }
  }
  // Existing terrain particle shader handles opaque alpha cutout, fog and full lightmap.
  t.dragonExplosionBuffer??=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,t.dragonExplosionBuffer);
  gl.bufferData(gl.ARRAY_BUFFER,out,gl.STREAM_DRAW,0,a);
  for(let i=0;i<3;i++)gl.vertexAttribPointer(i,i===2?4:3,gl.FLOAT,false,40,i*12);
  gl.drawArrays(gl.TRIANGLES,0,a/floatsPerVertex);
  return a/floatsPerVertex;
}
