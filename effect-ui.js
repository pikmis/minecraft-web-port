// Isolated 26.4 UI draft: finite nonambient beneficial count is zero for these
// four current effects. Draw coordinates are logical GUI pixels.
const at = new Map([
  ["minecraft:hunger", {image:"hungerEffect",color:5797459}],
  ["minecraft:slowness", {image:"slownessEffect",color:9154528}],
  ["minecraft:poison", {image:"poisonEffect",color:8889187}],
  ["minecraft:weakness", {image:"weaknessEffect",color:4738376}],
]);
const native = ["minecraft:slowness","minecraft:poison","minecraft:weakness"];
const valid = n=>Number.isSafeInteger(n)&&n>0;
const f = Math.fround;
const clamp = (n,low,high) => Math.max(low,Math.min(high,n));
const RADIANS_TO_TABLE=10430.378350470453;

// MobEffectInstance.compareTo for finite nonambient effects below 32147 ticks.
function entries(scene) {
  const values=[];
  if(valid(scene.hungerTicks)) values.push(["minecraft:hunger",scene.hungerTicks]);
  for(const id of native){
    const value=scene.statusEffects?.[id];
    if(value?.id===id&&value.amplifier===0&&valid(value.duration))values.push([id,value.duration]);
  }
  return values.map(([id,duration])=>({id,duration,...at.get(id)}))
    .sort((a,b)=>a.duration-b.duration||a.color-b.color);
}

// MobEffectUtil -> StringUtil.formatTickDuration. No wall-clock countdown.
export function effectDurationText(ticks, tickrate=20) {
  const s=Math.floor(f(f(ticks)/f(tickrate)));
  const pair=n=>String(n).padStart(2,"0");
  const min=Math.floor(s/60),h=Math.floor(min/60);
  return (h>0?pair(h)+":":"")+pair(min%60)+":"+pair(s%60);
}

// Hud.extractEffects keeps the square background opaque. For the icon only
// it quantizes phase via Mth.cos's 16-bit sine table.
export function nativeIconAlpha(duration) {
  if(duration>200)return 1;
  const seconds=10-Math.trunc(duration/20);
  const primary=clamp(f(f(f(duration/10)/5)*.5),0,.5);
  const phase=f(f(f(duration)*f(Math.PI))/5);
  const tableIndex=Math.trunc(phase*RADIANS_TO_TABLE+16384.5)&65535;
  const secondary=f(f(Math.sin(tableIndex/RADIANS_TO_TABLE))*clamp(f(f(seconds/10)*.25),0,.25));
  return clamp(f(primary+secondary),0,1);
}

export function hudEffectSlots(scene, width) {
  return entries(scene).reverse().map((entry,i)=>({
    ...entry,x:width-25*(i+1),y:27,alpha:nativeIconAlpha(entry.duration)
  }));
}

// InventoryScreen.showsActiveEffects delegates to EffectsInInventory.canSeeEffects.
export function inventoryEffectX(width, inventoryWidth){
  return ((width-inventoryWidth)>>1)+inventoryWidth+2;
}
export function inventoryCanShowEffects(width, inventoryWidth) {
  return width-inventoryEffectX(width,inventoryWidth)>=32;
}

function clipText(value,maxWidth,width) {
  let out="";
  for(const char of value){
    if(width(out+char)>maxWidth)break;
    out+=char;
  }
  return out+"...";
}

// EffectsInInventory: sort natural (the HUD reverses it), logical
// compact/full width thresholds, original elapsed format/offsets.
export function inventoryEffectSlots(scene,screenWidth,x,y,labels,width) {
  const available=screenWidth-x;
  if(available<32)return [];
  const all=entries(scene);
  const maxWidth=available>=120 ? available-7 : 32;
  const step=all.length>5?Math.trunc(132/(all.length-1)):33;
  return all.map((entry,i)=>{
    const name=labels["effect."+entry.id.replace(":",".")];
    const elapsed=effectDurationText(entry.duration);
    const cardWidth=Math.min(maxWidth,39+Math.max(width(name),width(elapsed)));
    const textWidth=cardWidth-39;
    const isClipped=textWidth>0&&width(name)>textWidth;
    const shortName=textWidth<=0?null:isClipped?clipText(name,textWidth-width("..."),width):name;
    return {...entry,x,y:y+i*step,cardWidth,step,name,shortName,elapsed,tooltip:textWidth<=0||isClipped};
  });
}
