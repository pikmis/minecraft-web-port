// 26.4 AbstractSkeleton + RangedBowAttackGoal. The port's existing launch,
// impact, shield and damage handling stay in Animals.shoot / tickArrows.
import { canStand } from "./ground-nav.js";
import { restrictSunPath, sunRestricted } from "./skeleton-sun.js";

const goals = new WeakMap();

// attackDelay is decremented at the start of Animals.tick. drawing=1 means
// the bow was raised this tick (zero elapsed ticks); first release is tick 21.
export function tickBow(animals, world, m, chasing, visible, range) {
  let s = goals.get(m);
  if (!chasing) {
    if (s) {
      s.sight = 0;
      s.strafe = -1;
      s.vx = s.vz = 0;
    }
    m.drawing = m.attackDelay = 0;
    return null;
  }
  if (!s) {
    s = { sight: 0, strafe: -1, clockwise: false, back: false, vx: 0, vz: 0 };
    goals.set(m, s);
  }
  if (visible !== (s.sight > 0)) s.sight = 0;
  s.sight += visible ? 1 : -1;
  const distanceSq = range * range, radiusSq = 15 * 15;
  if (distanceSq <= radiusSq && s.sight >= 20) {
    if (++s.strafe >= 20) {
      if (Math.random() < 0.3) s.clockwise = !s.clockwise;
      if (Math.random() < 0.3) s.back = !s.back;
      s.strafe = 0;
    }
    if (distanceSq > radiusSq * 0.75) s.back = false;
    else if (distanceSq < radiusSq * 0.25) s.back = true;
  } else {
    s.strafe = -1;
    s.vx = s.vz = 0;
  }

  if (m.drawing > 0) {
    if (!visible && s.sight < -60) m.drawing = 0;
    else if (visible && m.drawing >= 20) {
      m.drawing = 0;
      animals.shoot(m, world);
      const slow = m.species === "bogged" || m.species === "parched";
      m.attackDelay = world.difficulty === 3 ? (slow ? 50 : 20) : (slow ? 70 : 40);
    } else m.drawing++;
  } else if (!(m.attackDelay > 0) && s.sight >= -60) m.drawing = 1;
  return s.strafe >= 0 ? s : null;
}

// MoveControl.STRAFE and Entity.getInputVector use different axis order for
// the path-type probe and the final displacement. Use the existing port's
// collision model and ordinary ground drag; never teleport a corner or a gap.
export function moveArcher(world, solid, m, type, ground, active, s) {
  if (!ground) { s.vx = s.vz = 0; return; }
  const sin = Math.sin(m.dir), cos = Math.cos(m.dir);
  const speed = 0.25 * type.movement_speed;
  let forward = s.back ? -0.5 : 0.5, side = s.clockwise ? 0.5 : -0.5;
  const px = Math.floor(m.x + speed * (forward * cos - side * sin)) + 0.5;
  const pz = Math.floor(m.z + speed * (side * cos + forward * sin)) + 0.5;
  if (!canStand(world, solid, m, px, m.y, pz)) {
    forward = 1;
    side = 0;
  }
  const vx = (Math.abs(s.vx) < 0.003 ? 0 : s.vx) + speed * (side * cos - forward * sin);
  const vz = (Math.abs(s.vz) < 0.003 ? 0 : s.vz) + speed * (forward * cos + side * sin);
  const x = m.x + vx, z = m.z + vz;
  if (!canStand(world, solid, m, x, m.y, z) ||
      active.some(n => n !== m && m.y < n.y+n.h && m.y+m.h > n.y &&
        Math.hypot(n.x - x, n.z - z) < (n.w + m.w) / 2) ||
      (sunRestricted(world, m) && !restrictSunPath(world, m, {nodes:[{x,y:m.y,z}]}).nodes.length)) {
    s.vx = s.vz = 0;
    return;
  }
  m.x = x; m.z = z;
  s.vx = vx * 0.91 * 0.6;
  s.vz = vz * 0.91 * 0.6;
}
