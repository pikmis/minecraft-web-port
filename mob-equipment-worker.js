// Java 26.4 HumanoidArmorLayer, ItemInHandLayer, SkeletonModel.translateToHand.
// Data is baked from this checkout's Minecraft client. The caller retains ownership
// of AI, spawning ages, attack/loot/enchantment rolls and the existing drawn-bow path.
import {armorMeshes,bySpecies,handPoses,handPoseIds,nativeSprites} from "./mob-equipment-worker-data.js";
import {generatedHandMesh} from "./native-held-item.js";
const slots=["head","chest","legs","feet"], pieces=["helmet","chestplate","leggings","boots"];
const skeletons=new Set(["skeleton","stray","parched","bogged","wither_skeleton"]);
const raised=new Set(["zombie","husk","zombie_villager","drowned","giant"]);
const order=[0,1,2,2,3,0],rad=Math.PI/180;
const idOf=s=>typeof s==="string"?s:s?.id;
const own=(o,k)=>o&&Object.hasOwn(o,k);
const stack=id=>({id:"minecraft:"+id,n:1});
const comp=(s,k)=>s?.components?.["minecraft:"+k]??s?.components?.[k];
const constantMain={wither_skeleton:"stone_sword",piglin_brute:"golden_axe"};

// Only call for NEW entities, never on a tick/save load; no implicit gear rolls on render.
export function initMobEquipment(m,reason,random=Math.random){
  if(own(m,"mainHand")||m.humanoidEquipment||reason==="breed"||m.baby)return;
  if(constantMain[m.species])m.mainHand=stack(constantMain[m.species]);
  else if(m.species==="zombified_piglin")m.mainHand=stack(random()<1/20?"golden_spear":"golden_sword");
  else if(m.species==="piglin"){
    // Piglin.finalizeSpawn, createSpawnWeapon and maybeWearArmor, for existing adult spawns.
    if(reason!=="structure")m.mainHand=stack(random()<.5?"crossbow":random()<.1?"golden_spear":"golden_sword");
    for(let i=0;i<4;i++)if(random()<.1)(m.humanoidEquipment??={})[slots[i]]=stack("golden_"+pieces[i]);
  }
}
function mainItem(m){
  if(own(m,"mainHand"))return m.mainHand;
  if(own(m.humanoidEquipment,"mainhand"))return m.humanoidEquipment.mainhand;
  if(skeletons.has(m.species)&&m.species!=="wither_skeleton")return "minecraft:bow";
  return constantMain[m.species]?"minecraft:"+constantMain[m.species]:null;
}
export function legacyMobBow(m){return !m.leftHanded&&idOf(mainItem(m))==="minecraft:bow";}
const cache=new Map();
function originalSprite(t,key){
  const def=nativeSprites[key];
  if(!def||!t.decorationTextures)return;
  let cached=cache.get(key);
  if(!cached){
    const [w,h,palette,str]=def,indices=atob(str),pixels=new Uint8Array(w*h*4);
    for(let i=0;i<indices.length;i++)pixels.set(palette[indices.charCodeAt(i)],i*4);
    cached={w,h,pixels,mesh:generatedHandMesh(pixels,w,h,0)};
    cache.set(key,cached);
  }
  const {w,h,pixels,mesh}=cached,layer=t.decorationTextures.tile("mob-equipment-worker/sprite/"+key,0,()=>[w,h,pixels]);
  return layer<0?null:{mesh,layer:20000+layer,w,h};
}
function angle(m,path,p){
  if(p.archer&&path.endsWith("_arm"))return -(path==="/right_arm"?p.bowAngle:m.drawing?-Math.PI/2:p.phase);
  if(raised.has(m.species)&&path.endsWith("_arm"))return Math.PI/2;
  if(path.includes("leg"))return path.includes("right_leg")?p.phase:-p.phase;
  return 0;
}
function hands(t,m,p,submit){
  const pair=[mainItem(m),own(m,"offHand")?m.offHand:m.humanoidEquipment?.offhand];
  for(let i=0;i<2;i++){
    const s=pair[i], id=idOf(s);
    if(!id||id==="minecraft:air"||(i===0&&p.archer&&legacyMobBow(m)))continue;
    const left=!!m.leftHanded!==(i===1),sign=left?-1:1, key=id.replace(/^minecraft:/,"");
    const parts=t.data.mobs.models[t.data.mobs.types[m.species]?.layers?.[0]?.[0]];
    const path=left?"/left_arm":"/right_arm",arm=parts?.find(row=>row[0]===path);
    const pose=handPoses[handPoseIds[key]]?.[left?1:0];
    if(!arm||!pose)continue;
    const rootScale=Math.abs(arm[1])*16/5; // root LayerDefinition scale is already baked into each pivot
    if(!rootScale)continue;
    const [tr,rot,sc]=pose, [px,py,pz]=arm.slice(1,4);
    let matrix=new DOMMatrix().translateSelf(p.x,p.y,p.z).rotateSelf(0,-p.dir/rad,0);
    if(p.inverted)matrix.translateSelf(0,p.flippedHeight,0).rotateSelf(0,0,180);
    matrix.scaleSelf(-p.modelScale,-p.modelScale,p.modelScale)
      .translateSelf(px+(skeletons.has(m.species)?sign*rootScale/16:0),-py,-pz)
      .rotateSelf(-angle(m,path,p)/rad,0,0).scaleSelf(rootScale,rootScale,rootScale)
      .rotateSelf(-90,0,0).rotateSelf(0,180,0)
      .translateSelf(sign/16,2/16,-10/16)
      .translateSelf(sign*tr[0]/16,tr[1]/16,tr[2]/16)
      .rotateSelf(rot[0],0,0).rotateSelf(0,sign*rot[1],0).rotateSelf(0,0,sign*rot[2]).scaleSelf(...sc);
    const original=originalSprite(t,key);
    let mesh=original?.mesh??t.bakedItem(id);
    if(!mesh){
      const texture=t.data.ranged[id]?.layers[0]??"item/"+key,layer=t.data.textures.indexOf(texture);
      if(layer<0)continue;
      mesh=t.itemGeometry(layer);
    }
    for(const [a,b,c,u,v,layer,shade=1,tint] of mesh){
      const xyz=matrix.transformPoint({x:a,y:b,z:c});
      const U=original?Math.max(.5,Math.min(original.w-.5,u*original.w))/128:u;
      const V=original?Math.max(.5,Math.min(original.h-.5,v*original.h))/128:v;
      submit(xyz.x,xyz.y,xyz.z,U,V,original?.layer??layer,p.light+.5*(1-shade),tint);
    }
  }
}
function renderArmor(t,m,p,submit,set){
  const eq=m.humanoidEquipment??{}, C=Math.cos(p.dir),S=Math.sin(p.dir);
  const xsign=p.inverted?-1:1,ysign=p.inverted?-1:1;
  const face=new Float64Array(20);
  function batch(parts,[layer,tx,ty,w,h],sheet,tint){
    for(const [path,px,py,pz,points] of parts){
      const a=angle(m,path,p),ca=Math.cos(a),sa=Math.sin(a);
      const n=path.includes("head")?p.neck*xsign:0,ch=Math.cos(n),sh=Math.sin(n);
      for(let i=0;i<points.length;i+=20){
        for(let j=0;j<20;j+=5){
          const X=points[i+j]-px,Y=points[i+j+1]-py,Z=points[i+j+2]-pz;
          const localX=px+X*ch-Z*sh,localZ=pz+(X*sh+Z*ch)*ca-Y*sa;
          face[j]=p.x+(-localX*C*xsign+localZ*S)*p.modelScale;
          face[j+1]=p.y+(p.inverted?p.flippedHeight:0)+(py+Y*ca+Z*sa)*p.modelScale*ysign;
          face[j+2]=p.z+(-localX*S*xsign-localZ*C)*p.modelScale;
          face[j+3]=(tx+Math.max(.5,Math.min(w-.5,points[i+j+3]*w)))/sheet;
          face[j+4]=(ty+Math.max(.5,Math.min(h-.5,points[i+j+4]*h)))/sheet;
        }
        const ux=face[5]-face[0],uy=face[6]-face[1],uz=face[7]-face[2],
          vx=face[10]-face[0],vy=face[11]-face[1],vz=face[12]-face[2],
          nx=uz*vy-uy*vz,ny=ux*vz-uz*vx,nz=uy*vx-ux*vy,len=Math.hypot(nx,ny,nz)||1;
        const shade=Math.min(1,.4+.6*(Math.max(0,.1617*nx+.8085*ny-.5659*nz)+Math.max(0,-.1617*nx+(t.nether?-.8085:.8085)*ny+.5659*nz))/len);
        for(const k of order){const j=k*5;submit(face[j],face[j+1],face[j+2],face[j+3],face[j+4],(sheet===128?20000:10000)+layer,p.light+.5*(1-shade),tint);}
      }
    }
  }
  for(const i of [1,2,3,0]){ // HumanoidArmorLayer.submit order
    const s=eq[slots[i]],id=idOf(s),parts=armorMeshes[set[pieces[i]]];
    if(!id||!parts||!t.data.gear[i]?.includes(id))continue;
    for(const [resource,undyed] of t.data.armorLayers[id]??[]){
      const texture=t.data.armorUV[resource];if(!texture)continue;
      const dye=comp(s,"dyed_color"),rgb=dye?.rgb??dye??undyed;
      const tint=undyed!=null&&typeof rgb==="number"?[16,8,0].map(bits=>((rgb>>>bits)&255)/255):undefined;
      batch(parts,texture,256,tint);
    }
    const trim=comp(s,"trim");
    if(!trim||!t.decorationTextures)continue;
    let pattern=t.data.trimPatterns[trim.pattern],palette=t.data.trimPalettes[trim.material];if(!pattern||!palette)continue;
    for(const override of t.data.armorOverrides[id]??[]){
      const when=override.when??{};
      if((!when.pattern||when.pattern===trim.pattern)&&(!when.material||when.material===trim.material)){
        if(override.texture)pattern=override.texture.replace(/^minecraft:/,"");
        palette=override.palette?"palettes/"+override.palette.replace(/^minecraft:/,""):null;
        break;
      }
    }
    const tex=t.decorationTextures.trimLayer(t.images,"trims/entity/"+(i===2?"humanoid_leggings":"humanoid")+"/"+pattern,palette);
    if(tex)batch(parts,tex,128);
  }
}
export function drawMobEquipment(t,m,p,submit){
  const set=bySpecies[m.species];if(!set||m.baby)return;
  if(m.humanoidEquipment)renderArmor(t,m,p,submit,set);
  hands(t,m,p,submit);
}
