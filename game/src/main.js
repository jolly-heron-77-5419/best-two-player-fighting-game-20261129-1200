// Ember Clash — boot and the one loop: input is read every frame, the match
// advances in fixed 1/60 s steps (several in a slow frame, none in a fast
// one), and the renderer paints what is there. The game moves between five
// screens: title, character select, fight, paused and match end.
//
// ?seed=N fixes the staged shots. ?shot=start|fight|ko stages that scene
// instead of running the loop, paints it once and sets window.__shotReady.
// ?selftest=1 steps a scripted match and writes the outcome into #selftest.

import { BEATS, createRandom, FIGHTER_ORDER, FIGHTERS, STEP, VIEW } from './config.js';
import { createAudio } from './audio.js';
import { createCpu, cpuInput } from './ai.js';
import { createMatch, stepMatch } from './fighters.js';
import { createInput, P1_KEYS, P2_KEYS } from './input.js';
import { createRenderer } from './render.js';
import { runSelfTest, stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped. */
const MAX_FRAME = 0.25;

window.__errs = [];
window.addEventListener('error', (e) => window.__errs.push(String(e.message)));

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const selftest = params.get('selftest') === '1';
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);
const random = createRandom(seed);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const selftestEl = document.getElementById('selftest');
const renderer = createRenderer(canvas);
const input = createInput(window);
const audio = createAudio();

window.addEventListener('pointerdown', () => audio.unlock(), { once: true });
window.addEventListener('keydown', () => audio.unlock(), { once: true });

/** Whole-app state. */
const app = {
  screen: 'title',
  modeIndex: 1, // 0 = 1P vs CPU, 1 = 2P
  mode: '2p',
  sel: { p1: 0, p2: 2, p1Locked: false, p2Locked: false, mode: '2p' },
  match: null,
  cpu: null,
  time: 0,
  paused: false,
  statusText: '',
  stepCount: 0,
};

// A read-only handle for playtesting and automation (screenshots, self-test).
window.__ember = app;

function setStatus(text) {
  if (text === app.statusText) return;
  app.statusText = text;
  status.textContent = text;
}

/** Start a match with the selected fighters. */
function startMatch() {
  const defA = FIGHTERS[FIGHTER_ORDER[app.sel.p1]];
  const defB = app.mode === '1p'
    ? FIGHTERS[FIGHTER_ORDER[Math.floor(random() * FIGHTER_ORDER.length)]]
    : FIGHTERS[FIGHTER_ORDER[app.sel.p2]];
  app.match = createMatch(defA, defB);
  app.cpu = app.mode === '1p' ? createCpu(0.65) : null;
  app.screen = 'fight';
  app.paused = false;
  audio.sfx.confirm();
  setStatus(`Round 1: ${defA.name} versus ${defB.name}.`);
}

/** Turn match events into sound, particles and shake. */
function handleEvents(match, events) {
  for (const e of events) {
    switch (e.type) {
      case 'bell':
        audio.sfx.bell();
        break;
      case 'hit':
        audio.sfx[e.heavy ? 'kick' : 'punch']();
        match.particles.spawn(e.x, e.y, 'spark', e.heavy ? 14 : 9, e.heavy ? '#ff9a5a' : '#ffd76a');
        if (e.heavy) match.shake = Math.max(match.shake, 5);
        break;
      case 'block':
        audio.sfx.block();
        match.particles.spawn(e.x, e.y, 'spark', 6, '#9fd8ff');
        break;
      case 'hitSpecial':
        audio.sfx.hitSpecial();
        match.shake = Math.max(match.shake, 7);
        break;
      case 'special':
        audio.sfx.special();
        break;
      case 'whiff':
        audio.sfx.whiff();
        break;
      case 'jump':
        audio.sfx.jump();
        break;
      case 'land':
        audio.sfx.land();
        match.particles.spawn(e.x, e.y, 'dust', 5);
        break;
      case 'deflect':
        audio.sfx.block();
        match.particles.spawn(e.x, e.y, 'spark', 10, '#c9a2ff');
        break;
      case 'ko':
      case 'koBanner':
        audio.sfx.ko();
        match.shake = 14;
        match.particles.spawn(e.x, e.y, 'spark', 22, '#ffd76a');
        break;
      case 'timeUp':
        audio.sfx.bell();
        break;
      case 'matchWin':
        audio.sfx.roundWin();
        break;
      default:
        break;
    }
  }
}

