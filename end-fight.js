import {spawnFinalRitualCrystalBurst} from "./dragon-respawn-worker-finalcrystals.js";
import {queueRitualPillarExplosion} from "./dragon-respawn-worker-ritualfx.js";
import {tickCrystalFire} from "./dragon-respawn-worker-crystal.js";
import {defeatTarget} from "./dragon-respawn-worker-death.js";
const AIR="minecraft:air",BED="minecraft:bedrock",PORTAL="minecraft:end_portal";
const directions=[[1,0,"east"],[-1,0,"west"],[0,1,"south"],[0,-1,"north"]];
const focus=[0,128,0];

// SingleThreadedRandomSource and Util.shuffle. EndSpikeFeature keeps the low
// sixteen bits of nextLong, while the gateway order uses the full world seed.
function randomBits(seed){
  let state=(BigInt(seed)^25214903917n)&281474976710655n;
  return bits=>{
    state=(state*25214903917n+11n)&281474976710655n;
    return Number(state>>BigInt(48-bits));
  };
}
function shuffled(seed,n){
  const next=randomBits(seed),out=Array.from({length:n},(_,i)=>i);
  for(let i=n;i>1;i--){
    let v=next(31);
    while(v-v%i+i-1>=2147483648)v=next(31);
    const j=(i&(i-1))===0?Math.floor(i*v/2147483648):v%i;
    [out[i-1],out[j]]=[out[j],out[i-1]];
  }
  return out;
}
function ring(radius,n,i){
  const a=2*(-Math.PI+Math.PI/n*i);
  return [Math.floor(radius*Math.cos(a)),Math.floor(radius*Math.sin(a))];
}
export function spikes(seed){
  const next=randomBits(seed);next(32);
  return shuffled(next(32)&65535,10).map((size,i)=>{
    const [x,z]=ring(42,10,i);
    return {x,z,y:76+size*3,r:2+Math.floor(size/3),cage:size===1||size===2};
  });
}
function changes(t,fn){
  const previous=t.fluidDirty;
  if(!previous)t.fluidDirty=new Set();
  try{
    fn((x,y,z,id,pose)=>{
      if(t.block(x,y,z)!==id)t.setBlock(x,y,z,id,true,undefined,undefined,pose);
    });
  }finally{
    if(!previous){
      const dirty=t.fluidDirty;t.fluidDirty=null;
      for(const key of dirty)t.rebuildChanged(key);
    }
  }
}
function podium(t,active){
  const y=t.endFight.y;
  changes(t,set=>{
    for(let x=-3;x<=3;x++)for(let z=-3;z<=3;z++){
      const d=x*x+z*z;
      if(d>=12.25)continue;
      if(d+1<12.25)set(x,y-1,z,d+1<6.25?BED:"minecraft:end_stone");
      set(x,y,z,d>=6.25||!d?BED:active?PORTAL:AIR);
      for(let h=1;d+h*h<12.25;h++)set(x,y+h,z,d?AIR:BED);
    }
    for(const [x,z,facing] of directions)
      set(x,y+2,z,"minecraft:wall_torch",{id:"minecraft:wall_torch",properties:"facing="+facing});
  });
}
function gateway(t){
  const index=t.endFight.gateways.pop();
  if(index===undefined)return;
  const [x,z]=ring(96,20,index);
  t.playEndFightCue?.(3000,[x,75,z]);
  changes(t,set=>{
    for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(let h=-2;h<=2;h++){
      const center=!a&&!b;
      const id=!h?(center?"minecraft:end_gateway":AIR):center||Math.abs(h)===1&&(!a||!b)?BED:AIR;
      set(x+a,75+h,z+b,id);
    }
  });
}
function dragon(t){
  return t.animals.all.get(t.endFight?.dragon);
}
function summon(t){
  const m=t.animals.spawn("ender_dragon",0,128,0,Math.random()*2*Math.PI,"fight");
  t.endFight.dragon=m.spawnId;
  t.endFight.killed=false;
}
export function dragonKilled(t,m){
  const f=t.endFight;
  if(!t.end||!f||m.spawnId!==f.dragon)return false;
  delete f.dragon;
  f.killed=true;
  podium(t,true);
  gateway(t);
  if(!f.firstKill){
    t.setBlock(0,defeatTarget(t)[1],0,"minecraft:dragon_egg",true);
  }
  f.firstKill=true;
  return true;
}
export function tryResurrect(t){
  const f=t.endFight;
  if(!t.end||!f?.killed||f.ritual)return;
  const found=new Set();
  for(const [dx,dz] of directions){
    const group=t.animals.crystals.filter(c=>Math.abs(c.x-dx*3-.5)<1.5&&Math.abs(c.z-dz*3-.5)<1.5&&c.y<f.y+2&&c.y+2>f.y+1);
    if(!group.length)return;
    for(const c of group)found.add(c);
  }
  for(const c of found)c.ritual=true;
  f.ritual={stage:"start",age:0,count:found.size};
  podium(t,false);
}
function resetBeams(t){
  for(const c of t.animals.crystals){
    delete c.ritual;delete c.beam;delete c.protected;
  }
  delete t.endFight.ritual;
}
export function crystalsRemoved(t,removed){
  if(!t.end||!t.endFight)return;
  if(removed.some(c=>c.ritual)){
    resetBeams(t);
    podium(t,true);
  }
  const m=dragon(t);
  if(m&&removed.some(c=>c.healing)){
    const stats=t.data.mobs.types.ender_dragon;
    m.health=Math.max(0,(m.health??stats.max_health)-10);m.hurtTicks=10;m.lastHurt=10;
    t.finishMobHit(m,stats);
  }
}
function rebuildSpike(t,s,solid){
  const {x,y,z,r,cage}=s;
  const nearby=c=>Math.abs(c.x-x-.5)<10.5&&Math.abs(c.z-z-.5)<10.5&&Math.abs(c.y-y)<=10;
  t.animals.crystals=t.animals.crystals.filter(c=>!nearby(c));
  changes(t,set=>{
    // Native End terrain already includes the pillar below the top. Restore
    // edited cells there, including ones whose source chunk has streamed out.
    for(let i=(x-10)>>4;i<=((x+10)>>4);i++)for(let j=(z-10)>>4;j<=((z+10)>>4);j++){
      const edits=t.edits.get(i+","+j);
      if(!edits)continue;
      for(const key of [...edits.keys()]){
        const [a,b,d]=key.split(",").map(Number);
        if(Math.abs(x-a)>10||Math.abs(z-d)>10||b>y+10||b<0)continue;
        if((a-x)**2+(d-z)**2<=r*r+1&&b<y)set(a,b,d,"minecraft:obsidian");
        else if(b>=y-10)set(a,b,d,AIR);
      }
    }
    for(let a=-10;a<=10;a++)for(let b=-10;b<=10;b++){
      if(t.noise&&!t.noise.hasBlockColumn(x+a,z+b))continue;
      for(let h=-10;h<=10;h++){
        const id=h<0&&a*a+b*b<=r*r+1?"minecraft:obsidian":AIR;
        set(x+a,y+h,z+b,id);
      }
    }
    const center={x:x+.5,y,z:z+.5};
    t.animals.explode(center,t,solid,5);
    queueRitualPillarExplosion(t,center);
    if(cage)for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++)for(let h=0;h<=3;h++){
      const sideX=Math.abs(a)===2||h===3,sideZ=Math.abs(b)===2||h===3;
      if(!sideX&&!sideZ)continue;
      const id="minecraft:iron_bars";
      set(x+a,y+h,z+b,id,{id,properties:"east="+(sideZ&&a!==2)+",north="+(sideX&&b!==-2)+",south="+(sideX&&b!==2)+",waterlogged=false,west="+(sideZ&&a!==-2)});
    }
    set(x,y,z,BED);set(x,y+1,z,"minecraft:fire");
  });
  t.animals.crystals.push({x:x+.5,y:y+1,z:z+.5,offset:Math.floor(Math.random()*100000),beam:focus,protected:true,spike:true});
}
function advance(t,solid){
  const f=t.endFight,r=f.ritual,age=r.age++;
  const group=t.animals.crystals.filter(c=>c.ritual);
  const target=pos=>{for(const c of group)c.beam=pos;};
  const next=stage=>{r.stage=stage;r.age=0;};
  if(group.length!==r.count){resetBeams(t);podium(t,true);return;}
  if(r.stage==="start"){
    target(focus);next("preparing_to_summon_pillars");
  }else if(r.stage==="preparing_to_summon_pillars"){
    if(age>=100)next("summoning_pillars");
    else if(age===0||age>=50&&age<=52||age>=95)t.playEndFightCue?.(3001,focus);
  }else if(r.stage==="summoning_pillars"){
    const spike=f.spikes[Math.floor(age/40)];
    if(!spike)next("summoning_dragon");
    else if(age%40===0)target([spike.x,spike.y+1,spike.z]);
    else if(age%40===39)rebuildSpike(t,spike,solid);
  }else if(r.stage==="summoning_dragon"){
    if(age>=100){
      t.animals.crystals=t.animals.crystals.filter(c=>!c.ritual);
      resetBeams(t);
      summon(t);
      for(const c of group){
        t.animals.explode(c,t,solid,6,false);
        spawnFinalRitualCrystalBurst(t,c);
      }
    }else if(age===0)target(focus);
    else if(age<5||age>=80)t.playEndFightCue?.(3001,focus);
  }
}
function heal(t,m){
  const list=t.animals.crystals;
  let c=list.find(c=>c.healing);
  if(c&&t.time%10===0){
    const max=t.data.mobs.types.ender_dragon.max_health;
    m.health=Math.min(max,(m.health??max)+1);
  }
  if(Math.random()>=.1)return;
  if(c)delete c.healing;
  let best=Infinity;
  for(const entry of list){
    const x=entry.x-m.x,y=entry.y-m.y,z=entry.z-m.z;
    if(Math.abs(x)>=33+m.w/2||Math.abs(z)>=33+m.w/2||y>=32+m.h||y<=-34)continue;
    const d=x*x+y*y+z*z;
    if(d<best){best=d;c=entry;}
  }
  if(best<Infinity)c.healing=true;
}
export function tickFight(t,solid){
  tickCrystalFire(t);
  if(!t.end||Math.hypot(t.x,t.y-128,t.z)>192)return;
  if(!t.endFight){
    if(!t.noise||![-4,4].every(x=>[-4,4].every(z=>t.noise.hasBlockColumn(x,z))))return;
    let y=t.maxY-1;
    while(y>1&&(t.block(0,y,0)===AIR||t.block(0,y,0)==="minecraft:dragon_egg"))y--;
    // Do not turn a player-built tower in an older save into the podium.
    if(t.block(0,y,0)!==BED&&t.noise.block(0,y,0)!==t.block(0,y,0))return;
    while(y>1&&t.block(0,y-1,0)===BED&&t.block(0,y,0)===BED&&t.block(3,y,0)!==BED)y--;
    if(y<=1)return;
    const seed=t.noise.seed;
    const killed=t.block(1,y,0)===PORTAL;
    const f=t.endFight={y,killed,firstKill:killed,gateways:shuffled(seed,20),spikes:spikes(seed)};
    if(!killed&&t.block(3,y,0)!==BED)podium(t,false);
    if(!killed)for(const s of f.spikes){
      const x=s.x+.5,z=s.z+.5;
      if(t.animals.crystals.some(c=>c.x===x&&c.z===z&&c.y===s.y+1))continue;
      if(t.edits.get((s.x>>4)+","+(s.z>>4))?.has([s.x,s.y+1,s.z].join()))continue;
      t.animals.crystals.push({x,y:s.y+1,z,offset:Math.floor(Math.random()*100000),spike:true});
    }
    const existing=[...t.animals.all.values()].find(m=>m.species==="ender_dragon"&&m.health!==0);
    if(existing){existing.spawnId??=[...t.animals.all].find(([,m])=>m===existing)[0];f.dragon=existing.spawnId;}
    else if(!killed)summon(t);
  }
  const f=t.endFight;
  if(f.ritual)advance(t,solid);
  else if(!f.killed&&dragon(t)&&!dragon(t).dragonDefeat)heal(t,dragon(t));
}
