// 26.4 EnderDragonFight.updateCrystalCount: observation only, no fight or path changes.
const minY=-2032,maxY=2031,halfWidth=1,height=2;
const key=(x,z)=>x+","+z;

function validSpikes(spikes){
  if(!Array.isArray(spikes)||!spikes.length)return false;
  const centers=new Set();
  for(const s of spikes){
    if(!s||!Number.isSafeInteger(s.x)||!Number.isSafeInteger(s.z)||
      Math.abs(s.x)>30_000_000||Math.abs(s.z)>30_000_000||
      !Number.isInteger(s.r)||s.r<2||s.r>5)return false;
    const k=key(s.x,s.z);
    if(centers.has(k))return false;
    centers.add(k);
  }
  return true;
}

// The chunk is selected by the entity *anchor*, not the spike center.
// All anchors whose 2x2 crystal AABB could intersect a spike are covered.
// The exclusive upper edge must not unnecessarily pull in another chunk.
export function dragonSpikeCrystalChunks(spikes){
  if(!validSpikes(spikes))return null;
  const chunks=new Map();
  for(const s of spikes){
    const firstX=Math.floor((s.x-s.r-halfWidth)/16),lastX=Math.ceil((s.x+s.r+halfWidth)/16)-1;
    const firstZ=Math.floor((s.z-s.r-halfWidth)/16),lastZ=Math.ceil((s.z+s.r+halfWidth)/16)-1;
    for(let x=firstX;x<=lastX;x++)for(let z=firstZ;z<=lastZ;z++)chunks.set(key(x,z),[x,z]);
  }
  return Array.from(chunks.values());
}

// 'crystals' is a complete, current list of living EndCrystal entities.
// One count *per spike*, not a deduplicated union; place/protection flags
// and spike-top height do not participate. An absent ledger or possible
// contributor is unknown, never a proof of zero.
export function scanDragonSpikeCrystals(spikes,crystals,chunkAuthority){
  const chunks=dragonSpikeCrystalChunks(spikes);
  if(!chunks||!Array.isArray(crystals)||typeof chunkAuthority!=="function"||
    !chunks.every(([x,z])=>chunkAuthority(x,z)===true))return null;
  const bySpike=spikes.map(()=>0),seen=new Set();
  for(const c of crystals){
    if(!c||!Number.isFinite(c.x)||!Number.isFinite(c.y)||!Number.isFinite(c.z)||
      c.removed!=null&&c.removed!==false||seen.has(c))return null;
    seen.add(c);
    if(!(c.y<maxY&&c.y+height>minY))continue;
    for(const [i,s] of spikes.entries()){
      if(c.x-halfWidth<s.x+s.r&&c.x+halfWidth>s.x-s.r&&
        c.z-halfWidth<s.z+s.r&&c.z+halfWidth>s.z-s.r)bySpike[i]++;
    }
  }
  return {count:bySpike.reduce((a,b)=>a+b,0),bySpike};
}

// Production-source adapter, not yet registered. The host must attest
// ledger provenance before this may return a number. Animals.reset's
// 'save?.crystals ?? []' does not distinguish an absent ledger from an
// explicitly empty one. The caller supplies the existing end-fight.spikes
// generator to avoid a new copy of seed or pillar logic and a module cycle.
export function dragonFightCrystalSnapshot(world,{spikesForSeed,hasCompleteLedger}={}){
  const n=world?.noise,f=world?.endFight,list=world?.animals?.crystals;
  const seed=n?.seed;
  if(world?.end!==true||!f||n?.dimension!=="minecraft:the_end"||n.generationVersion!==2||
    n.closed!==false||n.minY!==0||n.maxY!==256||world.maxY!==256||
    !(typeof seed==="bigint"||Number.isSafeInteger(seed)||typeof seed==="string"&&/^-?\d+$/.test(seed))||
    !Array.isArray(list)||typeof spikesForSeed!=="function"||typeof hasCompleteLedger!=="function"||
    typeof n.hasBlockColumn!=="function"||typeof n.chunks?.get!=="function")return null;
  const expected=spikesForSeed(seed);
  if(!validSpikes(expected)||expected.length!==10||!validSpikes(f.spikes)||f.spikes.length!==10||
    !expected.every((s,i)=>["x","z","r","y","cage"].every(k=>s[k]===f.spikes[i][k]))||
    hasCompleteLedger(world,f,list)!==true)return null;
  return scanDragonSpikeCrystals(expected,list,(x,z)=>{
    const native=n.chunks.get(key(x,z))?.native,indices=native?.indices;
    return n.hasBlockColumn(x*16,z*16)&&ArrayBuffer.isView(indices)&&
      indices.length>=65536&&indices.length%256===0&&Array.isArray(native.palette)&&native.palette.length>0;
  });
}
