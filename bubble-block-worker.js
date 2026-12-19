// Java 26.4 upward bubble BLOCK state over full source water.
// The port currently uses the same legacy grid id for block and fluid. Keep
// its water material/source intact; expose the canonical bubble block state
// separately. No entity effect or particles are installed here.
const WATER="minecraft:water",SOUL="minecraft:soul_sand";
const FORM_DELAY=20,COLUMN_DELAY=5;
const UP_STATE=Object.freeze({
  id:"minecraft:bubble_column",properties:"drag=false",
  fluidState:Object.freeze({id:WATER,source:true,amount:8})
});
const loc=(x,y,z)=>x+","+y+","+z;
const posPattern=/^-?\d+,-?\d+,-?\d+$/;
const store=t=>t.upBubbleColumns??(t.upBubbleColumns={up:new Set(),ticks:new Map()});
const validPos=k=>typeof k==="string"&&posPattern.test(k)&&k.split(",").every(v=>Number.isSafeInteger(Number(v)));

export function restoreBubbleColumns(t,save){
  const up=new Set(),ticks=new Map();
  if(Array.isArray(save?.up))for(const k of save.up)if(validPos(k))up.add(k);
  if(Array.isArray(save?.ticks))for(const row of save.ticks)if(Array.isArray(row)){
    const [key,due]=row;
    if(typeof key==="string"&&/^[wb]:/.test(key)&&validPos(key.slice(2))&&Number.isSafeInteger(due)&&due>=0)ticks.set(key,due);
  }
  t.upBubbleColumns={up,ticks};
}
export function saveBubbleColumns(t){
  const b=t.upBubbleColumns;
  return b&&(b.up.size||b.ticks.size)?{up:[...b.up],ticks:[...b.ticks]}:undefined;
}

// Portal planning replaces cells in a serialized destination realm without setBlock.
export function discardBubbleColumnCells(state,changed,time){
  if(!state||!changed.size)return state;
  const cells=a=>new Set(Array.isArray(a)?a.filter(k=>validPos(k)&&!changed.has(k)):[]);
  const queue=a=>new Map(Array.isArray(a)?a.filter(t=>Array.isArray(t)&&typeof t[0]==="string"&&
    /^[wb]:/.test(t[0])&&validPos(t[0].slice(2))&&!changed.has(t[0].slice(2))&&Number.isSafeInteger(t[1])&&t[1]>=0):[]);
  const up=cells(state.up),ticks=queue(state.ticks),down=cells(state.down),downTicks=queue(state.downTicks);
  const due=(Number.isSafeInteger(time)&&time>=0?time:0)+COLUMN_DELAY;
  for(const key of changed){
    const [x,y,z]=key.split(",").map(Number),above=loc(x,y+1,z),k="b:"+above;
    if(up.has(above)&&(ticks.get(k)??Infinity)>due)ticks.set(k,due);
    if(down.has(above)&&(downTicks.get(k)??Infinity)>due)downTicks.set(k,due);
  }
  if(!up.size&&!ticks.size&&!down.size&&!downTicks.size)return undefined;
  return {up:[...up],ticks:[...ticks],...(down.size?{down:[...down]}:{}),...(downTicks.size?{downTicks:[...downTicks]}:{})};
}

function sourceAt(t,x,y,z){
  const key=loc(x,y,z);
  if(t.block(x,y,z)!==WATER||t.flow?.has(key)||t.amount(x,y,z)!==8||t.isWaterlogged?.(x,y,z))return false;
  const raw=t.blockStateEdits?.get(key)??t.noise?.nativeState?.(x,y,z);
  // A native flow level not loaded into this port's flow map is not a source.
  return !(raw?.id===WATER&&typeof raw.properties==="string"&&/(?:^|,)level=[1-9]/.test(raw.properties));
}
export function bubbleColumnStateAt(t,x,y,z){
  return t.upBubbleColumns?.up.has(loc(x,y,z))&&sourceAt(t,x,y,z)?UP_STATE:null;
}

function schedule(t,kind,x,y,z){
  const due=t.time+(kind==="w"?FORM_DELAY:COLUMN_DELAY),key=kind+":"+loc(x,y,z);
  const ticks=store(t).ticks;
  if((ticks.get(key)??Infinity)>due)ticks.set(key,due);
}

export function noteBubbleColumnBlock(t,x,y,z,oldId,id){
  const s=store(t),key=loc(x,y,z),above=loc(x,y+1,z);
  // A real block/material replacement retires the old logical bubble.
  // The actual fluid solver is still authoritative for source-vs-flowing.
  s.up.delete(key);
  if(s.up.has(above))schedule(t,"b",x,y+1,z);
  if(id===SOUL&&oldId!==SOUL&&sourceAt(t,x,y+1,z)&&!s.up.has(above))schedule(t,"w",x,y+1,z);
  if(id===WATER&&sourceAt(t,x,y,z)){
    if(t.block(x,y-1,z)===SOUL)schedule(t,"w",x,y,z);
    else if(bubbleColumnStateAt(t,x,y-1,z))schedule(t,"b",x,y-1,z);
  }
}

function updateColumn(t,s,x,start,z){
  const rise=t.block(x,start-1,z)===SOUL||!!bubbleColumnStateAt(t,x,start-1,z);
  for(let y=start;y<(t.maxY??320)&&sourceAt(t,x,y,z);y++){
    const key=loc(x,y,z),old=s.up.has(key);
    // Native updateColumn sets the first cell, then stops at the first
    // unchanged cell above. Extending an existing column is a tick on its edge.
    if(y!==start&&old===rise)break;
    if(rise)s.up.add(key);else s.up.delete(key);
  }
}

export function tickBubbleColumns(t){
  const s=t.upBubbleColumns;
  if(!s?.ticks.size)return;
  for(const [key,due] of s.ticks){
    if(due>t.time)continue;
    const [x,y,z]=key.slice(2).split(",").map(Number);
    if(t.noise&&!t.noise.hasBlockColumn(x,z))continue;
    if(t.chunks&&!t.chunks.has((x>>4)+","+(z>>4)))continue;
    s.ticks.delete(key);
    const bubble=s.up.has(loc(x,y,z));
    // Native scheduled block ticks only run if the block type still matches.
    if((key[0]==="b")!==bubble)continue;
    if(!sourceAt(t,x,y,z)){
      if(bubble){s.up.delete(loc(x,y,z));if(s.up.has(loc(x,y+1,z)))schedule(t,"b",x,y+1,z);}
      continue;
    }
    updateColumn(t,s,x,y,z);
  }
}
