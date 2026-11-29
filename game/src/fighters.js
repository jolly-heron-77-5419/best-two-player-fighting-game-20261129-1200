// Ember Clash — the fight itself: fighter state machines, movement, attacks,
// blocking, projectiles, knockback and particles. Pure simulation: no DOM,
// no canvas, so a Node script can import it and step a whole match.

import { ARENA, clamp, FLOOR_Y, GRAVITY, METER, MOVES, PROJECTILE, ROUND_SECONDS } from './config.js';

/** Body width of a standing fighter, in logical pixels. */
export const BODY_W = 56;
/** Body height standing / crouching. */
export const BODY_H = 150;
export const CROUCH_H = 102;

/** Create a fighter from a fighter definition, on a side of the arena. */
export function createFighter(def, x, facing) {
  return {
    def,
    x, y: FLOOR_Y, vx: 0, vy: 0,
    facing,
    grounded: true,
    hp: 100,
    meter: 0,
    wins: 0,
    state: 'idle',
    stateFrame: 0,
    attack: null,
    attackHasHit: false,
    hitByProjectile: null,
    combo: 0,
    comboTimer: 0,
    koFall: 0,
    walkPhase: 0,
  };
}

/** Body box of a fighter: {x, y, w, h} with y at the top. */
export function bodyBox(f) {
  const h = f.state === 'crouch' || f.state === 'block' ? CROUCH_H : BODY_H;
  const yTop = f.y - h;
  return { x: f.x - BODY_W / 2, y: yTop, w: BODY_W, h };
}

/** Attack box of a fighter currently swinging, or null. */
export function attackBox(f) {
  if (!f.attack) return null;
  const move = MOVES[f.attack];
  if (!move) return null;
  const inActive = f.stateFrame >= move.startup && f.stateFrame < move.startup + move.active;
  if (!inActive) return null;
  const range = move.range * f.def.reach;
  const front = f.x + (f.facing * BODY_W) / 2;
  const x = f.facing === 1 ? front : front - range;
  // Air attacks strike lower; standing attacks at chest height.
  const y = f.grounded ? f.y - 118 : f.y - 84;
  return { x, y, w: range, h: move.height };
}

/** A fighter is blocking when holding down, grounded, idle-ish and facing the foe. */
export function isBlocking(f) {
  return f.state === 'block';
}

/** Start an attack; returns false when it cannot start. */
function startAttack(f, key, events) {
  const move = MOVES[key];
  if (!move) return false;
  f.attack = key;
  f.state = key === 'special' ? 'special' : key;
  f.stateFrame = 0;
  f.attackHasHit = false;
  f.vx = 0;
  if (key === 'special') {
    f.meter -= METER.specialCost;
    events.push({ type: 'special', x: f.x, y: f.y - 110, facing: f.facing, def: f.def });
  } else {
    events.push({ type: 'whiff', x: f.x, y: f.y - 110 });
  }
  return true;
}

/** Apply a hit to a defender: damage, stun, knockback, meter and combo. */
function applyHit(attacker, defender, move, damage, events) {
  const blocked = isBlocking(defender);
  const chip = blocked;
  const dealt = blocked ? move.chip : Math.round(damage * attacker.def.power);
  defender.hp = Math.max(0, defender.hp - dealt);
  const stun = blocked ? move.blockstun : move.hitstun;
  defender.state = blocked ? 'blockstun' : 'hitstun';
  defender.stateFrame = 0;
  defender.attack = null;
  defender.vx = attacker.facing * move.knockback * (blocked ? 0.4 : 1) / defender.def.weight;
  defender.combo = 0;
  defender.comboTimer = 0;
  attacker.meter = clamp(attacker.meter + (blocked ? METER.onBlocked : METER.onHitDealt), 0, METER.max);
  defender.meter = clamp(defender.meter + (blocked ? METER.onBlocked : METER.onHitTaken), 0, METER.max);
  if (!blocked) {
    attacker.combo += 1;
    attacker.comboTimer = 90;
  }
  events.push({
    type: blocked ? 'block' : 'hit',
    x: defender.x - attacker.facing * 20,
    y: defender.y - 110,
    damage: dealt,
    heavy: move.damage >= 9,
    ko: defender.hp <= 0,
  });
  if (defender.hp <= 0) {
    defender.state = 'ko';
    defender.stateFrame = 0;
    defender.vy = -420;
    defender.grounded = false;
    defender.koFall = 0;
    events.push({ type: 'ko', x: defender.x, y: defender.y - 100 });
  }
}

