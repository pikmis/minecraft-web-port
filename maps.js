import {giveResult} from "./item-results.js";
const center=(x,size)=>Math.floor((x+64)/size)*size+size/2-64;
export function mapRecord(t,c){
  if(c?.map_id==null)return null;
  let m=t.maps[c.map_id];
  if(!m)return null;
  if(c.scale>m.scale||c.locked&&!m.locked){
    const scale=Math.min(4,c.scale??m.scale),size=128<<scale;
    const copy={...m,scale,x:center(m.x,size),z:center(m.z,size),locked:!!c.locked,
      pixels:c.locked?m.pixels.slice():new Uint8Array(16384)};
    c.map_id=t.maps.push(copy)-1;
    m=copy;
  }
  return m;
}
export function readMaps(saved){
  return (saved??[]).map(m=>({...m,pixels:Uint8Array.from(atob(m.pixels),s=>s.charCodeAt(0))}));
}
export function saveMaps(t){
  return t.maps.map(m=>({...m,pixels:btoa(String.fromCharCode(...m.pixels))}));
}
export function createMap(t,left){
  const c={scale:0,map_id:t.maps.length};
  t.maps.push({x:center(t.x,128),z:center(t.z,128),scale:0,dimension:t.currentDimension(),pixels:new Uint8Array(16384)});
  giveResult(t,left,"minecraft:filled_map",c);
  t.swingStart=t.time;
}
function sample(t,x,z,colors){
  const k=(x>>4)+","+(z>>4);
  if(t.noise&&!t.noise.hasBlockColumn(x,z))return null;
  if(t.nether){
    const v=(x+z*231871)|0;
    return [100,(Math.imul(Math.imul(v,v),31287121)+v*11)>>20&1?colors["minecraft:stone"]:colors["minecraft:dirt"],0];
  }
  const top=t.edits.has(k)?t.maxY-1:t.noise?t.noise.chunks.get(k)?.high??t.maxY-1:t.source.getSpawnHeight();
  for(let h=top;h>=t.source.minY;h--){
    const id=t.block(x,h,z);
    if(id==="minecraft:air")continue;
    const color=colors[id];
    if(!color)continue;
    let depth=0;
    if(id==="minecraft:water")while(h-depth>=t.source.minY&&t.block(x,h-depth,z)===id)depth++;
    return [h,color,depth];
  }
  return [t.source.minY,0,0];
}
export function updateMap(t,c){
  const map=mapRecord(t,c);
  if(!map||map.locked||map.dimension!==t.currentDimension())return;
  const scale=1<<map.scale,radius=128/scale/(t.nether?2:1);
  const px=Math.floor((t.x-map.x)/scale)+64,pz=Math.floor((t.z-map.z)/scale)+64;
  const colors=t.data.mapColors;
  let changed=false;
  for(let u=Math.max(0,px-radius+1);u<Math.min(128,px+radius);u++){
    if((u&15)!==(t.time&15))continue;
    let prev=0;
    for(let v=Math.max(-1,pz-radius-1);v<Math.min(128,pz+radius);v++){
      const d=(u-px)**2+(v-pz)**2;
      if(d>radius**2)continue;
      let height=0,depth=0,count=0,main=0;
      const freq=new Map();
      for(let i=0;i<scale;i++)for(let j=0;j<scale;j++){
        const point=sample(t,map.x+(u-64)*scale+i,map.z+(v-64)*scale+j,colors);
        if(!point)continue;
        const [h,color,water]=point;
        count++;height+=h;depth+=water;
        freq.set(color,(freq.get(color)??0)+1);
        if(freq.get(color)>(freq.get(main)??0))main=color;
      }
      if(!count)continue;
      height/=count;
      const parity=(u+v)&1;
      const diff=(height-prev)*4/(scale+4)+(parity-.5)*.4;
      prev=height;
      if(v<0||d>(radius-2)**2&&!parity)continue;
      const water=depth/count*.1+parity*.2;
      const shade=main===colors["minecraft:water"]?(water<.5?2:water>.9?0:1):(diff>.6?2:diff<-.6?0:1);
      const i=u+v*128, next=main?main*4+shade:0;
      if(map.pixels[i]!==next){map.pixels[i]=next;changed=true;}
    }
  }
  if(changed)map.revision=(map.revision??0)+1;
}
const shades=[180,220,255,135];
export function mapPixelsRGBA(map,palette,out){
  for(let i=0;i<16384;i++){
    const code=map.pixels[i], rgb=palette[code>>2]??0, factor=shades[code&3]/255;
    for(let j=0;j<3;j++)out[4*i+j]=code?Math.floor((rgb>>(16-8*j)&255)*factor):0;
    out[4*i+3]=code?255:0;
  }
}
let canvas;
export function drawMap(ctx,img,t,c,w,h){
  const map=mapRecord(t,c);
  if(!map)return;
  canvas??=document.createElement("canvas");
  canvas.width=canvas.height=128;
  const g=canvas.getContext("2d"),pixels=g.createImageData(128,128);
  mapPixelsRGBA(map,t.data.mapPalette,pixels.data);
  g.putImageData(pixels,0,0);
  const size=Math.floor(Math.min(w,h)*.6);
  ctx.save();ctx.translate(Math.floor((w-size)/2),h-size-8);ctx.scale(size/128,size/128);
  ctx.drawImage(img.map_background,-7,-7,142,142);
  ctx.drawImage(canvas,0,0);
  if(map.dimension===t.currentDimension()){
    const x=(t.x-map.x)/(1<<map.scale),z=(t.z-map.z)/(1<<map.scale);
    const dist=Math.max(Math.abs(x),Math.abs(z));
    ctx.translate(64+Math.max(-63,Math.min(63,x)),64+Math.max(-63,Math.min(63,z)));
    if(dist<63)ctx.rotate(Math.round(t.yaw/22.5)*Math.PI/8);
    ctx.drawImage(dist>=320?img.player_off_limits:dist>=63?img.player_off_map:img.map_player,-2,-2,4,4);
  }
  ctx.restore();
}
