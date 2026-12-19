import { isLightningRod } from "./shaped-blocks.js";

export function findLightningRod(t, tx, tz) {
  let best = null, bestDist = 128 * 128 + 1;
  for (const [key, state] of t.blockStateEdits ?? []) {
    if (!isLightningRod(state?.id)) continue;
    const [x, y, z] = key.split(",").map(Number);
    if (t.block(x, y, z) !== state.id) continue;
    const d2 = (x - tx) * (x - tx) + (z - tz) * (z - tz);
    if (d2 <= 128 * 128 && d2 < bestDist && !t.skyBlockedByEdit(x, y + 1, z)) {
      bestDist = d2;
      best = [x, y, z];
    }
  }
  return best;
}

export function strikeLightning(t, tx, tz) {
  if (t.nether) return null;
  t.skyFlashTime = 2;
  const rod = findLightningRod(t, tx, tz);
  if (rod) {
    const [rx, ry, rz] = rod;
    const key = rod.join();
    const st = t.blockStateEdits.get(key);
    if (st) {
      t.blockStateEdits.set(key, { ...st, properties: st.properties.replace("powered=false", "powered=true") });
      t.patchBlock(rx, ry, rz);
      t.rodTimers ??= new Map();
      t.rodTimers.set(key, t.time + 8);
    }
    t.localSound("entity.lightning_bolt.impact", [rx + 0.5, ry + 0.5, rz + 0.5], 2, 0.8 + Math.random() * 0.2);
    t.localSound("entity.lightning_bolt.thunder", [rx + 0.5, ry + 0.5, rz + 0.5], 5, 0.8 + Math.random() * 0.2);
    return { x: rx, y: ry, z: rz, rod: true };
  }
  const sy = Math.floor(t.y);
  t.localSound("entity.lightning_bolt.thunder", [tx + 0.5, sy, tz + 0.5], 5, 0.8 + Math.random() * 0.2);
  return { x: tx, y: sy, z: tz, rod: false };
}

export function tickWeather(t) {
  if (t.skyFlashTime > 0) t.skyFlashTime--;
  const w = t.weather;
  if (!t.nether) {
    if (--w.remaining <= 0) {
      w.raining = !w.raining;
      w.remaining = 12000 + Math.floor(Math.random() * (w.raining ? 12001 : 168001));
    }
    w.thunderRemaining ??= 12000 + Math.floor(Math.random() * 168001);
    if (--w.thunderRemaining <= 0) {
      w.thundering = !w.thundering;
      w.thunderRemaining = w.thundering
        ? 3600 + Math.floor(Math.random() * 12000)
        : 12000 + Math.floor(Math.random() * 168001);
    }
  }
  w.level = Math.max(0, Math.min(1, w.level + (w.raining ? 0.01 : -0.01)));
  w.thunderLevel = Math.max(0, Math.min(1, (w.thunderLevel ?? 0) + (w.thundering ? 0.01 : -0.01)));

  if (t.rodTimers?.size) {
    for (const [key, due] of t.rodTimers) {
      if (due > t.time) continue;
      t.rodTimers.delete(key);
      const st = t.blockStateEdits.get(key);
      if (st && isLightningRod(st.id)) {
        t.blockStateEdits.set(key, { ...st, properties: st.properties.replace("powered=true", "powered=false") });
        const [x, y, z] = key.split(",").map(Number);
        t.patchBlock(x, y, z);
      }
    }
  }

  if (!t.nether && w.raining && w.thundering && Math.random() < 0.0005) {
    const lx = Math.floor(t.x + (Math.random() * 96 - 48));
    const lz = Math.floor(t.z + (Math.random() * 96 - 48));
    strikeLightning(t, lx, lz);
  }
}
