const frost="minecraft:frosted_ice",water="minecraft:water";
const neighbors=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
const delay=(start,span)=>start+Math.floor(Math.random()*span);

export function bootStep(t,ground){
  const boots=t.equipment?.[3],ench=boots?.components?.enchantments;
  const soul=ground==="minecraft:soul_sand"||ground==="minecraft:soul_soil";
  const speed=soul&&!t.flying?(ench?.soul_speed??0):0;
  const bonus=speed?.0405+.0105*(speed-1):0;
  const x=Math.floor(t.x),y=Math.floor(t.y)-1,z=Math.floor(t.z);
  const pos=t.grounded&&!t.riding?[x,y,z,boots?.id,speed,ench?.frost_walker].join():null;
  if(pos===t.lastBootPos)return bonus;
  t.lastBootPos=pos;
  if(!pos)return bonus;
  if(speed&&!t.creative&&!boots.components.unbreakable&&Math.random()<.04/(1+(ench.unbreaking??0))){
    boots.damage=(boots.damage??0)+1;
    if(boots.damage>=t.data.stats[boots.id][1])t.equipment[3]=null;
  }
  if(!ench?.frost_walker)return bonus;
  const radius=Math.min(16,2+ench.frost_walker);
  for(let i=x-radius;i<=x+radius;i++)for(let k=z-radius;k<=z+radius;k++){
    if((i+.5-t.x)**2+(k+.5-t.z)**2>=radius**2||t.block(i,y,k)!==water||t.amount(i,y,k)!==8||
      t.block(i,y+1,k)!=="minecraft:air")continue;
    if(t.animals.active.some(m=>Math.abs(i+.5-m.x)<.5+m.w/2&&Math.abs(k+.5-m.z)<.5+m.w/2&&m.y<y+1&&m.y+m.h>y))continue;
    t.setBlock(i,y,k,frost,true,undefined,undefined,{id:frost,properties:"age=0"});
    t.frostTicks.set([i,y,k].join(),delay(60,61));
  }
  return bonus;
}
function crack(t,x,y,z,spread){
  const key=[x,y,z].join();
  const age=Number(t.blockStateEdits.get(key)?.properties?.match(/age=(\d)/)?.[1]??0);
  if(age<3){
    t.blockStateEdits.set(key,{id:frost,properties:"age="+(age+1)});
    t.patchBlock(x,y,z);
    t.frostTicks.set(key,delay(20,21));
    return;
  }
  t.frostTicks.delete(key);
  t.setBlock(x,y,z,t.nether?"minecraft:air":water);
  if(spread)for(const [a,b,c] of neighbors){
    if(t.block(x+a,y+b,z+c)===frost)crack(t,x+a,y+b,z+c,false);
  }
}
export function tickFrost(t){
  for(const [key,remaining] of t.frostTicks){
    if(remaining>1){t.frostTicks.set(key,remaining-1);continue;}
    const [x,y,z]=key.split(",").map(Number);
    if(t.noise&&!t.noise.hasBlockColumn(x,z))continue;
    if(t.block(x,y,z)!==frost){t.frostTicks.delete(key);continue;}
    const age=Number(t.blockStateEdits.get(key)?.properties?.match(/age=(\d)/)?.[1]??0);
    const packed=t.packedAt(x,y,z),brightness=t.end?packed>>4:Math.max(packed>>4,(packed&15)-(t.skyDarken??0));
    if(brightness>10-age&&(Math.random()<1/3||neighbors.filter(([a,b,c])=>t.block(x+a,y+b,z+c)===frost).length<4))
      crack(t,x,y,z,true);
    else t.frostTicks.set(key,delay(20,21));
  }
}
export function smash(t,target,fall,wind){
  t.fallDistance=0;t.dy=.01;
  const heavy=fall>5;
  t.localSound("item.mace.smash_"+(target.grounded===false?"air":heavy?"ground_heavy":"ground"),[target.x,target.y,target.z],1,1);
  for(const m of t.animals.active){
    if(m===target||m.owner==="player")continue;
    const dx=m.x-target.x,dz=m.z-target.z,len=Math.hypot(dx,m.y-target.y,dz);
    const power=(3.5-len)*.7*(heavy?2:1)*(1-(t.data.mobs.types[m.species].knockback_resistance??0));
    if(power<=0)continue;
    m.pushX=(m.pushX??0)+dx*power/(len||1);
    m.pushZ=(m.pushZ??0)+dz*power/(len||1);
    m.lift=(m.lift??0)+.7;
  }
  if(!wind)return;
  const multiplier=[0,1.2,1.75,2.2][wind]??(1.5+.35*(wind-1));
  t.dy+=multiplier;
  t.localSound("entity.wind_charge.wind_burst",[t.x,t.y,t.z],1,1);
  for(const m of t.animals.active){
    const dx=m.x-t.x,dy=m.y+m.h*.85-t.y,dz=m.z-t.z;
    const dist=Math.hypot(dx,m.y-t.y,dz);
    if(dist>=7)continue;
    const force=(1-dist/7)*multiplier/(Math.hypot(dx,dy,dz)||1);
    m.pushX=(m.pushX??0)+dx*force;m.pushZ=(m.pushZ??0)+dz*force;m.lift=(m.lift??0)+dy*force;
  }
}
