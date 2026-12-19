// Minecraft 26.4 baby humanoid models, armor sets and item attachment.
import {handPoses,handPoseIds,nativeSprites} from "./mob-equipment-worker-data.js";
import {generatedHandMesh} from "./native-held-item.js";
const slots=["head","chest","legs","feet"], order=[0,1,2,2,3,0], rad=Math.PI/180;
const itemId=s=>typeof s==="string"?s:s?.id;
const val=(s,k)=>s?.components?.["minecraft:"+k]??s?.components?.[k];
const owned=(m,k,slot)=>Object.hasOwn(m,k)?m[k]:m.humanoidEquipment?.[slot];
const air=id=>id==null||id==="minecraft:air";
const clamped=(v,n)=>Math.max(.5,Math.min(n-.5,v*n));
const imageCache=new Map();

function handsPose(m,phase){
  const main=owned(m,"mainHand","mainhand"),off=owned(m,"offHand","offhand"),
    hasMain=!air(itemId(main)),hasOff=!air(itemId(off));
  const pose=(left)=>{
    const side=left?-1:1,held=(left===!!m.leftHanded)?hasMain:hasOff;
    // HumanoidModel neutral walk: arms a factor 1/1.4 of leg phase.
    const walk=-side*phase/1.4;
    if(m.species==="piglin")return [held?.5*walk-Math.PI/10:walk,0,0];
    // AnimationUtils.animateZombieArms: only an empty-handed baby raises both arms.
    // Use the ordinary item stance for spears; the port has no exact mob spear swing timeline.
    if(itemId(main)?.endsWith("_spear")||itemId(off)?.endsWith("_spear"))
      return [held?.5*walk-Math.PI/10:walk,0,0];
    return [hasMain?0:-Math.PI/(m.playerTarget?1.5:2.25),side*(hasMain?.1:-.1),0];
  };
  return [main,off,pose(false),pose(true)];
}

function useNativeHandSprite(t,key){
  const spec=nativeSprites[key];
  if(!spec||!t.decorationTextures)return;
  let cached=imageCache.get(key);
  if(!cached){
    const [w,h,palette,str]=spec,indices=atob(str),pixels=new Uint8Array(w*h*4);
    for(let i=0;i<indices.length;i++)pixels.set(palette[indices.charCodeAt(i)],i*4);
    cached={w,h,pixels,mesh:generatedHandMesh(pixels,w,h,0)};
    imageCache.set(key,cached);
  }
  const {w,h,pixels,mesh}=cached;
  // Match the adult key so the atlas tile is shared rather than uploaded twice.
  const layer=t.decorationTextures.tile("mob-equipment-worker/sprite/"+key,0,()=>[w,h,pixels]);
  if(layer>=0)return {w,h,layer:20000+layer,mesh};
}

