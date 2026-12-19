// ArmorStandItem, ArmorStand, HangingEntityItem, ItemFrame and Painting (Java 26.4).
import {mapRecord,mapPixelsRGBA} from "./maps.js";
import {stackPayloadEquals} from "./item-results.js";
import {nameTag} from "./entity-name.js";

export class DecorationTextures{
  constructor(gl,uniform){
    this.gl=gl;
    this.texture=gl.createTexture();
    this.slots=Array.from({length:64},()=>({key:null,revision:-1,last:-1}));
    this.frame=0;
    this.rgba=new Uint8Array(128*128*4);
    gl.activeTexture(gl.TEXTURE11);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY,this.texture);
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY,1,gl.RGBA8,128,128,this.slots.length);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.uniform1i(uniform,11);
    gl.activeTexture(gl.TEXTURE0);
  }
  tile(key,rev,source){
    let i=this.slots.findIndex(slot=>slot.key===key);
    if(i<0){
      let last=this.frame;
      for(let j=0;j<this.slots.length;j++){
        if(this.slots[j].last<last){last=this.slots[j].last;i=j;}
      }
      if(i<0)return -1;
    }
    const s=this.slots[i];
    if(s.key!==key||s.revision!==rev){
      const [width,height,pixels]=source();
      const gl=this.gl;
      gl.activeTexture(gl.TEXTURE11);
      gl.bindTexture(gl.TEXTURE_2D_ARRAY,this.texture);
      const flip=gl.getParameter(gl.UNPACK_FLIP_Y_WEBGL);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
      gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,i,width,height,1,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,flip);
      gl.activeTexture(gl.TEXTURE0);
      s.key=key;s.revision=rev;
    }
    s.last=this.frame;
    return i;
  }
  mapLayer(map,palette){
    return this.tile(map,map.revision??0,()=>{
      mapPixelsRGBA(map,palette,this.rgba);
      return [128,128,this.rgba];
    });
  }
  trimLayer(images,name,palette){
    const image=images[name], substitute=palette&&images[palette], base=images["palettes/trim_base"];
    if(!image||palette&&(!base||!substitute)||image.width>128||image.height>128)return null;
    const context=(this.canvas??=document.createElement("canvas")).getContext("2d",{willReadFrequently:true});
    const pixels=sprite=>{
      context.canvas.width=sprite.width;context.canvas.height=sprite.height;
      context.drawImage(sprite,0,0);
      return context.getImageData(0,0,sprite.width,sprite.height).data;
    };
    const i=this.tile(name+":"+palette,0,()=>{
      const data=pixels(image);
      if(substitute){
        const src=pixels(base), dst=pixels(substitute);
        const rgb=(a,j)=>(a[j]<<16)+(a[j+1]<<8)+a[j+2];
        const indices=new Map();
        for(let j=0;j<src.length;j+=4)if(src[j+3])indices.set(rgb(src,j),j);
        for(let j=0;j<data.length;j+=4){
          if(!data[j+3])continue;
          const k=indices.get(rgb(data,j));
          if(k===undefined)continue;
          data.set(dst.subarray(k,k+3),j);
          data[j+3]=Math.floor(data[j+3]*dst[k+3]/255);
        }
      }
      return [image.width,image.height,new Uint8Array(data.buffer)];
    });
    return i>=0?[i,0,0,image.width,image.height]:null;
  }
}
const STAND="minecraft:armor_stand", PAINTING="minecraft:painting", FRAME="minecraft:item_frame", GLOW="minecraft:glow_item_frame";
const frame=e=>e.id===FRAME||e.id===GLOW;
const supportedItems=new Set([STAND,PAINTING,FRAME,GLOW]);
const rad=Math.PI/180, halfDepth=1/32, zero=[0,0,0];
const component=(s,key)=>s?.components?.[key]??s?.components?.["minecraft:"+key];
const copy=s=>s?{id:s.id,n:1,damage:s.damage??0,components:structuredClone(s.components??null)}:null;
const fromSave=s=>typeof s==="string"?{id:s,n:1,damage:0,components:null}:s??null;
const stack=(t,left)=>left?t.equipment[4]:t.hotbar[t.slot]?
  {id:t.hotbar[t.slot],n:t.counts[t.slot],damage:t.damage[t.slot],components:t.components[t.slot]}:null;
