// The two fighters of Ember Clash, and every move they can throw. Kira the ember fox is
// quick and light: her jab is fast but short, her kick reaches further, and her special is a
// lunging flame rush. Bram the stone badger is slow and heavy: every hit of his lands harder,
// and his special is a ground-shaking overhead slam. Each move has its own reach (range),
// damage, startup, active and recovery frames, so the match-up rewards spacing and timing.
//
// A move: { name, range, damage, startup, active, recovery, hitstun, blockstun, push, meter }
// Frames are 1/60 s steps. `range` is measured from the attacker's centre to the defender's
// centre; the hitbox itself extends a little past the attacker's fist or foot.

export const FIGHTERS = [
  {
    id: 'kira',
    name: 'KIRA',
    title: 'the Ember Fox',
    colour: '#ff7a2f',
    dark: '#c24e12',
    light: '#ffc46b',
    accent: '#ffe9a8',
    speed: 430,
    build: 'slim',
    blurb: 'Quick paws, quick temper.',
    moves: {
      jab:     { name: 'Ember Jab',    range: 92,  damage: 5,  startup: 4,  active: 3,  recovery: 8,  hitstun: 11, blockstun: 7,  push: 130, meter: 8 },
      kick:    { name: 'Fox Tail Kick', range: 132, damage: 9,  startup: 8,  active: 4,  recovery: 15, hitstun: 15, blockstun: 10, push: 220, meter: 11 },
      special: { name: 'Flame Rush',   range: 185, damage: 15, startup: 13, active: 6,  recovery: 24, hitstun: 20, blockstun: 14, push: 380, meter: 0, cost: 50, lunge: 520 },
    },
  },
  {
    id: 'bram',
    name: 'BRAM',
    title: 'the Stone Badger',
    colour: '#3ec6b8',
    dark: '#1f7a70',
    light: '#8ff0e2',
    accent: '#d8fff6',
    speed: 330,
    build: 'heavy',
    blurb: 'Slow feet, heavy fists.',
    moves: {
      jab:     { name: 'Stone Jab',     range: 96,  damage: 7,  startup: 6,  active: 3,  recovery: 11, hitstun: 12, blockstun: 8,  push: 170, meter: 9 },
      kick:    { name: 'Badger Stomp',  range: 126, damage: 11, startup: 10, active: 4,  recovery: 18, hitstun: 16, blockstun: 11, push: 280, meter: 12 },
      special: { name: 'Quake Slam',   range: 168, damage: 17, startup: 16, active: 6,  recovery: 28, hitstun: 22, blockstun: 15, push: 430, meter: 0, cost: 50, lunge: 300 },
    },
  },
];

/** The fighters' starting spots, in playfield coordinates. */
export const SPAWN = { p1: 430, p2: 850 };

/** How far apart the fighters stand when a round (re)starts. */
export const ROUND_INTRO_SECONDS = 1.1;

/** How long the K.O. banner stays up before the next round or the winner screen. */
export const ROUND_END_SECONDS = 2.2;
