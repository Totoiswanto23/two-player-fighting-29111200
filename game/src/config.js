// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on screen size.
// Ember Clash: a two-player fighting game on one screen.

export const FIELD = { width: 1280, height: 720, groundY: 600 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display rate. */
export const STEP = 1 / 60;

/** A round lasts this many seconds; the higher health wins when it runs out. */
export const ROUND_SECONDS = 60;

/** First to this many round wins takes the match. */
export const ROUNDS_TO_WIN = 2;

export const PLAYER = {
  width: 56,
  height: 168,
  jumpVelocity: 950,
  gravity: 2600,
  walkSpeed: 380,
};

export const PALETTE = {
  skyTop: '#2b1a4e',
  skyMid: '#8e3b6e',
  skyLow: '#e8703a',
  sun: '#ffd27a',
  mountainFar: '#4a2a63',
  mountainNear: '#33204a',
  gate: '#7a1f2b',
  gateRoof: '#3d1420',
  floor: '#241a2e',
  floorLine: '#3a2a4a',
  lantern: '#ffb347',
  text: '#fff3e0',
  muted: '#c9a8c9',
  panel: 'rgba(20, 10, 30, 0.72)',
  healthBack: '#2a1420',
  healthFull: '#ffd23e',
  healthLow: '#ff4b3e',
  meter: '#5ee6ff',
  p1: '#ff7a2f',
  p2: '#3ec6b8',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
export const FONT_DISPLAY = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

/** Where the match record is kept between visits (this browser only). */
export const RECORD_KEY = 'ember-clash.record';
