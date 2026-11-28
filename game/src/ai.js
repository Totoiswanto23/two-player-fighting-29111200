// The computer opponent, and the autopilot that stages the screenshot scenes. The AI
// re-decides every quarter second: walk into range, throw a move when close, block when the
// foe winds up, jump in now and then, and spend its meter on a special when it has one.
// `aggression` 0..1 tunes how often it attacks instead of circling.
import { pickWeighted } from './random.js';

export function createAI(random, aggression) {
  return {
    random,
    aggression: aggression ?? 0.65,
    decideIn: 0,
    plan: { left: false, right: false, jump: false, block: false, jab: false, kick: false, special: false },
  };
}

const EMPTY = { left: false, right: false, jump: false, block: false, jab: false, kick: false, special: false };

/** The AI's control state for `fighterIndex` this step; call once per step, in order. */
export function aiInput(ai, world, fighterIndex) {
  const me = world.fighters[fighterIndex];
  const foe = world.fighters[fighterIndex === 0 ? 1 : 0];
  if (world.phase !== 'fight' || me.state === 'ko' || me.state === 'hit' || me.state === 'attack') {
    return { ...EMPTY };
  }
  ai.decideIn -= 1 / 60;
  if (ai.decideIn > 0) return { ...ai.plan };
  ai.decideIn = 0.22 + ai.random() * 0.12;
  const distance = Math.abs(foe.x - me.x);
  const toward = foe.x > me.x ? 'right' : 'left';
  const plan = { ...EMPTY };
  const foeAttacking = foe.state === 'attack' && foe.moveTime <= foe.move.startup;
  const specialReady = me.meter >= (me.def.moves.special.cost ?? 50);

  if (foeAttacking && distance < 220 && ai.random() < 0.55) {
    plan.block = true;
  } else if (distance > me.def.moves.kick.range + 10) {
    plan[toward] = true;
    if (ai.random() < 0.12) plan.jump = true;
    if (distance < 320 && ai.random() < 0.25) plan.kick = true;
  } else if (specialReady && distance < me.def.moves.special.range && ai.random() < 0.5) {
    plan.special = true;
  } else {
    const attack = pickWeighted(ai.random, [
      ['jab', 5 * ai.aggression],
      ['kick', 4 * ai.aggression],
      ['none', 3],
      ['retreat', 1.5],
    ]);
    if (attack === 'jab') plan.jab = true;
    else if (attack === 'kick') plan.kick = true;
    else if (attack === 'retreat') plan[toward === 'right' ? 'left' : 'right'] = true;
    else if (ai.random() < 0.2) plan.block = true;
  }
  ai.plan = plan;
  return { ...plan };
}
