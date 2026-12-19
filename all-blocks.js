import {teleportEgg} from "./ender-eye.js";
const RAILS=new Set(["minecraft:rail","minecraft:powered_rail","minecraft:detector_rail","minecraft:activator_rail"]);
const CAULDRONS=new Set(["minecraft:cauldron","minecraft:water_cauldron","minecraft:lava_cauldron","minecraft:powder_snow_cauldron"]);
const CROPS=new Set(["minecraft:wheat","minecraft:carrots","minecraft:potatoes","minecraft:beetroots","minecraft:melon_stem","minecraft:pumpkin_stem","minecraft:torchflower_crop","minecraft:pitcher_crop","minecraft:sweet_berry_bush"]);
const NO_BOX=new Set(["minecraft:cobweb","minecraft:tripwire","minecraft:vine","minecraft:glow_lichen","minecraft:sculk_vein","minecraft:resin_clump","minecraft:pink_petals","minecraft:wildflowers","minecraft:leaf_litter","minecraft:firefly_bush","minecraft:pale_hanging_moss","minecraft:spore_blossom","minecraft:kelp","minecraft:kelp_plant","minecraft:seagrass","minecraft:tall_seagrass","minecraft:sugar_cane","minecraft:bamboo_sapling","minecraft:dead_bush","minecraft:hanging_roots","minecraft:mangrove_propagule","minecraft:frogspawn","minecraft:cave_air","minecraft:void_air","minecraft:structure_void","minecraft:bubble_column","minecraft:light","minecraft:moving_piston"]);
const FULL_CUBES=new Set(["minecraft:barrier","minecraft:piston_head","minecraft:slime_block","minecraft:honey_block","minecraft:tnt","minecraft:sponge","minecraft:wet_sponge","minecraft:frosted_ice","minecraft:brittle_ice","minecraft:infested_deepslate","minecraft:suspicious_sand","minecraft:suspicious_gravel","minecraft:beacon","minecraft:sculk","minecraft:sculk_catalyst","minecraft:creaking_heart","minecraft:bee_nest","minecraft:beehive","minecraft:blast_furnace","minecraft:smoker","minecraft:cartography_table","minecraft:loom","minecraft:smithing_table","minecraft:crafter","minecraft:chiseled_bookshelf","minecraft:observer","minecraft:respawn_anchor","minecraft:spawner","minecraft:trial_spawner","minecraft:vault","minecraft:trapped_chest","minecraft:command_block","minecraft:chain_command_block","minecraft:repeating_command_block","minecraft:structure_block","minecraft:jigsaw","minecraft:test_block","minecraft:test_instance_block","minecraft:mangrove_roots"]);

export const isRail=id=>RAILS.has(id);
export const isCauldron=id=>CAULDRONS.has(id);
export const isCake=id=>id==="minecraft:cake"||id?.endsWith("_candle_cake");
export const isCrop=id=>CROPS.has(id);
export const isTransparentBlock=id=>NO_BOX.has(id)||RAILS.has(id)||CROPS.has(id)||CAULDRONS.has(id)||isCake(id)||
  id==="minecraft:ladder"||id==="minecraft:scaffolding"||id==="minecraft:lily_pad"||id==="minecraft:daylight_detector"||
  id==="minecraft:chain"||id==="minecraft:iron_chain"||id==="minecraft:bell"||id==="minecraft:lectern"||
  id==="minecraft:grindstone"||id==="minecraft:stonecutter"||id==="minecraft:enchanting_table"||id==="minecraft:brewing_stand"||
  id==="minecraft:ender_chest"||id==="minecraft:conduit"||id==="minecraft:sea_pickle"||id==="minecraft:dragon_egg"||
  id==="minecraft:flower_pot"||id?.startsWith("minecraft:potted_")||id?.endsWith("_carpet")||
  id?.endsWith("_door")||id?.endsWith("_trapdoor")||id?.endsWith("_fence_gate")||id?.endsWith("_bed")||id?.endsWith("_chain");

