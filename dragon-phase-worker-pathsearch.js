// Java Edition 26.4 EnderDragon.findPath, without a world or phase owner.
// Trial state, cursor and RNG are not serialized or shared. The input
// graph must already have been built from authoritative loaded heights.
import {DRAGON_PATH_COLUMNS,dragonPathNeighbors} from "./dragon-phase-worker-pathgraph.js";

const f=Math.fround,isInt32=n=>Number.isInteger(n)&&n>=-2147483648&&n<=2147483647;
const nodeIndex=n=>Number.isInteger(n)&&n>=0&&n<24;
const pos=n=>Array.isArray(n)&&n.length===3&&isInt32(n[0])&&isInt32(n[1])&&isInt32(n[2]);
const sq=x=>f(x*x),delta=(x,y)=>f((x-y)|0);
function distance(a,b){
  const x=delta(b[0],a[0]),y=delta(b[1],a[1]),z=delta(b[2],a[2]);
  return f(Math.sqrt(f(f(sq(x)+sq(y))+sq(z))));
}
function matchGraph(graph){
  if(!Array.isArray(graph)||graph.length!==24)return false;
  return DRAGON_PATH_COLUMNS.every(([x,z],i)=>{
    const n=graph[i];
    return pos(n)&&n[0]===x&&n[2]===z&&n[1]>=73;
  });
}

export function searchDragonPath(graph,{startIndex,endIndex,upperCrystals,finalNode=null,trace=false}={}){
  if(!matchGraph(graph)||!nodeIndex(startIndex)||!nodeIndex(endIndex)||
     !Number.isSafeInteger(upperCrystals)||upperCrystals<0||finalNode!==null&&!pos(finalNode))return null;

  const cost=new Float32Array(24),g=new Float32Array(24);
  const h=Float32Array.from(graph.map(n=>distance(n,graph[endIndex])));
  const previous=new Int8Array(24).fill(-1),heapIndex=new Int8Array(24).fill(-1),closed=new Uint8Array(24);
  const heap=[],debug=trace?{pops:[],equalInsertions:0,rightTies:0}:null;
  const bitsBuffer=trace?new ArrayBuffer(4):null,asFloat=trace?new Float32Array(bitsBuffer):null,asBits=trace?new Uint32Array(bitsBuffer):null;
  function bits(n){asFloat[0]=n;return asBits[0];}
  function put(at,node){heap[at]=node;heapIndex[node]=at;}
  function up(at){
    const node=heap[at],priority=cost[node];
    while(at>0){
      const p=(at-1)>>1,parent=heap[p];
      if(!(priority<cost[parent]))break; // equal insertions do not bubble
      put(at,parent);at=p;
    }
    put(at,node);
  }
  function down(at){
    const node=heap[at],priority=cost[node];
    for(;;){
      const left=at*2+1,right=left+1;
      if(left>=heap.length)break;
      const child=right<heap.length&&!(cost[heap[left]]<cost[heap[right]])?right:left;
      if(!(cost[heap[child]]<priority))break; // equal children select right, not equal priority
      put(at,heap[child]);at=child;
    }
    put(at,node);
  }
  function insert(node){
    const at=heap.length;
    if(debug&&at>0&&cost[node]===cost[heap[(at-1)>>1]])debug.equalInsertions++;
    heap.push(node);up(at);
  }
  function pop(){
    const node=heap[0],rest=heap.pop();
    if(heap.length){
      if(debug&&heap.length>=3&&cost[heap[1]]===cost[heap[2]]&&cost[heap[1]]<cost[rest])debug.rightTies++;
      heap[0]=rest;down(0);
    }
    heapIndex[node]=-1;
    if(debug)debug.pops.push([node,bits(g[node]),bits(h[node]),bits(cost[node])]);
    return node;
  }
  function changeCost(node,next){
    const old=cost[node];
    cost[node]=next;
    if(next<old)up(heapIndex[node]);else down(heapIndex[node]);
  }
  function finish(last,partial){
    const indices=[];
    for(let i=last;i!==-1;i=previous[i])indices.push(i);
    indices.reverse();
    const points=indices.map(i=>graph[i].slice());
    if(finalNode!==null){indices.push(-1);points.push(finalNode.slice());}
    return {route:{indices,points,target:points[points.length-1].slice(),partial,canReach:true},trace:debug};
  }

  cost[startIndex]=h[startIndex];
  insert(startIndex);
  let closest=startIndex;
  while(heap.length){
    const current=pop();
    if(current===endIndex)return finish(current,false);
    if(h[current]<h[closest])closest=current;
    closed[current]=1;
    for(const n of dragonPathNeighbors(current,upperCrystals)){
      if(closed[n])continue;
      const tentative=f(g[current]+distance(graph[current],graph[n]));
      const queued=heapIndex[n]>=0;
      if(queued&&!(tentative<g[n]))continue;
      previous[n]=current;g[n]=tentative;
      const next=f(tentative+h[n]);
      if(queued)changeCost(n,next);else {cost[n]=next;insert(n);}
    }
  }
  if(closest===startIndex)return {route:null,trace:debug};
  // Vanilla canReach remains true for this partial path, with target
  // equal to the returned endpoint, not the originally requested node.
  return finish(closest,true);
}
