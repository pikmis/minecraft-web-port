// Java Edition 26.4: DragonRespawnStage, EnderDragonFight.spawnNewGateway,
// ServerLevel.levelEvent, PlayerList.broadcast, LevelEventHandler, SoundEngine and Channel.
// Return one browser-audio cue (already distance-attenuated) or null. The 64-block
// server packet filter uses player feet and the integer event position; the
// client hears from the centered block relative to the camera. They are not the same test.
export function endFightSound(t,type,block,random=Math.random){
  if(!t.end||type!==3000&&type!==3001)return null;
  const [x,y,z]=block,dx=x-t.x,dy=y-t.y,dz=z-t.z;
  if(dx*dx+dy*dy+dz*dz>=64*64)return null;
  const xx=dx+.5,yy=dy+.5-(t.eyeHeight??0),zz=dz+.5,dist=Math.hypot(xx,yy,zz);
  const a=(t.yaw??0)*Math.PI/180;
  const pan=dist?Math.max(-1,Math.min(1,-(xx*Math.cos(a)+zz*Math.sin(a))/dist)):0;
  // The actual 26.4 growl and gateway samples have no per-file volume/pitch overrides.
  // Java clamps linear source gain to one while scaling attenuation distance by raw volume.
  if(type===3001)return ["entity.ender_dragon.growl",Math.max(0,1-dist/(16*64)),.8+random()*.3,pan];
  return ["block.end_gateway.spawn",Math.max(0,1-dist/(16*10)),(1+(random()-random())*.2)*.7,pan];
}
