// Ember Clash — tuning, fighters and stage constants. Pure data and math:
// nothing here touches the DOM, so a Node script can import it to step the
// fight headlessly.

/** Logical canvas size; the renderer scales it to the window. */
export const VIEW = { width: 1280, height: 720 };

/** Fixed simulation step, seconds. */
export const STEP = 1 / 60;

/** The floor line fighters stand on, in logical pixels. */
export const FLOOR_Y = 612;

/** Arena bounds for fighter centres. */
export const ARENA = { left: 90, right: 1190 };

/** A round lasts this many seconds on the clock. */
export const ROUND_SECONDS = 99;

/** Rounds to win the match. */
export const ROUNDS_TO_WIN = 2;

/** Gravity, pixels per second squared. */
export const GRAVITY = 2600;

/** Meter cost of a special move, and meter gain rules. */
export const METER = {
  max: 100,
  specialCost: 25,
  onHitDealt: 8,
  onHitTaken: 5,
  onBlocked: 3,
  onSpecialBlocked: 4,
};

/** Attack definitions, shared shape: frames at 60 fps. */
export const MOVES = {
  punch: { startup: 6, active: 3, recovery: 9, damage: 5, chip: 1, range: 78, height: 46, hitstun: 12, blockstun: 8, knockback: 90, meter: 8, arc: 0 },
  kick: { startup: 10, active: 4, recovery: 15, damage: 9, chip: 2, range: 104, height: 40, hitstun: 19, blockstun: 12, knockback: 190, meter: 8, arc: 0 },
  airPunch: { startup: 4, active: 6, recovery: 6, damage: 5, chip: 1, range: 72, height: 44, hitstun: 11, blockstun: 8, knockback: 70, meter: 8, arc: 0 },
  airKick: { startup: 6, active: 6, recovery: 8, damage: 8, chip: 2, range: 92, height: 40, hitstun: 16, blockstun: 11, knockback: 150, meter: 8, arc: 0 },
  special: { startup: 14, active: 2, recovery: 22, damage: 0, chip: 0, range: 0, height: 0, hitstun: 0, blockstun: 0, knockback: 0, meter: 0, arc: 0 },
};

/** Projectile tuning, per fighter special. */
export const PROJECTILE = { speed: 520, radius: 16, damage: 12, chip: 2, hitstun: 22, blockstun: 14, knockback: 160, life: 2.2 };

/**
 * The four original fighters. `reach` scales punch/kick range, `power`
 * scales damage, `speed` scales walk speed, `weight` scales knockback taken.
 */
export const FIGHTERS = {
  kai: {
    id: 'kai', name: 'KAI', title: 'Ember Fist', color: '#ff5a3c', dark: '#a32c17',
    accent: '#ffb347', skin: '#f2c29b', cloth: '#d9381e', pants: '#2b2f4a',
    speed: 300, jump: 980, power: 1.0, reach: 1.0, weight: 1.0,
    specialName: 'Ember Wave', specialColor: '#ff7a2f',
    blurb: 'A balanced brawler. Fast fists, honest kicks, a fireball with real bite.',
  },
  mira: {
    id: 'mira', name: 'MIRA', title: 'Gale Dancer', color: '#2fd6b5', dark: '#0f7a66',
    accent: '#b8ffe9', skin: '#eec39a', cloth: '#0f9d84', pants: '#123a33',
    speed: 360, jump: 1060, power: 0.88, reach: 0.92, weight: 0.9,
    specialName: 'Gale Cutter', specialColor: '#54e8c8',
    blurb: 'The quickest feet in the dojo. Weaker hits, but she lands twice as many.',
  },
  bruto: {
    id: 'bruto', name: 'BRUTO', title: 'Stone Guard', color: '#e8a33d', dark: '#8a5a12',
    accent: '#ffe1a1', skin: '#c98d5f', cloth: '#7a6a55', pants: '#3d332a',
    speed: 235, jump: 880, power: 1.28, reach: 1.08, weight: 1.35,
    specialName: 'Quake Shot', specialColor: '#f2b544',
    blurb: 'Slow, heavy, unmovable. One clean kick from Bruto ends arguments.',
  },
  sable: {
    id: 'sable', name: 'SABLE', title: 'Night Viper', color: '#9b6bff', dark: '#4d2a9e',
    accent: '#d9c2ff', skin: '#d9b48f', cloth: '#5b3aa8', pants: '#241a3d',
    speed: 320, jump: 1020, power: 0.95, reach: 1.22, weight: 0.95,
    specialName: 'Viper Fang', specialColor: '#b678ff',
    blurb: 'Long limbs, longer reach. Her kicks find you before you find her.',
  },
};

export const FIGHTER_ORDER = ['kai', 'mira', 'bruto', 'sable'];

/** Small deterministic RNG (mulberry32) for staged shots and particles. */
export function createRandom(seed) {
  let a = seed >>> 0;
  return function random() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Clamp a number into [min, max]. */
export function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

/** Frame counts for the round intro / outro beats, in frames at 60 fps. */
export const BEATS = {
  roundCall: 55,
  fightCall: 45,
  koHold: 70,
  roundEndHold: 95,
  matchEndHold: 60,
};