/** Step one fighter's own state machine for one fixed step. */
export function stepFighter(f, input, foe, events) {
  f.stateFrame += 1;
  if (f.comboTimer > 0) {
    f.comboTimer -= 1;
    if (f.comboTimer === 0) f.combo = 0;
  }

  if (f.state === 'ko') {
    f.koFall += 1;
    f.vx *= 0.92;
    return;
  }
  if (f.state === 'win') return;

  // Stun states: count down, then recover to idle.
  if (f.state === 'hitstun' || f.state === 'blockstun') {
    const move = f.stunMove ?? MOVES.punch;
    if (f.stateFrame >= move.hitstun && f.state === 'hitstun') { f.state = 'idle'; f.stateFrame = 0; }
    if (f.stateFrame >= move.blockstun && f.state === 'blockstun') { f.state = 'idle'; f.stateFrame = 0; }
    f.vx *= 0.86;
    return;
  }

  // Attack states: advance; a special spawns its projectile at the active frame.
  if (f.attack) {
    const move = MOVES[f.attack];
    const total = move.startup + move.active + move.recovery;
    if (f.attack === 'special' && f.stateFrame === move.startup && !f.projectileSpawned) {
      f.projectileSpawned = true;
      events.push({ type: 'projectile', x: f.x + f.facing * 44, y: f.y - 112, facing: f.facing, def: f.def });
    }
    if (f.stateFrame >= total) {
      f.attack = null;
      f.projectileSpawned = false;
      f.state = f.grounded ? 'idle' : 'jump';
      f.stateFrame = 0;
    }
    f.vx = 0;
    return;
  }

  // Face the foe.
  f.facing = foe.x >= f.x ? 1 : -1;

  if (!f.grounded) {
    // Air control: a little steering while jumping.
    const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    f.vx = clamp(f.vx + dir * 22, -f.def.speed * 0.8, f.def.speed * 0.8);
    if (input.punch) startAttack(f, 'airPunch', events);
    else if (input.kick) startAttack(f, 'airKick', events);
    return;
  }

  // Grounded: block, jump, attacks, walk.
  if (input.down) {
    if (f.state !== 'block') { f.state = 'block'; f.stateFrame = 0; }
    f.vx = 0;
    return;
  }
  if (f.state === 'block') { f.state = 'idle'; f.stateFrame = 0; }

  if (input.up) {
    f.vy = -f.def.jump;
    f.grounded = false;
    f.state = 'jump';
    f.stateFrame = 0;
    events.push({ type: 'jump', x: f.x, y: f.y });
    return;
  }
  if (input.punch) { startAttack(f, 'punch', events); return; }
  if (input.kick) { startAttack(f, 'kick', events); return; }
  if (input.special && f.meter >= METER.specialCost) { startAttack(f, 'special', events); return; }

  const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  if (dir !== 0) {
    f.state = 'walk';
    f.vx = dir * f.def.speed;
    f.walkPhase += 0.22;
  } else {
    f.state = 'idle';
    f.vx = 0;
  }
}

/** Integrate physics: gravity, floor, arena walls, body push-apart. */
export function stepPhysics(a, b) {
  for (const f of [a, b]) {
    if (f.state === 'win') continue;
    f.vy += GRAVITY * (1 / 60);
    f.x += f.vx * (1 / 60);
    f.y += f.vy * (1 / 60);
    if (f.y >= FLOOR_Y) {
      if (!f.grounded && f.vy > 500) {
        // Hard landing puffs dust; the match loop turns it into particles.
        f.landedHard = true;
      }
      f.y = FLOOR_Y;
      f.vy = 0;
      f.grounded = true;
      if (f.state === 'jump') { f.state = 'idle'; f.stateFrame = 0; }
      if (f.state === 'ko' && f.koFall > 0) f.koFall = -1;
    }
    f.x = clamp(f.x, ARENA.left, ARENA.right);
  }
  // Bodies cannot pass through each other on the ground.
  const overlap = BODY_W - Math.abs(a.x - b.x);
  if (overlap > 0 && a.grounded && b.grounded && Math.abs(a.y - b.y) < 10) {
    const push = overlap / 2;
    const dir = a.x <= b.x ? -1 : 1;
    a.x = clamp(a.x + dir * push, ARENA.left, ARENA.right);
    b.x = clamp(b.x - dir * push, ARENA.left, ARENA.right);
  }
}

