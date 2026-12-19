// Nearby reachable case to the Piercing audit: an ordinary incoming arrow
// blocked by a raised shield (Java 26.4 AbstractArrow and ProjectileDeflection).
// This symbol is only a same-call acknowledgement. It is not a lasting combat
// flag, item component, world-save field or substitute for the damage result.
export const PROJECTILE_SHIELD_BLOCK=Symbol("projectile shield block");
const arrows=new Set(["minecraft:arrow","minecraft:tipped_arrow","minecraft:spectral_arrow"]);
export function isReboundingShieldArrow(a){
  // The saved dispenser pickup id also identifies known older arrow records.
  // Don't misclassify other projectiles that the renderer depicts as arrows.
  return (a.ordinaryArrow===true||a.shooter==="dispenser"&&arrows.has(a.pickup?.id))
    && !a.trident && !(a.piercing>0) && !a.pierced?.length;
}
export function reverseShieldArrow(world,a){
  // REVERSE(power 0.2) multiplies the velocity by -power/2. Keep the
  // original shooter and continue through the existing drag/gravity path.
  a.vx*= -.1;a.vy*= -.1;a.vz*= -.1;
  if(a.vx*a.vx+a.vy*a.vy+a.vz*a.vz<1e-7){
    if(a.pickup)world.drops.push({...a.pickup,x:a.x,y:a.y+Math.fround(.1),z:a.z,age:0,pickupDelay:10,dx:0,dy:0,dz:0,bob:0});
    return false;
  }
  // Existing browser collision expands the hitbox and advances in small
  // samples. Do not treat further samples inside the same hit as re-entry.
  a.shieldBounceInside=true;
  return true;
}
