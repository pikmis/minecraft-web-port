// Vanilla 26.4 ZombieGroupData age semantics, not a spawn scheduler.
// Use one new initializer per ordinary-zombie NATURAL group. Call it for accepted
// members only, at entity creation, after the position passed the spawn checks.
import {initMobSpawnAge,mobAgeStats} from "./mob-age-worker.js";

export function createZombieGroupAge(random=()=>Math.random()){
  let isBaby;
  return (m,type)=>{
    if(!type||m.species!=="zombie"||Object.hasOwn(m,"baby"))return false;
    if(isBaby===undefined){
      isBaby=initMobSpawnAge(m,"night",random);
    }else if(isBaby){
      m.baby=true;
      const stats=mobAgeStats(m,type);
      m.w=stats.w;m.h=stats.h;
    }
    // True means the age of this member has been assigned, even for an adult.
    return true;
  };
}
