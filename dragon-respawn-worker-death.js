// Java Edition 26.4: EnderDragon.handleKillingBlow / tickDeath, DragonDeathPhase,
// AbstractDragonPhaseInstance.getTurnSpeed and ExperienceOrb.getExperienceValue.
// Only the dragon owned by this End fight gets the delayed exit/gateway rewards.
const rad=Math.PI/180,clamp=(n,a,b)=>Math.max(a,Math.min(n,b)),wrap=a=>((a+180)%360+360)%360-180;
const split=[2477,1237,617,307,149,73,37,17,7,3,1];
const sitting=new Set(["sitting_scanning","sitting_attacking","sitting_flaming"]);
export function defeatTarget(t){
  // Java uses MOTION_BLOCKING height at the exit podium, not the existing egg Y.
  let y=t.maxY;
  for(;y>t.source.minY;y--){
    const id=t.block(0,y-1,0),flags=t.data.portalFlags?.[id]??0;
    if((flags&4)!==0||t.waterlogged?.has("0,"+(y-1)+",0")||t.blockStateEdits?.get("0,"+(y-1)+",0")?.properties?.includes("waterlogged=true"))break;
  }
  return [.5,y,.5];
}
export function beginDragonDefeat(t,m){
  if(!t.end||m.species!=="ender_dragon"||t.endFight?.killed||t.endFight?.dragon!==m.spawnId)return false;
  if(m.dragonDefeat){m.health=m.dragonDefeat.phase==="flight"?1:0;return true;}
  if(!(m.health<=0))return false;
  const phase=sitting.has(m.dragonPhase)?"death":"flight";
  m.dragonDefeat={phase,ticks:0,target:defeatTarget(t),vx:m.x-(m.ox??m.x),vy:m.y-(m.oy??m.y),vz:m.z-(m.oz??m.z),
    yaw:wrap((m.dir??0)/rad+180),turn:0};
  m.health=phase==="flight"?1:0;
  delete m.playerTarget;delete m.goal;
  for(const crystal of t.animals.crystals)delete crystal.healing;
  return true;
}
export function awardDragonXp(t,m,total,rand=Math.random){
  for(const value of split)while(total>=value){
    total-=value;
    t.xpOrbs.push({x:m.x,y:m.y,z:m.z,xp:value,age:0,pickupDelay:0,dx:rand()*.4-.2,dy:rand()*.4,dz:rand()*.4-.2});
  }
}
// 26.4 EnderDragon movement conventions differ from the port's usual (+Z-forward)
// yaw. Keep vanilla yaw in the saved state; translate it just for body rendering.
function fly(m,d){
  const [x,y,z]=d.target,ax=x-m.x,ay=y-m.y,az=z-m.z,L=Math.hypot(ax,ay,az),distance2=L*L;
  const h=Math.hypot(ax,az);
  d.vy+=(h>0?clamp(ay/h,-3,3):ay)*.1;
  let sx=Math.sin(d.yaw*rad),cz=-Math.cos(d.yaw*rad);
  const dn=Math.hypot(sx,d.vy,cz)||1,nx=sx/dn,ny=d.vy/dn,nz=cz/dn;
  const dot=Math.max(((nx*ax+ny*ay+nz*az)/(L||1)+.5)/1.5,0);
  if(Math.abs(ax)>1e-5||Math.abs(az)>1e-5){
    const hw=Math.hypot(d.vx,d.vz)+1;
    const turn=clamp(wrap(180-Math.atan2(ax,az)/rad-d.yaw),-50,50);
    d.turn=.8*d.turn+turn*.7/(Math.min(hw,40)*hw);
    d.yaw=wrap(d.yaw+.1*d.turn);
  }
  const span=2/(distance2+1),boost=.06*(dot*span+1-span);
  d.vx+=boost*Math.sin(d.yaw*rad);d.vz-=boost*Math.cos(d.yaw*rad);
  const move=m.inWall ? .8 : 1;
  m.x+=move*d.vx;m.y+=move*d.vy;m.z+=move*d.vz;m.dir=wrap(d.yaw-180)*rad;
  const v=Math.hypot(d.vx,d.vy,d.vz)||1,slide=.8+.15*((d.vx*nx+d.vy*ny+d.vz*nz)/v+1)/2;
  d.vx*=slide;d.vy*=Math.fround(.91);d.vz*=slide;
}
export function tickDragonDefeat(t,m,finalize){
  const d=m.dragonDefeat;
  if(!t.end||!d||m.species!=="ender_dragon"||t.endFight?.dragon!==m.spawnId)return false;
  m.ox=m.x;m.oy=m.y;m.oz=m.z;m.oldDir=m.dir;m.oldNeck=m.neck;
  if(m.hurtTicks>0)m.hurtTicks--;
  m.renderAge=(m.renderAge??0)+1;
  if(d.phase==="flight"){
    const [x,y,z]=d.target,dist=(x-m.x)**2+(y-m.y)**2+(z-m.z)**2;
    const lethal=dist<100||dist>22500||m.horizontalCollision||m.verticalCollision;
    m.health=lethal?0:1;
    fly(m,d);
    if(lethal)d.phase="death";
  }else{
    m.health=0;
    const tick=++d.ticks,total=t.endFight.firstKill?500:12000;
    // 26.4's ten 8% awards precede the upward motion; 20% on the final tick follows it.
    if(tick>150&&tick%5===0&&t.mobDrops!==false)awardDragonXp(t,m,Math.floor(total*.08));
    if(tick===1&&!m.silent){
      // Global level event 1028 is audible even far away: place sound two
      // units from the camera toward the source, as LevelEventHandler does.
      const eye=t.y+(t.eyeHeight??0),x=Math.floor(m.x)+.5-t.x,y=Math.floor(m.y)+.5-eye,z=Math.floor(m.z)+.5-t.z;
      const scale=2/(Math.hypot(x,y,z)||1);
      t.localSound("entity.ender_dragon.death",[t.x+x*scale,eye+y*scale,t.z+z*scale],5,1);
    }
    m.y+=Math.fround(.1);
    if(tick>=200){
      if(t.mobDrops!==false)awardDragonXp(t,m,Math.floor(total*.2));
      finalize(t,m);t.animals.all.delete(m.spawnId);
      t.animals.active=t.animals.active.filter(a=>a!==m);
      return true;
    }
  }
  if(Math.hypot(t.x-m.x,t.y-m.y,t.z-m.z)<64)t.boss={name:m.species,health:m.health,maxHealth:t.data.mobs.types.ender_dragon.max_health};
  return true;
}

