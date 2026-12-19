// Leashable, LeadItem, and LeashFenceKnotEntity. Holder references survive normal world saves.
import {damageTool} from "./tool-actions.js";
const LEAD="minecraft:lead",SHEARS="minecraft:shears",rad=Math.PI/180,elastic=6,snap=12;
const never=new Set(["bat","panda","turtle","villager","wandering_trader"]);
const override=new Set(["axolotl","dolphin","squid","glow_squid","hoglin","zoglin","camel_husk","zombie_horse"]);
const aquatic=new Set(["cod","salmon","tropical_fish","pufferfish","tadpole"]);
const clamp=(v,n)=>Math.max(-n,Math.min(n,v));
const alive=m=>!!m&&!(m.health<=0);
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const len=(a)=>Math.hypot(...a);
const vector=(a,b)=>b.map((v,i)=>v-a[i]);
const center=m=>[m.x,m.y+m.h*.5,m.z];
export const tether=m=>m.leash??(m.leashed?{kind:"player"}:null);
const fenceAt=(t,cell)=>t.data.leashFences?.includes(t.block(...cell));
const playerCenter=t=>[t.x,t.y+(t.bodyHeight??1.8)*.5,t.z];
const playerPos=t=>[t.x,t.y,t.z];
const knotCenter=cell=>cell.map(v=>v+.5);
function isLeashable(t,m){
  if(!alive(m)||never.has(m.species)||aquatic.has(m.species))return false;
  if(m.species==="wolf"||m.species.endsWith("nautilus"))return !m.anger&&!m.angry&&!m.playerTarget&&!m.mobControlled;
  if(m.species==="sulfur_cube")return !!m.sulfurCubeContent;
  if(m.species==="camel_husk"||m.species==="zombie_horse")return !!m.owner||!m.mobControlled;
  return override.has(m.species)||!!t.data.mobs.types[m.species]?.peaceful;
}
function held(t,left){
  return left?t.equipment[4]:{id:t.hotbar[t.slot],n:t.counts[t.slot]};
}
function hasLead(t,left){
  const s=held(t,left);
  return s?.id===LEAD&&s.n>0;
}
function consume(t,left){
  if(t.creative)return;
  if(left){if(--t.equipment[4].n<=0)t.equipment[4]=null;}
  else if(--t.counts[t.slot]<=0){
    t.hotbar[t.slot]=null;t.components[t.slot]=null;t.damage[t.slot]=0;
  }
}
function attach(m,holder){m.leash=holder;delete m.leashed;}
export function releaseLead(t,m,drop=true){
  if(!tether(m))return false;
  delete m.leash;delete m.leashed;
  if(drop)t.drops.push({id:LEAD,x:m.x,y:m.y+.25,z:m.z,age:0,bob:0,dx:0,dy:.1,dz:0});
  return true;
}
function sound(t,where,name){t.localSound?.("item.lead."+name,where,1,1);}
function records(t){return t.animals.all.values();}
function related(t,filter){return Array.from(records(t)).filter(m=>alive(m)&&filter(tether(m),m));}
function allAtKnot(t,cell){
  const key=cell.join();
  return related(t,l=>l?.kind==="fence"&&l.cell.join()===key);
}
function heldMobs(t,at){
  // Native Leashable.leashableInArea searches a 16-block neighborhood.
  return related(t,(l,m)=>l?.kind==="player"&&len(vector(center(m),at))<=snap);
}
function cutMob(t,m,left){
  if(held(t,left)?.id!==SHEARS)return false;
  const connected=related(t,l=>l?.kind==="mob"&&l.id===m.spawnId);
  if(!tether(m)&&!connected.length)return false;
  for(const other of connected)releaseLead(t,other,!t.creative);
  releaseLead(t,m,!t.creative);
  damageTool(t,left,SHEARS);
  sound(t,center(m),"untied");
  return true;
}
export function useMobLead(t,m,left=false){
  if(!alive(m))return false;
  if(t.crouched&&!m.baby&&isLeashable(t,m)&&tether(m)?.kind!=="mob"){
    const group=heldMobs(t,center(m)).filter(other=>other!==m&&isLeashable(t,other));
    if(group.length){
      for(const other of group)attach(other,{kind:"mob",id:m.spawnId});
      sound(t,center(m),"tied");
      return true;
    }
  }
  if(cutMob(t,m,left))return true;
  if(tether(m)?.kind==="player"){
    releaseLead(t,m,!t.creative);
    sound(t,center(m),"untied");t.swingStart=t.time;
    return true;
  }
  if(!hasLead(t,left)||!isLeashable(t,m)||len(vector(center(m),playerCenter(t)))>snap)return false;
  releaseLead(t,m);
  attach(m,{kind:"player"});consume(t,left);
  sound(t,center(m),"tied");t.swingStart=t.time;
  return true;
}
export function useFenceLead(t,hit){
  if(!hit||!fenceAt(t,hit.cell))return false;
  const cell=hit.cell,group=allAtKnot(t,cell);
  if(!group.length&&!hasLead(t,false)&&!hasLead(t,true))return false;
  for(const left of [false,true])if(group.length&&held(t,left)?.id===SHEARS){
    for(const m of group)releaseLead(t,m,!t.creative);
    damageTool(t,left,SHEARS);sound(t,knotCenter(cell),"untied");
    return true;
  }
  const moving=heldMobs(t,knotCenter(cell)).filter(m=>isLeashable(t,m));
  if(moving.length){
    for(const m of moving)attach(m,{kind:"fence",cell:cell.slice()});
    sound(t,knotCenter(cell),"tied");t.swingStart=t.time;
    return true;
  }
  if(!t.crouched){
    const back=group.filter(m=>isLeashable(t,m)&&len(vector(center(m),playerCenter(t)))<=snap);
    if(back.length){
      for(const m of back)attach(m,{kind:"player"});
      sound(t,knotCenter(cell),"tied");t.swingStart=t.time;
      return true;
    }
  }
  return false;
}
export function loseLeadAnchor(t,cell){
  for(const m of allAtKnot(t,cell))releaseLead(t,m);
}
function anchor(t,l){
  if(l.kind==="player")return playerCenter(t);
  if(l.kind==="fence"){
    const [x,,z]=l.cell;
    if(t.noise&&!t.noise.hasBlockColumn(x,z))return undefined;
    return fenceAt(t,l.cell)?knotCenter(l.cell):null;
  }
  const holder=t.animals.all.get(l.id);
  return alive(holder)?center(holder):null;
}
export function tickLead(t,m){
  const l=tether(m);
  if(!l)return;
  const end=anchor(t,l);
  if(end===undefined)return; // its chunk is unloaded
  if(!end){releaseLead(t,m);return;}
  if(len(vector(center(m),end))>snap){
    releaseLead(t,m);sound(t,end,"break");return;
  }
  // Same slack threshold, attachment lever, axis stiffness and damping as Leashable.
  // The simplified web mob collision mover clips the impulse on its next step.
  const y=m.dir??0,off=.5*m.w;
  const local=[m.x-Math.sin(y)*off,m.y+.5*m.h,m.z+Math.cos(y)*off];
  const delta=vector(local,end),dist=len(delta);
  if(dist<elastic)return;
  const moved=[m.pushX??0,m.dy??0,m.pushZ??0];
  const damp=dot(moved,delta)>=0?.3:1;
  const force=delta.map(v=>v*(dist-elastic)/dist*damp);
  m.pushX=clamp(moved[0]+.8*force[0],.42);
  m.dy=clamp(moved[1]+.2*force[1],.4);
  m.pushZ=clamp(moved[2]+.8*force[2],.42);
}
const mix=(from,to,p)=>from==null?to:from+(to-from)*p;
function ropeHold(t,l,p){
  if(l.kind==="fence"){
    if(!fenceAt(t,l.cell))return null;
    const pos=knotCenter(l.cell);pos[1]+=.2;
    return pos;
  }
  if(l.kind==="player"){
    const [x,y,z]=playerPos(t).map((v,i)=>mix(t.old?.[i],v,p));
    const a=t.yaw*rad,side=t.data.video.leftHanded?-1:1;
    return [x+Math.cos(a)*.23*side-Math.sin(a)*.37,y+t.eyeHeight*.68,z+Math.sin(a)*.23*side+Math.cos(a)*.37];
  }
  const m=t.animals.all.get(l.id);
  return alive(m)?[mix(m.ox,m.x,p),mix(m.oy,m.y,p)+m.h*.7,mix(m.oz,m.z,p)]:null;
}
function drawRope(t,submit,start,end,slack){
  const [dx,dy,dz]=vector(start,end),width=.05,steps=24;
  const dist=Math.hypot(dx,dz),off=dist>1e-6?[dz*width/(2*dist),dx*width/(2*dist)]:[width/2,0];
  function step(k,back){
    const f=k/steps,fade=k%2===(back?1:0)?.7:1;
    const x=start[0]+dx*f,z=start[2]+dz*f;
    const y=start[1]+(slack?(dy>0?dy*f*f:dy-dy*(1-f)**2):dy*f);
    const lo=back?0:width,hi=width-lo;
    const tint=[.5*fade,.4*fade,.3*fade],light=t.entityLight(x,y,z);
    return [[x-off[0],y+lo,z+off[1],tint,light],[x+off[0],y+hi,z-off[1],tint,light]];
  }
  for(const back of [false,true]){
    let prev=step(0,back);
    for(let i=1;i<=steps;i++){
      const next=step(i,back),quad=[...prev,...next];
      for(const k of back?[0,2,1,1,2,3]:[0,1,2,1,3,2]){
        const [x,y,z,color,light]=quad[k];
        submit(x,y,z,0,0,-23,light,color);
      }
      prev=next;
    }
  }
}
// LeashKnotModel box: 6 x 8 x 6, texture origin (0,0), original 32 x 32 source.
function drawKnot(t,submit,cell,layer){
  if(layer<10000)return;
  const [x,y,z]=knotCenter(cell),a=3/16,h=.5;
  const corners=[[-a,0,-a],[a,0,-a],[-a,0,a],[a,0,a],[-a,h,-a],[a,h,-a],[-a,h,a],[a,h,a]];
  const faces=[
    [[0,2,4,6],0,6,6,14],[[3,1,7,5],12,6,18,14],
    [[1,0,5,4],6,6,12,14],[[2,3,6,7],18,6,24,14],
    [[1,3,0,2],6,0,12,6],[[4,6,5,7],12,0,18,6]
  ];
  const light=t.entityLight(x,y+.2,z);
  for(const [ids,u,v,U,V] of faces){
    for(const i of [0,1,2,2,1,3]){
      const [a,b,c]=corners[ids[i]];
      submit(x+a,y+b,z+c,(i&1?U:u)/256,(i&2?V:v)/256,layer,light);
    }
  }
}
export function drawLeads(t,submit,eye,far,p){
  const layer=10000+t.data.skins.indexOf("lead_knot/lead_knot");
  const knots=new Map();
  for(const m of t.animals.active){
    const l=tether(m);if(!l)continue;
    const end=ropeHold(t,l,p);
    if(!end)continue;
    const species=t.data.mobs.types[m.species],angle=m.dir??0,off=.4*m.w;
    const start=[mix(m.ox,m.x,p)-Math.sin(angle)*off,mix(m.oy,m.y,p)+(species.eye??m.h*.65),mix(m.oz,m.z,p)+Math.cos(angle)*off];
    if(Math.min(Math.hypot(start[0]-eye[0],start[2]-eye[2]),Math.hypot(end[0]-eye[0],end[2]-eye[2]))>far+2)continue;
    drawRope(t,submit,start,end,len(vector(start,end))<=elastic);
    if(l.kind==="fence")knots.set(l.cell.join(),l.cell);
  }
  for(const cell of knots.values())drawKnot(t,submit,cell,layer);
}
