// Native 26.4 special block models based on locally loaded blockstate/model assets.
const normals = {
  down: [0,-1,0], up: [0,1,0], north: [0,0,-1], south: [0,0,1], west: [-1,0,0], east: [1,0,0],
};
const faceOrder = [0,1,2,2,1,3];
const asIndex = (vertex,slot) => slot ? vertex & 2 ? 1 : 0 : vertex & 1;
const radians = d => d * Math.PI / 180;
const name = id => id.replace(/^minecraft:/,"");
const adjustZero = x => Math.abs(x) < 1e-10 ? 0 : x;
const cardinalName = n => Object.keys(normals).find(dir=>normals[dir].every((v,k)=>Math.abs(v-n[k])<1e-7));

function rotateVector(v, axis, theta) {
  const c=Math.cos(theta), s=Math.sin(theta);
  const [x,y,z]=v;
  if(axis==="x")return [x,y*c-z*s,y*s+z*c];
  if(axis==="y")return [x*c+z*s,y,-x*s+z*c];
  if(axis==="z")return [x*c-y*s,x*s+y*c,z];
  throw Error("Unknown rotation axis: "+axis);
}
function around(point,origin,axis,theta,rescale) {
  const v=point.map((n,i)=>n-origin[i]);
  const rotated=rotateVector(v,axis,theta);
  const scale=rescale?1/Math.cos(theta):1;
  return rotated.map((n,i)=>adjustZero(origin[i]+n*(axis==="xyz"[i]?1:scale)));
}
function variantPoint(p,v) {
  for(const axis of "xyz")
    p=around(p,[8,8,8],axis,radians(-(v[axis]??0)),false);
  return p;
}
function variantDirection(dir,v) {
  if (!dir) return null;
  let n=normals[dir];
  for(const axis of "xyz")n=rotateVector(n,axis,radians(-(v[axis]??0)));
  return cardinalName(n);
}
function faceCorner(a,b,dir,s,t) {
  const [x,y,z]=a,[X,Y,Z]=b;
  switch(dir) {
    case "up": return [s?X:x,Y,t?Z:z];
    case "down": return [s?X:x,y,t?z:Z];
    case "south": return [s?X:x,t?y:Y,Z];
    case "north": return [s?x:X,t?y:Y,z];
    case "east": return [X,t?y:Y,s?z:Z];
    case "west": return [x,t?y:Y,s?Z:z];
    default: throw Error("Unknown model face: "+dir);
  }
}
function defaultUV(a,b,dir) {
  const [x,y,z]=a,[X,Y,Z]=b;
  switch(dir) {
    case "up": return [x,z,X,Z];
    case "down": return [x,16-Z,X,16-z];
    case "south":return [x,16-Y,X,16-y];
    case "north":return [16-X,16-Y,16-x,16-y];
    case "east":return [16-Z,16-Y,16-z,16-y];
    case "west":return [z,16-Y,Z,16-y];
  }
}
export function quad(part,dir,face,choice={}) {
  const [u,v,U,V]=face.uv ?? defaultUV(part.from,part.to,dir);
  const rotation = (face.rotation ?? 0) / 90;
  const vertices=[];
  for(const i of faceOrder) {
    let point=faceCorner(part.from,part.to,dir,asIndex(i,0),asIndex(i,1));
    if(part.rotation) {
      const r=part.rotation;
      point=around(point,r.origin ?? [8,8,8],r.axis,radians(r.angle),r.rescale);
    }
    point=variantPoint(point,choice).map(n=>n/16);
    let s=asIndex(i,0),t=asIndex(i,1);
    for(let n=0;n<rotation;n++)[s,t]=[t,1-s];
    vertices.push([...point,(s?U:u)/16,(t?V:v)/16]);
  }
  return {
    vertices, dir:variantDirection(dir,choice), cull:variantDirection(face.cullface,choice),
    shadeUp:part.shade_direction_override==='up', shading:part.shade!==false,tinted:face.tintindex===0,
  };
}

