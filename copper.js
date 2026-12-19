import {doorAt,shapeKind} from "./shaped-blocks.js";
import {trapdoorAt} from "./trapdoors.js";

// Only edited positions are random-ticked. Keep the index local to the loaded dimension.
export function indexCopper(t,x,y,z,id){
  const sections=t.copperSections??=new Map();
  const key=[x>>4,y>>4,z>>4].join();
  const i=(x&15)|((z&15)<<4)|((y&15)<<8);
  let entries=sections.get(key);
  if(!t.data.copper?.[id]?.next){
    if(entries?.delete(i)&&!entries.size)sections.delete(key);
    return;
  }
  if(!entries)sections.set(key,entries=new Map());
  entries.set(i,[x,y,z]);
}
export function restoreCopper(t){
  t.copperSections=new Map();
  for(const changes of t.edits.values())for(const [key,id] of changes)
    if(t.data.copper?.[id]?.next)indexCopper(t,...key.split(",").map(Number),id);
}
function change(t,cell,id,to){
  const [x,y,z]=cell,key=cell.join();
  if(shapeKind(t,id)==="door"){
    const d=doorAt(t,x,y,z,id);
    if(!d)return false;
    const bottom=y-Number(d.half==="upper");
    if(t.block(x,bottom,z)!==id||t.block(x,bottom+1,z)!==id)return false;
    for(const half of ["lower","upper"])
      t.setBlock(x,bottom+Number(half==="upper"),z,to,true,undefined,undefined,{...d,id:to,half});
  }else{
    const [facing,half]=t.stairs.get(key)??[undefined,t.halves.get(key)];
    const state=id.endsWith("_trapdoor")?trapdoorAt(t,x,y,z,id):t.blockStateEdits.get(key)??t.noise?.nativeState?.(x,y,z);
    t.setBlock(x,y,z,to,true,half,facing,state?{...state,id:to}:null);
  }
  t.patchBlock(...cell);
  return true;
}
function emitCopperUseParticles(t,cell,kind,random){
  const sprite=t.data.particleSprites?.indexOf("particle/glow")??-1;
  const mode=t.data.video.particles;
  if(sprite<0||(mode!==0&&mode!==1))return;
  // Keep the new close-range burst bounded without discarding other effects.
  let room=120;
  for(const p of t.debris)if(p.copperGlow&&!--room)return;
  const effectSeed=kind==="wax_on"?1:kind==="wax_off"?2:3;
  let seed=(Math.imul(cell[0],0x9e3779b1)^Math.imul(cell[1],0x85ebca77)^Math.imul(cell[2],0xc2b2ae3d)^(t.time|0)^effectSeed)||1;
  const rand=random??(()=>{
    seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;
    return (seed>>>0)/4294967296;
  });
  const wax=kind!=="scrape";
  const waxColor=kind==="wax_on"?[.91,.55,.08]:[1,.9,1];
  const center=cell.map(v=>v+.5);
  for(const [a,dir] of [[1,-1],[1,1],[2,-1],[2,1],[0,-1],[0,1]]){
    const count=3+Math.floor(rand()*3);
    for(let n=0;n<count&&room>0;n++){
      if(mode===1&&rand()<1/3)continue;
      const vel=center.map((_,i)=>(rand()-.5)*(i===a?0:(wax&&i!==1 ? .005 : .01)));
      const pos=center.map((v,i)=>v+(i===a?dir*.55:rand()-.5));
      const size=.075+.075*rand();
      const colors=wax?waxColor:rand()<.5?[.29,.58,.51]:[.43,.77,.62];
      const color=colors.map(c=>Math.floor(c*255)/255);
      t.debris.push({copperGlow:true,pos,old:pos.slice(),vel,layer:-30-sprite,color,age:0,
        life:10+Math.floor(rand()*30),size});
      room--;
    }
  }
}
export function treatCopper(t,hit,item){
  const c=t.data.copper?.[hit.id];
  if(!c)return false;
  const wax=item==="minecraft:honeycomb";
  const to=wax?(!c.waxed&&c.pair):c.waxed?c.pair:c.previous;
  if(!to||!change(t,hit.cell,hit.id,to))return false;
  t.localSound(wax?"item.honeycomb.wax_on":c.waxed?"item.axe.wax_off":"item.axe.scrape",hit.cell,1,1);
  if(!hit.id.endsWith("_chest"))emitCopperUseParticles(t,hit.cell,wax?"wax_on":c.waxed?"wax_off":"scrape");
  return true;
}
export function weatherCopper(t,cell,random=Math.random){
  const id=t.block(...cell),c=t.data.copper?.[id];
  if(!c?.next||random()>=.05688889)return false;
  const [x,y,z]=cell;
  let same=0,older=0;
  for(let dx=-4;dx<=4;dx++)for(let dy=-4;dy<=4;dy++){
    const r=4-Math.abs(dx)-Math.abs(dy);
    for(let dz=-r;dz<=r;dz++){
      if(!dx&&!dy&&!dz)continue;
      const n=t.data.copper[t.block(x+dx,y+dy,z+dz)];
      if(!n||n.waxed)continue;
      if(n.age<c.age)return false;
      if(n.age===c.age)same++;else older++;
    }
  }
  const ratio=(older+1)/(older+same+1);
  return random()<ratio*ratio*(c.age?1:.75)&&change(t,cell,id,c.next);
}
export function tickCopper(t){
  for(const [key,entries] of t.copperSections??[]){
    const [x,,z]=key.split(",");
    if(!t.chunks.has(x+","+z))continue;
    for(let i=0;i<3;i++){
      const cell=entries.get(Math.floor(Math.random()*4096));
      if(cell)weatherCopper(t,cell);
    }
  }
}
