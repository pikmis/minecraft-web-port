// Candidate: Sheep.mobInteract, Sheep.shear, and the 26.4 sheep loot tables.
const woolColors = new Set("white orange magenta light_blue yellow lime pink gray light_gray cyan purple blue brown green red black".split(" "));
export const SHEARS = "minecraft:shears";
export const SHEEP_HANDLED = "sheep-handled";

function woolId(mob) {
  return "minecraft:" + (woolColors.has(mob.color) ? mob.color : "white") + "_wool";
}

function heldShears(scene, left) {
  const item = left ? scene.equipment[4] : {
    id:scene.hotbar[scene.slot], n:scene.counts[scene.slot],
    damage:scene.damage[scene.slot], components:scene.components[scene.slot],
  };
  return item?.id === SHEARS && item.n > 0 ? item : null;
}

function availableSheep(scene, mob) {
  return mob?.species === "sheep" && (mob.health ?? 8) > 0 &&
    scene.animals.all.get(mob.spawnId) === mob;
}

export function findShearTarget(scene, blockHit) {
  if (!heldShears(scene, false) && !heldShears(scene, true)) return null;
  const mob = scene.pickAnimal(blockHit?.distance);
  return availableSheep(scene, mob) ? mob : null;
}

export function shearSheep(scene, mob, left, rng = Math.random) {
  const tool = heldShears(scene, left);
  if (!tool || !availableSheep(scene, mob)) return false;
  // CONSUME: do not fall through to the other hand or the block behind.
  if (mob.sheared === true || mob.baby === true || mob.age < 0) return true;
  const durability = scene.data.stats[SHEARS]?.[1];
  if (!durability || (tool.damage ?? 0) >= durability) return true;
  const {x,y,z}=mob, id=woolId(mob), rolls=1+Math.floor(rng()*3);
  const items = Array.from({length:rolls}, () => ({
    id, x, y:y+1, z, age:0, bob:rng()*Math.PI*2,
    dx:rng()*.2-.1+(rng()-rng())*.1,
    dy:.2+rng()*.05,
    dz:rng()*.2-.1+(rng()-rng())*.1,
  }));
  mob.sheared = true;
  scene.drops.push(...items);
  scene.localSound("entity.sheep.shear", [x,y,z], 1, 1);
  if (!scene.creative && !Object.hasOwn(tool.components ?? {},"minecraft:unbreakable")) {
    const damage=(tool.damage??0)+1;
    if (left) {
      if(damage>=durability) scene.equipment[4]=null;
      else tool.damage=damage;
    } else {
      const slot=scene.slot;
      if(damage>=durability){
        scene.hotbar[slot]=null; scene.damage[slot]=scene.counts[slot]=0;scene.components[slot]=null;
      } else scene.damage[slot]=damage;
    }
  }
  scene.swingStart=scene.time;
  scene.viewState[left?"offHeight":"height"]=0;
  return true;
}

export function sheepDeathDrops(mob, original) {
  if(mob.species!=="sheep")return original;
  if(mob.baby===true || mob.age<0)return [];
  return original.flatMap(([id,min,max]) => id==="minecraft:white_wool"
    ? mob.sheared===true ? [] : [[woolId(mob),min,max]]
    : [[id,min,max]]);
}
