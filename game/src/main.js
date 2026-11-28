// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is
// there. The game moves between four screens: title, play, paused and match over.
//
// ?seed=N fixes the match. ?shot=start|fight|ko|win (with &seed=N) stages that scene
// instead of running the loop, paints it twice and sets window.__shotReady for a screenshot.
// ?cpu=1 starts in VS CPU mode. window.__fight exposes the live world for playtests.
import { RECORD_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_BLOCK, EVENT_HIT, EVENT_KO, EVENT_MATCH, EVENT_ROUND, PHASE_FIGHT, PHASE_MATCH_END, resetMatch, stepWorld } from './world.js';
import { aiInput, createAI } from './ai.js';
import { ACTION_CONFIRM, ACTION_CPU, ACTION_MUTE, ACTION_PAUSE, ACTION_RESTART, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed), params.get('cpu') === '1');
const renderer = createRenderer(canvas);
const audio = createAudio();
const cpuAI = createAI(world.random, 0.7);

function readRecord() {
  try {
    const raw = window.localStorage.getItem(RECORD_KEY);
    if (!raw) return { wins: 0, losses: 0 };
    const parsed = JSON.parse(raw);
    return { wins: parsed.wins | 0, losses: parsed.losses | 0 };
  } catch {
    return { wins: 0, losses: 0 };
  }
}

function saveRecord(record) {
  try {
    window.localStorage.setItem(RECORD_KEY, JSON.stringify(record));
  } catch {
    // Storage can be off (private windows): the record then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world, scene.screen, { cpu: world.cpu, record: readRecord() }, 2.4);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let screen = SCREEN_TITLE;
  let record = readRecord();
  let accumulator = 0;
  let last = performance.now();
  let elapsed = 0;

  // Screen readers (and anyone watching the page's text) hear the screen changes and K.O.s.
  function announce(message) {
    status.textContent = message;
  }

  function startMatch() {
    resetMatch(world);
    accumulator = 0;
    screen = SCREEN_PLAY;
    audio.unlock();
    audio.bell();
    announce(`Round 1. ${world.fighters[0].def.name} versus ${world.fighters[1].def.name}. Fight!`);
  }

  function endMatch() {
    screen = SCREEN_OVER;
    const playerWon = world.winner === 0;
    if (world.cpu) {
      if (playerWon) record.wins += 1;
      else record.losses += 1;
      saveRecord(record);
    }
    announce(`${world.fighters[world.winner].def.name} wins the match.`);
  }

  function handleClick(x, y) {
    void x;
    void y;
    audio.unlock();
    if (screen === SCREEN_TITLE) startMatch();
    else if (screen === SCREEN_OVER) startMatch();
  }
  const input = createInput(canvas, handleClick);

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Muted.' : 'Sound on.');
    }
    if (actions & ACTION_CPU && screen === SCREEN_TITLE) {
      world.cpu = !world.cpu;
      audio.select();
      announce(world.cpu ? 'Versus CPU.' : 'Two players.');
    }
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startMatch();
    else if (actions & ACTION_RESTART && (screen === SCREEN_PLAY || screen === SCREEN_PAUSED || screen === SCREEN_OVER)) startMatch();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
  }

  function playEvents(events) {
    if (events & EVENT_HIT) audio.hit();
    if (events & EVENT_BLOCK) audio.block();
    if (events & EVENT_KO) {
      audio.ko();
      const loser = world.fighters[world.loser];
      announce(`K.O.! ${loser.def.name} is down.`);
    }
    if (events & EVENT_ROUND) audio.bell();
    if (events & EVENT_MATCH) audio.ko();
  }

  function step() {
    const [p1, p2] = input.controls();
    const controls = [p1, world.cpu ? aiInput(cpuAI, world, 1) : p2];
    const events = stepWorld(world, controls);
    playEvents(events);
    if (world.phase === PHASE_MATCH_END && screen === SCREEN_PLAY) endMatch();
    if (events & EVENT_ROUND) announce('Fight!');
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    elapsed += 1 / 60;
    handleActions();
    if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world, screen, { cpu: world.cpu, record }, elapsed);
  }

  // Leaving the tab pauses a running match rather than letting the timer run unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  // For playtests: the live world, screen and controls.
  window.__fight = {
    world,
    get screen() {
      return screen;
    },
    startMatch,
    resetMatch: () => resetMatch(world),
  };

  announce('Ember Clash. Two-player fighting. Press Enter to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