/** One fixed step of the fight screen. */
function stepFight() {
  const match = app.match;
  if (!match || app.paused) { input.endStep(); return; }
  // Slow motion after a KO: step the match every other fixed step.
  app.stepCount = (app.stepCount ?? 0) + 1;
  if (match.slowmo > 0 && app.stepCount % 2 === 0) { input.endStep(); return; }
  const p1 = input.player(P1_KEYS);
  let p2;
  if (app.mode === '1p') {
    p2 = cpuInput(app.cpu, match.b, match.a, match.projectiles);
  } else {
    p2 = input.player(P2_KEYS);
  }
  // Slow motion after a KO: half the steps.
  const events = stepMatch(match, { a: p1, b: p2 });
  handleEvents(match, events);
  if (match.phase === 'matchEnd') {
    setStatus(`${match.winner.def.name} wins the match. Press R for a rematch.`);
  }
  input.endStep();
}

/** Title screen keys: choose a mode, start. */
function stepTitle(actions) {
  if (input.wasPressed(P1_KEYS.up) || input.wasPressed('ArrowUp')) {
    app.modeIndex = 0;
    audio.sfx.select();
  }
  if (input.wasPressed(P1_KEYS.down) || input.wasPressed('ArrowDown')) {
    app.modeIndex = 1;
    audio.sfx.select();
  }
  for (const action of actions) {
    if (action === 'confirm' || action === 'mode1p' || action === 'mode2p') {
      if (action === 'mode1p') app.modeIndex = 0;
      if (action === 'mode2p') app.modeIndex = 1;
      app.mode = app.modeIndex === 0 ? '1p' : '2p';
      app.sel = { p1: 0, p2: 2, p1Locked: false, p2Locked: false, mode: app.mode };
      app.screen = 'select';
      audio.sfx.confirm();
      setStatus('Choose your fighter.');
    }
  }
  input.endStep();
}

/** Character select keys. */
function stepSelect() {
  const p1 = input.player(P1_KEYS);
  const p2 = input.player(P2_KEYS);
  const sel = app.sel;
  if (!sel.p1Locked) {
    if (input.wasPressed(P1_KEYS.left)) { sel.p1 = (sel.p1 + FIGHTER_ORDER.length - 1) % FIGHTER_ORDER.length; audio.sfx.select(); }
    if (input.wasPressed(P1_KEYS.right)) { sel.p1 = (sel.p1 + 1) % FIGHTER_ORDER.length; audio.sfx.select(); }
    if (p1.punch) { sel.p1Locked = true; audio.sfx.confirm(); }
  }
  if (app.mode === '2p' && !sel.p2Locked) {
    if (input.wasPressed(P2_KEYS.left)) { sel.p2 = (sel.p2 + FIGHTER_ORDER.length - 1) % FIGHTER_ORDER.length; audio.sfx.select(); }
    if (input.wasPressed(P2_KEYS.right)) { sel.p2 = (sel.p2 + 1) % FIGHTER_ORDER.length; audio.sfx.select(); }
    if (p2.punch) { sel.p2Locked = true; audio.sfx.confirm(); }
  }
  if (sel.p1Locked && (app.mode === '1p' || sel.p2Locked)) {
    startMatch();
  }
  input.endStep();
}

/** Global keys: pause, restart, mute, back to the title. */
function handleGlobal(actions) {
  for (const action of actions) {
    if (action === 'mute') {
      const muted = audio.setMuted(!audio.isMuted());
      setStatus(muted ? 'Sound muted.' : 'Sound on.');
    }
    if (action === 'pause') {
      if (app.screen === 'fight' && app.match && app.match.phase !== 'matchEnd') {
        app.paused = !app.paused;
        audio.sfx.select();
      } else if (app.screen === 'fight' && app.match && app.match.phase === 'matchEnd') {
        backToTitle();
      } else if (app.screen === 'select' || app.screen === 'title') {
        // Escape on the menus does nothing.
      }
    }
    if (action === 'restart') {
      if (app.screen === 'fight' && app.match) {
        startMatch();
      }
    }
  }
}

