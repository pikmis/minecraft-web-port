// Java 26.4 Mob.aiStep + equipItemIfPossible: the empty-main-hand case for
// ordinary zombies already allowed to pick up loot. Keep unrelated slots and
// replacement, ability assignment, and equipment drops as separate mechanics.
const swords = new Set([
  "minecraft:wooden_sword","minecraft:stone_sword","minecraft:copper_sword",
  "minecraft:iron_sword","minecraft:golden_sword","minecraft:diamond_sword","minecraft:netherite_sword",
]);

export function tickZombieGroundLoot(world,m){
  if(m.species!=="zombie"||m.canPickUpLoot!==true||m.health<=0||m.dead||world.mobGriefing===false||!world.drops.length)return false;
  const held=Object.hasOwn(m,"mainHand")?m.mainHand:m.humanoidEquipment?.mainhand,
    heldId=typeof held==="string"?held:held?.id;
  if(heldId&&heldId!=="minecraft:air")return false;

  // Inflate the zombie's box by [1,0,1], then intersect the 0.25-square item entity.
  const horizontal=m.w*.5+1+.125;
  for(let i=0;i<world.drops.length;i++){
    const d=world.drops[i],n=d.n??1,parts=d.components;
    if(!swords.has(d.id)||d.xp||n<=0||(d.age??0)<(d.pickupDelay??10)||d.age>=6000||
       world.entityPortals?.pending?.has(d)||parts?.["minecraft:equippable"]!=null||parts?.equippable!=null)continue;
    if(Math.abs(d.x-m.x)>=horizontal||Math.abs(d.z-m.z)>=horizontal||
       d.y+.25<=m.y||d.y>=m.y+m.h)continue;

    // MAINHAND has no count limit. Transfer the whole ground stack and use the
    // normal serialized equipment name; holding prior/default gear isn't this event.
    m.mainHand={id:d.id,n,damage:d.damage??0,components:parts??null};
    m.persistenceRequired=true;
    world.drops.splice(i,1);
    return true;
  }
  return false;
}