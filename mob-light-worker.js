// Java 26.4 light gate + a single covered daytime candidate in the current
// loaded Overworld column. Does not replace the ordinary night/pack scheduler.
const air=new Set(["minecraft:air","minecraft:cave_air","minecraft:void_air"]);
const standard=new Set(["skeleton","spider","creeper","enderman","witch","zombie_villager"]);
// Deliberately only ordinary, full natural/building surfaces here.
// Mob.checkMobSpawnRules uses a block-specific predicate, not "solid" alone.
const floors=new Set("stone deepslate tuff dirt grass_block granite diorite andesite cobblestone cobbled_deepslate stone_bricks dripstone_block".split(" ").map(s=>"minecraft:"+s));

export function passesMonsterSpawnLight(packed,dimension,skyDarken,thundering=false,random=Math.random){
  const sky=packed&15,block=(packed>>4)&15;
  if(sky>Math.floor(random()*32))return false;
  const cap=dimension.monster_spawn_block_light_limit;
  if(cap<15&&block>cap)return false;
  const local=Math.max(block,sky-(thundering?10:skyDarken));
  const spec=dimension.monster_spawn_light_level;
  let compare=spec;
  if(spec?.type==="minecraft:uniform"){
    const lo=spec.min_inclusive,hi=spec.max_inclusive;
    if(!Number.isInteger(lo)||!Number.isInteger(hi)||hi<lo)return false;
    compare=lo+Math.floor(random()*(hi-lo+1));
  }
  return Number.isInteger(compare)&&local<=compare;
}

export function spawnDayCaveMonster(animals,w,solid,x,z,chunk,random=Math.random){
  const bottom=w.source.minY;
  let top=w.maxY;
  while(top>bottom&&air.has(w.block(x,top-1,z)))top--;
  if(top<=bottom+1)return false;
  // Same vertical draw bounds as the Java heightmap for an already sampled column.
  // Only cover the formerly unreachable below-surface daytime branch.
  const y=bottom+Math.floor(random()*(top-bottom+1));
  if(y<=bottom||y>=top)return false;
  const distance=Math.hypot(x+.5-w.x,y-w.y,z+.5-w.z);
  if(distance<=24||distance>128||Math.hypot(x+.5-w.spawn[0],y-w.spawn[1],z+.5-w.spawn[2])<24)return false;
  const biome=w.noise?.nativeBiome?.(x,y,z)??chunk?.surfaceBiomes?.[(x&15)*16+(z&15)]??w.activeBiome;
  const groups=w.data.biomes[biome]?.attributes?.["minecraft:gameplay/natural_mob_spawns"]?.argument?.spawns_by_category?.monster;
  if(!groups?.length)return false;
  // Keep the original table's weights; unsupported, special and group-managed
  // entries remain skipped rather than becoming more probable.
  let weight=random()*groups.reduce((sum,g)=>sum+g.weight,0);
  const item=groups.find(g=>(weight-=g.weight)<0);
  const species=item?.type?.slice(10),type=w.data.mobs.types[species];
  if(!standard.has(species)||!type||y+type.h>w.maxY)return false;
  const floor=w.block(x,y-1,z);
  if(!floors.has(floor)||!solid(floor))return false;
  const cx=x+.5,cz=z+.5,half=type.w*.5,eps=1e-7;
  for(let X=Math.floor(cx-half+eps);X<=Math.floor(cx+half-eps);X++)
    for(let Z=Math.floor(cz-half+eps);Z<=Math.floor(cz+half-eps);Z++){
      const key=(X>>4)+","+(Z>>4);
      if(!w.chunks.has(key)||w.noise&&!w.noise.chunks.has(key))return false;
      for(let k=0;k<type.h;k++)if(!air.has(w.block(X,y+k,Z)))return false;
    }
  const thundering=Math.fround((w.weather?.thunderLevel??0)*(w.weather?.level??0))>.9;
  if(!passesMonsterSpawnLight(w.packedAt(x,y,z),w.data.dimension,w.skyDarken,thundering,random))return false;
  for(const other of animals.all.values()){
    if(other.removed||other.health<=0||!(other.w>0&&other.h>0))continue;
    const reach=(other.w+type.w)*.5;
    if(Math.abs(other.x-cx)<reach&&Math.abs(other.z-cz)<reach&&other.y<y+type.h&&other.y+other.h>y)return false;
  }
  return !!animals.spawn(species,cx,y,cz,random()*2*Math.PI,"night");
}
