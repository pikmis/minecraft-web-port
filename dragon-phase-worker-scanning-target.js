// Narrow Java 26.4 SittingScanning: ordinary standing visible Survival
// player, proved native COLLIDER ray, yaw already in cone. No head-part
// approximation, breath, attacks, charge or false takeoff.
import {DRAGON_SITTING_SCANNING} from "./dragon-phase-worker-landing.js";
export const DRAGON_SITTING_ATTACKING="sitting_attacking";
const f=Math.fround,pi=f(Math.PI),rad=f(Math.PI/180),scale=10430.378350470453,E=1e-7;
export const DRAGON_BODY_EYE=f(8*f(.85)),STANDING_PLAYER_EYE=f(1.62);
const sessions=new WeakMap(),vec=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
const xyz=o=>[o.x,o.y,o.z],ids=(...names)=>new Set(names.map(s=>"minecraft:"+s));
const empty=ids("air","cave_air","void_air","water","lava","fire","soul_fire","wall_torch","torch");
const full=ids("end_stone","bedrock","obsidian","stone","glass");
const wrap=y=>{const a=y%360;return a>=180?a-360:a< -180?a+360:a;};
const sinIndex=i=>{
 const k=i&65535;
 if(k===0||k===32768)return 0;
 if(k===16384)return 1;
 if(k===49152)return -1;
 return f(Math.sin(k/scale));
};
function normalized(x,z){
 const m=Math.sqrt(x*x+z*z);
 return m<f(1e-5)?[0,0]:[x/m,z/m];
}

export function scanNativeFacing(yaw,dragon,target){
 if(!Number.isFinite(yaw)||!vec(dragon)||!vec(target))return null;
 const theta=f(f(yaw)*rad),j=Math.abs(theta)*scale;
 const s=sinIndex(Math.trunc(j+.5))*(theta<0?-1:1),c=sinIndex(Math.trunc(j+16384+.5));
 const [x,z]=normalized(s,-c),[a,b]=normalized(target[0]-dragon[0],target[2]-dragon[2]);
 const dot=f(x*a+z*b),angle=f(f(Math.acos(dot)*180/pi)+.5);
 return {dot,angle,needsTurn:angle<0||angle>10};
}
export function dragonPortScanYaw(dir){
 return Number.isFinite(dir)?wrap(f(wrap(dir*180/Math.PI+180))):null;
}
function fullCubeHit(p,original,d,length){
 if(length<E)return false;
 const inside=d.every((dx,i)=>{const a=original[i]+dx*.001-p[i];return a>=0&&a<1;});
 if(inside)return true;
 for(let a=0;a<3;a++){
  if(Math.abs(d[a])<=E)continue;
  const time=(p[a]+(d[a]<0?1:0)-original[a])/d[a];
  if(!(time>0&&time<1))continue;
  let valid=true;
  for(let i=0;i<3;i++)if(i!==a){
   const b=original[i]+time*d[i];
   if(!(p[i]-E<b&&b<p[i]+1+E)){valid=false;break;}
  }
  if(valid)return true;
 }
 return false;
}

// Exact BlockGetter.traverseBlocks ordering/epsilon for the supported
// empty and full COLLIDER states only. Unresolved chunks/states stay
// unknown unless a definite full cube blocks the original segment.
export function scanKnownColliderLine(from,to,blockKind){
 if(!vec(from)||!vec(to)||typeof blockKind!=="function")return {visible:null,unknown:null,visited:0};
 const d=to.map((v,i)=>v-from[i]),len=d.reduce((s,v)=>s+v*v,0);
 if(len>128*128)return {visible:false,unknown:null,visited:0};
 if(len===0)return {visible:true,unknown:null,visited:0};
 const begin=from.map((v,i)=>v-E*d[i]),end=to.map((v,i)=>v+E*d[i]);
 const delta=end.map((v,i)=>v-begin[i]),step=delta.map(Math.sign);
 const box=begin.map(Math.floor),spacing=delta.map((d,i)=>step[i]===0?Number.MAX_VALUE:step[i]/d);
 const next=spacing.map((t,i)=>t*(step[i]>0?1-(begin[i]-box[i]):begin[i]-box[i]));
 let unknown=null,visited=0;
 function cell(){
  visited++;
  const kind=blockKind(...box);
  if(kind==="full")return fullCubeHit(box,from,d,len);
  if(kind!=="empty"&&!unknown)unknown=box.slice();
  return false;
 }
 if(cell())return {visible:false,unknown,visited};
 while(next[0]<=1||next[1]<=1||next[2]<=1){
  const axis=next[0]<next[1]?next[0]<next[2]?0:2:next[1]<next[2]?1:2;
  box[axis]+=step[axis];next[axis]+=spacing[axis];
  if(cell())return {visible:false,unknown,visited};
 }
 return {visible:unknown?null:true,unknown,visited};
}

