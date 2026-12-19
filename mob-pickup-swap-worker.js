// Narrow Java 26.4 MAINHAND swap: a strictly greater stock sword attack
// modifier, and the previous (unbroken) stack has recorded pickup provenance.
// Tie-breaks, custom attributes, ordinary chance-based gear and other slots stay separate.
import {preferSwordTieByEnchantCount,countEnchantments} from "./mob-pickup-tie-worker.js";
import {preferSwordTieByAbsoluteWear,stockDamageValue} from "./mob-pickup-wear-worker.js";
import {preferSwordTieByCustomName} from "./mob-pickup-name-worker.js";
const SWORDED=/^minecraft:(wooden|stone|copper|iron|golden|diamond|netherite)_sword$/;
const PRESERVED_PICKUP=2,mark="zombieGroundPickupDropChance";
const overrides=(parts,key)=>parts!=null&&
  (Object.hasOwn(parts,key)||Object.hasOwn(parts,"minecraft:"+key)||
   Object.hasOwn(parts,"!"+key)||Object.hasOwn(parts,"!minecraft:"+key));
function attackModifier(world,s){
  if(typeof s?.id!=="string"||!SWORDED.test(s.id)||
     overrides(s.components,"attribute_modifiers")||overrides(s.components,"equippable"))return undefined;
  // resources.py bakes this as the same original item modifier plus player base 1.
  // A mob has a different base but it is identical for the two candidates.
  const value=world.data?.melee?.[s.id]?.[0];
  return Number.isFinite(value)?value-1:undefined;
}
function payload(world,s){
  const n=s.n??1,components=s.components??null,
    damage=s.damage??components?.["minecraft:damage"]??components?.damage??0,
    limit=components?.["minecraft:max_damage"]??components?.max_damage??world.data?.stats?.[s.id]?.[1],
    unbreakable=(components?.["minecraft:unbreakable"]??components?.unbreakable)!=null;
  if(!Number.isSafeInteger(n)||n<=0||!Number.isSafeInteger(damage)||damage<0||
     (!unbreakable&&(!Number.isFinite(limit)||damage>=limit)))return null;
  return {id:s.id,n,damage,components};
}

export function tickZombieGroundSwordSwap(world,m,random=Math.random){
  const old=m.mainHand;
  if(m.species!=="zombie"||m.canPickUpLoot!==true||m.health<=0||m.dead||world.mobGriefing===false||
     old?.[mark]!==PRESERVED_PICKUP||!world.drops.length)return false;
  const before=attackModifier(world,old),returnable=payload(world,old);
  if(before===undefined||!returnable)return false;
  const horizontal=m.w*.5+1+.125;
  for(let i=0;i<world.drops.length;i++){
    const d=world.drops[i];
    if(d.xp||(d.age??0)<(d.pickupDelay??10)||d.age>=6000||world.entityPortals?.pending?.has(d)||
       Math.abs(d.x-m.x)>=horizontal||Math.abs(d.z-m.z)>=horizontal||
       d.y+.25<=m.y||d.y>=m.y+m.h)continue;
    const after=attackModifier(world,d);
    if(after===undefined||after<before)continue;
    const next=payload(world,d);
    if(!next)continue;
    if(after===before&&!preferSwordTieByEnchantCount(world.data?.vaultEnchants,d,old)&&
       !preferSwordTieByAbsoluteWear(world.data,next,returnable,countEnchantments)&&
       !preferSwordTieByCustomName(world.data,next,returnable,countEnchantments,stockDamageValue))continue;

    // Java max(nextFloat() - .1F, 0) < preserved chance 2.0F always succeeds.
    // This is a replacement, not a death: mob_drops and Vanishing are not gates.
    const back={...returnable,x:m.x,y:m.y,z:m.z,dx:random()*.2-.1,dy:.2,dz:random()*.2-.1,
      age:0,pickupDelay:10,bob:random()*2*Math.PI};
    world.drops.splice(i,1);
    world.drops.push(back);
    m.mainHand=next;
    m.persistenceRequired=true;
    // The existing successful-pickup wrapper applies provenance to the new hand.
    return true;
  }
  return false;
}