// Narrow source-backed phase dispatch for one same-entity-update first
// LANDING_APPROACH callback. Not a game phase/AI registration.
import {closestDragonPathNode} from "./dragon-phase-worker-pathgraph.js";
import {searchDragonPath} from "./dragon-phase-worker-pathsearch.js";
import {stepDragonRouteCursor} from "./dragon-phase-worker-route.js";
import {makeQuietLandingApproachCursor} from "./dragon-phase-worker-natural-entry.js";

const H="holding_pattern",A="landing_approach";
const vec=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
const same=(a,b)=>vec(a)&&vec(b)&&a.every((x,j)=>x===b[j]);
const validPodium=p=>vec(p)&&p[0]===0&&p[2]===0&&Number.isSafeInteger(p[1])&&p[1]>=0&&p[1]<=256;

// Strictly scoped fixture RNG. The second sample shares the state from
// the previous Holding nextInt; never seed another stream at the handoff.
export function makeApproachEntryFixtureRng(seed){
  if(typeof seed!=="bigint")return null;
  let state=(seed^25214903917n)&281474976710655n;
  const next=bits=>{
    state=(state*25214903917n+11n)&281474976710655n;
    return Number(state>>BigInt(48-bits));
  };
  return Object.freeze({
    nextInt(bound){
      if(!Number.isSafeInteger(bound)||bound<1||bound>2147483647)return null;
      if((bound&(bound-1))===0)return Number(BigInt(bound)*BigInt(next(31))>>31n);
      let sample,mod;
      do{sample=next(31);mod=sample%bound;}while(sample-mod+bound-1>2147483647);
      return mod;
    },
    nextFloat(){return Math.fround(next(24)*5.960464477539063e-8);},
  });
}

export function dispatchFirstApproachEntityUpdate(frame,hooks={}){
  const {tick,root,graph,from,priorHeadTick}=frame??{};
  const {holdPhaseTick,readMatureCount,readCurrentPodium,proveNoApproachPlayer,nextFloat}=hooks;
  if(!Number.isSafeInteger(tick)||from!==H||priorHeadTick!==tick-1||!vec(root)||graph?.length!==24||
    ![holdPhaseTick,readMatureCount,readCurrentPodium,proveNoApproachPlayer,nextFloat].every(x=>typeof x==="function"))
    return {status:"unknown-approach-owner",callbacks:[]};
  const calls=[],reads=[];
  let active,requested=null,result=null;
  const fail=(why,detail=null)=>{result={status:why,detail};};
  const call=(phase,method)=>calls.push({phase,method,tick});
  const holding={
    phase:H,
    end(){call(H,"end");},
    doServerTick(){
      call(H,"doServerTick");
      requested=holdPhaseTick();
      if(requested?.status!=="requested-phase-not-executed"||requested.requestedPhase!==A||requested.tick!==tick||
        !Number.isSafeInteger(requested.count)||requested.count<0||requested.roll!==0||
        requested.bound!==requested.count+3||!validPodium(requested.podium)){
        fail("native-holding-request-unavailable");return;
      }
      switchTo(approach);
    },
  };
  const approach={
    phase:A,cursor:null,target:null,
    begin(){call(A,"begin");this.cursor=null;this.target=null;},
    doServerTick(){
      call(A,"doServerTick");
      // begin has no path or fly target: refresh distance=0.
      reads.push("start-closest-with-mature-count");
      const cert=readMatureCount(),nc=cert?.count;
      if(cert?.tick!==tick||cert.attending!==true||cert.lastScan!=="periodic"||
         !Number.isSafeInteger(cert.scans)||cert.scans<1||nc!==requested.count||
         !Number.isSafeInteger(nc)||nc<=0){
        fail("approach-mature-count-unknown");return;
      }
      const startIndex=closestDragonPathNode(graph,...root,nc);
      reads.push("podium-second-callback");
      const podium=readCurrentPodium();
      if(!Number.isInteger(startIndex)||!validPodium(podium)||!same(podium,requested.podium)){
        fail("approach-podium-or-start-unknown");return;
      }
      reads.push("nearest-player");
      if(proveNoApproachPlayer(podium)!==true){
        fail("approach-player-branch-outside-slice");return;
      }
      const endIndex=closestDragonPathNode(graph,40,podium[1],0,nc);
      if(!Number.isInteger(endIndex)){
        fail("approach-end-unknown");return;
      }
      const query={startIndex,endIndex,upperCrystals:nc,finalNode:podium.slice()};
      reads.push("native-a-star-with-terminal");
      const route=searchDragonPath(graph,query)?.route,c=makeQuietLandingApproachCursor(route,podium);
      if(!c){fail("approach-native-path-unavailable",{query,route});return;}
      // An immediate third phase (LANDING) is deliberately out of scope.
      if(c.points.length<3){fail("approach-immediate-landing-outside-slice",{query,route});return;}
      let rollY;
      reads.push("approach-next-float");
      const issued=stepDragonRouteCursor(c,root,{authority:true},()=>rollY=nextFloat());
      if(issued.status!=="issued"||issued.cursor.nextNodeIndex>=issued.cursor.points.length){
        fail("approach-first-target-unknown",{query,route,issueStatus:issued.status});return;
      }
      this.cursor=issued.cursor;
      this.target=this.cursor.target;
      result={status:"first-approach-target-ready",query,route,target:this.target,rollY,
        nextNodeIndex:this.cursor.nextNodeIndex,issuedNode:this.cursor.indices[this.cursor.issuedIndex],
        begunWithNoTarget:true,pathDone:false,terminalIssued:false};
    },
  };
  function switchTo(instance){
    if(active===instance)return;
    active.end();
    active=instance;
    active.begin();
  }
  active=holding;
  let callback=active;
  callback.doServerTick();
  if(active!==callback){
    callback=active;
    callback.doServerTick();
  }
  // Native aiStep reads the chosen callback's getFlyTargetLocation *after*
  // these calls. No outer actor phase flag is set by this stage.
  return {...result,tick,phase:callback.phase,callbacks:calls,reads,request:requested};
}
