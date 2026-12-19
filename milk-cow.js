// Java 26.4 AbstractCow.mobInteract + ItemUtils.createFilledResult, cow only.
const BUCKET="minecraft:bucket",MILK="minecraft:milk_bucket";
export const COW_MILK_HANDLED="cow-milk-handled";
const held=(w,left)=>left?w.equipment[4]:{id:w.hotbar[w.slot],n:w.counts[w.slot]};
const emptyBucket=stack=>stack?.id===BUCKET&&stack.n>0;
const available=(w,m)=>m?.species==="cow"&&(m.health??10)>0&&w.animals.all.get(m.spawnId)===m;
const adult=m=>m.baby!==true&&!(m.age<0);
export const hasEmptyBucket=w=>emptyBucket(held(w,false))||emptyBucket(held(w,true));
export function findMilkTarget(w,blockHit){
 if(!hasEmptyBucket(w))return null;
 const target=w.pickAnimal(blockHit?.distance);
 return available(w,target)?target:null;
}
const stack=()=>({id:MILK,n:1,damage:0,components:null});
const regular=c=>!c||Object.keys(c).length===0;
function containsMilk(w){
 return w.hotbar.some((id,i)=>id===MILK&&w.counts[i]>0&&regular(w.components[i]))||
   [w.storage,w.equipment].some(items=>items.some(s=>s?.id===MILK&&s.n>0&&regular(s.components)));
}
function storeMilk(w,i){
 w.hotbar[i]=MILK;w.counts[i]=1;w.damage[i]=0;w.components[i]=null;
}
function addMilk(w){
 const slot=w.hotbar.indexOf(null);
 if(slot>=0){storeMilk(w,slot);return true;}
 const index=w.storage.indexOf(null);
 if(index>=0){w.storage[index]=stack();return true;}
 return false;
}
function dropMilk(w,rng){
 const yaw=w.yaw*Math.PI/180,pitch=w.pitch*Math.PI/180;
 const heading=rng()*Math.PI*2,power=rng()*.02;
 w.drops.push({id:MILK,x:w.x,y:w.y+w.eyeHeight-.3,z:w.z,
   dx:-Math.sin(yaw)*Math.cos(pitch)*.3+Math.cos(heading)*power,
   dy:-Math.sin(pitch)*.3+.1+(rng()-rng())*.1,
   dz:Math.cos(yaw)*Math.cos(pitch)*.3+Math.sin(heading)*power,
   age:0,pickupDelay:40,bob:rng()*Math.PI*2});
}
export function collectCowMilk(w,m,left,rng=Math.random){
 const heldStack=held(w,left);
 if(!emptyBucket(heldStack)||!available(w,m)||!adult(m))return false;
 w.localSound("entity.cow.milk",[w.x,w.y,w.z],1,1);
 if(w.creative){
   if(!containsMilk(w))addMilk(w);
 }else if(heldStack.n===1){
   if(left)w.equipment[4]=stack();
   else storeMilk(w,w.slot);
 }else{
   if(left)heldStack.n--;else w.counts[w.slot]--;
   if(!addMilk(w))dropMilk(w,rng);
 }
 w.swingStart=w.time;
 w.viewState[left?"offHeight":"height"]=0;
 return true;
}
