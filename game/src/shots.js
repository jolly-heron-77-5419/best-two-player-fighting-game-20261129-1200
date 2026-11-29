// Ember Clash — staged screenshots and the headless self-test.
//
// ?shot=start|fight|ko stages one frozen moment of the real game (the same
// match state and the same render code a live game paints), so a screenshot
// is what a short game really looks like. ?selftest=1 steps a scripted
// match in the page and writes the outcome into #selftest for a headless
// browser to read back.

import { FIGHTERS } from './config.js';
import { createMatch, createProjectile, stepMatch } from './fighters.js';

/**
 * Build the staged state for a screenshot. Returns
 * { screen, match, mode, sel } for main.js to paint.
 */
export function stageShot(kind) {
  if (kind === 'start') {
    return { screen: 'title', match: null, mode: '2p', sel: null, modeIndex: 1 };
  }
  if (kind === 'fight') {
    const match = createMatch(FIGHTERS.kai, FIGHTERS.bruto);
    match.phase = 'fight';
    match.phaseFrame = 0;
    match.timer = 62;
    match.a.x = 560;
    match.b.x = 700;
    match.a.hp = 68;
    match.b.hp = 74;
    match.a.meter = 52;
    match.b.meter = 30;
    match.a.wins = 1;
    match.b.wins = 0;
    match.round = 2;
    // Kai mid-punch, Bruto reeling from the last hit.
    match.a.attack = 'punch';
    match.a.state = 'punch';
    match.a.stateFrame = 7;
    match.b.state = 'hitstun';
    match.b.stateFrame = 3;
    match.b.combo = 0;
    match.a.combo = 3;
    match.a.comboTimer = 80;
    match.projectiles.push(createProjectile(match.a, 640, 500, 1));
    match.particles.spawn(690, 500, 'spark', 14, '#ffd76a');
    match.particles.spawn(640, 500, 'spark', 8, '#ff7a2f');
    return { screen: 'fight', match, mode: '2p', sel: null, modeIndex: 1 };
  }
  if (kind === 'ko') {
    const match = createMatch(FIGHTERS.mira, FIGHTERS.sable);
    match.phase = 'ko';
    match.phaseFrame = 45;
    match.timer = 41;
    match.round = 3;
    match.a.x = 520;
    match.b.x = 760;
    match.a.hp = 64;
    match.a.meter = 80;
    match.b.hp = 0;
    match.b.meter = 10;
    match.a.wins = 1;
    match.b.wins = 1;
    match.a.state = 'win';
    match.a.stateFrame = 20;
    match.b.state = 'ko';
    match.b.stateFrame = 45;
    match.roundWinner = match.a;
    match.shake = 4;
    match.particles.spawn(760, 500, 'spark', 18, '#ffd76a');
    match.particles.spawn(760, 560, 'dust', 10);
    return { screen: 'fight', match, mode: '2p', sel: null, modeIndex: 1 };
  }
  return null;
}

/**
 * Step a scripted match headlessly and return the checks. Player 1 walks in
 * and attacks; player 2 mostly stands (blocking a little), so the fight is
 * guaranteed to end in a P1 win if the combat rules work.
 */
export function runSelfTest() {
  const match = createMatch(FIGHTERS.kai, FIGHTERS.bruto);
  const checks = {
    started: false,
    damageDealt: 0,
    projectilesFired: 0,
    meterGained: false,
    round1Ko: false,
    matchEnded: false,
    winner: null,
    steps: 0,
  };
  let lastBhp = 100;
  let frame = 0;
  const idle = { left: false, right: false, up: false, down: false, punch: false, kick: false, special: false };
  while (frame < 12000 && match.phase !== 'matchEnd') {
    frame += 1;
    const a = match.a;
    const b = match.b;
    const dist = Math.abs(b.x - a.x);
    const inputA = { ...idle };
    const inputB = { ...idle };
    if (match.phase === 'fight') {
      checks.started = true;
      // Walk into range, then punch and kick on a rhythm. When the meter is
      // full, step back out of punch range and fire a special, then close in.
      if (a.meter >= 25 && dist <= 160) {
        inputA[a.x < b.x ? 'left' : 'right'] = true;
      } else if (a.meter >= 25 && dist > 160) {
        inputA.special = true;
      } else if (dist > 95) {
        inputA[a.x < b.x ? 'right' : 'left'] = true;
      } else if (frame % 22 === 0) {
        inputA.punch = true;
      } else if (frame % 22 === 11) {
        inputA.kick = true;
      }
      // P2 blocks one step in five, otherwise stands still.
      if (frame % 5 === 0) inputB.down = true;
    }
    const events = stepMatch(match, { a: inputA, b: inputB });
    for (const e of events) {
      if (e.type === 'projectile') checks.projectilesFired += 1;
    }
    if (b.hp < lastBhp) checks.damageDealt += lastBhp - b.hp;
    lastBhp = b.hp;
    if (a.meter > 0) checks.meterGained = true;
    if (match.phase === 'ko' && match.round === 1) checks.round1Ko = true;
    if (match.phase === 'matchEnd') {
      checks.matchEnded = true;
      checks.winner = match.winner ? match.winner.def.id : null;
    }
  }
  checks.steps = frame;
  checks.finalPhase = match.phase;
  checks.p1Wins = match.a.wins;
  checks.p2Wins = match.b.wins;
  checks.p1Hp = match.a.hp;
  checks.p2Hp = match.b.hp;
  checks.pass = checks.started && checks.damageDealt >= 100 && checks.projectilesFired >= 1
    && checks.meterGained && checks.round1Ko && checks.matchEnded && checks.winner === 'kai';
  return checks;
}
