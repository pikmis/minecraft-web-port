export function isShelf(id){return typeof id==="string"&&id.endsWith("_shelf");}
export function isBanner(id){return typeof id==="string"&&(id.endsWith("_banner")||id.endsWith("_wall_banner"));}
export function isWallBanner(id){return typeof id==="string"&&id.endsWith("_wall_banner");}
export function isSign(id){return typeof id==="string"&&(id.endsWith("_sign")||id.endsWith("_wall_sign"))&&!id.endsWith("_hanging_sign")&&!id.endsWith("_wall_hanging_sign");}
export function isWallSign(id){return typeof id==="string"&&id.endsWith("_wall_sign")&&!id.endsWith("_wall_hanging_sign");}
export function isHangingSign(id){return typeof id==="string"&&(id.endsWith("_hanging_sign")||id.endsWith("_wall_hanging_sign"));}
export function isWallHangingSign(id){return typeof id==="string"&&id.endsWith("_wall_hanging_sign");}
const SKULLS=new Set([
  "minecraft:skeleton_skull","minecraft:wither_skeleton_skull","minecraft:zombie_head",
  "minecraft:player_head","minecraft:creeper_head","minecraft:piglin_head","minecraft:dragon_head",
  "minecraft:skeleton_wall_skull","minecraft:wither_skeleton_wall_skull","minecraft:zombie_wall_head",
  "minecraft:player_wall_head","minecraft:creeper_wall_head","minecraft:piglin_wall_head","minecraft:dragon_wall_head"
]);
export function isSkull(id){return SKULLS.has(id);}
export function isWallSkull(id){return SKULLS.has(id)&&(id.includes("_wall_skull")||id.includes("_wall_head"));}
export function isDecor(id){return isShelf(id)||isBanner(id)||isSign(id)||isHangingSign(id)||isSkull(id);}

const FACING_OFFSETS={north:[0,0,-1],south:[0,0,1],west:[-1,0,0],east:[1,0,0]};
const OPPOSITE={north:"south",south:"north",west:"east",east:"west"};

export function decorProp(props,key){
  return String(props??"").split(",").find(p=>p.startsWith(key+"="))?.slice(key.length+1)??"";
}

export function placeDecor(world,id,[x,y,z],hit,yaw){
  const [dx,dy,dz]=hit.before.map((v,i)=>v-hit.cell[i]);
  const rot16=Math.floor(((yaw+180)*16/360)+.5)&15;
  const hFacing=["south","west","north","east"][Math.floor(yaw/90+.5)&3];
  if(isShelf(id))return {id,properties:"facing="+OPPOSITE[hFacing]};
  if(isBanner(id)){
    if(dy===1)return {id,properties:"rotation="+rot16};
    if(dy===0){
      const wallId=id.replace(/_banner$/,"_wall_banner");
      const facing=dx>0?"east":dx<0?"west":dz>0?"south":"north";
      return {id:wallId,properties:"facing="+facing};
    }
    return null;
  }
  if(isSign(id)){
    if(dy===1)return {id,properties:"rotation="+rot16+",waterlogged=false"};
    if(dy===0){
      const wallId=id.replace(/_sign$/,"_wall_sign");
      const facing=dx>0?"east":dx<0?"west":dz>0?"south":"north";
      return {id:wallId,properties:"facing="+facing+",waterlogged=false"};
    }
    return null;
  }
  if(isHangingSign(id)){
    if(dy===-1)return {id,properties:"attached=false,rotation="+rot16+",waterlogged=false"};
    if(dy===0){
      const wallId=id.replace(/_hanging_sign$/,"_wall_hanging_sign");
      const facing=dx>0?"east":dx<0?"west":dz>0?"south":"north";
      return {id:wallId,properties:"facing="+facing+",waterlogged=false"};
    }
    return null;
  }
  if(isSkull(id)){
    if(dy===1)return {id,properties:"powered=false,rotation="+rot16};
    if(dy===0){
      const wallId=id.replace(/_(skull|head)$/,"_wall_$1");
      const facing=dx>0?"east":dx<0?"west":dz>0?"south":"north";
      return {id:wallId,properties:"facing="+facing+",powered=false"};
    }
    return null;
  }
  return null;
}