/** Resolve one attacker's swing against the defender (one hit per swing). */
export function resolveAttack(attacker, defender, events) {
  if (!attacker.attack || attacker.attackHasHit) return;
  if (attacker.attack === 'special') return;
  const box = attackBox(attacker);
  if (!box) return;
  const body = bodyBox(defender);
  if (defender.state === 'ko') return;
  const hit = box.x < body.x + body.w && box.x + box.w > body.x && box.y < body.y + body.h && box.y + box.h > body.y;
  if (!hit) return;
  attacker.attackHasHit = true;
  const move = MOVES[attacker.attack];
  defender.stunMove = move;
  applyHit(attacker, defender, move, move.damage, events);
}

/** Create a projectile from a special move. */
export function createProjectile(owner, x, y, facing) {
  return {
    owner, x, y, facing,
    vx: facing * PROJECTILE.speed,
    radius: PROJECTILE.radius,
    life: PROJECTILE.life,
    color: owner.def.specialColor,
    dead: false,
  };
}

/** Step projectiles: move, age, hit the foe, or be swatted by a swing. */
export function stepProjectiles(projectiles, a, b, events) {
  for (const p of projectiles) {
    if (p.dead) continue;
    p.x += p.vx * (1 / 60);
    p.life -= 1 / 60;
    if (p.life <= 0 || p.x < ARENA.left - 60 || p.x > ARENA.right + 60) {
      p.dead = true;
      continue;
    }
    const foe = p.owner === a ? b : a;
    if (foe.state === 'ko') continue;
    // A punch or kick can swat a fireball out of the air.
    for (const f of [a, b]) {
      if (f === p.owner) continue;
      const box = attackBox(f);
      if (box && p.x + p.radius > box.x && p.x - p.radius < box.x + box.w
        && p.y + p.radius > box.y && p.y - p.radius < box.y + box.h) {
        p.dead = true;
        events.push({ type: 'deflect', x: p.x, y: p.y });
      }
    }
    if (p.dead) continue;
    const body = bodyBox(foe);
    const hit = p.x + p.radius > body.x && p.x - p.radius < body.x + body.w
      && p.y + p.radius > body.y && p.y - p.radius < body.y + body.h;
    if (!hit) continue;
    p.dead = true;
    const move = {
      damage: PROJECTILE.damage, chip: PROJECTILE.chip,
      hitstun: PROJECTILE.hitstun, blockstun: PROJECTILE.blockstun,
      knockback: PROJECTILE.knockback,
    };
    foe.stunMove = move;
    applyHit(p.owner, foe, move, PROJECTILE.damage, events);
    if (!isBlocking(foe)) {
      events.push({ type: 'hitSpecial', x: foe.x, y: foe.y - 110 });
    }
  }
  return projectiles.filter((p) => !p.dead);
}

/** A tiny particle system: sparks, dust and embers. */
export function createParticles(random) {
  const list = [];
  function spawn(x, y, kind, n, color) {
    for (let i = 0; i < n; i += 1) {
      const angle = random() * Math.PI * 2;
      const speed = kind === 'spark' ? 260 + random() * 320 : 40 + random() * 120;
      list.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - (kind === 'dust' ? 40 : 120),
        life: kind === 'spark' ? 0.22 + random() * 0.16 : 0.4 + random() * 0.3,
        age: 0,
        size: kind === 'spark' ? 3 + random() * 4 : 5 + random() * 8,
        color: color ?? (kind === 'spark' ? '#ffd76a' : '#c9b18a'),
        kind,
      });
    }
  }
  function step() {
    for (const p of list) {
      p.age += 1 / 60;
      p.x += p.vx * (1 / 60);
      p.y += p.vy * (1 / 60);
      p.vy += (p.kind === 'spark' ? 500 : -60) * (1 / 60);
      p.vx *= 0.98;
    }
    for (let i = list.length - 1; i >= 0; i -= 1) {
      if (list[i].age >= list[i].life) list.splice(i, 1);
    }
  }
  return { list, spawn, step };
}

/**
 * A match: two fighters, rounds, a clock and projectiles. The renderer and
 * the screens read this; the loop steps it.
 */
export function createMatch(defA, defB) {
  const random = (() => {
    let s = 1234567;
    return () => {
      s = (s * 1103515245 + 12345) & 0x7fffffff;
      return s / 0x7fffffff;
    };
  })();
  return {
    a: createFighter(defA, 440, 1),
    b: createFighter(defB, 840, -1),
    projectiles: [],
    particles: createParticles(random),
    round: 1,
    phase: 'intro', // intro | fight | ko | roundEnd | matchEnd
    phaseFrame: 0,
    timer: ROUND_SECONDS,
    timerFrames: 0,
    winner: null,
    roundWinner: null,
    draw: false,
    shake: 0,
    slowmo: 0,
    events: [],
  };
}