export function canWaterlog(t,x,y,z,id){
  if(!id||id==="minecraft:air")return false;
  if(t.data?.slabs?.[id])return t.halves?.get(x+","+y+","+z)!=="double";
  if(t.data?.stairs?.[id]||id.endsWith("_fence")||id.endsWith("_wall")||id.endsWith("_fence_gate")||id.endsWith("_trapdoor")||id.endsWith("_coral")||id.endsWith("_coral_fan")||id.endsWith("_coral_wall_fan")||id.endsWith("_candle")||id.endsWith("lightning_rod")||id.endsWith("_sign")||id.endsWith("_hanging_sign")||id.endsWith("_wall_sign")||id.endsWith("_wall_hanging_sign")||isRail(id))return true;
  return ["minecraft:chest","minecraft:trapped_chest","minecraft:ender_chest","minecraft:copper_chest","minecraft:chain","minecraft:iron_chain","minecraft:lantern","minecraft:soul_lantern","minecraft:amethyst_cluster","minecraft:small_amethyst_bud","minecraft:medium_amethyst_bud","minecraft:large_amethyst_bud","minecraft:bell","minecraft:lectern","minecraft:conduit","minecraft:sea_pickle","minecraft:campfire","minecraft:soul_campfire","minecraft:pointed_dripstone"].includes(id)||id.endsWith("_copper_chest");
}

const BREW_MIXES={
  "water|nether_wart":"awkward","water|redstone":"mundane","water|glowstone_dust":"thick","water|fermented_spider_eye":"weakness",
  "awkward|breeze_rod":"wind_charged","awkward|slime_block":"oozing","awkward|stone":"infested","awkward|cobweb":"weaving","awkward|ice_ball":"freezing",
  "awkward|golden_carrot":"night_vision","awkward|magma_cream":"fire_resistance","awkward|rabbit_foot":"leaping","awkward|turtle_helmet":"turtle_master",
  "awkward|sugar":"swiftness","awkward|pufferfish":"water_breathing","awkward|glistering_melon_slice":"healing","awkward|spider_eye":"poison",
  "awkward|ghast_tear":"regeneration","awkward|blaze_powder":"strength","awkward|phantom_membrane":"slow_falling",
  "night_vision|redstone":"long_night_vision","night_vision|fermented_spider_eye":"invisibility","long_night_vision|fermented_spider_eye":"long_invisibility","invisibility|redstone":"long_invisibility",
  "fire_resistance|redstone":"long_fire_resistance","freezing|redstone":"long_freezing","water_breathing|redstone":"long_water_breathing",
  "weakness|redstone":"long_weakness","slow_falling|redstone":"long_slow_falling",
  "leaping|redstone":"long_leaping","leaping|glowstone_dust":"strong_leaping","leaping|fermented_spider_eye":"slowness","long_leaping|fermented_spider_eye":"long_slowness",
  "slowness|redstone":"long_slowness","slowness|glowstone_dust":"strong_slowness",
  "turtle_master|redstone":"long_turtle_master","turtle_master|glowstone_dust":"strong_turtle_master",
  "swiftness|redstone":"long_swiftness","swiftness|glowstone_dust":"strong_swiftness","swiftness|fermented_spider_eye":"slowness","long_swiftness|fermented_spider_eye":"long_slowness",
  "healing|glowstone_dust":"strong_healing","healing|fermented_spider_eye":"harming","strong_healing|fermented_spider_eye":"strong_harming","harming|glowstone_dust":"strong_harming",
  "poison|redstone":"long_poison","poison|glowstone_dust":"strong_poison","poison|fermented_spider_eye":"harming","long_poison|fermented_spider_eye":"harming","strong_poison|fermented_spider_eye":"strong_harming",
  "regeneration|redstone":"long_regeneration","regeneration|glowstone_dust":"strong_regeneration",
  "strength|redstone":"long_strength","strength|glowstone_dust":"strong_strength"
};

export function brewResult(potionId,ingredientId){
  const p=String(potionId||"minecraft:water").replace("minecraft:","");
  const ing=String(ingredientId||"").replace("minecraft:","");
  const out=BREW_MIXES[p+"|"+ing];
  return out?"minecraft:"+out:null;
}