export function decorBoxes(id,props){
  const f=decorProp(props,"facing")||"north";
  if(isShelf(id)){
    if(f==="north")return [[0,0,11/16,1,1,1]];
    if(f==="south")return [[0,0,0,1,1,5/16]];
    if(f==="west")return [[11/16,0,0,1,1,1]];
    return [[0,0,0,5/16,1,1]];
  }
  if(isWallBanner(id)){
    if(f==="north")return [[0,0,14/16,1,12.5/16,1]];
    if(f==="south")return [[0,0,0,1,12.5/16,2/16]];
    if(f==="west")return [[14/16,0,0,1,12.5/16,1]];
    return [[0,0,0,2/16,12.5/16,1]];
  }
  if(isBanner(id))return [[4/16,0,4/16,12/16,1,12/16]];
  if(isWallSign(id)){
    if(f==="north")return [[0,4.5/16,14/16,1,12.5/16,1]];
    if(f==="south")return [[0,4.5/16,0,1,12.5/16,2/16]];
    if(f==="west")return [[14/16,4.5/16,0,1,12.5/16,1]];
    return [[0,4.5/16,0,2/16,12.5/16,1]];
  }
  if(isSign(id))return [[4/16,0,4/16,12/16,1,12/16]];
  if(isWallHangingSign(id)){
    if(f==="north"||f==="south")return [[0,14/16,6/16,1,1,10/16],[1/16,0,7/16,15/16,10/16,9/16]];
    return [[6/16,14/16,0,10/16,1,1],[7/16,0,1/16,9/16,10/16,15/16]];
  }
  if(isHangingSign(id))return [[1/16,0,1/16,15/16,10/16,15/16]];
  if(isWallSkull(id)){
    if(f==="north")return [[4/16,4/16,8/16,12/16,12/16,1]];
    if(f==="south")return [[4/16,4/16,0,12/16,12/16,8/16]];
    if(f==="west")return [[8/16,4/16,4/16,1,12/16,12/16]];
    return [[0,4/16,4/16,8/16,12/16,12/16]];
  }
  if(isSkull(id))return [[4/16,0,4/16,12/16,8/16,12/16]];
  return [[0,0,0,1,1,1]];
}

export function decorSupports(world,x,y,z,id,props){
  const f=decorProp(props,"facing")||"north";
  if(isWallBanner(id)||isWallSign(id)){
    const [dx,dy,dz]=FACING_OFFSETS[OPPOSITE[f]]??[0,0,1];
    return world.block(x+dx,y+dy,z+dz)!=="minecraft:air";
  }
  if(isBanner(id)||isSign(id))return world.block(x,y-1,z)!=="minecraft:air";
  if(isHangingSign(id)&&!isWallHangingSign(id))return world.block(x,y+1,z)!=="minecraft:air";
  return true;
}

const BANNER_COLORS={
  white:[0.98,0.98,0.98],orange:[0.98,0.5,0.11],magenta:[0.78,0.31,0.75],light_blue:[0.23,0.7,0.85],
  yellow:[1,0.85,0.24],lime:[0.5,0.8,0.12],pink:[0.95,0.55,0.67],gray:[0.28,0.31,0.33],
  light_gray:[0.62,0.62,0.59],cyan:[0.09,0.61,0.61],purple:[0.54,0.2,0.72],blue:[0.23,0.27,0.67],
  brown:[0.51,0.33,0.2],green:[0.37,0.49,0.09],red:[0.69,0.18,0.15],black:[0.11,0.11,0.13]
};

const SKULL_COLORS={
  skeleton:[0.78,0.78,0.76],wither_skeleton:[0.22,0.22,0.24],zombie:[0.36,0.53,0.28],
  player:[0.76,0.57,0.45],creeper:[0.25,0.67,0.25],piglin:[0.82,0.58,0.48],dragon:[0.16,0.16,0.18]
};