function resetPositions(match) {
  match.a.x = 440; match.a.y = FLOOR_Y; match.a.vx = 0; match.a.vy = 0;
  match.a.facing = 1; match.a.grounded = true; match.a.hp = 100; match.a.meter = 0;
  match.a.state = 'idle'; match.a.stateFrame = 0; match.a.attack = null; match.a.combo = 0;
  match.b.x = 840; match.b.y = FLOOR_Y; match.b.vx = 0; match.b.vy = 0;
  match.b.facing = -1; match.b.grounded = true; match.b.hp = 100; match.b.meter = 0;
  match.b.state = 'idle'; match.b.stateFrame = 0; match.b.attack = null; match.b.combo = 0;
  match.projectiles = [];
}

/** Step the match one fixed step. `inputs` is {a, b} player snapshots. */
export function stepMatch(match, inputs) {
  match.events.length = 0;
  const { a, b } = match;

  if (match.slowmo > 0) match.slowmo -= 1;

  if (match.phase === 'intro') {
    match.phaseFrame += 1;
    stepPhysics(a, b);
    if (match.phaseFrame >= 100) {
      match.phase = 'fight';
      match.phaseFrame = 0;
      match.events.push({ type: 'bell' });
    }
    return match.events;
  }

  if (match.phase === 'fight') {
    match.timerFrames += 1;
    if (match.timerFrames >= 60) {
      match.timerFrames = 0;
      match.timer -= 1;
    }
    stepFighter(a, inputs.a, b, match.events);
    stepFighter(b, inputs.b, a, match.events);
    stepPhysics(a, b);
    resolveAttack(a, b, match.events);
    resolveAttack(b, a, match.events);
    match.projectiles = stepProjectiles(match.projectiles, a, b, match.events);
    for (const e of match.events) {
      if (e.type === 'projectile') {
        match.projectiles.push(createProjectile(e.def === a.def ? a : b, e.x, e.y, e.facing));
      }
    }
    // Landing dust.
    for (const f of [a, b]) {
      if (f.landedHard) {
        f.landedHard = false;
        match.particles.spawn(f.x, FLOOR_Y - 4, 'dust', 6);
        match.events.push({ type: 'land', x: f.x, y: FLOOR_Y });
      }
    }
    if (a.hp <= 0 || b.hp <= 0) {
      match.phase = 'ko';
      match.phaseFrame = 0;
      match.slowmo = 40;
      match.roundWinner = a.hp <= 0 ? b : a;
      match.draw = a.hp <= 0 && b.hp <= 0;
      if (match.draw) match.roundWinner = null;
      if (match.roundWinner) {
        match.roundWinner.state = 'win';
        match.roundWinner.stateFrame = 0;
        match.roundWinner.attack = null;
        match.roundWinner.vx = 0;
      }
      match.events.push({ type: 'koBanner' });
    } else if (match.timer <= 0) {
      match.phase = 'ko';
      match.phaseFrame = 0;
      match.roundWinner = a.hp === b.hp ? null : (a.hp > b.hp ? a : b);
      match.draw = a.hp === b.hp;
      match.events.push({ type: 'timeUp' });
    }
    match.particles.step();
    if (match.shake > 0) match.shake = Math.max(0, match.shake - 0.6);
    return match.events;
  }

  if (match.phase === 'ko') {
    match.phaseFrame += 1;
    stepPhysics(a, b);
    match.particles.step();
    if (match.shake > 0) match.shake = Math.max(0, match.shake - 0.6);
    if (match.phaseFrame >= 110) {
      if (match.roundWinner) match.roundWinner.wins += 1;
      if (match.roundWinner && match.roundWinner.wins >= 2) {
        match.winner = match.roundWinner;
        match.phase = 'matchEnd';
        match.phaseFrame = 0;
        match.events.push({ type: 'matchWin' });
      } else {
        match.phase = 'roundEnd';
        match.phaseFrame = 0;
      }
    }
    return match.events;
  }

  if (match.phase === 'roundEnd') {
    match.phaseFrame += 1;
    stepPhysics(a, b);
    if (match.phaseFrame >= 100) {
      match.round += 1;
      match.timer = ROUND_SECONDS;
      match.timerFrames = 0;
      match.draw = false;
      match.roundWinner = null;
      resetPositions(match);
      match.phase = 'intro';
      match.phaseFrame = 0;
    }
    return match.events;
  }

  // matchEnd: the winner idles, the loser stays down.
  match.phaseFrame += 1;
  if (match.winner) { match.winner.state = 'win'; }
  stepPhysics(a, b);
  match.particles.step();
  return match.events;
}
