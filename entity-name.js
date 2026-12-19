// NameTagItem, Mob persistence, and EntityRenderer's targeted name attachment.
const customNameId="minecraft:name_tag";
export function nameText(value,lang={},depth=0){
  if(value==null||depth>16)return "";
  if(typeof value==="string"||typeof value==="number"||typeof value==="boolean")return String(value);
  const text=v=>nameText(v,lang,depth+1);
  if(Array.isArray(value))return value.map(text).join("");
  if(typeof value!=="object")return "";
  let base="";
  if(value.text!=null)base=String(value.text);
  else if(value.translate){
    const from=lang[value.translate]??value.fallback??value.translate;
    let next=0;
    base=String(from).replace(/%%|%(?:(\d+)\$)?s/g,(all,index)=>all==="%%"?"%":text(value.with?.[index?Number(index)-1:next++]));
  }else if(value.keybind)base=lang[value.keybind]??value.keybind;
  return base+(Array.isArray(value.extra)?value.extra.map(text).join(""):"");
}
export function nameTag(t,target,left=false){
  if(!target||target.health<=0)return false;
  const slot=t.slot,stack=left?t.equipment[4]:{id:t.hotbar[slot],n:t.counts[slot],components:t.components[slot]};
  if(stack?.id!==customNameId||!(stack.n>0))return false;
  const name=stack.components?.custom_name??stack.components?.["minecraft:custom_name"];
  if(name==null)return false;
  target.customName=structuredClone(name);
  if(target.species)target.persistenceRequired=true;
  if(!t.creative){
    if(left){if(--stack.n<=0)t.equipment[4]=null;}
    else if(--t.counts[slot]<=0){
      t.hotbar[slot]=null;t.components[slot]=null;t.damage[slot]=0;
    }
  }
  t.swingStart=t.time;
  if(t.viewState)t.viewState[left?"offHeight":"height"]=0;
  return true;
}
export function upsideDown(name){return name==="Dinnerbone"||name==="Grumm";}
export function entityNameProjection(t,hit,view){
  // Normal mobs only submit their name when the crosshair picks them.
  // Armor stands instead require the separate native customNameVisible flag.
  if(!t.animals.active.some(m=>m.customName!=null)&&
     !t.placedEntities.some(m=>m.id==="minecraft:armor_stand"&&m.customNameVisible&&m.customName!=null))return null;
  const placed=t.pickPlaced(hit?.distance),m=t.pickAnimal(Math.min(hit?.distance??Infinity,placed?.distance??Infinity));
  const e=m??placed?.entity;
  if(!e||e.customName==null||!m&&(e.id!=="minecraft:armor_stand"||!e.customNameVisible))return null;
  const {eye,part,forward,up,right,motion,slope,aspect}=view;
  const mix=(from,to)=>from==null?to:from+(to-from)*part;
  const h=m?m.h*(m.baby?.5:1):1.975;
  const pos=[mix(e.ox,e.x),mix(m?e.oy:e.oldY,e.y)+h+.27,mix(e.oz,e.z)];
  const d=pos.map((v,i)=>v-eye[i]);
  const dot=v=>v.reduce((sum,c,i)=>sum+c*d[i],0);
  const p=motion.transformPoint({x:dot(right),y:dot(up),z:-dot(forward)});
  const z=-p.z;
  if(z<=.1)return null;
  const nx=p.x/(aspect*slope*z),ny=p.y/(slope*z);
  if(Math.abs(nx)>1||Math.abs(ny)>1)return null;
  return {x:.5+nx*.5,y:.5-ny*.5,scale:.025/(2*slope*z),name:e.customName};
}
