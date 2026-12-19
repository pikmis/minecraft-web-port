export function potionId(c){
  const id=c?.potion_contents?.potion??c?.["minecraft:potion_contents"]?.potion??c?.potion??"minecraft:water";
  return id.includes(":")?id:"minecraft:"+id;
}
export function brewTick(t,box,cell){
  const slots=box.slots,ing=slots[3];
  if(!box.fuel&&slots[4]?.id==="minecraft:blaze_powder"){
    box.fuel=20;
    if(--slots[4].n===0)slots[4]=null;
  }
  const outputs=[];
  if(ing)for(let i=0;i<3;i++){
    const s=slots[i];
    if(!s)continue;
    const result=t.data.brewing[[s.id,potionId(s.components),ing.id].join("|")];
    if(result)outputs.push([i,...result]);
  }
  if(!outputs.length||(box.progress&&box.reagent!==ing.id)){
    box.progress=0;box.reagent=null;return;
  }
  if(!box.progress){
    if(!(box.fuel>0))return;
    box.fuel--;box.progress=1;box.reagent=ing.id;
    return;
  }
  if(box.progress++<400)return;
  box.progress=0;box.reagent=null;
  for(const [i,id,potion] of outputs){
    const c={...slots[i].components,potion,potion_contents:{potion}};
    delete c["minecraft:potion_contents"];
    slots[i]={id,n:1,components:c};
  }
  if(--ing.n===0)slots[3]=null;
  if(ing.id==="minecraft:dragon_breath"){
    if(!slots[3])slots[3]={id:"minecraft:glass_bottle",n:1};
    else t.looseItem(cell,"minecraft:glass_bottle");
  }
  t.localSound("block.brewing_stand.brew",cell,1,1);
}
export function potionEffects(data,c){
  const key=potionId(c);
  const contents=c?.potion_contents??c?.["minecraft:potion_contents"];
  return [...(data?.potions?.[key]??[]),...(contents?.custom_effects??[])].map(effect=>{
    if(effect.id==="minecraft:instant_health")return {instantHeal:4<<effect.amplifier};
    if(effect.id==="minecraft:instant_damage")return {instantDmg:6<<effect.amplifier};
    return {...effect,potion:true};
  });
}
export function applyDrink(t,c){
  for(const e of potionEffects(t.data,c)){
    if(e.instantHeal)t.health=Math.min(20,t.health+e.instantHeal);
    else if(e.instantDmg)t.hurt(e.instantDmg,{bypassArmor:true,bypassShield:true});
    else{
      const old=t.statusEffects[e.id];
      if(!old||old.amplifier<e.amplifier||old.amplifier===e.amplifier&&old.duration<e.duration)
        t.statusEffects[e.id]=e;
    }
  }
}
