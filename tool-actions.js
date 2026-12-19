import { treatCopper } from "./copper.js";
import { gateSupported } from "./fence-gates.js";
import { isIndented, isCampfire } from "./shaped-blocks.js";

const dirs = ["north", "east", "south", "west"];

export function damageTool(t, left, id) {
  if (t.creative) return;
  const max = t.data.stats[id]?.[1];
  if (!max) return;
  const stack = left ? t.equipment[4] : { damage: t.damage[t.slot], components: t.components[t.slot] };
  if (stack?.components?.["minecraft:unbreakable"]) return;
  const next = (stack.damage ?? 0) + 1;
  const broken = next >= max;
  if (left) {
    if (broken) t.equipment[4] = null;
    else stack.damage = next;
  } else {
    t.damage[t.slot] = broken ? 0 : next;
    if (broken) {
      t.hotbar[t.slot] = t.components[t.slot] = null;
      t.counts[t.slot] = 0;
    }
  }
}

export function indentedCanSurvive(t, x, y, z, id) {
  const above = t.block(x, y + 1, z);
  return !t.supportCube(above) || (id === "minecraft:dirt_path" && gateSupported(t.data, above));
}

export function updateIndentedBelow(t, x, y, z) {
  const below = t.block(x, y - 1, z);
  if (!isIndented(below) || indentedCanSurvive(t, x, y - 1, z, below)) return;
  t.setBlock(x, y - 1, z, "minecraft:dirt", true);
  if (t.x + 0.3 > x && t.x - 0.3 < x + 1 && t.z + 0.3 > z && t.z - 0.3 < z + 1 && t.y < y && t.y + t.bodyHeight > y - 1) {
    t.y = y;
  }
}

export function indexFarmland(t, x, y, z, id) {
  const sections = t.farmlandSections ??= new Map();
  const key = [x >> 4, y >> 4, z >> 4].join();
  const i = (x & 15) | ((z & 15) << 4) | ((y & 15) << 8);
  let entries = sections.get(key);
  if (id !== "minecraft:farmland") {
    if (entries?.delete(i) && !entries.size) sections.delete(key);
    return;
  }
  if (!entries) sections.set(key, entries = new Map());
  entries.set(i, [x, y, z]);
}

export function restoreFarmland(t) {
  t.farmlandSections = new Map();
  for (const changes of t.edits.values())
    for (const [key, id] of changes)
      if (id === "minecraft:farmland") indexFarmland(t, ...key.split(",").map(Number), id);
}

function nearWater(t, x, y, z) {
  for (let dx = -4; dx <= 4; dx++)
    for (let dy = 0; dy <= 1; dy++)
      for (let dz = -4; dz <= 4; dz++)
        if (t.block(x + dx, y + dy, z + dz) === "minecraft:water") return true;
  return false;
}

export function randomTickFarmland(t, cell) {
  const [x, y, z] = cell;
  if (t.block(x, y, z) !== "minecraft:farmland") return false;
  const key = cell.join();
  const prop = t.blockStateEdits.get(key)?.properties ?? "moisture=0";
  const moisture = Number(/moisture=([0-7])/.exec(prop)?.[1] ?? 0);
  const wet = nearWater(t, x, y, z) || (t.weather?.raining && !t.nether && !t.skyBlockedByEdit(x, y + 1, z));
  let next = moisture;
  if (wet) {
    if (moisture >= 7) return false;
    next = 7;
  } else if (moisture > 0) {
    next = moisture - 1;
  } else if (indentedCanSurvive(t, x, y, z, "minecraft:farmland")) {
    t.setBlock(x, y, z, "minecraft:dirt", true);
    t.patchBlock(x, y, z);
    return true;
  } else {
    return false;
  }
  t.blockStateEdits.set(key, { id: "minecraft:farmland", properties: "moisture=" + next });
  t.patchBlock(x, y, z);
  return true;
}

export function tickFarmland(t) {
  for (const [key, entries] of t.farmlandSections ?? []) {
    const [x, , z] = key.split(",");
    if (!t.chunks.has(x + "," + z)) continue;
    for (let i = 0; i < 3; i++) {
      const cell = entries.get(Math.floor(Math.random() * 4096));
      if (cell) randomTickFarmland(t, cell);
    }
  }
}

export function farmlandTrample(t, landing, x, y, z) {
  if (landing !== "minecraft:farmland" || Math.random() >= t.fallDistance - 0.5) return false;
  t.setBlock(x, y, z, "minecraft:dirt", true);
  t.y = Math.max(t.y, y + 1);
  return true;
}

