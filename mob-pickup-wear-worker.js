// Java 26.4 Mob.canReplaceEqualItem: the SECOND tie-break, ordinary stock
// durability only. The caller has already checked equal stock MAINHAND damage.
const overrides=(parts,key)=>parts!=null&&
  (Object.hasOwn(parts,key)||Object.hasOwn(parts,"minecraft:"+key)||
   Object.hasOwn(parts,"!"+key)||Object.hasOwn(parts,"!minecraft:"+key));

export function stockDamageValue(data,stack){
  // The existing swap's validated payload resolves the standard DAMAGE field
  // (whose absent/default value is 0). Do not guess modified durability rules.
  if(overrides(stack?.components,"max_damage")||overrides(stack?.components,"unbreakable"))return undefined;
  const max=data?.stats?.[stack?.id]?.[1],raw=stack?.damage;
  if(!Number.isSafeInteger(max)||max<=0||!Number.isSafeInteger(raw))return undefined;
  return Math.min(max,Math.max(0,raw));
}

export function preferSwordTieByAbsoluteWear(data,candidate,current,countKnownEnchantments){
  const registry=data?.vaultEnchants;
  if(!registry||typeof registry!=="object")return false;
  const nextCount=countKnownEnchantments(registry,candidate),oldCount=countKnownEnchantments(registry,current);
  if(nextCount===undefined||oldCount===undefined||nextCount!==oldCount)return false;
  const next=stockDamageValue(data,candidate),old=stockDamageValue(data,current);
  // No custom-name tie-break here, and neither remaining life nor a percentage.
  return next!==undefined&&old!==undefined&&next<old;
}