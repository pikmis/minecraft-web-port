// Java Edition 26.4: DragonRespawnStage.SUMMONING_DRAGON is a KEEP explosion
// (ExplosionInteraction.NONE). Its packet dispatches EXPLOSION, not an emitter.
// Reuse the established particles' collection, ticks, sprites and opaque pass.
const f=Math.fround;

export function spawnFinalRitualCrystalBurst(t,crystal,random=Math.random){
  if(!t.end)return false;
  const {x,y,z}=crystal,dx=x-t.x,dy=y-t.y,dz=z-t.z;
  if(!(dx*dx+dy*dy+dz*dz<64*64))return false;
  const life=6+Math.floor(random()*4);
  const sampled=Math.floor(random()*16777216)/16777216;
  const shade=f(f(sampled*f(.6))+f(.4)),gray=Math.floor(f(shade*255))/255;
  const fx=t.dragonExplosionFX??={emitters:[],particles:[],vertices:null};
  // ClientPacketListener passes xAux=1.0; HugeExplosionParticle's quad
  // half-size is 2.0*(1.0-xAux*0.5). EXPLOSION bypasses particle settings.
  fx.particles.push({x,y,z,age:0,life,size:1,gray});
  return true;
}
