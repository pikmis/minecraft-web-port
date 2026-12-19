// Exact default milk item components and 26.4 consume phase; no general potion system.
export const MILK="minecraft:milk_bucket";
export const MILK_TICKS=32;
const EMPTY="minecraft:bucket";
const item=(w,left)=>left?w.equipment[4]:{id:w.hotbar[w.slot],n:w.counts[w.slot],components:w.components[w.slot]};
const milk=stack=>stack?.id===MILK&&stack.n>0;
const plain=stack=>stack?.id===EMPTY&&stack.n>0&&!Object.keys(stack.components??{}).length;
const bucket=()=>({id:EMPTY,n:1,damage:0,components:null});
function putMain(w,slot){
 w.hotbar[slot]=EMPTY;w.counts[slot]=1;w.components[slot]=null;w.damage[slot]=0;
}
function addBucket(w){
 const max=w.data.stats[EMPTY]?.[0]??16;
 function mergeMain(slot){
   if(w.hotbar[slot]!==EMPTY||w.counts[slot]<=0||w.counts[slot]>=max||Object.keys(w.components[slot]??{}).length)return false;
   w.counts[slot]++;return true;
 }
 if(mergeMain(w.slot))return true;
 const off=w.equipment[4];
 if(plain(off)&&off.n<max){off.n++;return true;}
 for(let i=0;i<w.hotbar.length;i++)if(i!==w.slot&&mergeMain(i))return true;
 for(const v of w.storage)if(plain(v)&&v.n<max){v.n++;return true;}
 const freeHotbar=w.hotbar.indexOf(null);
 if(freeHotbar>=0){putMain(w,freeHotbar);return true;}
 const freeStorage=w.storage.indexOf(null);
 if(freeStorage>=0){w.storage[freeStorage]=bucket();return true;}
 return false;
}
function dropBucket(w,rng){
 const yaw=w.yaw*Math.PI/180,pitch=w.pitch*Math.PI/180;
 const heading=rng()*Math.PI*2,power=rng()*.02;
 w.drops.push({id:EMPTY,x:w.x,y:w.y+w.eyeHeight-.3,z:w.z,
   dx:-Math.sin(yaw)*Math.cos(pitch)*.3+Math.cos(heading)*power,
   dy:-Math.sin(pitch)*.3+.1+(rng()-rng())*.1,
   dz:Math.cos(yaw)*Math.cos(pitch)*.3+Math.sin(heading)*power,age:0,pickupDelay:40,bob:rng()*Math.PI*2});
}
export function beginMilk(w,left){
 if(w.pull||w.eating||w.health<=0||!milk(item(w,left)))return false;
 w.pull={id:MILK,left,slot:w.slot,ticks:0};
 return true;
}
export function tickMilk(w,state,rng=Math.random){
 if(state!==w.pull||state?.id!==MILK)return false;
 const stack=item(w,state.left);
 if(w.health<=0||w.held!==2||w.slot!==state.slot||!milk(stack)){
   w.stopUse();
   return false;
 }
 const currentSound=()=>w.localSound("entity.generic.drink",[w.x,w.y,w.z],.5,.9+.1*rng());
 if(state.ticks>Math.floor(MILK_TICKS*.21875)&&(MILK_TICKS-state.ticks)%4===0)currentSound();
 if(++state.ticks<MILK_TICKS)return false;
 currentSound();
 // All active effects: not only negative arrows. Preserve HP, exhaustion and food already spent.
 w.statusEffects={};
 w.hungerTicks=0;w.strongHungerTicks=0;
 if(!w.creative){
   if(stack.n===1){
     if(state.left)w.equipment[4]=bucket();
     else putMain(w,w.slot);
   }else{
     if(state.left)stack.n--;else w.counts[w.slot]--;
     if(!addBucket(w))dropBucket(w,rng);
   }
 }
 w.pull=null;
 return true;
}
