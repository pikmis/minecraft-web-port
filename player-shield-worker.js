// Java 26.4 Items.SHIELD, Weapon, Player.blockUsingItem and ItemCooldowns.
// Only the player's stack/held-use state owns this clock, never a mob or world save.
const SHIELD="minecraft:shield";
const axes=new Set("wooden stone copper iron golden diamond netherite".split(" ").map(k=>"minecraft:"+k+"_axe"));
const component=(s,k)=>s?.["minecraft:"+k]??s?.[k];
const qualify=s=>typeof s==="string"&&!s.includes(":")?"minecraft:"+s:s;
const itemId=s=>typeof s==="string"?s:s?.id;
const handComponents=(t,left,slot=t.slot)=>left?t.equipment[4]?.components:t.components[slot];
const group=c=>qualify(component(c,"use_cooldown")?.cooldown_group)||SHIELD;
const number=(n,f)=>typeof n==="number"&&Number.isFinite(n)&&n>=0?n:f;
export function shieldReady(t,left,slot=t.slot){
  return !t.playerShieldCooldowns?.has(group(handComponents(t,left,slot)));
}
export function shieldRaiseTicks(t,use){
  const c=component(handComponents(t,use.left,use.slot),"blocks_attacks");
  return Math.round(Math.fround(20*Math.fround(number(c?.block_delay_seconds,.25))));
}
export function tickShieldCooldowns(t){
  if(!t.playerShieldCooldowns)return;
  for(const [g,ticks] of t.playerShieldCooldowns){
    if(ticks>1)t.playerShieldCooldowns.set(g,ticks-1);else t.playerShieldCooldowns.delete(g);
  }
  if(!t.playerShieldCooldowns.size)t.playerShieldCooldowns=null;
}
function weaponSeconds(m){
  if(!m)return 0;
  let stack;
  if(Object.hasOwn(m,"mainHand"))stack=m.mainHand;
  else if(m.humanoidEquipment&&Object.hasOwn(m.humanoidEquipment,"mainhand"))stack=m.humanoidEquipment.mainhand;
  // Old saves can omit default equipment. Explicitly empty hands remain empty.
  else stack=m.species==="piglin_brute"?"minecraft:golden_axe":m.species==="vindicator"?"minecraft:iron_axe":null;
  const c=component(stack?.components,"weapon");
  if(c!==undefined)return number(c?.disable_blocking_for_seconds,0);
  return axes.has(itemId(stack))?5:0;
}
export function afterBlockedShieldHit(t,use,source){
  // Player re-reads getItemBlockingWith after durability. A broken shield gets no cooldown.
  if(t.pull!==use||!source?.directMelee||source.projectile||source.explosion||source.bypassShield)return 0;
  const c=handComponents(t,use.left,use.slot),blocks=component(c,"blocks_attacks");
  const seconds=weaponSeconds(source.attacker);
  const ticks=Math.round(Math.fround(Math.fround(Math.fround(seconds)*Math.fround(number(blocks?.disable_cooldown_scale,1)))*20));
  if(ticks<=0)return 0;
  (t.playerShieldCooldowns??=new Map()).set(group(c),ticks);
  const stillHolding=t.held===2;
  t.stopUse();
  if(stillHolding)t.held=2; // The client's physical use key stays down when the server cancels item use.
  const sound=blocks?blocks.disable_sound:"minecraft:item.shield.break";
  const name=typeof sound==="string"?sound:sound?.sound_id;
  if(name)t.localSound(name.replace(/^minecraft:/,""),[t.x,t.y+t.eyeHeight,t.z],.8,.8+Math.random()*.4);
  return ticks;
}
