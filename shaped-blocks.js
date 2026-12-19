import {gateAt,gateFacing} from "./fence-gates.js";
import {isCoralPlant,checkCoralSupport} from "./corals.js";

const directions=["north","east","south","west"];
const steps=[[0,-1],[1,0],[0,1],[-1,0]];
export const shapeKind=(t,id)=>t.data.dimensionStates?.[id]?.shapeKind;
export const isLantern=id=>id==="minecraft:lantern"||id==="minecraft:soul_lantern"||id?.endsWith("copper_lantern");
export const isIndented=id=>id==="minecraft:dirt_path"||id==="minecraft:farmland";
export const isCarvedPumpkin=id=>id==="minecraft:carved_pumpkin"||id==="minecraft:jack_o_lantern";
export const isAnvil=id=>id==="minecraft:anvil"||id==="minecraft:chipped_anvil"||id==="minecraft:damaged_anvil";
export const isLightningRod=id=>!!id?.endsWith("lightning_rod");
export const isCrystal=id=>id==="minecraft:amethyst_cluster"||id==="minecraft:small_amethyst_bud"||id==="minecraft:medium_amethyst_bud"||id==="minecraft:large_amethyst_bud";
export const isCampfire=id=>id==="minecraft:campfire"||id==="minecraft:soul_campfire";
export const thinBlock=id=>id?.endsWith("_bed")||id==="minecraft:ladder"||id==="minecraft:flower_pot"||id?.startsWith("minecraft:potted_")||isLantern(id)||isLightningRod(id)||isAnvil(id)||isCrystal(id)||isCoralPlant(id)||isCampfire(id)||id?.endsWith("_chain")||id==="minecraft:candle"||id?.endsWith("_candle")||id?.endsWith("_carpet")||id?.endsWith("_door")||id?.endsWith("_wall")||id?.endsWith("_fence")||id?.endsWith("_bars")||id?.endsWith("_glass_pane")||id==="minecraft:glass_pane";
export const tallBarrier=id=>id.endsWith("_wall")||id.endsWith("_fence");
export function fullFace(t,x,y,z,id,top=false){
  if(isIndented(id))return false;
  if(id.endsWith("_slab")){
    const half=t.halves.get([x,y,z].join());
    return half==="double"||top&&half==="top";
  }
  if(top&&id.endsWith("_stairs"))return t.stairs.get([x,y,z].join())?.[1]==="top";
  return t.supportCube(id)&&!thinBlock(id)&&!id.endsWith("_fence_gate")&&!id.endsWith("_stairs")&&
    !id.endsWith("_trapdoor")&&!id.endsWith("_leaves")&&id!=="minecraft:chest";
}
export function parseDoor(state){
  if(!state?.properties)return null;
  const p=Object.fromEntries(state.properties.split(",").map(k=>k.split("=")));
  if(!directions.includes(p.facing)||!["lower","upper"].includes(p.half)||
    !["left","right"].includes(p.hinge)||!["true","false"].includes(p.open))return null;
  return {id:state.id,facing:p.facing,half:p.half,hinge:p.hinge,open:p.open==="true",powered:p.powered==="true"};
}
export function doorAt(t,x,y,z,id){
  const state=t.blockStateEdits?.get([x,y,z].join())??t.noise?.nativeState?.(x,y,z);
  return state?.id===id?parseDoor(state):null;
}
export function serializeDoor(d){
  return {id:d.id,properties:"facing="+d.facing+",half="+d.half+",hinge="+d.hinge+",open="+d.open+",powered="+d.powered};
}
export function placedDoor(t,id,x,y,z,hit){
  const facing=gateFacing(t.yaw),i=directions.indexOf(facing);
  const [dx,dz]=steps[i];
  const side=s=>{
    const a=x-s*dz,c=z+s*dx,b=t.block(a,y,c);
    return {door:b.endsWith("_door")&&doorAt(t,a,y,c,b)?.half==="lower",
      weight:Number(fullFace(t,a,y,c,b))+Number(fullFace(t,a,y+1,c,t.block(a,y+1,c)))};
  };
  const l=side(-1),r=side(1),balance=r.weight-l.weight;
  const cx=hit.point?hit.point[0]-x:.5,cz=hit.point?hit.point[2]-z:.5;
  const right=l.door&&!r.door||balance>0||balance===0&&l.door===r.door&&dx*(cz-.5)-dz*(cx-.5)>0;
  return {id,facing,half:"lower",open:false,powered:false,hinge:right?"right":"left"};
}
export function doorBox(d){
  const index=(directions.indexOf(d.facing)+(d.open?(d.hinge==="right"?3:1):0))%4;
  return [[ [0,0,13/16,1,1,1],[0,0,0,3/16,1,1],[0,0,0,1,1,3/16],[13/16,0,0,1,1,1] ][index]];
}
function connects(t,kind,id,x,y,z,i){
  const other=t.block(x,y,z),k=shapeKind(t,other);
  if(k==="bed"||k==="ladder"||k==="pot"||k==="chain"||k==="lantern"||k==="door"||k==="carpet"||k==="candle")return false;
  if(other.endsWith("_fence_gate")){
    const gate=gateAt(t,x,y,z,other);
    return !!gate&&(kind==="wall"||kind==="fence")&&(directions.indexOf(gate.facing)&1)!==(i&1);
  }
  if(k){
    if(kind==="fence")return k==="fence"&&(id==="minecraft:nether_brick_fence")===(other==="minecraft:nether_brick_fence");
    return k==="wall"||k==="bars"||k==="pane";
  }
  return other!=="minecraft:barrier"&&other!=="minecraft:carved_pumpkin"&&
    !other.endsWith("_shulker_box")&&fullFace(t,x,y,z,other);
}
export function connectedShape(t,id,x,y,z,outline=false){
  const kind=shapeKind(t,id),wall=kind==="wall",fence=kind==="fence";
  if(kind==="pot")return {id,properties:"",boxes:[[5/16,0,5/16,11/16,6/16,11/16]]};
  if(kind==="carpet")return {id,properties:"",boxes:[[0,0,0,1,1/16,1]]};
  const sides=steps.map(([a,c],i)=>connects(t,kind,id,x+a,y,z+c,i));
  const above=wall?t.block(x,y+1,z):null;
  const tall=wall&&fullFace(t,x,y+1,z,above);
  const up=!wall||!sides.some(Boolean)||sides[0]!==sides[2]||sides[1]!==sides[3]||
    above.endsWith("_wall")||above.endsWith("_torch")||above==="minecraft:torch";
  const fields=[],boxes=[],h=outline||(!wall&&!fence)?1:1.5;
  const r=wall?4/16:fence?2/16:1/16;
  if(up)boxes.push([.5-r,0,.5-r,.5+r,h,.5+r]);
  if(wall)fields.push("up="+up);
  const a=.5-(wall?3/16:r),b=1-a;
  const H=outline&&wall&&!tall?14/16:h;
  const arms=[[a,0,0,b,H,b],[a,0,a,1,H,b],[a,0,a,b,H,1],[0,0,a,b,H,b]];
  for(let i=0;i<4;i++){
    fields.push(directions[i]+"="+(wall?sides[i]?tall?"tall":"low":"none":sides[i]));
    if(sides[i])boxes.push(arms[i]);
  }
  return {id,properties:fields.join(",")+",waterlogged=false",boxes};
}
const wickOffsets=[[],[[8,8,8]],[[6,7,8],[10,8,7]],[[8,5,10],[6,7,8],[9,8,7]],[[7,5,9],[10,7,9],[6,7,6],[9,8,6]]];
export function candleState(id,count=1,lit=false){
  return {id,properties:"candles="+count+",lit="+lit+",waterlogged=false"};
}
export function candleAt(t,id,x,y,z){
  const state=t.blockStateEdits?.get([x,y,z].join())??t.noise?.nativeState?.(x,y,z);
  const props=state?.id===id?state.properties:"";
  const count=Number(/candles=([1-4])/.exec(props)?.[1]??1);
  const lit=props.includes("lit=true");
  const [a,b,c,d]=[null,[7,7,9,9],[5,6,11,9],[5,6,10,11],[5,5,11,10]][count];
  return {...candleState(id,count,lit),count,lit,boxes:[[a/16,0,b/16,c/16,6/16,d/16]]};
}
export function candleParticles(t,cell,count,extinguish=false){
  for(const offset of wickOffsets[count]){
    const pos=cell.map((v,k)=>v+offset[k]/16);
    if(extinguish){t.fireParticle(pos,false,[0,.1,0]);continue;}
    const r=Math.random();
    if(r<.3)t.fireParticle(pos,false);
    if(r<.17)t.localSound("block.candle.ambient",pos.map(v=>v+.5),1+Math.random(),.3+Math.random()*.7);
    const out=[];
    t.fireParticle(pos,true,null,out);
    for(const p of out){p.size*=.5;t.debris.push(p);}
  }
}
export function hangingShape(t,id,x,y,z,pose){
  const state=pose??t.blockStateEdits.get([x,y,z].join())??t.noise?.nativeState?.(x,y,z);
  const props=state?.id===id?state.properties:"";
  if(shapeKind(t,id)==="chain"){
    const axis=/axis=([xyz])/.exec(props)?.[1]??"y";
    const i="xyz".indexOf(axis),box=[6.5/16,6.5/16,6.5/16,9.5/16,9.5/16,9.5/16];
    box[i]=0;box[i+3]=1;
    return {id,properties:"axis="+axis,boxes:[box]};
  }
  const hanging=props.includes("hanging=true"),h=Number(hanging);
  return {id,properties:"hanging="+hanging,boxes:[[5,h,5,11,7+h,11],[6,7+h,6,10,9+h,10]].map(box=>box.map(v=>v/16))};
}
export function supportsLantern(t,x,y,z,hanging){
  const id=t.block(x,y,z);
  if(shapeKind(t,id)==="chain")return hangingShape(t,id,x,y,z).properties==="axis=y";
  if(hanging&&id.endsWith("_slab"))return t.halves.get([x,y,z].join())!=="top";
  return fullFace(t,x,y,z,id,!hanging)||tallBarrier(id);
}

