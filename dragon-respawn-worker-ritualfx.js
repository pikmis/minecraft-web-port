// Java Edition 26.4: DragonRespawnStage.SUMMONING_PILLARS, Level.explode,
// ServerLevel.explode and HugeExplosionSeedParticle. Only the pillar's large
// ExplosionInteraction.BLOCK puff, not damage, block debris, sound or final crystals.

export function queueRitualPillarExplosion(t,center){
  if(!t.end||t.endFight?.ritual?.stage!=="summoning_pillars")return false;
  const {x,y,z}=center,dx=x-t.x,dy=y-t.y,dz=z-t.z;
  // ServerLevel sends this particle packet only when player feet are <64 away.
  // The actual emitter/child explosion types bypass the client particle limiter.
  if(!(dx*dx+dy*dy+dz*dz<64*64))return false;
  // Share the existing full-resolution, transient HugeExplosion emitter queue.
  // A fresh age-zero seed produces 6 quads a tick for 8 ticks, with the same
  // lifecycle, asset and GPU pass as the death particles, without running death logic.
  const fx=t.dragonExplosionFX??={emitters:[],particles:[],vertices:null};
  fx.emitters.push({x,y,z,age:0});
  return true;
}
