// Java 26.4 Mob.setItemSlotAndDropWhenKilled: picked-up main-hand sword only.
// Never infer that a normal weapon is preserved from its ID, mob persistence, or save age.
const PRESERVED_PICKUP=2,mark="zombieGroundPickupDropChance";
const sword=s=>typeof s?.id==="string"&&s.id.startsWith("minecraft:")&&s.id.endsWith("_sword");

export function markPickedUpZombieSword(m){
  // Call ONLY after the existing Q/ground pickup really installed a new mainHand.
  if(m.species==="zombie"&&sword(m.mainHand))m.mainHand[mark]=PRESERVED_PICKUP;
}

export function dropPickedUpZombieSword(world,m,random=Math.random){
  const s=m.mainHand;
  if(m.species!=="zombie"||!(m.health<=0)||!sword(s)||s[mark]!==PRESERVED_PICKUP)return false;
  // This mob and item can have just one death event. Consume even a suppressed mark.
  delete s[mark];
  const parts=s.components;
  const ench=parts?.["minecraft:enchantments"]??parts?.enchantments;
  const levels=ench?.levels??ench;
  const vanishing=levels?.["minecraft:vanishing_curse"]??levels?.vanishing_curse;
  const n=s.n??1, damage=s.damage??parts?.["minecraft:damage"]??parts?.damage??0,
    limit=parts?.["minecraft:max_damage"]??parts?.max_damage??world.data?.stats?.[s.id]?.[1],
    unbreakable=(parts?.["minecraft:unbreakable"]??parts?.unbreakable)!=null;
  if(world.mobDrops===false||vanishing>0||n<=0||(!unbreakable&&Number.isFinite(limit)&&limit>0&&damage>=limit))return false;

  // A preserved chance (2.0) is independent of the killer and doesn't randomize wear.
  // Emit the same stack payload, without the internal provenance marker.
  delete m.mainHand;
  world.drops.push({id:s.id,n,damage,components:parts??null,x:m.x,y:m.y,z:m.z,
    dx:random()*.2-.1,dy:.2,dz:random()*.2-.1,age:0,pickupDelay:10,bob:random()*2*Math.PI});
  return true;
}