export function railShapeAt(t,x,y,z,id){
  const has=(dx,dy,dz)=>isRail(t.block(x+dx,y+dy,z+dz));
  const conn=(dx,dz)=>has(dx,0,dz)||has(dx,1,dz)||has(dx,-1,dz);
  const n=conn(0,-1),s=conn(0,1),w=conn(-1,0),e=conn(1,0);
  if(has(0,1,-1))return "ascending_north";
  if(has(0,1,1))return "ascending_south";
  if(has(1,1,0))return "ascending_east";
  if(has(-1,1,0))return "ascending_west";
  if(id==="minecraft:rail"){
    if(s&&e)return "south_east";
    if(s&&w)return "south_west";
    if(n&&w)return "north_west";
    if(n&&e)return "north_east";
  }
  if(e||w)return "east_west";
  return "north_south";
}

export function updateRailNetwork(t,x,y,z){
  for(const [dx,dy,dz] of [[0,0,0],[1,0,0],[-1,0,0],[0,0,1],[0,0,-1],[1,-1,0],[-1,-1,0],[0,-1,1],[0,-1,-1],[1,1,0],[-1,1,0],[0,1,1],[0,1,-1]]){
    const rx=x+dx,ry=y+dy,rz=z+dz,rid=t.block(rx,ry,rz);
    if(!isRail(rid))continue;
    const shape=railShapeAt(t,rx,ry,rz,rid);
    const key=[rx,ry,rz].join(","),old=t.blockStateEdits.get(key)??t.noise?.nativeState?.(rx,ry,rz);
    const cur=old?.id===rid?old:null,wet=!!(t.isWaterlogged?.(rx,ry,rz)||cur?.properties?.includes("waterlogged=true"));
    const props=(rid==="minecraft:rail"?"":"powered="+!!cur?.properties?.includes("powered=true")+",")+`shape=${shape},waterlogged=${wet}`;
    if(cur?.properties!==props){t.blockStateEdits.set(key,{...cur,id:rid,properties:props});t.patchBlock(rx,ry,rz);}
  }
}

export function extraBlockLight(id,props=""){
  if(id==="minecraft:light")return Number(props.match(/level=(\d+)/)?.[1]??15);
  if(id==="minecraft:beacon"||id==="minecraft:conduit"||id==="minecraft:sea_pickle"||id==="minecraft:end_portal"||id==="minecraft:end_gateway")return 15;
  if(id==="minecraft:end_rod")return 14;
  if(id==="minecraft:lava_cauldron")return 15;
  if(id==="minecraft:wall_torch")return 14;
  if(id==="minecraft:soul_wall_torch")return 10;
  if(id==="minecraft:copper_wall_torch")return 14;
  if(id==="minecraft:redstone_torch"||id==="minecraft:redstone_wall_torch")return props.includes("lit=false")?0:7;
  if(id==="minecraft:redstone_ore"||id==="minecraft:deepslate_redstone_ore")return props.includes("lit=true")?9:0;
  if(id==="minecraft:respawn_anchor")return props.includes("charges=0")?0:11;
  if(id==="minecraft:enchanting_table"||id==="minecraft:ender_chest"||id==="minecraft:glow_lichen")return 7;
  if(id==="minecraft:firefly_bush")return 2;
  if(id==="minecraft:brewing_stand"||id==="minecraft:dragon_egg"||id==="minecraft:end_portal_frame"||id==="minecraft:sculk_sensor"||id==="minecraft:calibrated_sculk_sensor")return 1;
  if(id==="minecraft:sculk_catalyst"||id==="minecraft:vault")return 6;
  return 0;
}

