import {vaultItems} from "./vaults.js";
const rod="minecraft:fishing_rod",water="minecraft:water",rad=Math.PI/180;
const rand=(min,max)=>min+Math.floor(Math.random()*(max-min+1));

export function openWater(t,x,y,z){
  let above=false;
  for(let h=y-1;h<=y+2;h++){
    let layer=null;
    for(let i=x-2;i<=x+2;i++)for(let k=z-2;k<=z+2;k++){
      const id=t.block(i,h,k),air=id==="minecraft:air"||id==="minecraft:lily_pad";
      if(!air&&(id!==water||t.amount(i,h,k)!==8))return false;
      if(layer!==null&&air!==layer)return false;
      layer=air;
    }
    if(layer&&h===y-1||!layer&&above)return false;
    above=layer;
  }
  return true;
}
export function catchLoot(data,luck,open,biome,r=Math.random){
  const entries=data.fishing.filter(e=>open||!e.condition);
  const weight=e=>Math.max(0,Math.floor(e.weight+e.quality*luck));
  let n=r()*entries.reduce((a,e)=>a+weight(e),0);
  const table=entries.find(e=>(n-=weight(e))<0);
  return vaultItems(data,table.value.slice(10),r,biome);
}
function reel(t,b){
  const x=t.x-b.x,y=t.y-b.y,z=t.z-b.z;
  if(b.target){
    if(b.item){
      b.target.dx+=x*.1;b.target.dy+=y*.1;b.target.dz+=z*.1;
    }else{
      b.target.pushX=(b.target.pushX??0)+x*.1;
      b.target.pushZ=(b.target.pushZ??0)+z*.1;
      b.target.lift=(b.target.lift??0)+y*.1;
    }
    return b.item?3:5;
  }
  if(b.ground)return 2;
  if(!b.nibble)return 0;
  const biome=t.noise?.nativeBiome(Math.floor(b.x),Math.floor(b.y),Math.floor(b.z))??t.activeBiome;
  const level=name=>(t.statusEffects?.["minecraft:"+name]?.amplifier??-1)+1;
  for(const stack of catchLoot(t.data,b.luck+level("luck")-level("unluck"),b.open,biome)){
    for(let i=0;i<stack.n;i++)t.drops.push({...stack,n:1,x:b.x,y:b.y,z:b.z,dx:x*.1,
      dy:y*.1+Math.sqrt(Math.hypot(x,y,z))*.08,dz:z*.1,age:0,bob:Math.random()*Math.PI*2});
    t.xpOrbs.push({x:t.x,y:t.y+.5,z:t.z,xp:rand(1,6),age:0,pickupDelay:0,dx:0,dy:.1,dz:0});
  }
  return 1;
}
export function useRod(t,left){
  const comp=left?t.equipment[4].components:t.components[t.slot];
  if(t.bobber){
    const wear=reel(t,t.bobber);
    if(wear)t.wearRanged(left,wear,comp);
    t.bobber=null;
    t.localSound("entity.fishing_bobber.retrieve",[t.x,t.y,t.z],1,.4/(Math.random()*.4+.8));
  }else{
    const yaw=t.yaw*rad,x=-Math.sin(yaw),z=Math.cos(yaw),y=Math.max(-5,Math.min(5,-Math.tan(t.pitch*rad)));
    const scale=()=>.6/Math.hypot(1,y)+.5+.0103365*(Math.random()-Math.random());
    const pos=[t.x+.3*x,t.y+t.eyeHeight,t.z+.3*z];
    t.bobber={left,x:pos[0],y:pos[1],z:pos[2],old:pos,vx:x*scale(),vy:y*scale(),vz:z*scale(),
      lure:100*(comp?.enchantments?.lure??0),luck:comp?.enchantments?.luck_of_the_sea??0,
      open:true,wait:0,approach:0,nibble:0,landTicks:0};
    t.localSound("entity.fishing_bobber.throw",[t.x,t.y,t.z],.5,.4/(Math.random()*.4+.8));
  }
  t.swingStart=t.time;return true;
}
function bite(t,b,x,y,z){
  if(b.nibble||b.approach)b.open=b.open&&openWater(t,x,y,z);
  else b.open=true;
  const sky=(t.packedAt(x,y+1,z)&15)===15&&!t.skyBlockedByEdit(x,y+1,z);
  const rain=sky&&t.weather.raining&&t.rainCells?.some(c=>c.x===x&&c.z===z&&c.speed&&c.y<=y+1);
  const speed=1+(rain&&Math.random()<.25?1:0)-(!sky&&Math.random()<.5?1:0);
  if(b.nibble>0){
    b.nibble--;b.vy-=.1*Math.random()**2;
  }else if(b.approach>0){
    if((b.approach-=speed)<=0){
      b.approach=0;b.nibble=rand(20,40);b.vy=-.4*(.6+Math.random()*.4);
      t.localSound("entity.fishing_bobber.splash",[b.x,b.y,b.z],.25,1+(Math.random()-Math.random())*.4);
      for(let i=0;i<12;i++){
        const pos=[b.x,b.y+.1,b.z];
        t.debris.push({waterFX:true,bubble:i%2===0,pos,old:pos.slice(),vel:[Math.random()*.2-.1,.1,Math.random()*.2-.1],
          age:0,radius:.1,life:rand(6,14),size:.08,layer:i%2?-31:-30});
      }
    }
  }else if(b.wait>0){
    if((b.wait-=speed)<=0)b.approach=rand(20,80);
  }else b.wait=rand(100,600)-b.lure;
}
export function tickHook(t,solid){
  const b=t.bobber;
  if(t.health<=0||Math.hypot(t.x-b.x,t.y-b.y,t.z-b.z)>32||
    t.hotbar[t.slot]!==rod&&t.equipment[4]?.id!==rod){t.bobber=null;return;}
  b.old=[b.x,b.y,b.z];
  if(b.target){
    if(b.item?!t.drops.includes(b.target):!t.animals.all.has(b.target.spawnId)){t.bobber=null;return;}
    b.x=b.target.x;b.y=b.target.y+(b.target.h??.25)*.8;b.z=b.target.z;return;
  }
  if(b.ground){
    if(++b.landTicks>=1200)t.bobber=null;
    return;
  }
  const [x,y,z]=b.old.map(Math.floor),wet=t.inWater(b.y,b.x,b.z);
  if(wet&&!b.floating){
    b.vx*=.3;b.vy*=.2;b.vz*=.3;b.floating=true;return;
  }
  if(b.floating){
    let force=b.y+b.vy-y-(wet?t.amount(x,y,z)/9:0);
    if(Math.abs(force)<.01)force+=Math.sign(force)*.1;
    b.vx*=.9;b.vz*=.9;b.vy-=force*Math.random()*.2;
    if(wet)bite(t,b,x,y,z);
  }
  if(!wet)b.vy-=.03;
  const steps=Math.ceil(Math.hypot(b.vx,b.vy,b.vz)*8)||1;
  for(let i=0;i<steps;i++){
    const a=b.x+b.vx/steps,h=b.y+b.vy/steps,c=b.z+b.vz/steps;
    if(solid(t.block(Math.floor(a),Math.floor(h),Math.floor(c)))){
      b.ground=true;b.vx=b.vy=b.vz=0;return;
    }
    b.x=a;b.y=h;b.z=c;
    if(b.floating)continue;
    const touch=m=>Math.abs(a-m.x)<(m.w??.25)/2+.125&&Math.abs(c-m.z)<(m.w??.25)/2+.125&&h>=m.y-.125&&h<m.y+(m.h??.25)+.125;
    b.target=t.animals.active.find(touch)??t.drops.find(touch);
    if(b.target){b.item=t.drops.includes(b.target);return;}
    if(t.inWater(h,a,c))return;
  }
  b.vx*=.92;b.vy*=.92;b.vz*=.92;
}
export function drawHook(t,submit,part){
  const b=t.bobber,yaw=t.yaw*rad,light=t.entityLight(b.x,b.y,b.z);
  const [x,y,z]=[b.x,b.y,b.z].map((v,i)=>b.old[i]+(v-b.old[i])*part);
  const layer=10000+t.data.skins.indexOf("fishing/fishing_hook");
  const dx=Math.cos(yaw),dz=Math.sin(yaw);
  for(const i of [0,1,2,2,1,3,0,2,1,2,3,1]){
    const u=i&1,v=i>>1;
    submit(x+dx*(u-.5)*.5,y+.5-v*.5,z+dz*(u-.5)*.5,u/32,v/32,layer,light);
  }
  const line=t.data.textures.indexOf("block/black_concrete");
  if(line<0)return;
  const side=b.left?-.36:.36;
  const a=t.x+dx*side-dz*.55-x,h=t.y+t.eyeHeight-.45-y-.25,c=t.z+dz*side+dx*.55-z;
  for(let j=0;j<16;j++)for(const i of [0,1,2,2,1,3,0,2,1,2,3,1]){
    const u=i&1,v=i>>1,f=(j+v)/16,w=(u-.5)*.012;
    submit(x+a*f+w*dx,y+.25+h*(f*f+f)*.5,z+c*f+w*dz,u,v,line,light);
  }
}
