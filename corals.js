import { fullFace } from "./shaped-blocks.js";

const dirs = [["down", [0, -1, 0]], ["up", [0, 1, 0]], ["north", [0, 0, -1]], ["south", [0, 0, 1]], ["west", [-1, 0, 0]], ["east", [1, 0, 0]]];

export const isCoralBlock = id => !!id?.endsWith("_coral_block");
export const isCoralPlant = id => !!id && (id.endsWith("_coral") || id.endsWith("_coral_fan") || id.endsWith("_coral_wall_fan"));
export const isLiveCoral = id => !!id && !id.startsWith("minecraft:dead_") && (isCoralBlock(id) || isCoralPlant(id));

export function coralBoxes(t, x, y, z, id, pose) {
  if (id.endsWith("_coral")) return [[2 / 16, 0, 2 / 16, 14 / 16, 15 / 16, 14 / 16]];
  if (id.endsWith("_coral_fan")) return [[2 / 16, 0, 2 / 16, 14 / 16, 4 / 16, 14 / 16]];
  const state = pose ?? t.blockStateEdits?.get([x, y, z].join()) ?? t.noise?.nativeState?.(x, y, z);
  const f = /facing=([a-z]+)/.exec(state?.properties)?.[1] ?? "north";
  return f === "north" ? [[0, 4 / 16, 5 / 16, 1, 12 / 16, 1]]
    : f === "south" ? [[0, 4 / 16, 0, 1, 12 / 16, 11 / 16]]
    : f === "east" ? [[0, 4 / 16, 0, 11 / 16, 12 / 16, 1]]
    : [[5 / 16, 4 / 16, 0, 1, 12 / 16, 1]];
}

export function placeCoral(t, id, cell, hit, replacingWater) {
  const [x, y, z] = cell;
  const wl = ",waterlogged=" + Boolean(replacingWater);
  if (id.endsWith("_coral")) {
    return fullFace(t, x, y - 1, z, t.block(x, y - 1, z), true)
      ? { id, state: { id, properties: "waterlogged=" + Boolean(replacingWater) } }
      : null;
  }
  const [dx, dy, dz] = hit.before.map((v, i) => v - hit.cell[i]);
  if (dy === 0) {
    const face = dx > 0 ? "east" : dx < 0 ? "west" : dz > 0 ? "south" : "north";
    if (fullFace(t, x - dx, y, z - dz, t.block(x - dx, y, z - dz))) {
      const wallId = id.slice(0, -4) + "_wall_fan";
      return { id: wallId, state: { id: wallId, properties: "facing=" + face + wl } };
    }
  }
  return fullFace(t, x, y - 1, z, t.block(x, y - 1, z), true)
    ? { id, state: { id, properties: "waterlogged=" + Boolean(replacingWater) } }
    : null;
}

export function scanCoralWater(t, x, y, z, id) {
  if (isCoralPlant(id) && t.blockStateEdits?.get([x, y, z].join())?.properties?.includes("waterlogged=true")) return true;
  for (const [, [dx, dy, dz]] of dirs) {
    const nx = x + dx, ny = y + dy, nz = z + dz;
    if (t.block(nx, ny, nz) === "minecraft:water" || t.blockStateEdits?.get([nx, ny, nz].join())?.properties?.includes("waterlogged=true")) return true;
  }
  return false;
}

export function scheduleCoralDie(t, x, y, z) {
  t.coralDieTicks ??= new Map();
  for (const [cx, cy, cz] of [[x, y, z], ...dirs.map(([, [dx, dy, dz]]) => [x + dx, y + dy, z + dz])]) {
    const cid = t.block(cx, cy, cz);
    if (!isLiveCoral(cid) || scanCoralWater(t, cx, cy, cz, cid)) continue;
    const key = [cx, cy, cz].join();
    if (!t.coralDieTicks.has(key)) {
      t.coralDieTicks.set(key, { x: cx, y: cy, z: cz, id: cid, due: t.time + 60 + Math.floor(Math.random() * 40) });
    }
  }
}

export function restoreCorals(t) {
  t.coralDieTicks = new Map();
  for (const changes of t.edits.values())
    for (const [key, id] of changes)
      if (isLiveCoral(id)) scheduleCoralDie(t, ...key.split(",").map(Number));
}

export function tickCorals(t) {
  if (!t.coralDieTicks?.size) return;
  for (const [key, ev] of t.coralDieTicks) {
    if (ev.due > t.time || !t.chunks.has((ev.x >> 4) + "," + (ev.z >> 4))) continue;
    t.coralDieTicks.delete(key);
    const current = t.block(ev.x, ev.y, ev.z);
    if (current !== ev.id || scanCoralWater(t, ev.x, ev.y, ev.z, current)) continue;
    const dead = "minecraft:dead_" + current.slice(10);
    const prevState = t.blockStateEdits.get(key) ?? t.noise?.nativeState?.(ev.x, ev.y, ev.z);
    const facing = /facing=([a-z]+)/.exec(prevState?.properties)?.[1];
    const nextState = current.endsWith("_wall_fan")
      ? { id: dead, properties: "facing=" + (facing ?? "north") + ",waterlogged=false" }
      : isCoralPlant(dead) ? { id: dead, properties: "waterlogged=false" } : null;
    t.setBlock(ev.x, ev.y, ev.z, dead, true, undefined, undefined, nextState);
    t.patchBlock(ev.x, ev.y, ev.z);
  }
}

export function checkCoralSupport(t, x, y, z) {
  const top = t.block(x, y + 1, z);
  if ((top.endsWith("_coral") || top.endsWith("_coral_fan")) && !fullFace(t, x, y, z, t.block(x, y, z), true)) {
    t.setBlock(x, y + 1, z, "minecraft:air", true);
  }
  for (const [name, [dx, dy, dz]] of dirs) {
    if (dy) continue;
    const nx = x + dx, nz = z + dz, other = t.block(nx, y, nz);
    if (!other.endsWith("_coral_wall_fan")) continue;
    const state = t.blockStateEdits?.get([nx, y, nz].join()) ?? t.noise?.nativeState?.(nx, y, nz);
    if (state?.properties?.includes("facing=" + name) && !fullFace(t, x, y, z, t.block(x, y, z))) {
      t.setBlock(nx, y, nz, "minecraft:air", true);
    }
  }
}
