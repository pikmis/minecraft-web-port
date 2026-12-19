import {gateFacing,gateAllowsUse} from "./fence-gates.js";
const dirs={north:[0,-1],east:[1,0],south:[0,1],west:[-1,0]};
export const isBed=id=>id?.endsWith("_bed");
export function bedAt(t,cell,id){
  const s=t.blockStateEdits?.get(cell.join())??t.noise?.nativeState?.(...cell);
  if(s?.id!==id)return null;
  const props=Object.fromEntries(s.properties.split(",").map(k=>k.split("=")));
  if(!dirs[props.facing]||!["foot","head"].includes(props.part))return null;
  const [dx,dz]=dirs[props.facing],sign=props.part==="foot"?1:-1;
  return {...props,id,other:[cell[0]+sign*dx,cell[1],cell[2]+sign*dz]};
}
export function placeBed(t,id,cell){
  const facing=gateFacing(t.yaw),[dx,dz]=dirs[facing];
  const head=[cell[0]+dx,cell[1],cell[2]+dz];
  if(t.block(...head)!=="minecraft:air")return null;
  if(t.noise&&!t.noise.hasBlockColumn(head[0],head[2]))return null;
  if(t.x+.3>head[0]&&t.x-.3<head[0]+1&&t.z+.3>head[2]&&t.z-.3<head[2]+1&&
     t.y<head[1]+(id==="minecraft:straw_bed"?5:9)/16&&t.y+t.bodyHeight>head[1])return null;
  const part=which=>({id,properties:"facing="+facing+",occupied=false,part="+which});
  return {head,lower:part("foot"),upper:part("head")};
}
export function bedBoxes(t,id,cell){
  const pose=bedAt(t,cell,id);
  const direction=pose?.facing??"north";
  const [a,c]=dirs[direction],s=pose?.part==="foot"?-1:1;
  const orient=box=>{
    const [x,y,z,X,Y,Z]=box;
    const px=u=>a?s*a*(8-u)+8:u,pz=u=>c?s*c*(8-u)+8:u;
    const xx=[px(a?z:x),px(a?Z:X)],zz=[pz(c?z:x),pz(c?Z:X)];
    return [Math.min(...xx),y,Math.min(...zz),Math.max(...xx),Y,Math.max(...zz)].map(v=>v/16);
  };
  if(id==="minecraft:straw_bed")return [[0,0,0,1,.25,1],...(s>0?[orient([0,0,0,16,5,8])]:[])];
  return [[0,3/16,0,1,9/16,1],orient([0,0,0,3,3,3]),orient([13,0,0,16,3,3])];
}
function notice(t,key){t.bedMessage=key;t.barUntil=t.time+60;return true;}
export function bedExit(t,head){
  if(!head)return null;
  const id=t.block(...head),d=isBed(id)&&bedAt(t,head,id);
  if(!d||d.part!=="head"||t.block(...d.other)!==id)return null;
  const [a,c]=dirs[d.facing];
  for(const [side,forward] of [[1,0],[1,-1],[1,-2],[0,-2],[-1,-2],[-1,-1],[-1,0],[-1,1],[0,1],[1,1]]){
    const x=head[0]-side*c+forward*a,y=head[1],z=head[2]+side*a+forward*c;
    if(t.supportCube(t.block(x,y-1,z))&&t.block(x,y,z)==="minecraft:air"&&t.block(x,y+1,z)==="minecraft:air")
      return [x+.5,y,z+.5];
  }
  if(t.block(head[0],head[1]+1,head[2])==="minecraft:air"&&t.block(head[0],head[1]+2,head[2])==="minecraft:air")
    return [head[0]+.5,head[1]+9/16,head[2]+.5];
  return null;
}
export function useBed(t,hit,solid){
  if(!isBed(hit?.id)||!gateAllowsUse(t.keys.has("ShiftLeft")||t.keys.has("ShiftRight"),t.hotbar[t.slot],t.equipment[4]?.id))return false;
  const d=bedAt(t,hit.cell,hit.id);
  if(!d||t.block(...d.other)!==d.id)return false;
  const head=d.part==="head"?hit.cell:d.other;
  const [x,y,z]=head;
  const rule=(t.nether?t.data.nether:t.data.dimension).attributes["minecraft:gameplay/"+(d.id==="minecraft:straw_bed"?"straw_":"")+"bed_rule"];
  if(rule.destroy_on_use){
    t.setBlock(...head,"minecraft:air",true);
    if(d.id!=="minecraft:straw_bed")t.animals.explode({x:x+.5,y:y+.5,z:z+.5},t,solid,5);
    return true;
  }
  const both=[hit.cell,d.other];
  if(!both.some(([a,b,c])=>Math.abs(a+.5-t.x)<=3&&Math.abs(b-t.y)<=2&&Math.abs(c+.5-t.z)<=3))
    return notice(t,"block.minecraft.bed.too_far_away");
  if(both.some(([a,b,c])=>solid(t.block(a,b+1,c))))return notice(t,"block.minecraft.bed.obstructed");
  if(rule.can_set_spawn==="always")t.bedSpawn=head.slice();
  if(rule.can_sleep==="never"||rule.can_sleep==="when_dark"&&!(t.skyDarken>=4)&&!(t.weather.raining&&t.weather.thundering))return notice(t,rule.error_message.translate);
  if(!t.creative&&t.animals.active.some(m=>t.animals.preventsSleep(m)&&Math.abs(m.x-x-.5)<8+m.w/2&&
    Math.abs(m.z-z-.5)<8+m.w/2&&m.y<y+5&&m.y+m.h>y-5))return notice(t,"block.minecraft.bed.not_safe");
  t.sleeping={head:head.slice(),id:d.id,remaining:100,oneUse:!!rule.destroy_on_leave};
  t.barUntil=0;t.stopUse();t.dx=t.dy=t.dz=0;
  return true;
}
export function tickBed(t){
  const sleep=t.sleeping;
  if(!sleep)return false;
  if(t.block(...sleep.head)!==sleep.id||t.keys.has("ShiftLeft")||t.keys.has("ShiftRight")){
    const exit=bedExit(t,sleep.head);
    if(sleep.oneUse&&t.block(...sleep.head)===sleep.id)t.setBlock(...sleep.head,"minecraft:air",true);
    if(exit){[t.x,t.y,t.z]=exit;t.old=exit;}
    t.sleeping=null;return false;
  }
  if(--sleep.remaining>0)return true;
  const period=t.data.day.period_ticks;
  t.dayShift+=period-((t.time+t.dayShift)%period);
  if(t.weather.raining){t.weather.raining=false;t.weather.remaining=12000+Math.floor(Math.random()*168001);}
  if(t.weather.thundering){t.weather.thundering=false;t.weather.thunderRemaining=12000+Math.floor(Math.random()*168001);}
  const exit=bedExit(t,sleep.head);
  if(sleep.oneUse)t.setBlock(...sleep.head,"minecraft:air",true);
  if(exit){[t.x,t.y,t.z]=exit;t.old=exit;}
  t.sleeping=null;
  return false;
}
