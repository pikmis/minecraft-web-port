// 26.4 AbstractSkeleton registers both goals even for parched and wither_skeleton.
// This is NOT the burn_in_daylight tag. The fox has a distinct overridden goal.
import { canStand, findGroundPath, stepGroundPath, stopGroundPath } from "./ground-nav.js";
const skeletons = new Set(["skeleton", "stray", "bogged", "parched", "wither_skeleton"]);
const escape = new WeakMap();
const stroll = new WeakMap();
const probePhase = new WeakSet();
export const isSunWalker = m => skeletons.has(m.species);

// Level.isBrightOutside uses darkening, not the monsters_burn timeline.
export function sunRestricted(world, m, headOccupied = false) {
  return skeletons.has(m.species) && !headOccupied &&
    !world.data?.dimension?.has_fixed_time && world.skyDarken < 4;
}

// Missing light data would otherwise be reported as full sky by packedAt.
function light(world, x, y, z, newCandidate = false) {
  x = Math.floor(x); y = Math.floor(y); z = Math.floor(z);
  if (y < world.source.minY || y >= world.maxY ||
      (world.noise && !world.noise.hasBlockColumn(x, z)) ||
      !world.chunks.has((x >> 4) + "," + (z >> 4))) return null;
  const packed = world.packedAt(x, y, z);
  const sky = packed & 15;
  if (sky === 15 && !newCandidate && world.skyBlockedByEdit(x, y, z))
    return { open: false, raw: null }; // new roof; light update pending
  return { open: sky === 15, raw: Math.max(packed >> 4, sky - world.skyDarken) };
}

// Monster.getWalkTargetValue is NEGATIVE light cost; dark rooms fail.
// Java float rounding matters: at raw level 12 the curve is 0.50000006.
function hasWalkValue(world, raw) {
  if (raw === null) return false;
  const f = Math.fround;
  const v = f(raw / 15);
  const curved = f(v / f(4 - f(3 * v)));
  const ambient = f(world.data?.dimension?.ambient_light ?? 0);
  return f(curved + f(ambient * f(1 - curved))) > 0.5;
}

// Project the sampled air/solid block to a walkable surface.
function shelterFloor(world, solid, m, x, y, z) {
  if (world.block(x, y, z) === "minecraft:air") {
    while (y > world.source.minY && world.block(x, y - 1, z) === "minecraft:air") y--;
  } else {
    while (y < world.maxY && solid(world.block(x, y, z))) y++;
  }
  if (y <= world.source.minY || y >= world.maxY) return null;
  if (!canStand(world, solid, m, x + 0.5, y, z + 0.5)) {
    y -= 0.5; // a bottom slab or partial step
    if (!canStand(world, solid, m, x + 0.5, y, z + 0.5)) return null;
  }
  if (y + m.h > world.maxY || light(world, x, y, z)?.open !== false) return null;
  return { x: x + 0.5, y, z: z + 0.5 };
}

// FleeSunGoal scans up to ten random positions, not the nearest roof.
// Reachability is an explicit port safeguard: reject partial paths that
// stop in front of sealed shelters, near the target but still exposed.
export function pickSunShelter(world, solid, m, type, hasTarget, headOccupied = false, random = Math.random) {
  if (!sunRestricted(world, m, headOccupied) || hasTarget || !(m.fireTicks > 0) ||
      light(world, m.x, m.y, m.z)?.open !== true) return null;
  const attempted = new Set();
  for (let i = 0; i < 10; i++) {
    const x = Math.floor(m.x) + Math.floor(random() * 20) - 10;
    const y = Math.floor(m.y) + Math.floor(random() * 6) - 3;
    const z = Math.floor(m.z) + Math.floor(random() * 20) - 10;
    const sample = light(world, x, y, z, true);
    if (!sample || sample.open || !hasWalkValue(world, sample.raw)) continue;
    const target = shelterFloor(world, solid, m, x, y, z);
    if (!target) continue;
    const key = x + "," + target.y + "," + z;
    if (attempted.has(key)) continue;
    attempted.add(key);
    const path = findGroundPath(world, solid, m, type, target, { exactY: true });
    const last = path?.nodes?.at(-1);
    if (path?.reached && last && light(world, last.x, last.y, last.z)?.open === false)
      return path;
  }
  return null;
}

// GroundPathNavigation.trimPath: if starting in shade, cut before the
// FIRST exposed step, even when the ultimate destination is shady.
export function restrictSunPath(world, m, path, headOccupied = false) {
  if (!path?.nodes?.length || !sunRestricted(world, m, headOccupied) ||
      light(world, m.x, m.y + 0.5, m.z)?.open === true) return path;
  const i = path.nodes.findIndex(n => light(world, n.x, n.y, n.z)?.open !== false);
  return i < 0 ? path : { ...path, nodes: path.nodes.slice(0, i), reached: false };
}

// The flee goal owns MOVE (priority 3), above the bow/melee goal (4).
// Once started it continues until navigation ends, even if fire goes out.
// Transient goal state is not written to the user's world.
export function stepSunShelter(world, solid, m, type, ground, hasTarget, headOccupied = false) {
  if (!skeletons.has(m.species)) return null;
  let target = escape.get(m);
  let initialPath;
  if (!target) {
    if (!ground || hasTarget || !(m.fireTicks > 0) || !sunRestricted(world, m, headOccupied)) return null;
    // Mob.serverAiStep runs the complete goal selector every other tick.
    if (probePhase.delete(m)) return null;
    probePhase.add(m);
    initialPath = pickSunShelter(world, solid, m, type, hasTarget, headOccupied);
    if (!initialPath) return null;
    probePhase.delete(m);
    target = initialPath.nodes.at(-1);
    escape.set(m, target);
  }
  if (light(world, target.x, target.y, target.z)?.open === false) {
    const goal = stepGroundPath(world, solid, m, type, target, ground, {
      key: "sun", initialPath, exactY: true,
      filter: path => path.reached ? restrictSunPath(world, m, path, headOccupied)
        : { ...path, nodes: [] } // shelter sealed during a replan
    });
    if (goal) return goal;
  }
  escape.delete(m);
  stopGroundPath(m);
  return null;
}

// Both pursuit and strolling must respect RestrictSunGoal, even before fire.
// Changing light conditions invalidate truncated paths, not the current target.
export function stepSkeletonRoute(world, solid, m, type, ground, escapeStep, chasing, stopForAttack, visible) {
  if (escapeStep || chasing) stroll.delete(m);
  if (escapeStep) return escapeStep;
  if (chasing && stopForAttack) {
    stopGroundPath(m);
    return null;
  }
  let target = chasing ? world : stroll.get(m);
  if (!target && ground && Math.random() < 1 / 120) {
    // Preserve the port's existing idle stroll rate and horizontal range.
    target = {
      x: Math.floor(m.x) + Math.floor(Math.random() * 21) - 10 + 0.5,
      y: m.y,
      z: Math.floor(m.z) + Math.floor(Math.random() * 21) - 10 + 0.5
    };
    stroll.set(m, target);
  }
  if (!target) {
    stopGroundPath(m);
    return null;
  }
  const avoid = sunRestricted(world, m);
  const goal = stepGroundPath(world, solid, m, type, target, ground, {
    key: (chasing ? "pursue" : "stroll") + (avoid ? ":avoidSun" : ""),
    chasing, canRetarget: chasing && visible,
    filter: avoid ? path => restrictSunPath(world, m, path) : undefined
  });
  if (!goal && !chasing) {
    stroll.delete(m);
    stopGroundPath(m);
  }
  return goal;
}
