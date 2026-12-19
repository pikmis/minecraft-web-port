
import {bakeChoice} from "./native-icicle.js";
const cache=new WeakMap();
const stringToState=s=>Object.fromEntries(s?s.split(",").map(t=>t.split("=")):[]);
const matches=(state,rule)=>Object.entries(rule??{}).every(([key,v])=>
  key==="OR"?v.some(r=>matches(state,r)):key==="AND"?v.every(r=>matches(state,r)):
  String(v).startsWith("!")?!String(v).slice(1).split("|").includes(state[key]):
  String(v).split("|").includes(state[key]));
function sample(x,y,z,n){
  let seed=BigInt(Math.imul(x,3129871))^BigInt(z)*116129781n^BigInt(y);
  let s=(BigInt.asIntN(64,seed*seed*42317861n+seed*11n)>>16n)^25214903917n;
  for(;;){
    s=(s*25214903917n+11n)&281474976710655n;
    const i=Number(s>>17n);
    if(!(n&(n-1)))return Math.floor(n*i/2147483648);
    if(((i-(i%n)+n-1)|0)>=0)return i%n;
  }
}
export function dimensionQuads(data,state,x,y,z) {
  const definition=data.dimensionStates?.[state.id];
  if(!definition)return null;
  let m=cache.get(data);if(!m)cache.set(data,m=new Map());
  const key=state.id+"["+state.properties+"]";
  if(!m.has(key)){
    const stateMap=stringToState(state.properties),groups=[];
    if(definition.variants){
      for(const [properties,variant] of Object.entries(definition.variants)){
        if(matches(stateMap,stringToState(properties))){groups.push(variant);break;}
      }
    }
    for(const entry of definition.multipart??[])if(matches(stateMap,entry.when))groups.push(entry.apply);
    const baked=groups.map(group=>[].concat(group).map(choice=>{
      const quads=bakeChoice(data.models,choice).map(q=>{
        if(q.texture==="block/straw_bed"){
          const layer=data.skins.indexOf(q.texture);
          if(layer<0)throw Error("Missing texture for exact native dimension state: "+q.texture);
          const scale=([vx,vy,vz,u,v])=>[vx,vy,vz,u*.25,v*.25];
          return {...q,verts:[q.vertices[0],q.vertices[1],q.vertices[2],q.vertices[5]].map(scale),layer:10000+layer};
        }
        let layer=data.textures.indexOf(q.texture);
        if(layer<0)layer=Math.max(0,data.textures.indexOf("block/stone"));
        return {...q,verts:[q.vertices[0],q.vertices[1],q.vertices[2],q.vertices[5]],layer};
      });
      return {quads,weight:choice.weight??1};
    }));
    m.set(key,baked);
  }
  return m.get(key).flatMap(group=>{
    if(group.length===1)return group[0].quads;
    let n=sample(x,y,z,group.reduce((a,b)=>a+b.weight,0));
    return group.find(g=>(n-=g.weight)<0).quads;
  });
}
