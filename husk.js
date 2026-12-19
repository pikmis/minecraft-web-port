// Candidate only. 26.4 Husk, DifficultyInstance and ServerLevel.getCurrentDifficultyAt.
// Hunger I uses the existing player's countdown and exhaustion; no general effects system.
const f = Math.fround;
const clamp = (x, low, high) => Math.max(low, Math.min(high, x));
const moon = Object.freeze({
  full_moon: 1, waning_gibbous: .75, third_quarter: .5, waning_crescent: .25,
  new_moon: 0, waxing_crescent: .25, first_quarter: .5, waxing_gibbous: .75,
});

export function effectiveDifficulty(difficulty, overworldTime, inhabitedTime, moonBrightness) {
  if (![1, 2, 3].includes(difficulty)) return 0;
  // Arithmetic is Java float, including long -> float conversion before subtraction.
  const global = f(clamp(f(f(f(overworldTime) - 72_000) / 1_440_000), 0, 1) * .25);
  const local = f(clamp(f(f(inhabitedTime) / 3_600_000), 0, 1) * (difficulty === 3 ? 1 : .75));
  const lunar = clamp(f(f(moonBrightness) * .25), 0, global);
  const regional = f(local + lunar);
  return f(difficulty * f(f(.75 + global) + (difficulty === 1 ? f(regional * .5) : regional)));
}

function moonBrightnessAt(data, overworldTime) {
  const timeline = data?.moon;
  if (!(timeline?.period_ticks > 0)) return 0;
  const ticks = ((overworldTime % timeline.period_ticks) + timeline.period_ticks) % timeline.period_ticks;
  const phase = timeline.tracks?.["minecraft:visual/moon_phase"]?.keyframes?.findLast(k => k.ticks <= ticks);
  return moon[phase?.value] ?? 0;
}

export function huskHungerDuration(world, husk) {
  const overworldTime = Number.isFinite(world.time) ? world.time : 0;
  const loaded = !world.noise || world.noise.hasBlockColumn(husk.x, husk.z);
  // Adapter argument is the ATTACKER'S chunk, not the player position or wall-clock time.
  // The current port has no inhabited-time counter. Treat unavailable chunk history as 0;
  // this preserves backwards compatibility but cannot reproduce long-inhabited chunks.
  const inhabited = loaded ? world.inhabitedTimeAt?.(Math.floor(husk.x / 16), Math.floor(husk.z / 16)) : 0;
  const inhabitedTime = Number.isFinite(inhabited) ? inhabited : 0;
  const moonBrightness = loaded ? moonBrightnessAt(world.data, overworldTime) : 0;
  return 140 * Math.trunc(effectiveDifficulty(world.difficulty, overworldTime, inhabitedTime, moonBrightness));
}

export function applyHuskHunger(world, mob, damageAccepted) {
  if (damageAccepted !== true || mob.species !== "husk") return;
  // Current husks do not carry equipment. Guard a real future ItemStack without
  // inventing weapon spawning, pickups, or a global equipment representation.
  const hand = mob.mainHand, id = typeof hand === "string" ? hand : hand?.id;
  if (id && id !== "minecraft:air" && (hand?.n ?? 1) > 0) return;
  const duration = huskHungerDuration(world, mob);
  if (duration > 0) world.hungerTicks = Math.max(world.hungerTicks ?? 0, duration);
}
