// Java 26.4 Sheep.mobInteract (dye and wool tint only).
const colors=new Set("white orange magenta light_blue yellow lime pink gray light_gray cyan purple blue brown green red black".split(" "));
const IDS=new Map([...colors].map(c=>["minecraft:"+c+"_dye",c]));
const handled="sheep-dye-handled";
export const DYE_HANDLED=handled;
export const isTaggedSheepDye=id=>IDS.has(id);
function item(world,left){
 return left?world.equipment[4]:{id:world.hotbar[world.slot],n:world.counts[world.slot],components:world.components[world.slot]};
}
function knownColor(value){return colors.has(value)?value:"white";}
function available(world,mob){
 return mob?.species==="sheep"&&(mob.health??8)>0&&world.animals.all.get(mob.spawnId)===mob;
}
export function findDyeTarget(world,blockHit){
 if(![false,true].some(left=>{const held=item(world,left);return held?.n>0&&IDS.has(held.id)}))return null;
 const target=world.pickAnimal(blockHit?.distance);
 // The entity owns the ray even when a shorn sheep does not accept dye.
 return available(world,target)?target:null;
}
export function dyeSheep(world,mob,left){
 const stack=item(world,left);
 if(!stack||!(stack.n>0)||!IDS.has(stack.id)||!available(world,mob)||mob.sheared===true)return false;
 const color=Object.hasOwn(stack.components??{},"minecraft:dye")?stack.components["minecraft:dye"]:IDS.get(stack.id);
 if(!colors.has(color)||knownColor(mob.color)===color)return true; // CONSUME without swing, sound, or an alternate hand.
 mob.color=color;
 world.localSound("item.dye.use",[mob.x,mob.y,mob.z],1,1);
 if(!world.creative){
   if(left){
     if(--stack.n<=0)world.equipment[4]=null;
   } else{
     const s=world.slot;
     if(--world.counts[s]<=0){
       world.hotbar[s]=null;world.counts[s]=0;world.damage[s]=0;world.components[s]=null;
     }
   }
 }
 world.swingStart=world.time;
 world.viewState[left?"offHeight":"height"]=0;
 return true;
}
function tint(rgb,color){
 if(color==="white")return [230/255,230/255,230/255];
 const raw=rgb[color];
 if(!Number.isInteger(raw))return [1,1,1];
 return [16,8,0].map(shift=>Math.floor((raw>>>shift&255)*.75)/255);
}
const rainbow=[...colors];
export function sheepWoolTint(rgb,mob,name="",age=0){
 if(name!=="jeb_")return tint(rgb,knownColor(mob.color));
 const step=Math.floor(age/25),alpha=Math.fround((age%25)/25);
 const a=tint(rgb,rainbow[step%16]),b=tint(rgb,rainbow[(step+1)%16]);
 return a.map((v,i)=>Math.floor(Math.round(v*255)+Math.fround(alpha*(Math.round(b[i]*255)-Math.round(v*255))))/255);
}
