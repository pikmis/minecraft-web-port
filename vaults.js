function number(v,r){
  return typeof v==="number"?v:v.min+Math.floor(r()*(v.max-v.min+1));
}
function choose(entries,r){
  let n=r()*entries.reduce((sum,e)=>sum+(e.weight??1),0);
  return entries.find(e=>(n-=e.weight??1)<0);
}
function enchant(data,item,level,r){
  const value=item.endsWith("iron_axe")?14:item.includes("iron_")?9:item.includes("diamond_")?10:1;
  const roll=()=>Math.floor(r()*(Math.floor(value/4)+1));
  level+=1+roll()+roll();
  level=Math.max(1,Math.round(level*(1+(r()+r()-1)*.15)));
  const result={},cost=(rule,l)=>rule.base+(l-1)*rule.per_level_above_first;
  let pool=[];
  for(const [key,d] of Object.entries(data.vaultEnchants)){
    if(!d.items.includes(item))continue;
    for(let n=d.max_level;n>=1;n--)if(level>=cost(d.min_cost,n)&&level<=cost(d.max_cost,n)){
      pool.push({key,n,weight:d.weight,exclusive:d.exclusive});break;
    }
  }
  while(pool.length){
    const e=choose(pool,r);
    result[e.key]=e.n;
    if(Math.floor(r()*50)>level)break;
    pool=pool.filter(v=>v.key!==e.key&&!e.exclusive.includes(v.key)&&!v.exclusive.includes(e.key));
    level=Math.floor(level/2);
  }
  return result;
}
export function vaultItems(data,table,r=Math.random,biome=null){
  const out=[];
  for(const pool of data.vaultLoot[table]){
    if(pool.condition&&r()>=pool.condition.chance)continue;
    const rolls=number(pool.rolls,r);
    for(let i=0;i<rolls;i++){
      const e=choose(pool.entries.filter(e=>!e.condition?.predicate?.biomes||e.condition.predicate.biomes.includes(biome)),r);
      if(e.type==="minecraft:loot_table"){
        out.push(...vaultItems(data,e.value.split("/").at(-1),r));continue;
      }
      const stack={id:e.name,n:1},c={};
      for(const f of [].concat(e.modifier??[])){
        switch(f.type.slice(10)){
          case "set_count":stack.n=number(f.count,r);break;
          case "set_potion":c.potion=f.id;c.potion_contents={potion:f.id};break;
          case "set_ominous_bottle_amplifier":c.ominous_bottle_amplifier=number(f.amplifier,r);break;
          case "set_damage":{
            const fraction=f.damage.min+r()*(f.damage.max-f.damage.min);
            stack.damage=Math.floor((1-fraction)*data.stats[e.name][1]);break;
          }
          case "enchant_randomly":{
            const key=f.options[Math.floor(r()*f.options.length)].slice(10);
            c.enchantments={[key]:1+Math.floor(r()*(data.vaultEnchants[key]?.max_level??1))};break;
          }
          case "set_enchantments":c.enchantments=Object.fromEntries(Object.entries(f.enchantments).map(([k,v])=>[k.slice(10),v]));break;
          case "enchant_with_levels":c.enchantments=enchant(data,e.name,number(f.levels,r),r);break;
        }
      }
      if(c.enchantments&&stack.id==="minecraft:book"){
        stack.id="minecraft:enchanted_book";
        c.stored_enchantments=c.enchantments;delete c.enchantments;
      }
      if(Object.keys(c).length)stack.components=c;
      out.push(stack);
    }
  }
  return out;
}
function phase(t,v,state){
  const key=v.cell.join(),old=t.blockStateEdits.get(key)??t.noise?.nativeState(...v.cell);
  const props=Object.fromEntries((old?.properties??"").split(",").filter(Boolean).map(p=>p.split("=")));
  props.vault_state=state;
  t.blockStateEdits.set(key,{id:"minecraft:vault",properties:Object.keys(props).sort().map(k=>k+"="+props[k]).join(",")});
  t.patchBlock(...v.cell);
}
export function openVault(t,hit,id,left){
  if(hit?.id!=="minecraft:vault"||!["minecraft:trial_key","minecraft:ominous_trial_key"].includes(id))return false;
  const key=hit.cell.join(),old=t.blockStateEdits.get(key)??t.noise?.nativeState(...hit.cell);
  const ominous=old?.properties.includes("ominous=true")??false;
  const played=t.vaults.has(key);
  if(played||ominous!==(id==="minecraft:ominous_trial_key")){
    t.localSound(played?"block.vault.reject_rewarded_player":"block.vault.insert_item_fail",hit.cell,1,1);
    return true;
  }
  const rewards=vaultItems(t.data,ominous?"reward_ominous":"reward");
  if(!rewards.length)return false;
  const vault={cell:hit.cell,delay:14,rewards,opening:true};
  t.vaults.set(key,vault);phase(t,vault,"unlocking");
  if(!t.creative){
    if(left){if(--t.equipment[4].n===0)t.equipment[4]=null;}
    else if(--t.counts[t.slot]===0){t.hotbar[t.slot]=null;t.components[t.slot]=null;}
  }
  t.swingStart=t.time;t.localSound("block.vault.insert_item",hit.cell,1,1);
  return true;
}
export function tickVaults(t){
  for(const v of t.vaults.values()){
    if(!v.delay||--v.delay>0)continue;
    const [x,y,z]=v.cell;
    if(t.block(x,y,z)!=="minecraft:vault")continue;
    if(v.opening){
      v.opening=false;v.delay=20;phase(t,v,"ejecting");
      t.localSound("block.vault.open_shutter",v.cell,1,1);continue;
    }
    const s=v.rewards.pop();
    if(!s){
      phase(t,v,"inactive");t.localSound("block.vault.close_shutter",v.cell,1,1);continue;
    }
    for(let i=0;i<s.n;i++)t.drops.push({id:s.id,components:s.components,damage:s.damage,x:x+.5,y:y+1.2,z:z+.5,
      dx:(Math.random()-.5)*.1,dy:.3,dz:(Math.random()-.5)*.1,age:0,bob:Math.random()*6.28});
    v.delay=20;t.localSound("block.vault.eject_item",v.cell,1,1);
  }
}