export function barrelState(t){
  const pitch=t.pitch*Math.PI/180,yaw=t.yaw*Math.PI/180;
  const x=Math.sin(yaw)*Math.cos(pitch),y=Math.sin(pitch),z=-Math.cos(yaw)*Math.cos(pitch);
  const facing=Math.abs(y)>Math.max(Math.abs(x),Math.abs(z))?(y>0?"up":"down"):
    Math.abs(x)>Math.abs(z)?(x>0?"east":"west"):(z>0?"south":"north");
  return {id:"minecraft:barrel",properties:"facing="+facing+",open=false"};
}
export function ladderState(t,cell,hit){
  const face=hit.before.map((v,k)=>v-hit.cell[k]);
  if(hit.id==="minecraft:ladder"&&!face[1])return null;
  const preferred=face[1]?null:face[0]?face[0]>0?"east":"west":face[2]>0?"south":"north";
  const look=directions.indexOf(gateFacing(t.yaw));
  for(const name of [preferred,...[2,1,3,0].map(k=>directions[(look+k)%4])]){
    if(!name)continue;
    const [dx,dz]=steps[directions.indexOf(name)],[x,y,z]=cell;
    if(fullFace(t,x-dx,y,z-dz,t.block(x-dx,y,z-dz)))return {id:"minecraft:ladder",properties:"facing="+name};
  }
  return null;
}
export function ladderFacing(t,x,y,z){
  const state=t.blockStateEdits?.get([x,y,z].join())??t.noise?.nativeState?.(x,y,z);
  return /facing=(north|south|west|east)/.exec(state?.properties)?.[1]??"north";
}
export function checkLadders(t,x,y,z){
  const full=fullFace(t,x,y,z,t.block(x,y,z));
  for(const [i,[dx,dz]] of steps.entries()){
    if(full||t.block(x+dx,y,z+dz)!=="minecraft:ladder"||ladderFacing(t,x+dx,y,z+dz)!==directions[i])continue;
    t.setBlock(x+dx,y,z+dz,"minecraft:air",true);
    t.looseItem([x+dx,y,z+dz],"minecraft:ladder");
  }
  for(const [name,[dx,dy,dz]] of [["down",[0,-1,0]],["up",[0,1,0]],["north",[0,0,-1]],["south",[0,0,1]],["west",[-1,0,0]],["east",[1,0,0]]]){
    const nx=x+dx,ny=y+dy,nz=z+dz,other=t.block(nx,ny,nz);
    if(!isCrystal(other))continue;
    const state=t.blockStateEdits?.get([nx,ny,nz].join())??t.noise?.nativeState?.(nx,ny,nz);
    if(!state?.properties?.includes("facing="+name)||fullFace(t,x,y,z,t.block(x,y,z),dy===1))continue;
    t.setBlock(nx,ny,nz,"minecraft:air",true);
  }
  checkCoralSupport(t,x,y,z);
}
export function rodBoxes(t,x,y,z,id,pose){
  const state=pose??t.blockStateEdits?.get([x,y,z].join())??t.noise?.nativeState?.(x,y,z);
  const f=/facing=([a-z]+)/.exec(state?.properties)?.[1]??"up";
  return f==="up"||f==="down"?[[6/16,0,6/16,10/16,1,10/16]]:f==="north"||f==="south"?[[6/16,6/16,0,10/16,10/16,1]]:[[0,6/16,6/16,1,10/16,10/16]];
}
export function anvilBoxes(t,x,y,z,id,pose){
  const state=pose??t.blockStateEdits?.get([x,y,z].join())??t.noise?.nativeState?.(x,y,z);
  const f=/facing=([a-z]+)/.exec(state?.properties)?.[1]??"north";
  const zAxis=f==="north"||f==="south";
  return zAxis
    ?[[2/16,0,2/16,14/16,4/16,14/16],[4/16,4/16,3/16,12/16,5/16,13/16],[6/16,5/16,4/16,10/16,10/16,12/16],[3/16,10/16,0,13/16,1,1]]
    :[[2/16,0,2/16,14/16,4/16,14/16],[3/16,4/16,4/16,13/16,5/16,12/16],[4/16,5/16,6/16,12/16,10/16,10/16],[0,10/16,3/16,1,1,13/16]];
}
export function crystalBoxes(t,x,y,z,id,pose){
  const state=pose??t.blockStateEdits?.get([x,y,z].join())??t.noise?.nativeState?.(x,y,z);
  const f=/facing=([a-z]+)/.exec(state?.properties)?.[1]??"up";
  const [h,w]=id==="minecraft:amethyst_cluster"?[7,10]:id==="minecraft:large_amethyst_bud"?[5,10]:id==="minecraft:medium_amethyst_bud"?[4,10]:[3,8];
  const a=(8-w/2)/16,b=(8+w/2)/16,lo=h/16,hi=(16-h)/16;
  return f==="up"?[[a,0,a,b,lo,b]]:f==="down"?[[a,hi,a,b,1,b]]:f==="south"?[[a,a,0,b,b,lo]]:f==="north"?[[a,a,hi,b,b,1]]:f==="east"?[[0,a,a,lo,b,b]]:[[hi,a,a,1,b,b]];
}
