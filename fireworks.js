const random=Math.random;
const choose=a=>a[Math.floor(random()*a.length)];
export function rocketData(data,c){
  if(c?.fireworks)return c.fireworks;
  const colors=names=>(names??[]).map(n=>data.fireworkColors[n]);
  return {flight_duration:c?.flight??1,explosions:(c?.stars??[]).filter(Boolean).map(s=>{
    if(s.firework_explosion)return s.firework_explosion;
    const shape=({"minecraft:fire_charge":"large_ball","minecraft:gold_nugget":"star","minecraft:feather":"burst"})[s.shape]??(s.shape?"creeper":"small_ball");
    return {shape,colors:colors(s.dyes),fade_colors:colors(s.fade),has_trail:s.trail,has_twinkle:s.twinkle};
  })};
}
export function launchRocket(t,c,hit,shot=null){
  const {flight_duration=1,explosions=[]}=rocketData(t.data,c);
  const end=t.time+11+10*flight_duration+Math.floor(random()*6)+Math.floor(random()*7);
  const attached=!hit&&!shot;
  const [x,y,z]=shot?[shot.x,shot.y,shot.z]:attached?[t.x,t.y,t.z]:hit.cell.map((v,i)=>(hit.point?.[i]??(v+hit.before[i]+1)/2)+.15*(hit.before[i]-v));
  if(attached)(t.rocketEnds??=[]).push(end);
  const drift=()=>(random()-random())*.002297;
  (t.rockets??=[]).push({x,y,z,ox:x,oy:y,oz:z,vx:drift(),vy:.05,vz:drift(),...shot,angled:!!shot,attached,end,explosions,age:0,itemSprite:"minecraft:firework_rocket"});
  t.localSound("entity.firework_rocket.launch",[x,y,z],3,1);
}
function damage(t,r,solid){
  const amount=5+2*r.explosions.length;
  for(const m of [t,...t.animals.active]){
    const distance=Math.hypot(m.x-r.x,m.y-r.y,m.z-r.z);
    const direct=m===t&&r.attached;
    if(!direct&&(distance>5||![0,.5].some(f=>t.animals.clearRay(t,solid,r.x,r.y,r.z,m.x,m.y+f*(m===t?t.bodyHeight:m.h),m.z))))continue;
    const value=direct?amount:amount*Math.sqrt(1-distance/5);
    if(m===t)t.hurt(value,{explosion:true});
    else if(value>0){
      const stats=t.data.mobs.types[m.species];
      m.health=Math.max(0,(m.health??stats.max_health)-value);
      m.hurtTicks=10;t.finishMobHit(m,stats);
    }
  }
}
function rgb(n){return [16,8,0].map(b=>((n>>b)&255)/255);}
function spark(t,r,vel,e){
  const pos=[r.x,r.y,r.z];
  t.debris.push({spark:true,age:0,life:48+Math.floor(random()*12),size:.075,pos,old:pos.slice(),vel,
    color:rgb(choose(e.colors??[])??1973019),fade:e.fade_colors?.length?rgb(choose(e.fade_colors)):null,
    trail:e.has_trail,twinkle:e.has_twinkle});
}
export function tickSpark(p,trails){
  p.vel[1]-=.004;
  for(let i=0;i<3;i++){
    p.pos[i]+=p.vel[i];p.vel[i]*=.91;
    if(p.fade&&p.age>p.life/2)p.color[i]+=(p.fade[i]-p.color[i])*.2;
  }
  if(p.trail&&p.age<p.life/2&&(p.age+p.life)%2===0)
    trails.push({...p,age:Math.floor(p.life/2),pos:p.pos.slice(),old:p.pos.slice(),vel:[0,0,0],trail:false,color:p.color.slice()});
  return p.age<p.life;
}
function burst(t,r,e){
  const coords=t.data.fireworkShapes[e.shape],angle=random()*Math.PI;
  if(coords){
    spark(t,r,[0,coords[0][1]*.5,0],e);
    for(let i=0;i<3;i++){
      const a=angle+i*Math.PI*(e.shape==="creeper"?.034:.34);
      for(let j=1;j<coords.length;j++)for(let f=.25;f<=1;f+=.25){
        const [x,y]=coords[j].map((n,k)=>(n*f+coords[j-1][k]*(1-f))*.5);
        for(const sign of [-1,1])spark(t,r,[sign*x*Math.sin(a),y,sign*x*Math.cos(a)],e);
      }
    }
  }else if(e.shape==="burst"){
    for(let i=0;i<70;i++)spark(t,r,[r.vx*.5+(random()-random())*.35,r.vy*.5+random()*.5,r.vz*.5+(random()-random())*.35],e);
  }else{
    const n=e.shape==="large_ball"?4:2;
    for(let x=-n;x<=n;x++)for(let y=-n;y<=n;y++)for(let z=-n;z<=n;z++){
      if(Math.max(Math.abs(x),Math.abs(y),Math.abs(z))!==n)continue;
      const v=[x,y,z].map(a=>a+(random()-random())*.5);
      const scale=n/8/Math.hypot(...v);
      spark(t,r,v.map(a=>a*scale),e);
    }
  }
}
export function tickFireworks(t,solid){
  if(!t.rockets?.length)return;
  t.rockets=t.rockets.filter(r=>{
    if(!r.burst){
      r.ox=r.x;r.oy=r.y;r.oz=r.z;r.age++;
      if(r.attached){r.x=t.x;r.y=t.y;r.z=t.z;}
      else if(r.angled){
        for(let i=0;i<8;i++){
          r.x+=r.vx/8;r.y+=r.vy/8;r.z+=r.vz/8;
          if(t.animals.active.some(m=>Math.abs(m.x-r.x)<m.w/2+.3&&Math.abs(m.z-r.z)<m.w/2+.3&&r.y>=m.y&&r.y<m.y+m.h)||
            (r.explosions.length&&solid(t.block(Math.floor(r.x),Math.floor(r.y),Math.floor(r.z))))){
            r.end=t.time;break;
          }
        }
      }else{
        r.x+=r.vx*=1.15;r.z+=r.vz*=1.15;r.y+=r.vy+=.04;
        if(r.explosions.length&&solid(t.block(Math.floor(r.x),Math.floor(r.y),Math.floor(r.z))))r.end=t.time;
      }
      if(t.time<r.end)return true;
      if(!r.explosions.length)return false;
      damage(t,r,solid);
      r.burst=true;
      const big=r.explosions.length>=3||r.explosions.some(e=>e.shape==="large_ball");
      r.twinkle=r.explosions.some(e=>e.has_twinkle);
      t.localSound("entity.firework_rocket."+(big?"large_blast":"blast"),[r.x,r.y,r.z],20,.95+random()*.1);
    }
    const age=t.time-r.end;
    if(age%2===0&&r.explosions[age/2])burst(t,r,r.explosions[age/2]);
    if(age<2*r.explosions.length-1+(r.twinkle?15:0))return true;
    if(r.twinkle)t.localSound("entity.firework_rocket.twinkle",[r.x,r.y,r.z],20,.9+random()*.15);
    return false;
  });
}