function inHand(t,left,s){
  if(left)t.equipment[4]=s;
  else{
    t.hotbar[t.slot]=s?.id??null;
    t.counts[t.slot]=s?.n??0;
    t.damage[t.slot]=s?.damage??0;
    t.components[t.slot]=s?.components??null;
  }
}
function consume(t,left,s){
  if(!t.creative)inHand(t,left,s.n>1?{...s,n:s.n-1}:null);
}
export function readPlacedEntities(saved){
  return (saved??[]).filter(e=>supportedItems.has(e?.id)).map(e=>({...e,
    item:fromSave(e.item),oldY:e.y,
    armor:Array.from({length:4},(_,i)=>fromSave(e.armor?.[i])),
  }));
}
const normal=e=>e.face??[Math.abs(Math.sin(e.yaw*rad))>.5?Math.sign(Math.sin(e.yaw*rad)):0,0,
  Math.abs(Math.sin(e.yaw*rad))>.5?0:(Math.cos(e.yaw*rad)>0?-1:1)];
const maps=e=>e.item?.id==="minecraft:filled_map"&&component(e.item,"map_id")!=null;
const size=e=>e.size??(e.id===PAINTING?[1,1]:[.75,.75]);
const position=e=>[e.x,e.y+(e.id===STAND||e.attach?0:.5),e.z];
function bounds(e,pop=false){
  const [x,y,z]=position(e);
  if(e.id===STAND)return [x-.25,y,z-.25,x+.25,y+1.975,z+.25];
  const [nx,ny,nz]=normal(e), [w,h]=!pop&&frame(e)&&maps(e)?[1,1]:size(e);
  const a=nx?halfDepth:w/2, b=ny?halfDepth:h/2, c=nz?halfDepth:w/2;
  return [x-a,y-b,z-c,x+a,y+b,z+c];
}
const overlaps=(a,b)=>a.slice(0,3).every((v,i)=>v<b[i+3]-1e-7&&a[i+3]>b[i]+1e-7);
function cells(box){
  const [x,y,z,X,Y,Z]=box, out=[];
  for(let i=Math.floor(x+1e-7);i<X-1e-7;i++)
    for(let j=Math.floor(y+1e-7);j<Y-1e-7;j++)
      for(let k=Math.floor(z+1e-7);k<Z-1e-7;k++)out.push([i,j,k]);
  return out;
}
function noBlocks(t,b,solid){
  if(b[1]<t.source.minY||b[4]>t.maxY)return false;
  return cells(b).every(p=>{
    const id=t.block(...p);
    return !solid(id)||!t.boxes(...p,id)?.some(s=>overlaps(b,s.map((v,i)=>v+p[i%3])));
  });
}
function supporting(t,p,horizontal){
  const id=t.block(...p);
  return t.data.hangingSupports.includes(id)||horizontal&&(id==="minecraft:repeater"||id==="minecraft:comparator");
}
function survives(t,e,solid){
  const b=bounds(e,true);
  return noBlocks(t,b,solid)&&cells(b).every(p=>supporting(t,p.map((v,i)=>v-e.face[i]),!e.face[1]));
}
const sound=(t,e,event)=>t.localSound("entity."+e.id.slice(10)+"."+event,position(e),
  event==="hit"?.3:event==="place"&&e.id===STAND?.75:1,event==="place"&&e.id===STAND?.8:1);