export function extraBlockBoxes(id,props="",outline=false){
  if(isRail(id))return outline?[[0,0,0,1,2/16,1]]:[];
  if(id==="minecraft:structure_void")return outline?[[5/16,5/16,5/16,11/16,11/16,11/16]]:[];
  if(id==="minecraft:light")return outline?[[0,0,0,1,1,1]]:[];
  if(NO_BOX.has(id)||isCrop(id))return outline?[[2/16,0,2/16,14/16,8/16,14/16]]:[];
  if(id==="minecraft:lily_pad")return [[1/16,0,1/16,15/16,1.5/16,15/16]];
  if(id==="minecraft:carpet"||id==="minecraft:moss_carpet"||id==="minecraft:pale_moss_carpet")return [[0,0,0,1,1/16,1]];
  if(id==="minecraft:daylight_detector")return [[0,0,0,1,6/16,1]];
  if(id==="minecraft:comparator")return [[0,0,0,1,2/16,1]];
  if(id==="minecraft:stonecutter")return [[0,0,0,1,9/16,1]];
  if(id==="minecraft:composter"||isCauldron(id))return [[0,0,0,1,1,1]];
  if(isCake(id)){
    const bites=Number(props.match(/bites=(\d+)/)?.[1]??0);
    return [[(1+bites*2)/16,0,1/16,15/16,8/16,15/16]];
  }
  if(id==="minecraft:cactus")return [[1/16,0,1/16,15/16,1,15/16]];
  if(id==="minecraft:bamboo")return [[6/16,0,6/16,10/16,1,10/16]];
  if(id==="minecraft:dragon_egg")return [[1/16,0,1/16,15/16,1,15/16]];
  if(id==="minecraft:conduit"||id==="minecraft:heavy_core"||id==="minecraft:sea_pickle")return [[5/16,0,5/16,11/16,6/16,11/16]];
  if(id==="minecraft:turtle_egg"||id==="minecraft:sniffer_egg"||id==="minecraft:dried_ghast")return [[3/16,0,3/16,13/16,7/16,13/16]];
  if(id==="minecraft:end_portal_frame")return props.includes("eye=true")?[[0,0,0,1,13/16,1],[.25,13/16,.25,.75,1,.75]]:[[0,0,0,1,13/16,1]];
  if(id==="minecraft:lectern"||id==="minecraft:grindstone"||id==="minecraft:bell"||id==="minecraft:decorated_pot")return [[1/16,0,1/16,15/16,1,15/16]];
  if(id==="minecraft:end_rod"||id==="minecraft:pointed_dripstone"||id==="minecraft:icicle"||id==="minecraft:ice_crystal"||id==="minecraft:sulfur_spike")return [[6/16,0,6/16,10/16,1,10/16]];
  if(id==="minecraft:redstone_torch"||id==="minecraft:redstone_wall_torch"||id==="minecraft:wall_torch"||id==="minecraft:soul_wall_torch"||id==="minecraft:copper_wall_torch")return outline?[[6/16,0,6/16,10/16,10/16,10/16]]:[];
  if(id==="minecraft:scaffolding")return [[0,0,0,1,1,1]];
  if(id.endsWith("_copper_chest")||id==="minecraft:copper_chest")return [[1/16,0,1/16,15/16,14/16,15/16]];
  if(id.endsWith("copper_golem_statue"))return [[3/16,0,3/16,13/16,1,13/16]];
  if(FULL_CUBES.has(id))return [[0,0,0,1,1,1]];
  return null;
}

export function defaultStateProps(data,id){
  const def=data.dimensionStates?.[id];
  if(!def)return "";
  const first=Object.keys(def.variants??{})[0];
  if(first!==undefined)return first;
  for(const part of def.multipart??[]){
    if(part.when&&typeof part.when==="object"&&!part.when.OR&&!part.when.AND){
      return Object.entries(part.when).map(([k,v])=>`${k}=${String(v).split("|")[0]}`).join(",");
    }
  }
  return "";
}