function boxQuads(x0,y0,z0,x1,y1,z1,tex,tint){
  const faces=[
    {cull:"down",v:[[x0,y0,z1],[x1,y0,z1],[x1,y0,z0],[x0,y0,z0]]},
    {cull:"up",v:[[x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1]]},
    {cull:"north",v:[[x1,y0,z0],[x1,y1,z0],[x0,y1,z0],[x0,y0,z0]]},
    {cull:"south",v:[[x0,y0,z1],[x0,y1,z1],[x1,y1,z1],[x1,y0,z1]]},
    {cull:"west",v:[[x0,y0,z0],[x0,y1,z0],[x0,y1,z1],[x0,y0,z1]]},
    {cull:"east",v:[[x1,y0,z1],[x1,y1,z1],[x1,y1,z0],[x1,y0,z0]]}
  ];
  return faces.map(f=>({
    cull:f.cull,
    texture:tex,
    tint,
    vertices:f.v.map(([vx,vy,vz],i)=>[vx,vy,vz,i===0||i===3?0:1,i<2?0:1])
  }));
}

export function decorQuads(data,id,props){
  const f=decorProp(props,"facing")||"north";
  const wood=id.replace(/^minecraft:/,"").replace(/_(wall_)?(hanging_)?(sign|shelf)$/,"");
  const plankTex=data.textures["minecraft:block/"+wood+"_planks"]?"minecraft:block/"+wood+"_planks":"minecraft:block/oak_planks";
  if(isShelf(id)){
    const [x0,y0,z0,x1,y1,z1]=decorBoxes(id,props)[0];
    return boxQuads(x0,y0,z0,x1,y1,z1,plankTex,null);
  }
  if(isWallBanner(id)){
    const col=id.replace(/^minecraft:/,"").replace(/_wall_banner$/,"");
    const tint=BANNER_COLORS[col]??[1,1,1];
    const [x0,y0,z0,x1,y1,z1]=decorBoxes(id,props)[0];
    return boxQuads(x0,y0,z0,x1,y1,z1,"minecraft:block/white_wool",tint);
  }
  if(isBanner(id)){
    const col=id.replace(/^minecraft:/,"").replace(/_banner$/,"");
    const tint=BANNER_COLORS[col]??[1,1,1];
    return [
      ...boxQuads(7/16,0,7/16,9/16,1.8,9/16,"minecraft:block/oak_planks",null),
      ...boxQuads(1/16,0.3,6/16,15/16,1.75,7/16,"minecraft:block/white_wool",tint)
    ];
  }
  if(isWallSign(id)){
    const [x0,y0,z0,x1,y1,z1]=decorBoxes(id,props)[0];
    return boxQuads(x0,y0,z0,x1,y1,z1,plankTex,null);
  }
  if(isSign(id)){
    return [
      ...boxQuads(7/16,0,7/16,9/16,9/16,9/16,plankTex,null),
      ...boxQuads(1/16,9/16,7/16,15/16,1,9/16,plankTex,null)
    ];
  }
  if(isWallHangingSign(id)){
    const boxes=decorBoxes(id,props);
    return [
      ...boxQuads(...boxes[0],plankTex,null),
      ...boxQuads(...boxes[1],plankTex,null)
    ];
  }
  if(isHangingSign(id)){
    return [
      ...boxQuads(3/16,10/16,7/16,4/16,1,9/16,"minecraft:block/iron_block",null),
      ...boxQuads(12/16,10/16,7/16,13/16,1,9/16,"minecraft:block/iron_block",null),
      ...boxQuads(1/16,0,7/16,15/16,10/16,9/16,plankTex,null)
    ];
  }
  if(isSkull(id)){
    const kind=id.replace(/^minecraft:/,"").replace(/_wall_(skull|head)$/,"").replace(/_(skull|head)$/,"");
    const tint=SKULL_COLORS[kind]??[0.8,0.8,0.8];
    const [x0,y0,z0,x1,y1,z1]=decorBoxes(id,props)[0];
    return boxQuads(x0,y0,z0,x1,y1,z1,"minecraft:block/white_concrete",tint);
  }
  return [];
}

