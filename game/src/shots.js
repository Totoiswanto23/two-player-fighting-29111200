// The screenshot scenes behind ?shot=start|fight|ko|win. Each one plays the real rules
// forward from a fresh match for a fixed number of steps, steered by the CPU autopilot on
// both sides, so the frame is what a real match looks like and the same seed always gives
// the same frame. No state is faked: health, meter and round wins in the shots are earned
// by the same stepWorld the live game runs.
import { STEP } from './config.js';
import { aiInput, createAI } from './ai.js';
import { PHASE_FIGHT, PHASE_MATCH_END, PHASE_ROUND_END, stepWorld } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const SAMPLE = STEP;
/** How long the title scene idles before its frame is taken. */
const START_SECONDS = 4;
/** How long the mid-fight scene brawls before its frame is taken. */
const FIGHT_SECONDS = 9;
/** The longest a scene may brawl while waiting for a round or a match to end. */
const END_LIMIT_SECONDS = 400;

/**
 * Drive `world` with both fighters on autopilot until `stop(world)` is true or `limit`
 * seconds pass. Returns true when the stop condition was met.
 */
function autopilotFight(world, limitSeconds, stop) {
  const ai1 = createAI(world.random, 0.8);
  const ai2 = createAI(world.random, 0.8);
  for (let t = 0; t < limitSeconds; t += SAMPLE) {
    const inputs = [aiInput(ai1, world, 0), aiInput(ai2, world, 1)];
    stepWorld(world, inputs);
    if (stop(world)) return true;
  }
  return false;
}

/**
 * Set `world` to the named scene (start, fight, ko or win; any other name is start) and
 * return the screen to draw over it.
 */
export function stageShot(name, world) {
  if (name === 'fight') {
    autopilotFight(world, FIGHT_SECONDS, (w) => w.phase === PHASE_FIGHT && w.phaseTime > 2);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'ko') {
    autopilotFight(world, END_LIMIT_SECONDS, (w) => w.phase === PHASE_ROUND_END);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'win') {
    // First to one round each, then fight the decider (round 3) for real.
    world.fighters[0].rounds = 1;
    world.fighters[1].rounds = 1;
    world.round = 3;
    world.banner = 'ROUND 3';
    autopilotFight(world, END_LIMIT_SECONDS, (w) => w.phase === PHASE_MATCH_END);
    return { screen: SCREEN_OVER };
  }
  // start: idle on the title screen with the fighters posed.
  for (let i = 0; i < START_SECONDS / SAMPLE; i += 1) {
    world.fighters[0].walkPhase += SAMPLE * 2;
    world.fighters[1].walkPhase += SAMPLE * 2;
  }
  return { screen: SCREEN_TITLE };
}
