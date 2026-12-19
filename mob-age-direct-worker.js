// Mob.checkAndHandleImportantInteractions + SpawnEggItem.spawnOffspringFromSpawnEgg, Java 26.4.
// Ordinary zombie eggs on living zombies only; unrelated items still fall through.
import {mobAgeStats} from "./mob-age-worker.js";
const zombie="minecraft:zombie",egg=zombie+"_spawn_egg";
const component=(s,key)=>s?.components?.["minecraft:"+key]??s?.components?.[key];

export function spawnZombieEggOffspring(t,target,left=false){
  if(target?.species!=="zombie"||target.health<=0)return false;
  const i=t.slot,stack=left?t.equipment[4]:{id:t.hotbar[i],n:t.counts[i],components:t.components[i]};
  if(stack?.id!==egg||!(stack.n>0))return false;
  const explicit=component(stack,"entity_data");
  if(explicit?.id!=null&&explicit.id!==zombie&&explicit.id!=="zombie")return false;

  // EntityType.create, not finalizeSpawn. The baby is guaranteed and starts on
  // the clicked mob's exact position, even when the clicked mob is itself young.
  const child=t.animals.spawn("zombie",target.x,target.y,target.z,0,"offspring_egg");
  if(!child)return false;
  child.baby=true;
  const {w,h}=mobAgeStats(child,t.data.mobs.types.zombie);
  child.w=w;child.h=h;
  const name=component(stack,"custom_name"),data=component(stack,"custom_data");
  if(name!=null)child.customName=structuredClone(name);
  if(data!=null)child.customData=structuredClone(data);
  if(!t.creative){
    if(left){if(--stack.n<=0)t.equipment[4]=null;}
    else if(--t.counts[i]<=0){
      t.hotbar[i]=null;t.counts[i]=0;t.components[i]=null;t.damage[i]=0;
    }
  }
  t.swingStart=t.time;
  if(t.viewState)t.viewState[left?"offHeight":"height"]=0;
  return true;
}