export function useDecor(t,hit){
  const id=hit?.id;
  if(!id)return false;
  const key=hit.cell.join(",");
  if(isShelf(id)){
    t.shelfItems??=new Map();
    const items=t.shelfItems.get(key)??[null,null,null];
    const held=t.hotbar[t.slot];
    if(held){
      const empty=items.indexOf(null);
      if(empty>=0){
        items[empty]={id:held,n:1,damage:t.damage[t.slot]||0,components:t.components[t.slot]||null};
        t.shelfItems.set(key,items);
        if(!t.creative&&--t.counts[t.slot]<=0){t.hotbar[t.slot]=null;t.components[t.slot]=null;t.counts[t.slot]=0;}
        t.swingStart=t.time;
        return true;
      }
      return false;
    }
    const lastIdx=items.findLastIndex(Boolean);
    if(lastIdx>=0){
      const taken=items[lastIdx];
      items[lastIdx]=null;
      t.shelfItems.set(key,items);
      t.hotbar[t.slot]=taken.id;t.counts[t.slot]=taken.n;t.damage[t.slot]=taken.damage||0;t.components[t.slot]=taken.components||null;
      t.swingStart=t.time;
      return true;
    }
    return false;
  }
  if(isSign(id)||isHangingSign(id)){
    if(t.signStyles?.get(key)?.waxed)return true;
    t.openSignRequest=hit.cell;
    t.swingStart=t.time;
    return true;
  }
  return false;
}