export function placeExtraState(t,id,hit){
  const hFacing=["south","west","north","east"][Math.floor(t.yaw/90+.5)&3];
  const opp={north:"south",south:"north",west:"east",east:"west"}[hFacing];
  const [dx,dy,dz]=hit.before.map((v,i)=>v-hit.cell[i]);
  if(id==="minecraft:end_portal_frame")return {id,properties:"eye=false,facing="+opp};
  if(id==="minecraft:redstone_torch"&&dy===0){
    const f=dx>0?"east":dx<0?"west":dz>0?"south":"north";
    return {id:"minecraft:redstone_wall_torch",properties:"facing="+f+",lit=true"};
  }
  if(id==="minecraft:redstone_torch")return {id,properties:"lit=true"};
  if(isRail(id)){
    const shape=(hFacing==="east"||hFacing==="west")?"east_west":"north_south";
    return {id,properties:id==="minecraft:rail"?"shape="+shape+",waterlogged=false":"powered=false,shape="+shape+",waterlogged=false"};
  }
  if(id==="minecraft:comparator")return {id,properties:`facing=${hFacing},mode=compare,powered=false`};
  if(id==="minecraft:daylight_detector")return {id,properties:"inverted=false,power=0"};
  if(id==="minecraft:observer")return {id,properties:`facing=${t.pitch>45?"up":t.pitch<-45?"down":opp},powered=false`};
  if(id==="minecraft:end_rod"||id==="minecraft:pointed_dripstone"){
    const f=dy>0?"up":dy<0?"down":dx>0?"east":dx<0?"west":dz>0?"south":"north";
    return {id,properties:id==="minecraft:end_rod"?"facing="+f:`thickness=tip,vertical_direction=${dy<0?"down":"up"},waterlogged=false`};
  }
  const def=t.data.dimensionStates?.[id];
  if(def?.variants){
    const match=Object.keys(def.variants).find(k=>k.includes("facing="+opp))??Object.keys(def.variants)[0]??"";
    return {id,properties:match};
  }
  return {id,properties:defaultStateProps(t.data,id)};
}

