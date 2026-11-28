// The fight itself: two fighters, health, meter, a round timer, best-of-three rounds and
// the hit rules. Everything here is pure simulation in fixed 1/60 s steps — no drawing, no
// sound — so the same code drives live play, the CPU opponent and the screenshot scenes.
//
// A fighter's state is one of: idle, walk, jump, attack, block, hit, ko, win. Attacks run
// through startup / active / recovery frames; a hit only lands during the active frames and
// only once per swing. A defender holding block toward the attacker takes 1 chip damage and
// blockstun instead of the full hit. Hits freeze both fighters for a few frames (hitstop),
// knock the loser back, and throw sparks. Rounds end on K.O. or on the timer; the match ends
// when a fighter takes two rounds.
import { FIELD, PLAYER, ROUND_SECONDS, ROUNDS_TO_WIN, STEP } from './config.js';
import { FIGHTERS, ROUND_END_SECONDS, ROUND_INTRO_SECONDS, SPAWN } from './fighters.js';

export const EVENT_HIT = 1;
export const EVENT_BLOCK = 2;
export const EVENT_KO = 4;
export const EVENT_ROUND = 8;
export const EVENT_MATCH = 16;
export const EVENT_SPECIAL = 32;

export const PHASE_INTRO = 'intro';
export const PHASE_FIGHT = 'fight';
export const PHASE_ROUND_END = 'roundEnd';
export const PHASE_MATCH_END = 'matchEnd';

const MAX_PARTICLES = 120;

/** A fresh fighter standing at `x`, facing `facing` (1 = right, -1 = left). */
function makeFighter(def, x, facing) {
  return {
    def,
    x,
    y: FIELD.groundY,
    vx: 0,
    vy: 0,
    facing,
    hp: 100,
    meter: 0,
    rounds: 0,
    state: 'idle',
    stateTime: 0,
    move: null,
    moveTime: 0,
    hasHit: false,
    blocking: false,
    onGround: true,
    walkPhase: 0,
    flash: 0,
    hitstunFrames: 0,
    prev: { jump: false, jab: false, kick: false, special: false },
  };
}

/** A fresh match. `cpu` marks player 2 as computer-controlled. */
export function createWorld(random, cpu) {
  const world = {
    random,
    cpu: Boolean(cpu),
    phase: PHASE_INTRO,
    phaseTime: 0,
    round: 1,
    timer: ROUND_SECONDS,
    fighters: [makeFighter(FIGHTERS[0], SPAWN.p1, 1), makeFighter(FIGHTERS[1], SPAWN.p2, -1)],
    particles: [],
    shake: 0,
    hitstop: 0,
    banner: 'ROUND 1',
    winner: -1,
    loser: -1,
    events: 0,
  };
  return world;
}

/** Put both fighters back at their spawn for a new round. */
function resetPositions(world) {
  const [a, b] = world.fighters;
  a.x = SPAWN.p1;
  b.x = SPAWN.p2;
  for (const f of world.fighters) {
    f.y = FIELD.groundY;
    f.vx = 0;
    f.vy = 0;
    f.hp = 100;
    f.meter = Math.min(f.meter, 100);
    f.state = 'idle';
    f.stateTime = 0;
    f.move = null;
    f.hasHit = false;
    f.blocking = false;
    f.onGround = true;
    f.flash = 0;
  }
  a.facing = 1;
  b.facing = -1;
  world.timer = ROUND_SECONDS;
}

export function resetMatch(world) {
  for (const f of world.fighters) {
    f.rounds = 0;
    f.meter = 0;
  }
  world.round = 1;
  world.winner = -1;
  world.loser = -1;
  world.banner = 'ROUND 1';
  world.phase = PHASE_INTRO;
  world.phaseTime = 0;
  world.particles.length = 0;
  world.shake = 0;
  world.hitstop = 0;
  resetPositions(world);
}

/** Start an attack: only from the ground, standing or walking, and only with meter for specials. */
function tryAttack(fighter, kind) {
  if (fighter.state !== 'idle' && fighter.state !== 'walk') return false;
  const move = fighter.def.moves[kind];
  if (!move) return false;
  if (move.cost && fighter.meter < move.cost) return false;
  if (move.cost) fighter.meter -= move.cost;
  fighter.state = 'attack';
  fighter.stateTime = 0;
  fighter.move = move;
  fighter.moveTime = 0;
  fighter.hasHit = false;
  fighter.blocking = false;
  return true;
}

function startHit(fighter, frames) {
  fighter.state = 'hit';
  fighter.stateTime = 0;
  fighter.move = null;
  fighter.hasHit = false;
  fighter.blocking = false;
  fighter.flash = Math.max(fighter.flash, 6);
  fighter.hitstunFrames = frames;
}