const signDyes="white orange magenta light_blue yellow lime pink gray light_gray cyan purple blue brown green red black".split(" ");
const signColors=[-1,-38881,-65281,-6635315,-256,-4194560,-38476,-8355712,-2894893,-16711681,-6283024,-16776961,-7650029,-16711936,-65536,-16777216];
export function useInscription(t,hit,id,left){
  if(!hit)return false;
  const key=hit.cell.join(),pot=hit.id==="minecraft:decorated_pot";
  if(pot&&!t.crouched){
    const c=left?t.equipment[4].components:t.components[t.slot];
    const d=left?t.equipment[4].damage:t.damage[t.slot];
    const v=t.pots.get(key)??{sides:[]},s=v.item;
    if(s&&(s.id!==id||s.n>=(t.data.stats[id]?.[0]??64)||JSON.stringify(s.components??null)!==JSON.stringify(c??null))){
      t.localSound("block.decorated_pot.insert_fail",hit.cell,1,1);return true;
    }
    if(s)s.n++;else v.item={id,n:1,damage:d,components:structuredClone(c)};
    t.pots.set(key,v);
    t.localSound("block.decorated_pot.insert",hit.cell,1,.7+.5*v.item.n/(t.data.stats[id]?.[0]??64));
  }else if(isSign(hit.id)||isHangingSign(hit.id)){
    const state=t.signStyles.get(key)??{color:15,glow:false};
    if(state.waxed)return true;
    const dye=id.endsWith("_dye")?signDyes.indexOf(id.slice(10,-4)):-1;
    if(id==="minecraft:honeycomb")state.waxed=true;
    else if(!t.signTexts.get(key)?.some(Boolean))return false;
    else if(id==="minecraft:glow_ink_sac"&&!state.glow)state.glow=true;
    else if(id==="minecraft:ink_sac"&&state.glow)state.glow=false;
    else if(dye>=0&&state.color!==dye)state.color=dye;
    else return false;
    t.signStyles.set(key,state);t.patchBlock(...hit.cell);
    t.localSound(dye>=0?"item.dye.use":state.waxed?"item.honeycomb.wax_on":"item."+id.slice(10)+".use",hit.cell,1,1);
  }else return false;
  if(!t.creative){
    if(left){if(--t.equipment[4].n===0)t.equipment[4]=null;}
    else if(--t.counts[t.slot]===0){t.hotbar[t.slot]=null;t.components[t.slot]=null;t.damage[t.slot]=0;}
  }
  t.swingStart=t.time;return true;
}
export function inscribedSign(t,id,props,key){
  const hanging=isHangingSign(id),wall=isWallSign(id);
  const facing=decorProp(props,"facing");
  const rot=facing?["south","west","north","east"].indexOf(facing)*Math.PI/2:Number(decorProp(props,"rotation"))*Math.PI/8;
  const cos=Math.cos(rot),sin=Math.sin(rot);
  const transform=([x,y,z,u,v])=>[.5+(x-.5)*cos-(z-.5)*sin,y,.5+(x-.5)*sin+(z-.5)*cos,u,v];
  const wood=id.slice(10).replace(/_(wall_)?(hanging_)?sign$/,"");
  const index=t.data.textures.indexOf("block/"+wood+"_planks");
  const layer=index<0?t.data.textures.indexOf("block/oak_planks"):index;
  const depth=wall ? .0625 : .5,mid=hanging ? .3125 : wall ? .53125 : .78125;
  const shapes=boxQuads(1/16,mid-(hanging?5:3.5)/16,depth-1/16,15/16,mid+(hanging?5:3.5)/16,depth+1/16);
  if(!hanging&&!wall)shapes.push(...boxQuads(7/16,0,7/16,9/16,9/16,9/16));
  if(hanging)for(const x of [3,12])shapes.push(...boxQuads(x/16,10/16,7/16,(x+1)/16,1,9/16));
  const quads=shapes.map(f=>({dir:f.cull,layer,verts:f.vertices.map(transform)}));
  const lines=t.signTexts?.get(key);
  if(!lines||!t.data.signPixels)return quads;
  const style=t.signStyles.get(key)??{color:15},glow=style.glow;
  const rgb=signColors[style.color],scale=hanging?1/78:1/108;
  const ink=t.data.textures.indexOf("block/white_concrete");
  if(ink<0)return quads;
  const dots=new Set();
  for(let i=0;i<4;i++)for(const [x,y] of t.data.signPixels(lines[i]??""))dots.add((y+i*10)*512+x+256);
  const paint=(pixels,color,light,offset)=>{
    const tint=[16,8,0].map(shift=>(color>>shift&255)/255*light);
    for(const n of pixels){
      if(pixels.has(n-1))continue;
      let end=n+1;while(pixels.has(end))end++;
      const x=.5+((n%512)-256)*scale,y=mid+(21-Math.floor(n/512))*scale,z=depth+1/16+offset;
      const right=x+(end-n)*scale;
      const verts=[[x,y,z,.5,.5],[right,y,z,.5,.5],[right,y-scale,z,.5,.5],[x,y-scale,z,.5,.5]].map(transform);
      quads.push({layer:ink,verts:verts.slice().reverse(),color:tint,glow});
    }
  };
  if(glow){
    const border=new Set();
    for(const n of dots)for(let y=-1;y<=1;y++)for(let x=-1;x<=1;x++)border.add(n+x+y*512);
    paint(border,style.color===15?-988212:rgb,style.color===15?1:.4,.001);
  }
  paint(dots,rgb,glow?1:.4,.002);
  return quads;
}
export function pottery(t,key){
  const v=t.pots?.get(key),turn=v?.turn??0;
  const layer=name=>10000+t.data.skins.indexOf("decorated_pot/"+name);
  const result=[];
  const sides=[3,1,0,2];
  for(let i=0;i<4;i++){
    const side=v?.sides?.[sides[(i-turn+4)%4]];
    const texture=side?.endsWith("_pottery_sherd")?side.slice(10,-6)+"_pattern":"decorated_pot_side";
    const angle=i*Math.PI/2,cos=Math.cos(angle),sin=Math.sin(angle);
    const verts=[[1,0],[15,0],[15,16],[1,16]].map(([u,h])=>[
      .5+((u-8)*cos-7*sin)/16,h/16,.5+((u-8)*sin+7*cos)/16,u/256,(16-h)/256]);
    result.push({verts,layer:layer(texture),dir:["south","west","north","east"][i]});
  }
  for(const box of [[1,0,1,15,16,15],[5,16,5,11,17,11],[4,17,4,12,20,12]]){
    for(const f of boxQuads(...box.map(v=>v/16))){
      if(box[1]===0&&!["up","down"].includes(f.cull))continue;
      const verts=f.vertices.map(([x,y,z,u,v])=>[x,y,z,(1+u*14)/256,(box[1]===0?13+v*14:3+v*3)/256]);
      result.push({verts,layer:layer("decorated_pot_base"),dir:f.cull});
    }
  }
  return result;
}
