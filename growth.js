export const isGrowable = id => !!id && (id.endsWith("_sapling") || id === "minecraft:brown_mushroom" || id === "minecraft:red_mushroom");

export function indexGrowable(t, x, y, z, id) {
  const sections = t.growSections ??= new Map();
  const key = [x >> 4, y >> 4, z >> 4].join();
  const i = (x & 15) | ((z & 15) << 4) | ((y & 15) << 8);
  let entries = sections.get(key);
  if (!isGrowable(id)) {
    if (entries?.delete(i) && !entries.size) sections.delete(key);
    return;
  }
  if (!entries) sections.set(key, entries = new Map());
  entries.set(i, [x, y, z]);
}

export function restoreGrowables(t) {
  t.growSections = new Map();
  for (const changes of t.edits.values())
    for (const [key, id] of changes)
      if (isGrowable(id)) indexGrowable(t, ...key.split(",").map(Number), id);
}

function clearAbove(t, x, y, z, h) {
  for (let dy = 1; dy <= h; dy++) {
    const b = t.block(x, y + dy, z);
    if (b !== "minecraft:air" && !b.endsWith("_leaves")) return false;
  }
  return y + h < t.maxY;
}

export function growPlant(t, x, y, z) {
  const id = t.block(x, y, z);
  if (!isGrowable(id)) return false;

  if (id.endsWith("_sapling")) {
    const wood = id.slice(10, -8);
    const log = "minecraft:" + wood + "_log";
    const leaves = "minecraft:" + wood + "_leaves";
    const height = 4 + Math.floor(Math.random() * 3);
    if (!clearAbove(t, x, y, z, height + 1)) return false;
    t.setBlock(x, y, z, "minecraft:air", true);
    if (t.block(x, y - 1, z) === "minecraft:grass_block" || t.block(x, y - 1, z) === "minecraft:farmland") {
      t.setBlock(x, y - 1, z, "minecraft:dirt", true);
    }
    for (let dy = 0; dy < height; dy++) t.setBlock(x, y + dy, z, log, true);
    for (let dy = height - 2; dy <= height + 1; dy++) {
      const r = dy >= height ? 1 : 2;
      for (let dx = -r; dx <= r; dx++) {
        for (let dz = -r; dz <= r; dz++) {
          if (Math.abs(dx) === r && Math.abs(dz) === r && (dy === height + 1 || Math.random() < 0.5)) continue;
          if (t.block(x + dx, y + dy, z + dz) === "minecraft:air") {
            t.setBlock(x + dx, y + dy, z + dz, leaves, true);
          }
        }
      }
    }
    t.patchBlock(x, y, z);
    return true;
  }

  // Brown or red mushroom -> giant mushroom
  const height = 5;
  if (!clearAbove(t, x, y, z, height)) return false;
  const cap = id === "minecraft:brown_mushroom" ? "minecraft:brown_mushroom_block" : "minecraft:red_mushroom_block";
  t.setBlock(x, y, z, "minecraft:air", true);
  for (let dy = 0; dy < height; dy++) t.setBlock(x, y + dy, z, "minecraft:mushroom_stem", true);
  if (id === "minecraft:brown_mushroom") {
    for (let dx = -3; dx <= 3; dx++) {
      for (let dz = -3; dz <= 3; dz++) {
        if (Math.abs(dx) === 3 && Math.abs(dz) === 3) continue;
        if (t.block(x + dx, y + height, z + dz) === "minecraft:air") {
          t.setBlock(x + dx, y + height, z + dz, cap, true);
        }
      }
    }
  } else {
    for (let dy = height - 2; dy <= height; dy++) {
      const r = dy === height ? 1 : 2;
      for (let dx = -r; dx <= r; dx++) {
        for (let dz = -r; dz <= r; dz++) {
          if (dy < height && Math.abs(dx) === r && Math.abs(dz) === r) continue;
          if (dy === height || Math.abs(dx) === r || Math.abs(dz) === r) {
            if (t.block(x + dx, y + dy, z + dz) === "minecraft:air") {
              t.setBlock(x + dx, y + dy, z + dz, cap, true);
            }
          }
        }
      }
    }
  }
  t.patchBlock(x, y, z);
  return true;
}

export function tickGrowables(t) {
  for (const [key, entries] of t.growSections ?? []) {
    const [cx, , cz] = key.split(",");
    if (!t.chunks.has(cx + "," + cz)) continue;
    for (let i = 0; i < 3; i++) {
      const cell = entries.get(Math.floor(Math.random() * 4096));
      if (cell && Math.random() < 0.05) growPlant(t, ...cell);
    }
  }
}
