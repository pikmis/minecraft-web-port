// Read-only first lottery at an already exhausted native Holding refresh.
// Only authentic hooks supply podium, one same-tick mature count, and RNG.
// This cannot start an approach, landing, strafe, or a replacement route.
const maximum=2147483644;
const podiumPos=p=>Array.isArray(p)&&p.length===3&&p[0]===0&&p[2]===0&&
  Number.isSafeInteger(p[1])&&p[1]>=0&&p[1]<=256;
export function observeMatureHoldingLottery(refresh,tick,{readPodium,readMatureCount,nextInt}={}){
  if(refresh?.status!=="consumed-path-refresh"||refresh.reason!=="near"||
    !Number.isFinite(refresh.distanceSquared)||refresh.distanceSquared<0||refresh.distanceSquared>=100||
    !Number.isSafeInteger(refresh.nextIndex)||refresh.nextIndex<=1||refresh.finalIssuedIndex!==refresh.nextIndex-1||
    !Number.isSafeInteger(tick)||![readPodium,readMatureCount,nextInt].every(fn=>typeof fn==="function"))
    return {status:"not-owned-native-refresh"};
  // Preserve native ordering: podium -> captured mature battle count ->
  // exactly one dice call. An unknown value is never substituted with zero.
  const podium=readPodium();
  if(!podiumPos(podium))return {status:"podium-authority-unknown"};
  const cache=readMatureCount();
  if(!cache||cache.tick!==tick||cache.attending!==true||cache.lastScan!=="periodic"||
    !Number.isSafeInteger(cache.scans)||cache.scans<1||
    !Number.isSafeInteger(cache.ticksSinceScan)||cache.ticksSinceScan<0||cache.ticksSinceScan>=100||
    !Number.isSafeInteger(cache.count)||cache.count<0||cache.count>maximum)
    return {status:"mature-count-authority-unknown",podium:podium.slice()};
  const bound=cache.count+3,roll=nextInt(bound);
  if(!Number.isSafeInteger(roll)||roll<0||roll>=bound)return {status:"invalid-native-rng",podium:podium.slice(),count:cache.count,bound};
  return {status:roll===0?"requested-phase-not-executed":"miss-first-lottery",podium:podium.slice(),
    count:cache.count,tick,cacheTicksSinceScan:cache.ticksSinceScan,cacheScans:cache.scans,
    bound,roll,requestedPhase:roll===0?"landing_approach":null};
}

// Scratch-only replay of one Java Legacy RandomSource draw. This is not
// registered on the actor or claimed as its original preceding RNG stream.
export function makeMatureLotteryFixtureRng(seed){
  if(typeof seed!=="bigint")return null;
  let state=(seed^25214903917n)&281474976710655n;
  const bits=()=>{
    state=(state*25214903917n+11n)&281474976710655n;
    return Number(state>>17n);
  };
  return bound=>{
    if(!Number.isSafeInteger(bound)||bound<1||bound>2147483647)return null;
    if((bound&(bound-1))===0)return Number(BigInt(bound)*BigInt(bits())>>31n);
    let sample,mod;
    do{sample=bits();mod=sample%bound;}while(sample-mod+bound-1>2147483647);
    return mod;
  };
}
