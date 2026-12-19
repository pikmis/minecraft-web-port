import {ritualBeamStart} from "./dragon-respawn-worker-beamtarget.js";
import {ritualBeamColor} from "./dragon-respawn-worker-ritualbeam.js";
import {drawCrystalBody} from "./dragon-respawn-worker-crystal.js";
import {tryResurrect,crystalsRemoved} from "./end-fight.js";
import {giveResult} from "./item-results.js";
export function placeCrystal(t,hit,left){
  if(!hit||!["minecraft:obsidian","minecraft:bedrock"].includes(hit.id))return false;
  const [i,j,k]=hit.cell,x=i+.5,y=j+1,z=k+.5;
  if(y>=t.maxY||t.block(i,y,k)!=="minecraft:air")return false;
  const occupied=(m,w,h)=>Math.abs(m.x-x)<w/2+.5&&Math.abs(m.z-z)<w/2+.5&&m.y<y+2&&m.y+h>y;
  if(occupied(t,.6,t.bodyHeight)||t.animals.active.some(m=>occupied(m,m.w,m.h))||
    t.animals.crystals.some(m=>occupied(m,2,2))||t.drops.some(m=>occupied(m,.25,.25)))return false;
  t.animals.crystals.push({x,y,z,showBottom:false,offset:Math.floor(Math.random()*100000)});
  tryResurrect(t);
  if(!t.creative){
    if(left){if(--t.equipment[4].n===0)t.equipment[4]=null;}
    else if(--t.counts[t.slot]===0){t.hotbar[t.slot]=null;t.components[t.slot]=null;}
  }
  t.swingStart=t.time;
  return true;
}
export function crystalHit(t,range){
  const yaw=t.yaw*Math.PI/180,pitch=t.pitch*Math.PI/180;
  const d=[-Math.sin(yaw)*Math.cos(pitch),-Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)];
  let nearest=null;
  for(const c of t.animals.crystals){
    let lo=0,hi=range;
    const pos=[c.x-t.x,c.y+1-t.y-t.eyeHeight,c.z-t.z];
    for(let i=0;i<3;i++){
      if(Math.abs(d[i])<1e-8){if(Math.abs(pos[i])>1)hi=-1;continue;}
      const a=(pos[i]-1)/d[i],b=(pos[i]+1)/d[i];
      lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));
    }
    if(lo<=hi){nearest=c;range=lo;}
  }
  return nearest;
}
export function breakCrystal(t,c,solid){
  if(c.protected&&!t.creative)return;
  const removed=[];
  t.animals.crystals=t.animals.crystals.filter(v=>{
    if(v!==c&&(v.protected||Math.hypot(v.x-c.x,v.y-c.y,v.z-c.z)>12||
      !t.animals.clearRay(t,solid,c.x,c.y+1,c.z,v.x,v.y+1,v.z)))return true;
    removed.push(v);return false;
  });
  crystalsRemoved(t,removed);
  t.animals.explode(c,t,solid,6);
  for(const m of [...t.animals.active]){
    const distance=Math.hypot(m.x-c.x,m.y-c.y,m.z-c.z);
    if(m.species==="ender_dragon"||distance>=12||!t.animals.clearRay(t,solid,c.x,c.y,c.z,m.x,m.y+m.h/2,m.z))continue;
    const stats=t.data.mobs.types[m.species],power=1-distance/12;
    m.health=Math.max(0,(m.health??stats.max_health)-Math.floor((power*power+power)*42+1));
    m.hurtTicks=10;t.finishMobHit(m,stats);
  }
  t.swingStart=t.time;
}
// EnderDragonRenderer.submitCrystalBeams uses eight tapered faces. Split
// at each texture wrap because the sprite occupies one atlas layer.
function beam(t,submit,from,to,age,colorAt){
  const [dx,dy,dz]=to.map((v,i)=>v-from[i]);
  const length=Math.hypot(dx,dy,dz);
  if(length<.001)return;
  const layer=10000+t.data.skins.indexOf("end_crystal/end_crystal_beam");
  const matrix=new DOMMatrix().translateSelf(...from).rotateSelf(0,Math.atan2(dx,dz)*180/Math.PI,0)
    .rotateSelf(-Math.atan2(dy,Math.hypot(dx,dz))*180/Math.PI,0,0);
  let v=(-age*.01%1+1)%1;
  for(let start=0;start<length;){
    const end=Math.min(length,start+32*(1-v));
    const nearColor=colorAt?.(start,length),farColor=colorAt?.(end,length);
    for(let i=0;i<8;i++)for(const j of [0,2,1,1,2,3]){
      const u=(i+(j&1))/8,d=j&2?end:start,r=.15+.6*d/length;
      const p=matrix.transformPoint({x:Math.sin(u*Math.PI*2)*r,y:Math.cos(u*Math.PI*2)*r,z:d});
      submit(p.x,p.y,p.z,u/16,v+(d-start)/32,layer,t.entityLight(...to),j&2?farColor:nearColor);
    }
    v=0;start=end;
  }
}
export function drawCrystals(t,submit,partial){
  for(const c of t.animals.crystals){
    const age=t.time+c.offset+partial,f=Math.sin(age*.2)*.5+.5;
    const y=c.y+.6+(f*f+f)*.4;
    const dragon=c.healing&&t.animals.all.get(t.endFight?.dragon);
    if(c.beam)beam(t,submit,ritualBeamStart(c.beam),[c.x,y,c.z],age,ritualBeamColor);
    else if(dragon)beam(t,submit,[dragon.x,dragon.y+2,dragon.z],[c.x,y,c.z],age);
    drawCrystalBody(t,submit,c,partial);
  }
}
export function bottleCloud(t,left){
  const cloud=t.animals.clouds?.find(c=>c.dragon&&c.radius>.5&&Math.abs(t.x-c.x)<=2.3+c.radius&&
    Math.abs(t.z-c.z)<=2.3+c.radius&&c.y<t.y+t.bodyHeight+2&&c.y+.5>t.y-2);
  if(!cloud)return false;
  cloud.radius-=.5;
  giveResult(t,left,"minecraft:dragon_breath",null,true);
  t.localSound("item.bottle.fill_dragonbreath",[t.x,t.y,t.z],1,1);
  t.swingStart=t.time;
  return true;
}
