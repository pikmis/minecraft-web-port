// Java 26.4 Mob.canReplaceEqualItem: only its last, CUSTOM_NAME-presence
// tie-break. The caller has already checked equal stock MAINHAND damage.
const key="custom_name",qualified="minecraft:custom_name";
function customNamePresence(stack){
  const c=stack?.components;
  if(c==null)return false;
  if(typeof c!=="object"||Array.isArray(c))return undefined;
  const bare=Object.hasOwn(c,key)&&c[key]!=null,names=Object.hasOwn(c,qualified)&&c[qualified]!=null;
  if(!bare&&!names)return false;
  if(bare&&names||Object.hasOwn(c,"!"+key)||Object.hasOwn(c,"!"+qualified))return undefined;

  // Match the port's ordinary literal anvil/saved forms only. The component
  // can be an empty literal: presence, not visible/nonempty text, matters.
  // Non-literal or ambiguous encodings are unknown, not automatically absent.
  const value=c[names?qualified:key];
  if(typeof value==="string")return true;
  if(value&&typeof value==="object"&&!Array.isArray(value)&&Object.hasOwn(value,"text")&&typeof value.text==="string"&&
     (!Object.hasOwn(value,"type")||value.type==="text")&&Object.keys(value).every(k=>k==="text"||k==="type"))return true;
  return undefined;
}

export function preferSwordTieByCustomName(data,candidate,current,countKnownEnchantments,stockDamageValue){
  const registry=data?.vaultEnchants;
  if(!registry||typeof registry!=="object")return false;
  const nextCount=countKnownEnchantments(registry,candidate),oldCount=countKnownEnchantments(registry,current);
  if(nextCount===undefined||oldCount===undefined||nextCount!==oldCount)return false;
  const next=stockDamageValue(data,candidate),old=stockDamageValue(data,current);
  if(next===undefined||old===undefined||next!==old)return false;
  return customNamePresence(candidate)===true&&customNamePresence(current)===false;
}