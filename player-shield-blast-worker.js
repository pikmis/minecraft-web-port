// Minecraft Java 26.4 ServerExplosion.hurtEntities and Player.isPushedByExplosions.
// This push is a separate effect after damage. A blocked or rejected hit still
// has impulse. Ordinary hurt knockback, shield logic and blast damage stay put.
const F=Math.fround,RANK=F(.15),NORMALIZE_MIN=F(1e-5);
function explosionResistance(equipment){
  let sum=0;
  for(let i=0;i<4;i++){
    const c=equipment?.[i]?.components,ench=c?.["minecraft:enchantments"]??c?.enchantments,levels=ench?.levels??ench;
    const value=levels?.["minecraft:blast_protection"]??levels?.blast_protection;
    if(typeof value!=="number"||!Number.isFinite(value))continue;
    const lv=Math.min(255,Math.max(0,Math.trunc(value)));
    if(lv)sum+=F(RANK+F(RANK*(lv-1)));
  }
  // explosion_knockback_resistance is a separate ranged attribute [0,1];
  // the normal armor knockback resistance (including netherite) is unrelated.
  return Math.min(1,sum);
}
export function pushPlayerFromBlast(t,center,distance,radius,exposure){
  if(t.spectator||t.riding||t.creative&&t.flying||!(radius>=NORMALIZE_MIN)||!(exposure>0))return;
  const reach=F(F(radius)*2),x=t.x-center.x,y=t.y+F(t.eyeHeight)-center.y,z=t.z-center.z;
  const length=Math.sqrt(x*x+y*y+z*z);
  if(!(distance<=reach)||!(length>=NORMALIZE_MIN))return;
  const impulse=(1-distance/reach)*F(exposure)*(1-explosionResistance(t.equipment));
  t.dx+=x/length*impulse;t.dy+=y/length*impulse;t.dz+=z/length*impulse;
}