export function scanPlainGeometry(dragon,player,readKind){
 if(!vec(dragon)||!vec(player))return {status:"unknown"};
 const [x,y,z]=player.map((v,i)=>v-dragon[i]),d2=x*x+y*y+z*z;
 if(Math.abs(y)>10||d2>400)return {status:"outside",d2};
 const from=[dragon[0],dragon[1]+DRAGON_BODY_EYE,dragon[2]],to=[player[0],player[1]+STANDING_PLAYER_EYE,player[2]];
 const ray=scanKnownColliderLine(from,to,readKind);
 return {status:ray.visible===null?"unknown":ray.visible?"target":"occluded",ray,from,to,d2};
}

export function observePlainEndSurvival(world,dragon,proveSingleSurvival){
 const n=world?.noise;
 if(world?.end!==true||world.creative!==false||world.maxY!==256||n?.dimension!=="minecraft:the_end"||
    n.generationVersion!==2||n.closed!==false||typeof world.block!=="function"||
    typeof proveSingleSurvival!=="function"||proveSingleSurvival(world)!==true||
    !(world.health>0)||world.grounded!==true||world.hotbar?.[world.slot]!=null||world.spectator||world.playerInvulnerable||world.sleeping||world.riding||
    world.flying||world.gliding||world.crouched||world.keys?.has("ShiftLeft")||world.keys?.has("ShiftRight")||
    world.statusEffects?.["minecraft:invisibility"]||world.equipment?.some(x=>x!=null))return {status:"unknown"};
 const player=xyz(world),p=xyz(dragon);
 return {...scanPlainGeometry(p,player,(x,y,z)=>{
    if(y<0||y>=256||!n.hasBlockColumn(x,z))return null;
    const c=n.chunks.get((x>>4)+","+(z>>4)),ix=c?.native?.indices;
    if(!ArrayBuffer.isView(ix)||ix.length<65536)return null;
    const id=world.block(x,y,z);
    return full.has(id)?"full":empty.has(id)?"empty":null;
  }),player,dragon:p};
}

export function stepPlainTargetScan(state,observation,yaw){
 if(state?.phase!==DRAGON_SITTING_SCANNING||!Number.isSafeInteger(state.scanTicks)||state.scanTicks<0||
    !observation||observation.status==="unknown")return {state,status:"unknown"};
 const count=state.scanTicks+1;
 if(observation.status==="target"){
  if(count>25)return {status:"attack-ready",state:{...state,phase:DRAGON_SITTING_ATTACKING,scanTicks:count}};
  const facing=scanNativeFacing(yaw,observation.dragon,observation.player);
  if(!facing||facing.needsTurn||!Number.isFinite(facing.angle))
    return {state,status:"turn-owner-needed",facing};
  return {state:{...state,scanTicks:count},status:"facing-held",facing};
 }
 if(observation.status!=="outside"&&observation.status!=="occluded")return {state,status:"unknown"};
 return count<100?{state:{...state,scanTicks:count},status:"no-target-quiet"}:{state,status:"charge-owner-needed"};
}
function live(w,m){
 return w?.end&&m?.species==="ender_dragon"&&w.endFight?.killed===false&&w.endFight.dragon===m.spawnId&&
   w.animals?.all?.get(m.spawnId)===m&&m.dragonPhase===DRAGON_SITTING_SCANNING&&!m.dragonDefeat&&!(m.health<=0);
}
export function armPlainTargetScan(world,m,landed,options={}){
 if(!live(world,m)||m.goal!=null||sessions.has(m)||
    landed?.phase!==DRAGON_SITTING_SCANNING||landed.scanTicks!==0||
    typeof options.proveSingleSurvival!=="function"||typeof options.onAttackEnter!=="function"||
    typeof options.onUnsupported!=="function")return false;
 sessions.set(m,{world,source:world.noise,fight:world.endFight,options,state:{...landed},lastTick:null,status:"armed",active:true});
 return true;
}
export function plainTargetScanActive(world,m){
 const s=sessions.get(m);
 return Boolean(s?.active&&s.world===world&&s.source===world.noise&&s.fight===world.endFight&&live(world,m));
}
export function plainTargetScanState(m){
 const s=sessions.get(m);
 return s?{...s.state,status:s.status,lastTick:s.lastTick,observation:s.observation,facing:s.facing,active:s.active}:null;
}
export function tickPlainTargetScan(world,m){
 if(!plainTargetScanActive(world,m))return false;
 const s=sessions.get(m),tick=world.time;
 if(!Number.isSafeInteger(tick)||s.lastTick===tick)return true;
 s.lastTick=tick;
 const observed=observePlainEndSurvival(world,m,s.options.proveSingleSurvival),yaw=dragonPortScanYaw(m.dir);
 const result=stepPlainTargetScan(s.state,observed,yaw);
 s.observation=observed;s.state=result.state;s.status=result.status;s.facing=result.facing;
 if(result.status==="attack-ready"){
  s.active=false;m.dragonPhase=result.state.phase;
  s.options.onAttackEnter(m,{...result.state,target:observed.player,tickNewPhaseNow:true});
 }else if(result.status!=="facing-held"&&result.status!=="no-target-quiet"){
  s.active=false;s.options.onUnsupported(m,{...result,status:result.status,observation:observed});
 }
 return true; // hold old flyer for the transition tick; future owner owns attacks
}