export function useExtraBlock(t,hit){
  const id=hit?.id;
  if(!id)return false;
  const key=hit.cell.join(),raw=t.blockStateEdits?.get(key);
  const held=t.hotbar[t.slot];
  if(id==="minecraft:cake"){
    if(held?.endsWith("_candle")&&(!raw||!raw.properties||raw.properties==="bites=0")){
      const c=held.replace("minecraft:","");
      t.setBlock(...hit.cell,"minecraft:"+c+"_cake",true);
      if(!t.creative&&--t.counts[t.slot]<=0){t.hotbar[t.slot]=null;t.counts[t.slot]=0;}
      t.swingStart=t.time;
      return true;
    }
    if(t.hunger<20||t.creative){
      const bites=Number(raw?.properties?.match(/bites=(\d+)/)?.[1]??0);
      if(!t.creative)t.hunger=Math.min(20,t.hunger+2);
      if(bites>=6)t.setBlock(...hit.cell,"minecraft:air",true);
      else{
        t.blockStateEdits.set(key,{id,properties:"bites="+(bites+1)});
        t.patchBlock(...hit.cell);
      }
      t.swingStart=t.time;
      return true;
    }
  }
  if(id.endsWith("_candle_cake")){
    if(held==="minecraft:flint_and_steel"||held==="minecraft:fire_charge"){
      t.blockStateEdits.set(key,{id,properties:"lit=true"});
      t.patchBlock(...hit.cell);t.swingStart=t.time;return true;
    }
  }
  if(id==="minecraft:cauldron"){
    if(held==="minecraft:water_bucket"||held==="minecraft:lava_bucket"||held==="minecraft:powder_snow_bucket"){
      const next=held==="minecraft:water_bucket"?"minecraft:water_cauldron":held==="minecraft:lava_bucket"?"minecraft:lava_cauldron":"minecraft:powder_snow_cauldron";
      t.setBlock(...hit.cell,next,true,undefined,undefined,{id:next,properties:next==="minecraft:lava_cauldron"?"":"level=3"});
      if(!t.creative)t.hotbar[t.slot]="minecraft:bucket";
      t.refreshLight(hit.cell[0],hit.cell[2],15);
      t.swingStart=t.time;return true;
    }
  }
  if((id==="minecraft:water_cauldron"||id==="minecraft:lava_cauldron"||id==="minecraft:powder_snow_cauldron")&&held==="minecraft:bucket"){
    const fill=id==="minecraft:water_cauldron"?"minecraft:water_bucket":id==="minecraft:lava_cauldron"?"minecraft:lava_bucket":"minecraft:powder_snow_bucket";
    t.setBlock(...hit.cell,"minecraft:cauldron",true);
    if(!t.creative)t.hotbar[t.slot]=fill;
    t.refreshLight(hit.cell[0],hit.cell[2],15);
    t.swingStart=t.time;return true;
  }
  if(id==="minecraft:tnt"&&(held==="minecraft:flint_and_steel"||held==="minecraft:fire_charge")){
    t.explodeAt?.(...hit.cell,4);
    t.swingStart=t.time;return true;
  }
  if(id==="minecraft:comparator"){
    const m=raw?.properties?.includes("mode=subtract")?"compare":"subtract";
    const f=raw?.properties?.match(/facing=\w+/)?.[0]??"facing=north";
    const p=raw?.properties?.match(/powered=\w+/)?.[0]??"powered=false";
    t.blockStateEdits.set(key,{id,properties:`${f},mode=${m},${p}`});
    t.patchBlock(...hit.cell);t.swingStart=t.time;return true;
  }
  if(id==="minecraft:daylight_detector"){
    const inv=raw?.properties?.includes("inverted=true")?"false":"true";
    t.blockStateEdits.set(key,{id,properties:`inverted=${inv},power=0`});
    t.patchBlock(...hit.cell);t.swingStart=t.time;return true;
  }
  if(id==="minecraft:dragon_egg")return teleportEgg(t,hit);
  if(id==="minecraft:composter"){
    const lvl=Number(raw?.properties?.match(/level=(\d+)/)?.[1]??0);
    if(lvl===8){
      t.looseItem(hit.cell,"minecraft:bone_meal");
      t.blockStateEdits.set(key,{id,properties:"level=0"});
      t.patchBlock(...hit.cell);t.swingStart=t.time;return true;
    }
    if(held&&(t.data.plants?.includes(held)||held.endsWith("_sapling")||held.endsWith("_seeds"))){
      const next=lvl>=6?8:lvl+1;
      t.blockStateEdits.set(key,{id,properties:"level="+next});
      if(!t.creative&&--t.counts[t.slot]<=0){t.hotbar[t.slot]=null;t.counts[t.slot]=0;}
      t.patchBlock(...hit.cell);t.swingStart=t.time;return true;
    }
  }
  if(id==="minecraft:respawn_anchor"){
    const ch=Number(raw?.properties?.match(/charges=(\d+)/)?.[1]??0);
    if(held==="minecraft:glowstone"&&ch<4){
      t.blockStateEdits.set(key,{id,properties:"charges="+(ch+1)});
      if(!t.creative&&--t.counts[t.slot]<=0){t.hotbar[t.slot]=null;t.counts[t.slot]=0;}
      t.patchBlock(...hit.cell);t.refreshLight(hit.cell[0],hit.cell[2],11);
      t.swingStart=t.time;return true;
    }
    if(ch>0){
      if(t.nether){t.anchorSpawn=[...hit.cell];t.swingStart=t.time;return true;}
      t.explodeAt?.(...hit.cell,5);t.swingStart=t.time;return true;
    }
  }
  if(id==="minecraft:copper_golem_statue"||id.endsWith("copper_golem_statue")){
    const poses=["standing","sitting","running","star"];
    const cur=raw?.properties?.match(/copper_golem_pose=(\w+)/)?.[1]??"standing";
    const next=poses[(poses.indexOf(cur)+1)%poses.length];
    const f=raw?.properties?.match(/facing=\w+/)?.[0]??"facing=north";
    t.blockStateEdits.set(key,{id,properties:`copper_golem_pose=${next},${f},waterlogged=false`});
    t.patchBlock(...hit.cell);t.swingStart=t.time;return true;
  }
  return false;
}