function attached(id,attach,face,[w,h],variant,customName){
  const [dx,dy,dz]=face, shift=w%2===0?.5:0;
  const [x,y,z]=attach;
  return {id,attach,face,size:[w,h],variant,customName,x:x+.5-dx*.46875+dz*shift,
    y:y+.5-dy*.46875+(h%2===0?.5:0),z:z+.5-dz*.46875-dx*shift,rotation:0,item:null};
}
export function placePlacedEntity(t,id,left,hit,solid,random=Math.random){
  if(!hit||!supportedItems.has(id))return false;
  const s=stack(t,left), customName=component(s,"custom_name");
  if(s?.id!==id)return false;
  const face=hit.before.map((v,i)=>v-hit.cell[i]);
  if(face.filter(x=>Math.abs(x)===1).length!==1)return false;
  let e;
  if(id===STAND){
    if(face[1]<0)return false;
    const [x,y,z]=hit.before;
    e={id,x:x+.5,y,z:z+.5,yaw:45*Math.floor((t.yaw-180+22.5)/45),armor:[null,null,null,null],customName};
    const b=bounds(e), entityBox=(m,w,h)=>[m.x-w/2,m.y,m.z-w/2,m.x+w/2,m.y+h,m.z+w/2];
    if(!noBlocks(t,b,solid)||overlaps(b,entityBox(t,.6,t.bodyHeight))||
      t.animals.active.some(m=>overlaps(b,entityBox(m,m.w,m.h)))||t.placedEntities.some(m=>overlaps(b,bounds(m))))return false;
  }else{
    // ItemFrameItem overrides HangingEntityItem.mayPlace for both vertical faces.
    if(id===PAINTING&&face[1])return false;
    const fits=m=>survives(t,m,solid)&&!t.placedEntities.some(other=>
      overlaps(bounds(m,true),bounds(other,true))&&
      (other.id===STAND||normal(other).every((v,i)=>v===face[i])||id===PAINTING&&other.id===id));
    const make=(key,dims)=>attached(id,hit.before.slice(),face,dims,key,customName);
    if(frame({id})){
      e=make(undefined,[.75,.75]);
      if(!fits(e))return false;
    }else{
      const want=component(s,"painting_variant"), variants=t.data.paintingDefs;
      let candidates=[], biggest=0;
      for(const key of t.data.placeablePaintings){
        const dims=variants[key]?.size;
        if(!dims)continue;
        const area=dims[0]*dims[1];
        if(area<biggest)continue;
        const m=make(key,dims);
        if(!fits(m))continue;
        if(area>biggest){biggest=area;candidates=[];}
        candidates.push(m);
      }
      if(!candidates.length)return false;
      if(want){
        if(!variants[want])return false;
        e=make(want,variants[want].size);
        if(!fits(e))return false;
      }else e=candidates[Math.floor(random()*candidates.length)];
    }
  }
  t.placedEntities.push(e);
  if(frame(e))t.notifyFrame?.(e.attach);
  consume(t,left,s);
  t.swingStart=t.time;
  sound(t,e,"place");
  return true;
}
export function pickPlaced(t,blockDistance=Infinity){
  const pitch=t.pitch*rad,yaw=t.yaw*rad;
  const dir=[-Math.sin(yaw)*Math.cos(pitch),-Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)];
  const origin=[t.x,t.y+t.eyeHeight,t.z];
  let nearest=null, limit=Math.min(t.creative?5:3,blockDistance);
  for(const e of t.placedEntities){
    const b=bounds(e);
    let lo=0, hi=limit;
    for(let i=0;i<3;i++){
      const a=b[i]-origin[i], c=b[i+3]-origin[i], d=dir[i];
      if(Math.abs(d)<1e-8){if(a>0||c<0)hi=-Infinity;continue;}
      lo=Math.max(lo,Math.min(a/d,c/d));hi=Math.min(hi,Math.max(a/d,c/d));
    }
    if(lo<=hi&&lo<blockDistance){
      nearest={entity:e,distance:lo,height:origin[1]+lo*dir[1]-e.y};limit=lo;
    }
  }
  return nearest;
}
export function dispenseArmorStand(t,s,[x,y,z],yaw){
  if(y<t.source.minY||y>=t.maxY)return false;
  const e={id:STAND,x:x+.5,y,z:z+.5,yaw,armor:[null,null,null,null],customName:structuredClone(component(s,"custom_name"))};
  t.placedEntities.push(e);sound(t,e,"place");
  return true;
}
export function pickPlacedStack(t,e){
  const wanted=frame(e)&&e.item?copy(e.item):{id:e.id,n:1,damage:0,
    components:frame(e)&&e.customName!=null?{custom_name:e.customName}:null};
  const compare=s=>stackPayloadEquals(s,wanted);
  const index=t.hotbar.findIndex((id,i)=>compare({id,damage:t.damage[i],components:t.components[i]}));
  if(index>=0){t.slot=index;return;}
  const stored=t.storage.findIndex(compare);
  if(stored<0&&!t.creative)return;
  const order=Array.from({length:9},(_,i)=>(i+t.slot)%9);
  t.slot=order.find(i=>!t.hotbar[i])??order.find(i=>{
    const ench=t.components[i]?.enchantments??t.components[i]?.["minecraft:enchantments"];
    return !Object.keys(ench??{}).length;
  })??t.slot;
  const old=stack(t,false);
  if(stored>=0){
    inHand(t,false,t.storage[stored]);t.storage[stored]=old;
  }else{
    const free=t.storage.findIndex(s=>!s);
    if(old&&free>=0)t.storage[free]=old;
    inHand(t,false,wanted);
  }
}
export function usePlaced(t,{entity:e,height}){
  if(e.id===PAINTING)return false;
  if(frame(e)){
    if(e.item){
      e.rotation=(e.rotation+1)&7;
      sound(t,e,"rotate_item");
    }else{
      const left=!stack(t,false), s=stack(t,left);
      if(!s)return false;
      e.item=copy(s);e.rotation=0;
      consume(t,left,s);sound(t,e,"add_item");
    }
    if(e.attach)t.notifyFrame?.(e.attach);
  }else{
    for(const left of [false,true]){
      const s=stack(t,left);
      if(s?.id==="minecraft:name_tag"){
        if(nameTag(t,e,left))return true;
        continue;
      }
      let slot;
      if(s)slot=t.data.gear.findIndex(ids=>ids.includes(s.id));
      else{
        const a=e.armor;
        slot=height>=.1&&height<.55&&a[3]?3:height>=.9&&height<1.6&&a[1]?1:
          height>=.4&&height<1.2&&a[2]?2:height>=1.6&&a[0]?0:-1;
      }
      if(slot<0||(s?.n>1&&e.armor[slot]))continue;
      const previous=e.armor[slot];
      e.armor[slot]=copy(s);
      if(s?.n>1)consume(t,left,s);
      else if(!t.creative||previous||!s)inHand(t,left,previous);
      t.swingStart=t.time;
      return true;
    }
    return false;
  }
  t.swingStart=t.time;
  return true;
}
const hits=new WeakMap();
function drop(t,e,s,dy=0){
  if(!s)return;
  const [x,y,z]=position(e),[nx,ny,nz]=e.id===STAND?zero:normal(e);
  t.drops.push({...copy(s),x:x+nx*.15,y:y+dy+ny*.15-(ny===-1?.25:0),z:z+nz*.15,age:0,dx:0,dy:.1,dz:0,pickupDelay:10,bob:0});
}
function remove(t,e,discard){
  const i=t.placedEntities.indexOf(e);
  if(i<0)return;
  t.placedEntities.splice(i,1);
  if(frame(e)&&e.attach)t.notifyFrame?.(e.attach);
  if(!discard){
    // Vanilla drops a generic painting, keeping only its custom name.
    drop(t,e,{id:e.id,components:e.customName==null?null:{custom_name:e.customName}});
    if(frame(e))drop(t,e,e.item);
    else if(e.id===STAND)for(const s of e.armor)
      if(!(component(s,"enchantments")?.vanishing_curse||component(s,"enchantments")?.["minecraft:vanishing_curse"]))drop(t,e,s,1);
  }
  sound(t,e,"break");
}
export function attackPlaced(t,e){
  if(frame(e)&&e.item){
    if(!t.creative)drop(t,e,e.item);
    e.item=null;e.rotation=0;
    if(e.attach)t.notifyFrame?.(e.attach);
    sound(t,e,"remove_item");
  }else if(e.id===STAND&&!t.creative&&t.time-(hits.get(e)??-Infinity)>5){
    hits.set(e,t.time);sound(t,e,"hit");
  }else remove(t,e,t.creative);
  t.swingStart=t.time;t.mining=null;t.held=undefined;
}
export function frameAnalog(t,cell,face){
  const frames=(t.placedEntities??[]).filter(e=>frame(e)&&e.attach?.every((v,i)=>v===cell[i])&&
    e.face.every((v,i)=>v===face[i]));
  return frames.length===1?(frames[0].item?(frames[0].rotation&7)+1:0):null;
}
function fallStand(t,e,solid){
  if(t.noise?.hasBlockColumn&&!t.noise.hasBlockColumn(e.x,e.z))return;
  const b=bounds(e),vy=e.dy??0;
  let step=vy;
  e.oldY=e.y;
  if(vy<0){
    for(const [x,y,z] of cells([b[0],b[1]+vy,b[2],b[3],b[1],b[5]])){
      const id=t.block(x,y,z);
      if(!solid(id)||id==="minecraft:nether_portal"||id==="minecraft:end_portal")continue;
      for(const [a,,c,A,H,C] of t.boxes(x,y,z,id)??[]){
        const floor=y+H;
        if(floor<=e.y&&floor>e.y+step&&x+A>b[0]&&x+a<b[3]&&z+C>b[2]&&z+c<b[5])step=floor-e.y;
      }
    }
  }
  e.y+=step;
  e.dy=((step>vy?0:vy)-.08)*.98;
  if(e.y<t.source.minY-64)t.placedEntities.splice(t.placedEntities.indexOf(e),1);
}
export function tickPlaced(t,solid){
  for(const e of [...t.placedEntities]){
    if(e.id===STAND){fallStand(t,e,solid);continue;}
    if(t.time%100!==0||!e.attach)continue;
    if(t.noise?.hasBlockColumn&&cells(bounds(e,true)).some(([x,,z])=>
      !t.noise.hasBlockColumn(x,z)||!t.noise.hasBlockColumn(x-e.face[0],z-e.face[2])))continue;
    if(!survives(t,e,solid))remove(t,e,false);
  }
}