const resource = (set,id) => set instanceof Map ? set.get(name(id)) : Object.hasOwn(set,name(id)) ? set[name(id)] : undefined;
export function bakeChoice(models,choice) {
  let id=choice.model;
  const bindings=new Map(),seen=new Set();
  let elements;
  while(id) {
    if(seen.has(id))throw Error("Circular model ancestry: "+id);
    seen.add(id);
    const m=resource(models,id);
    if(!m)throw Error("Missing required model: "+id);
    elements??=m.elements;
    for(const [key,value] of Object.entries(m.textures??{}))
      if(!bindings.has(key))bindings.set(key,value);
    id=m.parent;
  }
  const out=[];
  for(const part of elements??[]) {
    for(const [dir,face] of Object.entries(part.faces??{})) {
      let tex=face.texture;
      const used=new Set();
      while(tex.startsWith("#")) {
        const key=tex.slice(1);
        if(used.has(key))throw Error("Circular texture reference: "+key);
        used.add(key);
        tex=bindings.get(key)??"minecraft:missingno";
      }
      out.push({...quad(part,dir,face,choice),texture:name(tex)});
    }
  }
  return out;
}

const cache = new WeakMap();
function modelQuads(data,key,choice){
  if(!choice)return null;
  let catalog=cache.get(data);
  if(!catalog)cache.set(data,catalog=new Map());
  if(!catalog.has(key)){
    const shape=bakeChoice(data.models,choice).map(q=>{
      const layer=data.textures.indexOf(q.texture);
      if(layer<0)throw Error("Native model texture unavailable: "+q.texture);
      // The shared terrain index buffer inserts the duplicate triangle vertices.
      return {...q,verts:[q.vertices[0],q.vertices[1],q.vertices[2],q.vertices[5]],layer};
    });
    catalog.set(key,shape);
  }
  return catalog.get(key);
}
export function nativeIcicleQuads(data,properties){
  const values=Object.fromEntries(properties.split(",").map(entry=>entry.split("=")));
  const key=["attached","thickness","vertical_direction"].map(k=>k+"="+values[k]).join(",");
  return modelQuads(data,"icicle:"+key,data.icicles?.variants?.[key]);
}
export function nativeMossCarpetQuads(data){
  return modelQuads(data,"moss_carpet",data.mossCarpet?.variants?.[""]);
}

// Both halves share the same vanilla XZ offset and the tint of the lower block.
const doublePlants=new Set(["minecraft:tall_grass","minecraft:large_fern","minecraft:lilac","minecraft:peony","minecraft:rose_bush","minecraft:sunflower","minecraft:pitcher_plant"]);
export const isNativeDoublePlant=id=>doublePlants.has(id);
export const isNativeAzalea=id=>id==="minecraft:azalea"||id==="minecraft:flowering_azalea";
export function nativeAzaleaQuads(data,id){
  return modelQuads(data,id,data.nativePlants?.[id]?.variants?.[""]);
}
export const isNativeCaveVine=id=>id==="minecraft:cave_vines"||id==="minecraft:cave_vines_plant";
export function nativeCaveVineQuads(data,id,properties){
  const berries=properties.split(",").find(part=>part.startsWith("berries="));
  return modelQuads(data,id+":"+berries,data.nativePlants?.[id]?.variants?.[berries]);
}
const panels=new WeakMap();
export function nativeLichenQuads(data,properties,id="minecraft:glow_lichen"){
  const definition=data.nativePlants?.[id]?.multipart;
  if(!definition)return null;
  const state=Object.fromEntries(properties.split(",").map(entry=>entry.split("=")));
  const dirs=Object.keys(normals).filter(dir=>id!=="minecraft:vine"||dir!=="down");
  if(!dirs.every(dir=>state[dir]==="true"||state[dir]==="false"))return null;
  const mask=id+":"+dirs.map(dir=>state[dir]==="true"?1:0).join("");
  let shapes=panels.get(data);
  if(!shapes)panels.set(data,shapes=new Map());
  if(!shapes.has(mask)){
    const quads=[];
    for(const {when,apply} of definition){
      if(!Object.entries(when).every(([dir,val])=>state[dir]===val))continue;
      const key=[id,apply.x??0,apply.y??0].join(":");
      const attached=variantDirection("north",apply);
      const panel=modelQuads(data,key,apply);
      for(const q of panel){
        // For this 26.4 model, Java's inverseFaceTransformation leaves both
        // horizontal faces' UVs alone under Y rotations. With X rotation,
        // it rotates by 180 degrees only for the original north-facing side.
        if(apply.uvlock&&apply.x&&q.dir===attached){
          const flip=([x,y,z,u,v])=>[x,y,z,1-u,1-v];
          quads.push({...q,vertices:q.vertices.map(flip),verts:q.verts.map(flip)});
        }else quads.push(q);
      }
    }
    shapes.set(mask,quads);
  }
  return shapes.get(mask);
}
const crystals=new Set(["minecraft:ice_crystal","minecraft:amethyst_cluster",
  "minecraft:small_amethyst_bud","minecraft:medium_amethyst_bud","minecraft:large_amethyst_bud"]);
