import {emitBlockPortalTrace} from "./chorus-trace26.js";
const eye="minecraft:ender_eye",frame="minecraft:end_portal_frame",air="minecraft:air";
function consume(t,left){
  if(t.creative)return;
  if(left){if(--t.equipment[4].n===0)t.equipment[4]=null;}
  else if(--t.counts[t.slot]===0){
    t.hotbar[t.slot]=null;t.components[t.slot]=null;t.damage[t.slot]=0;
  }
}
function props(t,x,y,z){
  return (t.blockStateEdits.get([x,y,z].join())??t.noise?.nativeState(x,y,z))?.properties??"";
}
export function insertEye(t,hit,left){
  const [x,y,z]=hit.cell,old=props(t,x,y,z);
  if(old.includes("eye=true"))return false;
  const facing=old.match(/facing=\w+/)?.[0]??"facing=north";
  t.setBlock(x,y,z,frame,false,undefined,undefined,{id:frame,properties:"eye=true,"+facing});
  consume(t,left);
  t.localSound("block.end_portal_frame.fill",hit.cell,1,1);
  t.swingStart=t.time;
  function matches(i,k,d){
    if(t.block(i,y,k)!==frame)return false;
    const state=props(t,i,y,k);
    return state.includes("eye=true")&&state.includes("facing="+d);
  }
  for(let a=x-4;a<=x;a++)for(let b=z-4;b<=z;b++){
    if(![1,2,3].every(i=>matches(a+i,b,"south")&&matches(a+i,b+4,"north")&&
      matches(a,b+i,"east")&&matches(a+4,b+i,"west")))continue;
    for(let i=1;i<=3;i++)for(let k=1;k<=3;k++)t.setBlock(a+i,y,b+k,"minecraft:end_portal");
    t.localSound("block.end_portal.spawn",[a+2,y,b+2],1,1);
    return true;
  }
  return true;
}
export function useEye(t,left,hit){
  if(hit?.id===frame)return insertEye(t,hit,left);
  const source=t.noise,slot=t.slot;
  if(!source?.locateEye||t.end||t.nether||t.eyeRequest)return true;
  const origin=[t.x,t.y,t.z].map(Math.floor);
  const request=source.locateEye(origin);
  t.eyeRequest=request;
  request.then(pos=>{
    if(!pos||source!==t.noise||source.closed||request!==t.eyeRequest||t.health<=0||
      (left?t.equipment[4]?.id:t.slot===slot&&t.hotbar[slot])!==eye)return;
    const x=t.x,y=t.y+t.bodyHeight/2,z=t.z;
    const dx=pos[0]-x,dz=pos[2]-z,d=Math.hypot(dx,dz);
    const target=d>12?[x+dx*12/d,y+8,z+dz*12/d]:pos;
    const components=left?t.equipment[4].components:t.components[slot];
    t.eyes.push({x,y,z,ox:x,oy:y,oz:z,vx:0,vy:0,vz:0,age:0,target,components,itemSprite:eye,survive:Math.random()>=.2});
    consume(t,left);t.swingStart=t.time;
    t.localSound("entity.ender_eye.launch",[x,y,z],1,.33+Math.random()*.17);
  }).catch(err=>{if(!source.closed)console.warn("Eye of Ender",err);})
    .finally(()=>{if(t.eyeRequest===request)t.eyeRequest=null;});
  return true;
}
function trail(t,origin,vel){
  if(!t.allowParticle?.())return;
  t.debris.push({portal:true,origin,pos:origin.slice(),old:origin.slice(),vel,age:0,
    life:40+Math.floor(Math.random()*10),size:.1*(Math.random()*.2+.5),gray:Math.random()*.6+.4,
    layer:-30-t.data.particleSprites.indexOf("particle/generic_"+Math.floor(Math.random()*8))});
}
export function tickEyes(t){
  if(!t.eyes.length)return;
  t.eyes=t.eyes.filter(a=>{
    a.ox=a.x;a.oy=a.y;a.oz=a.z;
    a.x+=a.vx;a.y+=a.vy;a.z+=a.vz;
    const dx=a.target[0]-a.x,dz=a.target[2]-a.z,d=Math.hypot(dx,dz);
    const old=Math.hypot(a.vx,a.vz),slow=d<1?.8:1;
    const speed=(old+.0025*(d-old))*slow;
    a.vx=dx*speed/(d||1);a.vz=dz*speed/(d||1);
    a.vy=a.vy*slow*.985+(a.oy<a.target[1]?.015:-.015);
    trail(t,[a.x,a.y-.5,a.z],[a.vx,a.vy,a.vz]);
    if(++a.age<=80)return true;
    t.localSound("entity.ender_eye.death",[a.x,a.y,a.z],1,1);
    if(a.survive)t.drops.push({id:eye,components:a.components,x:a.x,y:a.y,z:a.z,age:0,bob:0,dx:Math.random()*.2-.1,dy:.2,dz:Math.random()*.2-.1});
    else for(let i=0;i<40;i++)trail(t,[a.x,a.y,a.z],[Math.cos(i*Math.PI/20)*2,0,Math.sin(i*Math.PI/20)*2]);
    return false;
  });
}
export function teleportEgg(t,hit){
  const [x,y,z]=hit.cell,rand=n=>Math.floor(Math.random()*n)-Math.floor(Math.random()*n);
  for(let i=0;i<1000;i++){
    const a=x+rand(16),b=y+rand(8),c=z+rand(16);
    if(b<=t.source.minY||b>=t.maxY||Math.max(Math.abs(a),Math.abs(c))>29999984||
      t.noise&&!t.noise.hasBlockColumn(a,c)||t.block(a,b,c)!==air||t.block(a,b-1,c)===air)continue;
    t.setBlock(a,b,c,hit.id);t.setBlock(x,y,z,air);
    emitBlockPortalTrace(t,[x,y,z],[a,b,c],undefined,2015);
    break;
  }
  t.swingStart=t.time;
  return true;
}