function addSpark(world, x, y, colour, count, speed) {
  for (let i = 0; i < count; i += 1) {
    if (world.particles.length >= MAX_PARTICLES) return;
    const angle = world.random() * Math.PI * 2;
    const v = speed * (0.4 + world.random() * 0.8);
    world.particles.push({
      x,
      y,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v - 120,
      life: 0.28 + world.random() * 0.25,
      age: 0,
      size: 3 + world.random() * 5,
      colour,
    });
  }
}

function resolveHit(world, attacker, defender) {
  const move = attacker.move;
  if (!move || attacker.hasHit) return 0;
  const distance = Math.abs(defender.x - attacker.x);
  if (distance > move.range) return 0;
  // A hit only lands while the defender's body is in the attack's height band.
  const hitY = attacker.y - 110;
  if (defender.y - 150 > hitY || defender.y < hitY - 90) return 0;
  attacker.hasHit = true;
  const blocked = defender.state === 'block' && defender.facing === -attacker.facing;
  const midX = (attacker.x + defender.x) / 2;
  const midY = attacker.y - 110;
  if (blocked) {
    defender.hp = Math.max(0, defender.hp - 1);
    defender.state = 'block';
    defender.stateTime = 0;
    defender.vx = attacker.facing * move.push * 0.4;
    defender.meter = Math.min(100, defender.meter + 4);
    attacker.meter = Math.min(100, attacker.meter + 3);
    addSpark(world, midX, midY, '#9fd8ff', 8, 260);
    world.hitstop = 2;
    world.shake = Math.max(world.shake, 3);
    return EVENT_BLOCK;
  }
  defender.hp = Math.max(0, defender.hp - move.damage);
  startHit(defender, move.hitstun);
  defender.vx = attacker.facing * move.push;
  if (!defender.onGround) defender.vy = -260;
  defender.meter = Math.min(100, defender.meter + 6);
  attacker.meter = Math.min(100, attacker.meter + move.meter);
  addSpark(world, midX, midY, move === attacker.def.moves.special ? attacker.def.light : '#ffe27a', move === attacker.def.moves.special ? 22 : 12, 420);
  world.hitstop = move === attacker.def.moves.special ? 6 : 4;
  world.shake = Math.max(world.shake, move === attacker.def.moves.special ? 9 : 5);
  return EVENT_HIT;
}

/** One fighter's step: movement, jumping, blocking, attacks, gravity, and being pushed. */
function stepFighter(world, fighter, foe, input) {
  const dt = STEP;
  fighter.stateTime += dt;
  if (fighter.flash > 0) fighter.flash -= 1;

  // Face the foe whenever free to turn.
  if (fighter.state === 'idle' || fighter.state === 'walk' || fighter.state === 'block') {
    fighter.facing = foe.x >= fighter.x ? 1 : -1;
  }

  switch (fighter.state) {
    case 'idle':
    case 'walk': {
      const want = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      const speed = fighter.def.speed;
      fighter.vx = want * speed;
      fighter.state = want !== 0 ? 'walk' : 'idle';
      if (want !== 0) fighter.walkPhase += dt * 11;
      fighter.blocking = Boolean(input.block) && fighter.onGround;
      if (fighter.blocking) fighter.state = 'block';
      if (input.jump && !fighter.prev.jump && fighter.onGround) {
        fighter.vy = -PLAYER.jumpVelocity;
        fighter.onGround = false;
        fighter.state = 'jump';
        fighter.blocking = false;
      } else if (input.jab && !fighter.prev.jab) {
        tryAttack(fighter, 'jab');
      } else if (input.kick && !fighter.prev.kick) {
        tryAttack(fighter, 'kick');
      } else if (input.special && !fighter.prev.special) {
        tryAttack(fighter, 'special');
      }
      break;
    }
    case 'block': {
      fighter.vx *= 0.6;
      fighter.blocking = Boolean(input.block);
      if (!fighter.blocking) fighter.state = 'idle';
      if (input.jump && !fighter.prev.jump && fighter.onGround) {
        fighter.vy = -PLAYER.jumpVelocity;
        fighter.onGround = false;
        fighter.state = 'jump';
        fighter.blocking = false;
      }
      break;
    }
    case 'jump': {
      const want = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      fighter.vx = want * fighter.def.speed * 0.85;
      break;
    }
    case 'attack': {
      fighter.moveTime += 1;
      const move = fighter.move;
      if (move.lunge && fighter.moveTime <= move.startup) fighter.vx = fighter.facing * move.lunge;
      else fighter.vx *= 0.7;
      const total = move.startup + move.active + move.recovery;
      if (fighter.moveTime > move.startup && fighter.moveTime <= move.startup + move.active) {
        world.events |= resolveHit(world, fighter, foe);
      }
      if (fighter.moveTime >= total) {
        fighter.state = 'idle';
        fighter.move = null;
        fighter.vx = 0;
      }
      break;
    }
    case 'hit': {
      fighter.vx *= 0.86;
      if (fighter.stateTime * 60 >= fighter.hitstunFrames) {
        fighter.state = 'idle';
        fighter.vx = 0;
      }
      break;
    }
    case 'ko':
    case 'win':
      fighter.vx *= 0.8;
      break;
    default:
      break;
  }

  // Gravity and the floor.
  if (!fighter.onGround) {
    fighter.vy += PLAYER.gravity * dt;
    fighter.y += fighter.vy * dt;
    if (fighter.y >= FIELD.groundY) {
      fighter.y = FIELD.groundY;
      fighter.vy = 0;
      fighter.onGround = true;
      if (fighter.state === 'jump') fighter.state = 'idle';
    }
  }
  fighter.x += fighter.vx * dt;
  fighter.x = Math.max(70, Math.min(FIELD.width - 70, fighter.x));
  fighter.prev.jump = Boolean(input.jump);
  fighter.prev.jab = Boolean(input.jab);
  fighter.prev.kick = Boolean(input.kick);
  fighter.prev.special = Boolean(input.special);
}

