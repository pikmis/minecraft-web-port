// Read-only witness for one ordinary fresh seeded fight and its first
// periodic crystal cache. Never mutates the actor, Path or phase.
import {dragonSpikeCrystalChunks} from "./dragon-phase-worker-crystalcount.js";
import {
  bindDragonFightCrystalCache,browserDragonFightArenaReady,browserDragonFightAttendance,
  dragonFightCrystalCacheState,dragonFightPhaseCrystalCount,tickDragonFightCrystalCache
} from "./dragon-phase-worker-fightcount-cache.js";
import {makeDragonNoLeavesHeightProvider} from "./dragon-phase-worker-heightmap.js";
import {observeMatureHoldingLottery} from "./dragon-phase-worker-matureholding.js";

const coords=c=>[c.x,c.y,c.z], xyz=m=>[m.x,m.y,m.z];
const same=(a,b)=>a?.length===b?.length&&Array.isArray(a)&&a.every((x,j)=>x===b[j]);
const isNativeColumn=(n,x,z)=>{
  const c=n?.chunks?.get((x>>4)+","+(z>>4))?.native,ix=c?.indices;
  return n?.hasBlockColumn(x,z)===true&&ArrayBuffer.isView(ix)&&ix.length>=65536&&
    ix.length%256===0&&Array.isArray(c.palette)&&c.palette.length>0;
};

export function inspectNewFightPodiumEdits(w){
  const y=w?.endFight?.y,edits=w?.edits?.get("0,0"),found=[];
  if(!Number.isSafeInteger(y)||typeof w.edits?.get!=="function"||typeof w.blockStateEdits?.keys!=="function")return null;
  const center=key=>typeof key==="string"&&/^0,[0-9]+,0$/.test(key);
  if([...w.blockStateEdits.keys()].some(center))return null;
  for(const [key,value] of edits??[]){
    if(!center(key))continue;
    const h=Number(key.split(",")[1]);
    if(h<y-1||h>y+3||value!=="minecraft:bedrock")return null;
    found.push(h);
  }
  return found.sort((a,b)=>a-b);
}
export function observeMatureOriginPodium(w,verifiedBirthEdits){
  const n=w?.noise;
  if(w?.end!==true||n?.dimension!=="minecraft:the_end"||n.generationVersion!==2||n.closed!==false||
     n.minY!==0||n.maxY!==256||w.maxY!==256||!isNativeColumn(n,0,0))return null;
  const height=makeDragonNoLeavesHeightProvider(w)(0,0);
  if(!Number.isSafeInteger(height))return null;
  const actualEdits=inspectNewFightPodiumEdits(w);
  if(!same(actualEdits,verifiedBirthEdits))return null;
  const runs=[];
  // Only unedited raw states or the five possible freshly generated,
  // now witnessed unchanged center bedrock states may participate.
  for(let y=0;y<256;y++){
    const key="0,"+y+",0",raw=n.nativeState(0,y,0),now=w.block(0,y,0);
    const bedrock=actualEdits.includes(y);
    if(!raw?.id||typeof raw.properties!=="string"||
       (bedrock?now!=="minecraft:bedrock":raw.id!==now)||
       w.blockStateEdits?.has(key)||w.flow?.has(key)||w.isWaterlogged?.(0,y,0)!==false)return null;
    const label=bedrock?now:raw.id+(raw.properties?"["+raw.properties+"]":""),last=runs.at(-1);
    if(last?.[2]===label)last[1]++;else runs.push([y,y+1,label]);
  }
  return {position:[0,height,0],column:{minY:0,maxY:256,runs},generatedBedrockY:actualEdits};
}

const validArenaActor=(w,m)=>Boolean(w?.end===true&&w.creative===true&&w.difficulty===0&&
  w.noise?.dimension==="minecraft:the_end"&&w.noise.generationVersion===2&&w.noise.closed===false&&
  m?.species==="ender_dragon"&&!m.dragonDefeat&&m.dragonPhase==null&&(m.health??200)>0&&
  w.endFight?.killed===false&&w.endFight.dragon===m.spawnId&&!w.endFight.ritual&&w.animals?.all?.get(m.spawnId)===m);