const order=[0,1,2,2,3,0];
function quad(submit,transform,coords,uv,layer,light){
  if(layer<0)return;
  for(const i of order){
    const p=transform(...coords[i]);
    submit(...p,...uv[i],layer,light);
  }
}
function worldPoint(m,x,y,z){
  const p=m.transformPoint({x,y,z});
  return [p.x,p.y,p.z];
}
function drawStand(t,e,submit,light){
  const part=t.data.vehicleModels.stand, skin=t.data.skins.indexOf("armorstand/armorstand");
  if(!part||skin<0)return;
  const elapsed=t.time+(t.elapsed??0)/50-(hits.get(e)??-Infinity);
  const wobble=elapsed<5?Math.sin(elapsed/1.5*Math.PI)*3:0;
  const height=e.oldY===undefined?e.y:e.oldY+(e.y-e.oldY)*(t.elapsed??0)/50;
  const base=new DOMMatrix().translateSelf(e.x,height,e.z).rotateSelf(0,180-(e.yaw??0)+wobble,0);
  function batch(parts,[layer,u,v,w,h],skipInvisible=false,tint,sheet=256){
    for(const [name,px,py,pz,points] of parts){
      if(skipInvisible&&(name.endsWith("/hat")||name.endsWith("_arm")))continue;
      const matrix=new DOMMatrix(base.toFloat64Array());
      if(name.endsWith("base_plate"))matrix.rotateSelf(0,e.yaw??0,0);
      if(name.endsWith("_wing"))matrix.translateSelf(0,0,.125);
      if(name.endsWith("_leg")||name.endsWith("_arm")){
        const left=name.includes("left_"),arm=name.endsWith("_arm");
        const rx=arm?(left?10:15):(left?1:-1),rz=arm?(left?-10:10):(left?-1:1);
        matrix.translateSelf(-px,py,pz).rotateSelf(0,0,rz).rotateSelf(rx,0,0).translateSelf(px,-py,-pz);
      }
      for(let n=0;n<points.length;n+=20)for(const i of order){
        const k=n+i*5;
        const U=u+Math.max(.5,Math.min(w-.5,points[k+3]*w));
        const V=v+Math.max(.5,Math.min(h-.5,points[k+4]*h));
        submit(...worldPoint(matrix,-points[k],points[k+1],points[k+2]),U/sheet,V/sheet,(sheet===128?20000:10000)+layer,light,tint);
      }
    }
  }
  batch(part,[skin,0,0,64,64],true);
  if(e.armor[0]?.id==="minecraft:carved_pumpkin"){
    // CustomHeadLayer + the ArmorStandModel head pivot. This block has no HEAD display override.
    const m=new DOMMatrix(base.toFloat64Array()).translateSelf(0,1.6875,0).scaleSelf(.625,.625,.625);
    for(const [x,y,z,u,v,l,shade,tint] of t.bakedItem(e.armor[0].id)??[])
      if(l>=0)submit(...worldPoint(m,x,y,z),u,v,l,light+.5*(1-shade),tint);
  }
  if(e.armor[1]?.id==="minecraft:elytra"&&t.data.vehicleModels.stand_wings)
    for(const resource of t.data.wingLayers??[]){
      const texture=t.data.armorUV[resource];
      if(texture)batch(t.data.vehicleModels.stand_wings,texture);
    }
  for(const [slot,name] of ["head","chest","legs","feet"].entries()){
    const s=e.armor[slot], parts=t.data.vehicleModels["stand_armor_"+name];
    if(!s||!parts)continue;
    for(const [resource,undyed] of t.data.armorLayers[s.id]??[]){
      const texture=t.data.armorUV[resource];
      if(!texture)continue;
      const dye=component(s,"dyed_color"),rgb=dye?.rgb??dye??undyed;
      const tint=undyed!=null&&typeof rgb==="number"?[16,8,0].map(bits=>((rgb>>>bits)&255)/255):undefined;
      batch(parts,texture,false,tint);
    }
    const trim=component(s,"trim");
    if(!trim)continue;
    let pattern=t.data.trimPatterns[trim.pattern],palette=t.data.trimPalettes[trim.material];
    if(!pattern||!palette)continue;
    for(const override of t.data.armorOverrides[s.id]??[]){
      const when=override.when??{};
      if((!when.pattern||when.pattern===trim.pattern)&&(!when.material||when.material===trim.material)){
        if(override.texture)pattern=override.texture.replace(/^minecraft:/,"");
        palette=override.palette?"palettes/"+override.palette.replace(/^minecraft:/,""):null;
        break;
      }
    }
    const group=slot===2?"humanoid_leggings":"humanoid";
    const texture=t.decorationTextures.trimLayer(t.images,"trims/entity/"+group+"/"+pattern,palette);
    if(texture)batch(parts,texture,false,undefined,128);
  }
}
const entire=[[0,1],[1,1],[1,0],[0,0]];
function drawPainting(t,e,submit){
  const [w,h]=size(e),[x,y,z]=position(e),[nx,,nz]=normal(e);
  const src=t.data.paintingDefs[e.variant??"minecraft:kebab"];
  if(!src)return;
  const painting=t.data.skins.indexOf(src.skin);
  const back=t.data.skins.indexOf("painting/back");
  if(painting<0||back<0)return;
  const tr=(a,b,d)=>[x-a*nz+d*nx,y+b,z+a*nx+d*nz];
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const u=i-w/2,v=j-h/2,U=u+1,V=v+1,d=halfDepth;
    const light=t.entityLight(...tr(u+.5,v+.5,0));
    const uv=[[i/w,1-j/h],[(i+1)/w,1-j/h],[(i+1)/w,1-(j+1)/h],[i/w,1-(j+1)/h]];
    quad(submit,tr,[[U,v,d],[u,v,d],[u,V,d],[U,V,d]],[uv[1],uv[0],uv[3],uv[2]].map(([a,b])=>[a*src.pixels[0]/256,b*src.pixels[1]/256]),10000+painting,light);
    const rear=entire.map(([a,b])=>[a/16,b/16]);
    quad(submit,tr,[[u,v,-d],[U,v,-d],[U,V,-d],[u,V,-d]],rear,10000+back,light);
    const edge=rear.map(([a,b])=>[a,b/16]), side=rear.map(([a,b])=>[a/16,b]);
    if(j===0)quad(submit,tr,[[u,v,d],[U,v,d],[U,v,-d],[u,v,-d]],edge,10000+back,light);
    if(j===h-1)quad(submit,tr,[[U,V,d],[u,V,d],[u,V,-d],[U,V,-d]],edge,10000+back,light);
    if(i===0)quad(submit,tr,[[u,v,d],[u,v,-d],[u,V,-d],[u,V,d]],side,10000+back,light);
    if(i===w-1)quad(submit,tr,[[U,v,-d],[U,v,d],[U,V,d],[U,V,-d]],side,10000+back,light);
  }
}
function drawFrame(t,e,submit,light){
  const [x,y,z]=position(e),[nx,ny,nz]=normal(e);
  const matrix=new DOMMatrix().translateSelf(x+nx*.46875,y+ny*.46875,z+nz*.46875);
  if(ny)matrix.rotateSelf(-90*ny,0,0).rotateSelf(0,180,0);
  else matrix.rotateSelf(0,Math.atan2(-nx,-nz)/rad,0);
  const map=maps(e)?mapRecord(t,e.item.components):null;
  for(const [a,b,c,u,v,layer,shade,tint] of t.bakedItem("frame/"+e.id.slice(10)+(map?"_map":""))??[]){
    if(layer>=0)submit(...worldPoint(matrix,a,b,c),u,v,layer,light+.5*(1-shade),tint);
  }
  if(!e.item)return;
  const id=e.item.id, glows=e.id===GLOW;
  if(map){
    const l=t.decorationTextures.mapLayer(map,t.data.mapPalette);
    if(l>=0){
      // ItemFrameRenderer scales a map by 1/128 and turns it in quarter turns.
      const m=matrix.translateSelf(0,0,.4375).rotateSelf(0,0,180+90*((e.rotation??0)%4));
      const d=-1.01/128;
      quad(submit,(...p)=>worldPoint(m,...p),[[-.5,.5,d],[.5,.5,d],[.5,-.5,d],[-.5,-.5,d]],
        [[0,1],[1,1],[1,0],[0,0]],20000+l,glows?-3892:light);
    }
    return;
  }
  const itemLight=glows?-3900:light;
  const m=matrix.translateSelf(0,0,.4375).rotateSelf(0,0,45*(e.rotation??0)).scaleSelf(.5,.5,.5);
  const baked=t.bakedItem(id);
  if(baked){
    const fix=t.data.fixedDisplay?.[id]??t.data.blockFixedDisplay;
    m.translateSelf(...(fix?.translation??zero).map(x=>x/16)).rotateSelf(...(fix?.rotation??zero))
      .scaleSelf(...(fix?.scale??[1,1,1]));
    for(const [a,b,c,u,v,l,shade,tint] of baked)
      if(l>=0)submit(...worldPoint(m,a,b,c),u,v,l,itemLight+.5*(1-shade),tint);
  }else{
    const layer=t.data.textures.indexOf(t.data.ranged[id]?.layers[0]??"item/"+id.slice(10));
    // Local -Z is the visible front of the frame.
    quad(submit,(...p)=>worldPoint(m,...p),[[.5,-.5,0],[-.5,-.5,0],[-.5,.5,0],[.5,.5,0]],entire,layer,itemLight);
  }
}
export function drawPlaced(t,submit,eye,far){
  t.decorationTextures.frame++;
  for(const e of t.placedEntities){
    if(Math.hypot(e.x-eye[0],e.z-eye[2])>far+6)continue;
    const light=t.entityLight(e.x,e.y+(e.id===STAND?1:0),e.z);
    if(e.id===STAND)drawStand(t,e,submit,light);
    else if(e.id===PAINTING)drawPainting(t,e,submit);
    else drawFrame(t,e,submit,e.id===GLOW?Math.min(light,-20-256*(t.packedAt(e.x,e.y,e.z)>>4)):light);
  }
}