function backToTitle() {
  app.screen = 'title';
  app.match = null;
  app.cpu = null;
  app.paused = false;
  audio.sfx.select();
  setStatus('Ember Clash. Choose a mode to start.');
}

/** Paint the current screen. */
function render() {
  const time = app.time;
  if (app.screen === 'title') {
    renderer.begin(0);
    renderer.drawTitle(time, app.modeIndex);
    return;
  }
  if (app.screen === 'select') {
    renderer.begin(0);
    renderer.drawSelect(app.sel);
    return;
  }
  const match = app.match;
  if (!match) return;
  renderer.begin(match.shake);
  renderer.drawStage(time);
  renderer.drawEmbers(time);
  renderer.drawProjectiles(match.projectiles, time);
  // Draw the farther fighter first so the nearer one overlaps.
  const first = match.a.x < match.b.x ? match.b : match.a;
  const second = first === match.a ? match.b : match.a;
  renderer.drawFighter(first, time);
  renderer.drawFighter(second, time);
  renderer.drawParticles(match.particles);
  renderer.drawHud(match, app.mode);
  if (match.phase === 'intro') {
    if (match.phaseFrame < BEATS.roundCall) {
      renderer.banner(`ROUND ${match.round}`, `${match.a.def.name}  vs  ${match.b.def.name}`, '#ffffff');
    } else {
      renderer.banner('FIGHT!', '', '#ffd76a');
    }
  } else if (match.phase === 'ko') {
    if (match.draw) renderer.banner('DRAW', 'No winner this round', '#ffffff');
    else if (match.roundWinner) renderer.banner('K.O.!', `${match.roundWinner.def.name} takes round ${match.round}`, '#ff5a3c');
    else renderer.banner('TIME UP', match.a.hp === match.b.hp ? 'Even — replay the round' : 'Higher health takes the round', '#ffd76a');
  } else if (match.phase === 'roundEnd') {
    const w = match.roundWinner;
    if (w) renderer.banner(`${w.def.name} WINS THE ROUND`, `First to ${2} rounds takes the match`, w.def.color);
    else renderer.banner('DRAW', 'The round is replayed', '#ffffff');
  } else if (match.phase === 'matchEnd') {
    renderer.drawMatchEnd(match);
  }
  if (app.paused) renderer.drawPaused();
}

// --- Staged screenshots -------------------------------------------------
if (shot) {
  const staged = stageShot(shot);
  if (staged) {
    app.screen = staged.screen;
    app.mode = staged.mode;
    app.modeIndex = staged.modeIndex;
    app.match = staged.match;
    app.sel = staged.sel ?? app.sel;
    app.time = 12.5;
    render();
    window.__shotReady = true;
    setStatus('Ember Clash screenshot staged.');
  }
}

// --- Headless self-test -------------------------------------------------
if (selftest) {
  const result = runSelfTest();
  const text = JSON.stringify(result);
  selftestEl.textContent = text;
  document.title = `SELFTEST ${result.pass ? 'PASS' : 'FAIL'} ${text}`;
  window.__selftest = result;
}

// --- Main loop ----------------------------------------------------------
let last = performance.now();
let accumulator = 0;

function frame(now) {
  const dt = Math.min(MAX_FRAME, (now - last) / 1000);
  last = now;
  app.time += dt;
  accumulator += dt;
  const actions = input.drainActions();
  handleGlobal(actions);
  while (accumulator >= STEP) {
    accumulator -= STEP;
    if (app.screen === 'title') stepTitle(actions);
    else if (app.screen === 'select') stepSelect();
    else if (app.screen === 'fight') stepFight();
  }
  if (!shot && !selftest) render();
  requestAnimationFrame(frame);
}

if (!shot && !selftest) {
  setStatus('Ember Clash. Choose a mode to start.');
  requestAnimationFrame(frame);
}