export function createMatureHoldingClock({proveSameFreshBirth,spikesForSeed}={}){
  let s=null;
  const identify=(w,m)=>s?.world===w&&s.m===m&&s.noise===w.noise&&s.fight===w.endFight&&validArenaActor(w,m);
  const rosterMatches=(w,f,list)=>{
    if(!s||s.world!==w||s.fight!==f||s.noise!==w.noise||!validArenaActor(w,s.m)||!Array.isArray(list)||list.length!==s.crystals.length)return false;
    return s.crystals.every((q,i)=>list[i]===q.ref&&list[i].spike===true&&!list[i].ritual&&
      (list[i].removed==null||list[i].removed===false)&&same(coords(list[i]),q.root));
  };
  function bind(w,m){
    if(s||!validArenaActor(w,m)||m.renderAge!=null||!same(xyz(m),[0,128,0])||!Number.isSafeInteger(w.time)||
       typeof proveSameFreshBirth!=="function"||proveSameFreshBirth(w,m)!==true||typeof spikesForSeed!=="function")return false;
    const list=w.animals.crystals,required=dragonSpikeCrystalChunks(spikesForSeed(w.noise.seed)),bedrockBirth=inspectNewFightPodiumEdits(w);
    if(!required||!bedrockBirth||!Array.isArray(list)||list.length!==10||
       !list.every(c=>c?.spike===true&&!c.ritual&&coords(c).every(Number.isFinite)))return false;
    s={world:w,m,fight:w.endFight,noise:w.noise,required,bedrockBirth,crystals:list.map(c=>({ref:c,root:coords(c)})),
      birthTick:w.time,last:w.time-1,record:[],failed:null,sealed:false,decision:null};
    if(!bindDragonFightCrystalCache(w,{spikesForSeed,hasCompleteLedger:rosterMatches})){
      s.failed={tick:w.time,why:"fight-cache-bind-refused"};return false;
    }
    // Browser birth is after Animals; the witnessed same-tick fight birth
    // transaction primes its first native battle tick before the first
    // owned actor update. No guessed scan or count is injected.
    return beforeAI(w,true);
  }
  function beforeAI(w,prime=false){
    if(!s||s.world!==w||s.sealed||s.failed)return false;
    if(!identify(w,s.m)||w.time!==s.last+1||prime!==(w.time===s.birthTick)){
      s.failed={tick:w.time,why:"fight-cache-time-or-owner-discontinuity"};return false;
    }
    const ready=browserDragonFightArenaReady(w),player=browserDragonFightAttendance(w);
    const coverage=rosterMatches(w,s.fight,w.animals.crystals)&&
      s.required.every(([x,z])=>isNativeColumn(s.noise,x*16,z*16));
    if(!ready||player!==true||!coverage){
      s.failed={tick:w.time,why:"fight-cache-coverage-unknown",ready,player,coverage};return false;
    }
    if(!tickDragonFightCrystalCache(w)){
      s.failed={tick:w.time,why:"native-fight-cache-tick-refused"};return false;
    }
    const state=dragonFightCrystalCacheState(w);
    if(state?.lastTick!==w.time){
      s.failed={tick:w.time,why:"stale-native-fight-cache"};return false;
    }
    s.last=w.time;
    s.record.push({tick:w.time,prime,arenaReady:ready,player,coverage,state});
    return true;
  }
  function boundary(w,m,refresh,nextInt){
    if(!s||s.sealed||!identify(w,m))return {status:"fight-cache-owner-unavailable",reads:[]};
    s.sealed=true; // no retry, no second draw and no on-next-phase tick
    const reads=[];let podiumWitness=null,clockWitness=null;
    const picked=observeMatureHoldingLottery(refresh,w.time,{
      readPodium:()=>{
        reads.push("podium");
        podiumWitness=observeMatureOriginPodium(w,s.bedrockBirth);
        return podiumWitness?.position??null;
      },
      readMatureCount:()=>{
        reads.push("count");
        if(s.failed||s.last!==w.time||!identify(w,m)||!browserDragonFightArenaReady(w)||
           !rosterMatches(w,s.fight,w.animals.crystals))return null;
        const clock=dragonFightCrystalCacheState(w),count=dragonFightPhaseCrystalCount(w,m);
        if(clock?.lastTick!==w.time||clock.count!==count)return null;
        clockWitness={...clock,tick:clock.lastTick,count};
        return clockWitness;
      },
      nextInt:bound=>{reads.push("draw");return typeof nextInt==="function"?nextInt(bound):null;},
    });
    s.decision={...picked,reads,podiumWitness,clockWitness};
    return s.decision;
  }
  function state(){
    if(!s)return null;
    return {birthTick:s.birthTick,last:s.last,record:s.record.slice(),failed:s.failed,sealed:s.sealed,
      decision:s.decision,crystals:s.crystals.map(q=>({x:q.root[0],y:q.root[1],z:q.root[2]})),
      required:s.required.map(q=>q.slice())};
  }
  return Object.freeze({bind,beforeAI,boundary,state});
}
