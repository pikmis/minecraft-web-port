// Java 26.4 CampfireRenderer + generated food's FIXED item transform.
// Reads pending cooking slots. Never touches their timers, food or lit state.
import {generatedHandMesh} from "./native-held-item.js";
import {isCampfire} from "./shaped-blocks.js";
const facingIndex={south:0,west:1,north:2,east:3};
// Exact cardinal entries of Ry(-direction.toYRot()).
const cos=[1,0,-1,0],sin=[0,-1,0,1],scale=.375,lift=.44921875,slotOffset=-.3125;
const cache=new WeakMap();
function sprite(t,id){
  if(typeof id!=="string"||!id.startsWith("minecraft:"))return null;
  const name="item/"+id.slice(10),image=t.images[name],layer=t.data.textures.indexOf(name);
  if(!image||layer<0)return null;
  let entry=cache.get(image);
  if(entry?.layer===layer)return entry.vertices;
  const w=image.naturalWidth||image.width,h=image.naturalHeight||image.height;
  if(!w||!h)return null;
  const canvas=document.createElement("canvas");
  canvas.width=w;canvas.height=h;
  const g=canvas.getContext("2d",{willReadFrequently:true});
  if(!g)return null;
  g.drawImage(image,0,0);
  const a=g.getImageData(0,0,w,h);
  const vertices=generatedHandMesh(a.data,w,h,layer);
  cache.set(image,{layer,vertices});
  return vertices;
}
export function drawCampfireFood(t,submit,eye){
  for(const [key,slots] of t.campfireCooking??[]){
    const [x,y,z]=key.split(",").map(Number),cx=x+.5,cz=z+.5;
    const dx=cx-eye[0],dy=y+.5-eye[1],dz=cz-eye[2];
    if(dx*dx+dy*dy+dz*dz>=64*64||t.noise&&!t.noise.hasBlockColumn(x,z)||!isCampfire(t.block(x,y,z)))continue;
    const state=t.blockStateEdits?.get(key)??t.noise?.nativeState(x,y,z);
    const facing=state?.properties?.match(/(?:^|,)facing=(north|south|west|east)(?=,|$)/)?.[1]??"north";
    const light=t.entityLight(cx,y+lift,cz);
    for(let i=0;i<slots.length;i++){
      const mesh=sprite(t,slots[i]?.stack?.id);
      if(!mesh)continue;
      const d=(facingIndex[facing]+i)&3,ca=cos[d],sa=sin[d];
      for(const [a,b,c,u,v,layer,shade] of mesh){
        // FIXED Ry(180) in the centered generated mesh, then campfire slot
        // scale/offset, Rx(90) to lie flat, and the slot/facing yaw.
        const U=slotOffset-scale*a,V=slotOffset+scale*b;
        submit(cx+ca*U+sa*V,y+lift+scale*c,cz+ca*V-sa*U,u,v,layer,light+.5*(1-shade));
      }
    }
  }
}
