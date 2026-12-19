// Java 26.4-shaped inhabited time for new browser Superflat Overworlds only.
// The flat template is synchronously available to game simulation regardless of meshes.
// This specifically models the single-player flat halo, not Java's delayed chunk tickets.
const contexts=new WeakMap(),SCOPE="flat_overworld_from_creation",VERSION=1;
export const INHABITED_CHUNK_LIMIT=16384;
const key=(x,z)=>x+","+z;
const supported=w=>!!w.flatSettings&&!w.noise&&!w.nether&&!w.end&&!w.void;

function readRecord(record){
  if(record?.version!==VERSION||record.scope!==SCOPE||typeof record.complete!=="boolean"||
     !Array.isArray(record.entries)||record.entries.length>INHABITED_CHUNK_LIMIT)return null;
  const counts=new Map();
  for(const entry of record.entries){
    if(!Array.isArray(entry)||entry.length!==2)return null;
    const [k,n]=entry;
    if(typeof k!=="string"||!Number.isSafeInteger(n)||n<=0||counts.has(k))return null;
    const p=k.split(",").map(Number);
    if(p.length!==2||!p.every(Number.isSafeInteger)||key(...p)!==k)return null;
    counts.set(k,n);
  }
  return {counts,complete:record.complete};
}

export function resetFlatInhabited(world,record,fresh){
  const before=contexts.get(world);
  if(before?.reader&&world.inhabitedTimeAt===before.reader)delete world.inhabitedTimeAt;
  contexts.delete(world);

  const state=supported(world)?(fresh&&record===undefined?{counts:new Map(),complete:true}:readRecord(record)):null;
  if(!state){
    // Retain a forward/invalid payload byte-for-value in the regular save, never reinterpret
    // it as a new world. A pre-feature save stays unannotated and wholly unknown.
    if(record!==undefined)contexts.set(world,{opaque:record});
    return;
  }
  state.reader=(x,z)=>{
    if(contexts.get(world)!==state||!Number.isSafeInteger(x)||!Number.isSafeInteger(z))return undefined;
    return state.counts.get(key(x,z))??(state.complete?0:undefined);
  };
  contexts.set(world,state);
  world.inhabitedTimeAt=state.reader;
}

export function tickFlatInhabited(world){
  const state=contexts.get(world);
  if(!state?.counts||!supported(world)||world.spectator===true)return;
  const {x,z}=world;
  if(!Number.isFinite(x)||!Number.isFinite(z))return;
  const cx=Math.floor(x/16),cz=Math.floor(z/16),r=8,r2=128*128;
  if(!Number.isSafeInteger(cx)||!Number.isSafeInteger(cz)||!Number.isSafeInteger(cx*16)||!Number.isSafeInteger(cz*16))return;
  for(let ix=cx-r;ix<=cx+r;ix++){
    const dx=ix*16+8-x,h=dx*dx;
    if(h>=r2)continue;
    for(let iz=cz-r;iz<=cz+r;iz++){
      const dz=iz*16+8-z;
      if(h+dz*dz>=r2)continue;
      const k=key(ix,iz),n=state.counts.get(k);
      if(n!==undefined){
        if(n<Number.MAX_SAFE_INTEGER)state.counts.set(k,n+1);
      }else if(state.complete){
        // Keep disk use bounded without ever claiming that forgotten history is zero.
        if(state.counts.size===INHABITED_CHUNK_LIMIT)state.complete=false;
        else state.counts.set(k,1);
      }
    }
  }
}

export function saveFlatInhabited(world){
  const state=contexts.get(world);
  return state?.counts?{version:VERSION,scope:SCOPE,complete:state.complete,entries:[...state.counts]}:state?.opaque;
}