export function applyToolAction(t, hit, left, id, sheep, cow, dyeTarget, orientedState) {
  if (!hit || sheep || cow || dyeTarget) return false;
  if (!left && t.equipment[4]?.id === "minecraft:shield" && !t.crouched) return false;
  const [x, y, z] = hit.cell;
  const [dx, dy, dz] = hit.before.map((v, k) => v - hit.cell[k]);

  if (id.endsWith("_axe")) {
    const stripped = t.data.stripping?.[hit.id];
    if (stripped) {
      const properties = orientedState(t, hit.id, x, y, z).properties;
      t.setBlock(x, y, z, stripped, true, undefined, undefined, { id: stripped, properties });
      t.localSound("item.axe.strip", [x + 0.5, y + 0.5, z + 0.5], 1, 1);
    } else if (!treatCopper(t, hit, id)) {
      return false;
    }
    damageTool(t, left, id);
    t.swingStart = t.time;
    return true;
  }

  if (id.endsWith("_shovel")) {
    if (isCampfire(hit.id)) {
      const st = t.blockStateEdits.get(hit.cell.join());
      if (st?.properties?.includes("lit=true")) {
        t.setBlock(x, y, z, hit.id, true, undefined, undefined, { id: hit.id, properties: st.properties.replace("lit=true", "lit=false") });
        t.patchBlock(x, y, z);
        damageTool(t, left, id);
        t.swingStart = t.time;
        return true;
      }
      return false;
    }
    if (dy === -1 || !t.data.toolTransforms?.flatten?.includes(hit.id) || t.block(x, y + 1, z) !== "minecraft:air") return false;
    t.setBlock(x, y, z, "minecraft:dirt_path", true);
    t.localSound("item.shovel.flatten", [x + 0.5, y + 0.5, z + 0.5], 1, 1);
    damageTool(t, left, id);
    t.swingStart = t.time;
    return true;
  }

  if (id.endsWith("_hoe")) {
    if (hit.id === "minecraft:rooted_dirt") {
      t.setBlock(x, y, z, "minecraft:dirt", true);
      t.drops.push({
        id: "minecraft:hanging_roots",
        x: x + 0.5 + dx * 0.65,
        y: y + 0.5 + dy * 0.65,
        z: z + 0.5 + dz * 0.65,
        age: 0,
        dx: dx * 0.05,
        dy: dy > 0 ? 0.1 : 0.05,
        dz: dz * 0.05,
        bob: 0,
      });
      t.localSound("item.hoe.till", [x + 0.5, y + 0.5, z + 0.5], 1, 1);
      damageTool(t, left, id);
      t.swingStart = t.time;
      return true;
    }
    if (dy === -1 || t.block(x, y + 1, z) !== "minecraft:air") return false;
    if (t.data.toolTransforms?.till?.includes(hit.id)) {
      t.setBlock(x, y, z, "minecraft:farmland", true, undefined, undefined, { id: "minecraft:farmland", properties: "moisture=0" });
    } else if (hit.id === "minecraft:coarse_dirt") {
      t.setBlock(x, y, z, "minecraft:dirt", true);
    } else {
      return false;
    }
    t.localSound("item.hoe.till", [x + 0.5, y + 0.5, z + 0.5], 1, 1);
    damageTool(t, left, id);
    t.swingStart = t.time;
    return true;
  }

  if (id === "minecraft:shears" && hit.id === "minecraft:pumpkin") {
    const dir = dy ? dirs[Math.floor(t.yaw / 90 + 0.5) & 3] : dx > 0 ? "east" : dx < 0 ? "west" : dz > 0 ? "south" : "north";
    const [sx, sz] = dir === "east" ? [1, 0] : dir === "west" ? [-1, 0] : dir === "south" ? [0, 1] : [0, -1];
    t.setBlock(x, y, z, "minecraft:carved_pumpkin", true, undefined, undefined, { id: "minecraft:carved_pumpkin", properties: "facing=" + dir });
    for (let i = 0; i < 4; i++) {
      t.drops.push({
        id: "minecraft:pumpkin_seeds",
        x: x + 0.5 + sx * 0.65,
        y: y + 0.1,
        z: z + 0.5 + sz * 0.65,
        age: 0,
        dx: 0.05 * sx + Math.random() * 0.02,
        dy: 0.05,
        dz: 0.05 * sz + Math.random() * 0.02,
        bob: 0,
      });
    }
    t.localSound("block.pumpkin.carve", [x + 0.5, y + 0.5, z + 0.5], 1, 1);
    damageTool(t, left, id);
    t.swingStart = t.time;
    return true;
  }

  return false;
}