export function drawYoungHumanoid(t,m,p,submit){
  const data=t.data.mobs.youngHumanoid, model=m.baby&&data?.species[m.species];
  if(!model)return false;
  const {meshes,materials}=data;
  const [main,off,rightArm,leftArm]=handsPose(m,p.phase);
  const c=Math.cos(p.dir),s=Math.sin(p.dir),flip=p.inverted?-1:1;
  const rise=p.inverted?model.height+.1:0;
  const locate=(x,y,z)=>[p.x-x*c*flip+z*s,p.y+rise+y*flip,p.z-x*s*flip-z*c];
  const face=new Float64Array(20);
  const flash=m.hurtTicks>0?[1.3,.35,.35]:undefined;
  const bone=path=>path.includes("/head")?[0,-p.neck*flip,0]:
    path==="/right_arm"?rightArm:path==="/left_arm"?leftArm:
    path.includes("right_leg")?[-p.phase,0,0]:path.includes("left_leg")?[p.phase,0,0]:[0,0,0];

  function batch(parts,tex,tint){
    const uv=t.data.armorUV[tex];if(!uv)return;
    const [layer,u,v,w,h]=uv;
    const head=parts.find(row=>row[0]==="/head");
    for(const row of parts){
      const [path]=row,points=row[4], [,px,py,pz]=head&&path.startsWith("/head/")?head:row;
      // ModelPart applies native ZYX to (x, -y, z); the bake stored heights instead of screen Y.
      const [a,b,d]=bone(path),ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b),cd=Math.cos(d),sd=Math.sin(d);
      for(let i=0;i<points.length;i+=20){
        for(let j=0;j<20;j+=5){
          const x=points[i+j]-px,y=py-points[i+j+1],z=points[i+j+2]-pz;
          const yy=y*ca-z*sa, zz=y*sa+z*ca;
          const xx=x*cb+zz*sb, Z=pz-x*sb+zz*cb;
          const X=px+xx*cd-yy*sd, Y=py-xx*sd-yy*cd;
          face[j]=p.x-X*c*flip+Z*s;
          face[j+1]=p.y+rise+Y*flip;
          face[j+2]=p.z-X*s*flip-Z*c;
          face[j+3]=(u+clamped(points[i+j+3],w))/256;
          face[j+4]=(v+clamped(points[i+j+4],h))/256;
        }
        const ux=face[5]-face[0],uy=face[6]-face[1],uz=face[7]-face[2],
          vx=face[10]-face[0],vy=face[11]-face[1],vz=face[12]-face[2],
          nx=uz*vy-uy*vz,ny=ux*vz-uz*vx,nz=uy*vx-ux*vy,len=Math.hypot(nx,ny,nz)||1;
        const shade=Math.min(1,.4+.6*(Math.max(0,.1617*nx+.8085*ny-.5659*nz)+Math.max(0,-.1617*nx+(t.nether?-.8085:.8085)*ny+.5659*nz))/len);
        const layerLight=p.light+.5*(1-shade);
        for(const k of order){
          const j=k*5;submit(face[j],face[j+1],face[j+2],face[j+3],face[j+4],10000+layer,layerLight,tint);
        }
      }
    }
  }

  // Distinct baby base and exception layers (Drowned's overlay, baby villager coat).
  const body=meshes[model.layers[0][0]];
  for(const [mesh,tex] of model.layers)batch(meshes[mesh],tex,flash);
  if(model.coats){
    const kind=(m.villagerData?.type??m.villagerType??"plains").replace(/^minecraft:/,"");
    const hat=m.villagerData?.hatVisible??true;
    batch(hat?body:meshes[model.coatNoHat],model.coats[kind]??model.coats.plains,flash);
  }

  // HumanoidArmorLayer uses HUMANOID_BABY for every slot, including leggings.
  // The vanilla EquipmentLayerRenderer deliberately skips armor trim on this layer.
  for(const i of [1,2,3,0]){
    const stack=m.humanoidEquipment?.[slots[i]],id=itemId(stack);
    if(!id||!t.data.gear[i]?.includes(id))continue;
    const kind=id==="minecraft:turtle_helmet"?"turtle_scute":
      id.replace(/^minecraft:/,"").split("_")[0].replace(/^golden$/,"gold");
    for(const [tex,dyeable,undyed] of materials[kind]??[]){
      const dye=val(stack,"dyed_color"),rgb=dye?.rgb??dye??undyed;
      if(dyeable&&!Number.isInteger(rgb))continue;
      const tint=dyeable?[16,8,0].map(bits=>((rgb>>>bits)&255)/255):undefined;
      batch(meshes[model.armor[i]],tex,tint);
    }
  }

  for(const [slot,stack] of [main,off].entries()){
    const id=itemId(stack);if(air(id))continue;
    const left=!!m.leftHanded!==(slot===1),sign=left?-1:1,key=id.replace(/^minecraft:/,""),
      arm=body.find(row=>row[0]===(left?"/left_arm":"/right_arm")),
      pose=handPoses[handPoseIds[key]]?.[left?1:0];
    if(!arm||!pose)continue;
    const [,px,py,pz]=arm,[a,b,d]=left?leftArm:rightArm,[tr,rot,sc]=pose;
    const matrix=new DOMMatrix().rotateSelf(0,0,d/rad).rotateSelf(0,b/rad,0).rotateSelf(a/rad,0,0)
      .rotateSelf(-90,0,0).rotateSelf(0,180,0)
      // ItemInHandLayer.useBabyOffset: no lateral grip shift, 1 pixel down, 4.5 forward.
      .translateSelf(0,1/16,-4.5/16)
      .translateSelf(sign*tr[0]/16,tr[1]/16,tr[2]/16)
      .rotateSelf(rot[0],0,0).rotateSelf(0,sign*rot[1],0).rotateSelf(0,0,sign*rot[2]).scaleSelf(...sc);
    const original=useNativeHandSprite(t,key);
    let mesh=original?.mesh??t.bakedItem(id);
    if(!mesh){
      const texture=t.data.ranged[id]?.layers[0]??"item/"+key,layer=t.data.textures.indexOf(texture);
      if(layer<0||!t.images[texture])continue;
      mesh=t.itemGeometry(layer);
    }
    for(const [x,y,z,u,v,layer,shade=1,tint] of mesh){
      const q=matrix.transformPoint({x,y,z});
      const U=original?clamped(u,original.w)/128:u,V=original?clamped(v,original.h)/128:v;
      submit(...locate(px+q.x,py-q.y,pz+q.z),U,V,original?.layer??layer,p.light+.5*(1-shade),tint);
    }
  }
  return true;
}
