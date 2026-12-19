// EnderDragon.findClosestNode/findPath, Java 26.4 graph contract only.
// Fixed XZ anchors were generated with the native Mth angles and floors.
// No phase caller, route search, world/height guessing or mutation is here.

export const DRAGON_PATH_COLUMNS=Object.freeze([
  [60,0,5],[51,29,5],[29,51,5],[0,60,5],[-30,51,5],[-52,29,5],
  [-60,0,5],[-52,-30,5],[-30,-52,5],[0,-60,5],[29,-52,5],[51,-30,5],
  [40,0,15],[28,28,15],[0,40,15],[-29,28,15],[-40,0,15],[-29,-29,15],[0,-40,15],[28,-29,15],
  [20,0,5],[0,20,5],[-20,0,5],[0,-20,5]
].map(Object.freeze)); // [blockX, blockZ, vertical padding]

export const DRAGON_NODE_MASKS=Object.freeze([
  6146,8197,8202,16404,32808,32848,65696,131392,131712,263424,526848,525313,
  1581057,3166214,2138120,6373424,4358208,12910976,9044480,9706496,
  15216640,13688832,11763712,8257536
]);

const f=Math.fround,isInt32=n=>Number.isInteger(n)&&n>=-2147483648&&n<=2147483647;
function firstAllowed(upperCrystals){
  return Number.isSafeInteger(upperCrystals)&&upperCrystals>=0?(upperCrystals===0?12:0):null;
}

// Caller must supply the actual first available Y from the loaded
// MOTION_BLOCKING_NO_LEAVES column. An unavailable column aborts the
// whole graph, rather than silently substituting sea level or air.
export function buildDragonPathGraph(heightAt){
  if(typeof heightAt!=="function")return null;
  const nodes=[];
  for(const [x,z,padding] of DRAGON_PATH_COLUMNS){
    const y=heightAt(x,z);
    if(!isInt32(y)||!isInt32(y+padding))return null;
    nodes.push(Object.freeze([x,Math.max(73,y+padding),z]));
  }
  return Object.freeze(nodes);
}

// Native path expansion iterates destination indices in this order.
// The current node can itself be 0 (native nearest search fallback),
// even in the zero-crystal case; filter candidates, not the source.
export function dragonPathNeighbors(index,upperCrystals){
  const first=firstAllowed(upperCrystals);
  if(first===null||!Number.isInteger(index)||index<0||index>=24)return null;
  const neighbors=[];
  for(let i=first;i<24;i++)if((DRAGON_NODE_MASKS[index]&(1<<i))>0)neighbors.push(i);
  return neighbors;
}

const blockDelta=(a,b)=>f((a-b)|0),sq=x=>f(x*x);
export function closestDragonPathNode(nodes,x,y,z,upperCrystals){
  const first=firstAllowed(upperCrystals),px=Math.floor(x),py=Math.floor(y),pz=Math.floor(z);
  if(first===null||nodes?.length!==24||![x,y,z].every(Number.isFinite)||
     ![px,py,pz].every(isInt32))return null;
  let best=10000,out=0;
  for(let i=first;i<24;i++){
    const [nx,ny,nz]=nodes[i];
    const d=f(f(sq(blockDelta(px,nx))+sq(blockDelta(py,ny)))+sq(blockDelta(pz,nz)));
    if(d<best){best=d;out=i;}
  }
  return out;
}
