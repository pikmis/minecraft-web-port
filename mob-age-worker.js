// Zombie.finalizeSpawn, getSpawnAsBabyOdds, setBaby and getDefaultDimensions (Java 26.4).
// Initially only the ordinary zombie and the existing solitary spawn routes.
// Zombie groups, jockeys and equipment rolls are separate systems.
const soloReasons=new Set(["egg","night"]),FLOAT_STATES=0x1000000,BABY_ODDS=Math.fround(.05);
const geometry={w:.49,h:.98,eye:.775};
const zombieBaby=m=>m.species==="zombie"&&m.baby===true;
const cached=new WeakMap();

// This runs once on creation, not when save data or dimensions are restored.
export function initMobSpawnAge(m,reason,random=Math.random){
  if(m.species!=="zombie"||!soloReasons.has(reason)||Object.hasOwn(m,"baby"))return false;
  const roll=Math.floor(random()*FLOAT_STATES)/FLOAT_STATES;
  if(roll>=BABY_ODDS)return false;
  m.baby=true;
  m.w=geometry.w;
  m.h=geometry.h;
  return true;
}

// Zombie extends Monster: its baby flag does not use an AgeableMob growth countdown.
export function hasMobGrowthCountdown(m){
  return !zombieBaby(m);
}

// Keep the shared adult registry unchanged; use Java's transient +50% base-speed modifier.
export function mobAgeStats(m,type){
  if(!type||!zombieBaby(m))return type;
  let baby=cached.get(type);
  if(!baby){
    baby={...type,...geometry,movement_speed:type.movement_speed*1.5};
    cached.set(type,baby);
  }
  return baby;
}
