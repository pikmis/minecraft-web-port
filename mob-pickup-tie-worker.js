// Java 26.4 Mob.canReplaceEqualItem: ONLY the first tie-break for
// already-equal stock MAINHAND damage. Wear and custom name are separate.
const bare="enchantments",namespaced="minecraft:enchantments";
export function countEnchantments(registry,stack){
  const p=stack?.components;
  if(p==null)return 0;
  if(typeof p!=="object"||Array.isArray(p))return undefined;
  const normal=Object.hasOwn(p,bare),names=Object.hasOwn(p,namespaced);
  if(normal&&names||Object.hasOwn(p,"!"+bare)||Object.hasOwn(p,"!"+namespaced))return undefined;
  if(!normal&&!names)return 0;

  // Native 26.4 codec is a plain ID -> positive level map. The port supports
  // both bare and minecraft:-qualified keys for that same holder.
  const entries=p[names?namespaced:bare];
  if(entries==null||typeof entries!=="object"||Array.isArray(entries))return undefined;
  const seen=new Set();
  for(const [key,level] of Object.entries(entries)){
    const id=key.startsWith("minecraft:")?key.slice(10):key;
    if(!Object.hasOwn(registry,id)||seen.has(id)||!Number.isInteger(level)||level<1||level>255)return undefined;
    seen.add(id);
  }
  return seen.size;
}
export function preferSwordTieByEnchantCount(registry,candidate,current){
  // Use the canonical vanilla IDs already built into /flat as vaultEnchants;
  // never infer that an unrecognized/custom or malformed record is empty.
  if(!registry||typeof registry!=="object")return false;
  const next=countEnchantments(registry,candidate),old=countEnchantments(registry,current);
  return next!==undefined&&old!==undefined&&next>old;
}