export const isNativeCrystal=id=>crystals.has(id);
export function nativeCrystalQuads(data,id,properties){
  const key=properties.split(",").find(p=>p.startsWith("facing="));
  return modelQuads(data,id+":"+key,data.nativePlants?.[id]?.variants?.[key]);
}
export const isNativeDripleaf=id=>id==="minecraft:small_dripleaf"||id==="minecraft:big_dripleaf"||id==="minecraft:big_dripleaf_stem";
export function nativeDripleafQuads(data,id,properties){
  const values=Object.fromEntries(properties.split(",").map(entry=>entry.split("=")));
  const key="facing="+values.facing+(id==="minecraft:big_dripleaf"?",tilt="+values.tilt:id==="minecraft:small_dripleaf"?",half="+values.half:"");
  return modelQuads(data,id+":"+key,data.nativePlants?.[id]?.variants?.[key]);
}
export function nativeDoublePlantQuads(data,id,properties){
  const half=properties.split(",").find(part=>part.startsWith("half="));
  return modelQuads(data,id+":"+half,data.nativePlants?.[id]?.variants?.[half]);
}
export function nativePlantOffset(x,z,xyz=false){
  // Mth.getSeed(x, 0, z): x initially multiplies as a signed Java int.
  const mixed=BigInt(Math.imul(x,3129871))^BigInt(z)*116129781n;
  const seed=BigInt.asIntN(64,mixed*mixed*42317861n+mixed*11n)>>16n;
  const horizontal=[0n,8n].map(n=>(Math.fround(Number((seed>>n)&15n)/15)-.5)*.5);
  // SmallDripleafBlock overrides getMaxVerticalOffset() for OffsetType.XYZ.
  if(xyz)horizontal.push((Math.fround(Number((seed>>4n)&15n)/15)-1)*Math.fround(.1));
  return horizontal;
}
export function nativePlantTint(world,x,y,z,fallback){
  if(!world.noise)return fallback;
  const radius=world.data.video?.blend??world.blend??2;
  const total=[0,0,0];
  let samples=0;
  for(let dx=x-radius;dx<=x+radius;dx++)for(let dz=z-radius;dz<=z+radius;dz++){
    const id=world.noise.nativeBiome(dx,y,dz),base=world.biomeColors.get(id)?.grass;
    if(!base)continue;
    let [r,g,b]=base.map(n=>Math.round(n*255));
    const modifier=world.data.biomes[id]?.effects?.grass_color_modifier;
    if(modifier==="dark_forest"){
      const color=((((r<<16)|(g<<8)|b)&0xfefefe)+0x28340a)>>1;
      r=(color>>16)&255;g=(color>>8)&255;b=color&255;
    }
    // Position-dependent swamp noise is not modeled by the port's tint map.
    total[0]+=r;total[1]+=g;total[2]+=b;samples++;
  }
  return samples?total.map(n=>Math.floor(n/samples)/255):fallback;
}

