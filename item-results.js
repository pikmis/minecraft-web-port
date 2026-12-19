import {potionId} from "./brewing.js";

const canonical=c=>Array.isArray(c)?c.map(canonical):c&&typeof c==="object"?
  Object.fromEntries(Object.keys(c).sort().map(k=>[k,canonical(c[k])])):c;
export function stackPayloadEquals(a,b){
  return !!a&&!!b&&a.id===b.id&&(a.damage??0)===(b.damage??0)&&
    JSON.stringify(canonical(a.components??{}))===JSON.stringify(canonical(b.components??{}));
}

export function giveResult(t,left,id,components=null,uniqueCreative=false){
  const off=t.equipment[4],n=left?off.n:t.counts[t.slot];
  const replace=!t.creative&&n===1;
  const stack={id,n:1,damage:0,components};
  if(replace&&left){t.equipment[4]=stack;return;}
  if(!replace&&!t.creative){if(left)off.n--;else t.counts[t.slot]--;}
  const limit=t.data.stats[id]?.[0]??64;
  const same=(other,c)=>other===id&&JSON.stringify(c??null)===JSON.stringify(components);
  if(!replace){
    const i=t.hotbar.findIndex((v,j)=>same(v,t.components[j])&&(t.counts[j]<limit||t.creative&&uniqueCreative));
    const s=t.storage.find(v=>v&&same(v.id,v.components)&&(v.n<limit||t.creative&&uniqueCreative));
    if(i>=0||s){
      if(t.creative&&uniqueCreative)return;
      if(i>=0)t.counts[i]++;else s.n++;
      return;
    }
  }
  const i=replace?t.slot:t.hotbar.indexOf(null),j=t.storage.indexOf(null);
  if(i>=0){t.hotbar[i]=id;t.counts[i]=1;t.damage[i]=0;t.components[i]=components;}
  else if(j>=0)t.storage[j]=stack;
  else if(!t.creative||!uniqueCreative)t.drops.push({...stack,x:t.x,y:t.y+1,z:t.z,dx:0,dy:.1,dz:0,age:0,pickupDelay:40,bob:0});
}
// PotionContents.is(Potions.WATER) requires a potion and no custom effects.
export function waterBottleToMud(t,cell,components,source=cell,hand=false){
  const contents=components?.potion_contents??components?.["minecraft:potion_contents"];
  const name=contents?.potion??components?.potion;
  if((name!=="water"&&name!=="minecraft:water")||contents?.custom_effects?.length||
    !t.data.mudConvertible?.includes(t.block(...cell)))return false;
  const center=source.map(v=>v+.5);
  if(hand)t.localSound("entity.generic.splash",center,1,1);
  t.mudSplash?.(source);
  t.localSound("item.bottle.empty",center,1,1);
  t.setBlock(...cell,"minecraft:mud",true);
  return true;
}
export function blockItemUse(t,hit,id,left){
  if(!hit)return false;
  const c=left?t.equipment[4]?.components:t.components[t.slot];
  const key=hit.cell.join(),state=t.blockStateEdits.get(key)??t.noise?.nativeState(...hit.cell);
  const props=state?.properties??"";
  let sound;
  if(id==="minecraft:potion"&&hit.before[1]>=hit.cell[1]&&waterBottleToMud(t,hit.cell,c,hit.cell,true)){
    // PotionItem.useOn consumes the held stack; only the dispenser behavior has a remainder.
    if(!t.creative){
      if(left){if(--t.equipment[4].n<=0)t.equipment[4]=null;}
      else if(--t.counts[t.slot]<=0){t.hotbar[t.slot]=null;t.components[t.slot]=null;t.damage[t.slot]=0;}
    }
    t.swingStart=t.time;return true;
  }
  if(id==="minecraft:compass"&&hit.id==="minecraft:lodestone"){
    const next={...c,lodestone_tracker:{target:{dimension:t.currentDimension(),pos:hit.cell.slice()},tracked:true}};
    delete next["minecraft:lodestone_tracker"];
    giveResult(t,left,id,next);
    sound="item.lodestone_compass.lock";
  }else if(id==="minecraft:glass_bottle"&&(hit.id==="minecraft:beehive"||hit.id==="minecraft:bee_nest")&&props.includes("honey_level=5")){
    giveResult(t,left,"minecraft:honey_bottle",null,true);
    t.blockStateEdits.set(key,{id:hit.id,properties:props.replace("honey_level=5","honey_level=0")});
    t.patchBlock(...hit.cell);sound="item.bottle.fill";
  }else if(id==="minecraft:glass_bottle"&&(hit.id==="minecraft:water"||t.isWaterlogged(...hit.cell)||hit.id==="minecraft:water_cauldron")){
    if(hit.id==="minecraft:water_cauldron"){
      const level=Number(props.match(/level=(\d)/)?.[1]??1)-1;
      const next=level?"minecraft:water_cauldron":"minecraft:cauldron";
      t.setBlock(...hit.cell,next,true,undefined,undefined,{id:next,properties:level?"level="+level:""});
    }
    giveResult(t,left,"minecraft:potion",{potion:"minecraft:water",potion_contents:{potion:"minecraft:water"}},true);
    sound="item.bottle.fill";
  }else if(id==="minecraft:potion"&&potionId(c)==="minecraft:water"&&(hit.id==="minecraft:cauldron"||hit.id==="minecraft:water_cauldron")){
    const level=hit.id==="minecraft:cauldron"?0:Number(props.match(/level=(\d)/)?.[1]??1);
    if(level>=3)return false;
    t.setBlock(...hit.cell,"minecraft:water_cauldron",true,undefined,undefined,{id:"minecraft:water_cauldron",properties:"level="+(level+1)});
    giveResult(t,left,"minecraft:glass_bottle",null,true);
    sound="item.bottle.empty";
  }else return false;
  t.localSound(sound,hit.cell,1,1);
  t.swingStart=t.time;return true;
}
