// Ember Clash — a simple CPU opponent for 1-player mode. It reads the same
// input shape a human produces, so the match code never knows the difference.
// It walks into range, pokes, sometimes blocks, jumps in rarely, and fires a
// special when its meter is full and the foe is far away.

import { MOVES } from './config.js';

/** Create CPU state. `skill` 0..1 scales reaction speed and aggression. */
export function createCpu(skill = 0.65) {
  return {
    skill,
    decideAt: 0,
    plan: { left: false, right: false, up: false, down: false, punch: false, kick: false, special: false },
    holdUntil: 0,
    frame: 0,
    randomSeed: 987654321,
  };
}

function rand(cpu) {
  cpu.randomSeed = (cpu.randomSeed * 1103515245 + 12345) & 0x7fffffff;
  return cpu.randomSeed / 0x7fffffff;
}

/**
 * Decide the CPU's input for this step. `me` and `foe` are fighters,
 * `projectiles` the live ones. Returns a fresh input snapshot.
 */
export function cpuInput(cpu, me, foe, projectiles) {
  cpu.frame += 1;
  const out = { left: false, right: false, up: false, down: false, punch: false, kick: false, special: false };
  if (me.state === 'ko' || me.state === 'win' || me.state === 'hitstun' || me.state === 'blockstun') return out;
  if (me.attack) return out;

  const dist = Math.abs(foe.x - me.x);
  const toward = foe.x > me.x ? 'right' : 'left';
  const away = toward === 'right' ? 'left' : 'right';
  const foeAttacking = foe.attack && foe.stateFrame < MOVES[foe.attack].startup + MOVES[foe.attack].active;
  const foeProjectile = projectiles.some((p) => p.owner === foe && Math.abs(p.x - me.x) < 260 && Math.sign(p.vx) === (me.x < p.x ? -1 : 1));

  // Re-plan every few frames; higher skill re-plans faster.
  const interval = Math.max(4, Math.round(14 - cpu.skill * 9));
  if (cpu.frame >= cpu.decideAt) {
    cpu.decideAt = cpu.frame + interval;
    const r = rand(cpu);
    const plan = { left: false, right: false, up: false, down: false, punch: false, kick: false, special: false };

    if (foeAttacking && dist < 170 && r < 0.55) {
      plan.down = true; // block the incoming swing
    } else if (foeProjectile && r < 0.7) {
      plan.down = true; // block the fireball
    } else if (dist > 420 && me.meter >= 25 && r < 0.6) {
      plan.special = true;
    } else if (dist > 120) {
      plan[toward] = true; // close the distance
      if (dist > 300 && r < 0.18) plan.up = true; // hop in sometimes
      if (dist > 200 && r < 0.1) plan[away] = true; // a little bait
    } else if (dist <= 120) {
      // In range: poke. Kick when far, punch when close, jump-in rarely.
      if (r < 0.42) plan.punch = true;
      else if (r < 0.72) plan.kick = true;
      else if (r < 0.8) plan.up = true;
      else if (r < 0.88) plan[away] = true;
      else plan.down = true;
    }
    if (me.meter >= 25 && dist > 200 && r < 0.35) plan.special = true;
    cpu.plan = plan;
    cpu.freshPlan = true;
    cpu.holdUntil = cpu.frame + Math.max(2, Math.round(4 + rand(cpu) * 8));
  }

  const plan = cpu.plan;
  const holding = cpu.frame < cpu.holdUntil;
  if (holding) {
    out.left = plan.left;
    out.right = plan.right;
    out.up = plan.up;
    out.down = plan.down;
    // Attacks are edges: fire them once, on the first frame of a fresh plan.
    if (cpu.freshPlan) {
      out.punch = plan.punch;
      out.kick = plan.kick;
      out.special = plan.special;
      cpu.freshPlan = false;
    }
  }
  return out;
}
