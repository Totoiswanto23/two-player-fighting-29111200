// Keyboard for two players on one keyboard, plus mouse clicks on the menu buttons.
// Player 1: A/D move, W jump, S block, F jab, G kick, H special.
// Player 2: Arrow keys move and jump, Down block, Comma jab, Period kick, Slash special.
// Enter starts / confirms, P pauses, M mutes, R rematches after a match ends, C toggles the
// CPU opponent on the title screen. The game never reads a key it does not list here.
import { FIELD } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_RESTART = 4;
export const ACTION_CPU = 8;
export const ACTION_MUTE = 16;

const P1_KEYS = {
  KeyA: 'left', KeyD: 'right', KeyW: 'jump', KeyS: 'block',
  KeyF: 'jab', KeyG: 'kick', KeyH: 'special',
};
const P2_KEYS = {
  ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'jump', ArrowDown: 'block',
  Comma: 'jab', Period: 'kick', Slash: 'special',
};

function emptyInput() {
  return { left: false, right: false, jump: false, block: false, jab: false, kick: false, special: false };
}

/** Create the input reader. `onClick(x, y)` receives menu clicks in playfield coordinates. */
export function createInput(canvas, onClick) {
  const held = new Set();
  const actions = { bits: 0 };
  const p1 = emptyInput();
  const p2 = emptyInput();

  function refresh() {
    for (const [code, name] of Object.entries(P1_KEYS)) p1[name] = held.has(code);
    for (const [code, name] of Object.entries(P2_KEYS)) p2[name] = held.has(code);
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    held.add(event.code);
    if (event.code === 'Enter' || event.code === 'Space') actions.bits |= ACTION_CONFIRM;
    if (event.code === 'KeyP' || event.code === 'Escape') actions.bits |= ACTION_PAUSE;
    if (event.code === 'KeyR') actions.bits |= ACTION_RESTART;
    if (event.code === 'KeyC') actions.bits |= ACTION_CPU;
    if (event.code === 'KeyM') actions.bits |= ACTION_MUTE;
    // Keep the arrows and space from scrolling the page while fighting.
    if (event.code.startsWith('Arrow') || event.code === 'Space') event.preventDefault();
    refresh();
  });
  window.addEventListener('keyup', (event) => {
    held.delete(event.code);
    refresh();
  });
  window.addEventListener('blur', () => {
    held.clear();
    refresh();
  });
  canvas.addEventListener('mousedown', (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * FIELD.width;
    const y = ((event.clientY - rect.top) / rect.height) * FIELD.height;
    onClick(x, y);
  });

  return {
    /** The two live control states, in the same shape the world steps. */
    controls() {
      return [p1, p2];
    },
    /** One-shot actions since the last call (confirm, pause, restart, cpu, mute). */
    takeActions() {
      const bits = actions.bits;
      actions.bits = 0;
      return bits;
    },
  };
}

/** Test helper: press and release a key on the page, for the playtest. */
export function keyCodeFor(action, player) {
  const map = player === 0 ? P1_KEYS : P2_KEYS;
  for (const [code, name] of Object.entries(map)) if (name === action) return code;
  return null;
}
