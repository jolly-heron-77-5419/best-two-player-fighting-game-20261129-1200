// Ember Clash — keyboard input. Two players share one keyboard; each has
// their own key map, and the game reads held keys plus just-pressed edges
// every fixed step, so a tap is never lost between frames.

/** KeyboardEvent.code values each player uses. */
export const P1_KEYS = {
  left: 'KeyA', right: 'KeyD', up: 'KeyW', down: 'KeyS',
  punch: 'KeyF', kick: 'KeyG', special: 'KeyH',
};
export const P2_KEYS = {
  left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown',
  punch: 'KeyK', kick: 'KeyL', special: 'Semicolon',
};

export const ACTION_CONFIRM = 'confirm';
export const ACTION_PAUSE = 'pause';
export const ACTION_RESTART = 'restart';
export const ACTION_MENU = 'menu';
export const ACTION_MUTE = 'mute';
export const ACTION_MODE_1P = 'mode1p';
export const ACTION_MODE_2P = 'mode2p';

/** Global keys, read as edges by the screens that need them. */
const GLOBAL_EDGES = {
  Enter: ACTION_CONFIRM,
  Space: ACTION_CONFIRM,
  KeyP: ACTION_PAUSE,
  Escape: ACTION_PAUSE,
  KeyR: ACTION_RESTART,
  KeyM: ACTION_MUTE,
  Digit1: ACTION_MODE_1P,
  Digit2: ACTION_MODE_2P,
};

/**
 * Create the input state. `target` is usually window; the game also drives
 * it with synthetic keys in self-test and staged shots.
 */
export function createInput(target) {
  const held = new Set();
  const pressed = new Set();
  const queue = [];

  function onDown(event) {
    if (event.repeat) return;
    held.add(event.code);
    pressed.add(event.code);
    if (GLOBAL_EDGES[event.code]) queue.push(GLOBAL_EDGES[event.code]);
    // Arrow keys and space scroll the page; the game owns them.
    if (event.code.startsWith('Arrow') || event.code === 'Space') event.preventDefault();
  }
  function onUp(event) {
    held.delete(event.code);
  }

  target.addEventListener('keydown', onDown);
  target.addEventListener('keyup', onUp);
  target.addEventListener('blur', () => held.clear());

  function isDown(code) {
    return held.has(code);
  }
  /** True once, on the frame the key went down. */
  function wasPressed(code) {
    return pressed.has(code);
  }
  /** Per-player action snapshot for this step. */
  function player(keys) {
    return {
      left: isDown(keys.left),
      right: isDown(keys.right),
      up: isDown(keys.up),
      down: isDown(keys.down),
      punch: wasPressed(keys.punch),
      kick: wasPressed(keys.kick),
      special: wasPressed(keys.special),
    };
  }
  /** Drain the global action queue (confirm, pause, ...). */
  function drainActions() {
    const out = queue.splice(0, queue.length);
    return out;
  }
  /** Clear the just-pressed set; call once per fixed step. */
  function endStep() {
    pressed.clear();
  }
  /** Drive a key from code (self-test / staged shots). */
  function press(code) {
    held.add(code);
    pressed.add(code);
    if (GLOBAL_EDGES[code]) queue.push(GLOBAL_EDGES[code]);
  }
  function release(code) {
    held.delete(code);
  }
  function releaseAll() {
    held.clear();
  }

  return { isDown, wasPressed, player, drainActions, endStep, press, release, releaseAll };
}