/** Keep the fighters from walking through each other. */
function separate(world) {
  const [a, b] = world.fighters;
  const minGap = 64;
  const gap = b.x - a.x;
  if (Math.abs(gap) < minGap && a.onGround && b.onGround) {
    const push = (minGap - Math.abs(gap)) / 2;
    const dir = gap >= 0 ? 1 : -1;
    a.x = Math.max(70, a.x - dir * push);
    b.x = Math.min(FIELD.width - 70, b.x + dir * push);
  }
}

function endRound(world, winnerIndex, reason) {
  const [a, b] = world.fighters;
  const loserIndex = winnerIndex === 0 ? 1 : 0;
  const winner = world.fighters[winnerIndex];
  const loser = world.fighters[loserIndex];
  world.winner = winnerIndex;
  world.loser = loserIndex;
  if (winnerIndex >= 0) {
    winner.rounds += 1;
    winner.state = 'win';
    winner.stateTime = 0;
    winner.move = null;
    winner.vx = 0;
    loser.state = 'ko';
    loser.stateTime = 0;
    loser.move = null;
    loser.vx = 0;
    addSpark(world, loser.x, loser.y - 100, '#ffd23e', 26, 520);
    world.shake = 12;
    world.banner = reason === 'time' ? 'TIME UP' : 'K.O.!';
    world.events |= EVENT_KO;
  } else {
    world.banner = 'DRAW';
    a.state = 'idle';
    b.state = 'idle';
  }
  world.phase = PHASE_ROUND_END;
  world.phaseTime = 0;
}

function beginRound(world) {
  resetPositions(world);
  world.banner = `ROUND ${world.round}`;
  world.phase = PHASE_INTRO;
  world.phaseTime = 0;
}

/** Advance the match one fixed step. `inputs` is [p1, p2] control states. Returns event bits. */
export function stepWorld(world, inputs) {
  world.events = 0;
  // Particles and shake always animate, even during hitstop.
  for (let i = world.particles.length - 1; i >= 0; i -= 1) {
    const p = world.particles[i];
    p.age += STEP;
    p.x += p.vx * STEP;
    p.y += p.vy * STEP;
    p.vy += 900 * STEP;
    if (p.age >= p.life) world.particles.splice(i, 1);
  }
  if (world.shake > 0) world.shake = Math.max(0, world.shake - 0.6);
  if (world.hitstop > 0) {
    world.hitstop -= 1;
    return world.events;
  }

  world.phaseTime += STEP;
  if (world.phase === PHASE_INTRO) {
    if (world.phaseTime >= ROUND_INTRO_SECONDS) {
      world.phase = PHASE_FIGHT;
      world.phaseTime = 0;
      world.banner = 'FIGHT!';
      world.events |= EVENT_ROUND;
    }
    return world.events;
  }
  if (world.phase === PHASE_ROUND_END) {
    if (world.phaseTime >= ROUND_END_SECONDS) {
      if (world.winner >= 0 && world.fighters[world.winner].rounds >= ROUNDS_TO_WIN) {
        world.phase = PHASE_MATCH_END;
        world.phaseTime = 0;
        world.events |= EVENT_MATCH;
      } else {
        world.round += 1;
        beginRound(world);
      }
    }
    return world.events;
  }
  if (world.phase === PHASE_MATCH_END) return world.events;

  // PHASE_FIGHT
  world.timer -= STEP;
  const [a, b] = world.fighters;
  stepFighter(world, a, b, inputs[0]);
  stepFighter(world, b, a, inputs[1]);
  separate(world);

  if (a.hp <= 0 || b.hp <= 0) {
    endRound(world, a.hp <= 0 && b.hp <= 0 ? -1 : a.hp <= 0 ? 1 : 0, 'ko');
  } else if (world.timer <= 0) {
    world.timer = 0;
    if (a.hp === b.hp) endRound(world, -1, 'time');
    else endRound(world, a.hp > b.hp ? 0 : 1, 'time');
  }
  return world.events;
}
