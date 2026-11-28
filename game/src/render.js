// Everything the eye sees: the twilight dojo stage, the two fighters drawn limb by limb
// (Kira the slim ember fox, Bram the heavy stone badger — different silhouettes, colours and
// poses), health bars, timer, round pips, meters, hit sparks, and the title / pause /
// K.O. / winner screens. All art is drawn in code; there are no image files.
import { FIELD, FONT, FONT_DISPLAY, PALETTE } from './config.js';
import { PHASE_FIGHT, PHASE_INTRO, PHASE_MATCH_END, PHASE_ROUND_END } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const TAU = Math.PI * 2;

export function createRenderer(canvas) {
  canvas.width = FIELD.width;
  canvas.height = FIELD.height;
  const ctx = canvas.getContext('2d');

  function limb(x1, y1, x2, y2, width, colour) {
    ctx.strokeStyle = colour;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  function disc(x, y, r, colour) {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  }

  function text(str, x, y, size, colour, align, weight) {
    ctx.font = `${weight ?? 700} ${size}px ${FONT_DISPLAY}`;
    ctx.textAlign = align ?? 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = colour;
    ctx.fillText(str, x, y);
  }

  function bannerText(str, x, y, size, colour, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.font = `900 ${size}px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 10;
    ctx.strokeStyle = 'rgba(20,8,24,0.85)';
    ctx.strokeText(str, 0, 0);
    ctx.fillStyle = colour;
    ctx.fillText(str, 0, 0);
    ctx.restore();
  }

  // ---- the stage: sunset sky, sun, mountains, torii gate, lanterns, floor ----
  function drawStage(t) {
    const sky = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
    sky.addColorStop(0, PALETTE.skyTop);
    sky.addColorStop(0.55, PALETTE.skyMid);
    sky.addColorStop(1, PALETTE.skyLow);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, FIELD.width, FIELD.groundY + 2);
    // Sun, low over the gate.
    disc(640, 430, 86, PALETTE.sun);
    disc(640, 430, 66, 'rgba(255, 210, 122, 0.85)');
    // Far mountains.
    ctx.fillStyle = PALETTE.mountainFar;
    ctx.beginPath();
    ctx.moveTo(0, 520);
    ctx.lineTo(180, 380);
    ctx.lineTo(340, 500);
    ctx.lineTo(520, 360);
    ctx.lineTo(700, 505);
    ctx.lineTo(880, 390);
    ctx.lineTo(1060, 505);
    ctx.lineTo(1280, 400);
    ctx.lineTo(1280, 600);
    ctx.lineTo(0, 600);
    ctx.closePath();
    ctx.fill();
    // Near hills.
    ctx.fillStyle = PALETTE.mountainNear;
    ctx.beginPath();
    ctx.moveTo(0, 560);
    ctx.lineTo(240, 470);
    ctx.lineTo(470, 560);
    ctx.lineTo(760, 460);
    ctx.lineTo(1020, 560);
    ctx.lineTo(1280, 480);
    ctx.lineTo(1280, 600);
    ctx.lineTo(0, 600);
    ctx.closePath();
    ctx.fill();
    // Torii gate, centre back.
    ctx.fillStyle = PALETTE.gateRoof;
    ctx.fillRect(520, 300, 240, 16);
    ctx.fillStyle = PALETTE.gate;
    ctx.fillRect(505, 316, 270, 12);
    ctx.fillRect(548, 328, 18, 180);
    ctx.fillRect(714, 328, 18, 180);
    ctx.fillRect(548, 400, 184, 12);
    // Paper lanterns on posts, swaying gently.
    for (const [lx, sway] of [[150, 1], [1130, -1]]) {
      const swing = Math.sin(t * 1.2 + lx) * 3 * sway;
      ctx.strokeStyle = '#1c1024';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(lx, 470);
      ctx.lineTo(lx, 600);
      ctx.stroke();
      ctx.save();
      ctx.translate(lx + swing, 448);
      ctx.fillStyle = PALETTE.lantern;
      ctx.beginPath();
      ctx.ellipse(0, 0, 26, 34, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#d8322a';
      ctx.fillRect(-26, -8, 52, 6);
      ctx.fillRect(-26, 2, 52, 6);
      ctx.fillStyle = '#fff2c0';
      ctx.font = `700 22px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('炎', 0, 1);
      ctx.restore();
    }
    // Floor.
    ctx.fillStyle = PALETTE.floor;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    ctx.fillStyle = PALETTE.floorLine;
    for (let i = 0; i < 9; i += 1) {
      const y = FIELD.groundY + 14 + i * 13;
      ctx.fillRect(0, y, FIELD.width, 2);
    }
    // Drifting embers.
    for (let i = 0; i < 26; i += 1) {
      const ex = (i * 173 + t * (12 + (i % 5) * 6)) % FIELD.width;
      const ey = FIELD.groundY - ((i * 97 + t * 22) % 560);
      ctx.globalAlpha = 0.25 + 0.35 * Math.abs(Math.sin(t + i));
      disc(ex, ey, 2 + (i % 3), i % 2 ? '#ffb347' : '#ff7a2f');
    }
    ctx.globalAlpha = 1;
  }

  // ---- one fighter, drawn facing right in local space; caller flips for facing ----
  function drawFighter(f, t) {
    const def = f.def;
    const heavy = def.build === 'heavy';
    const hipY = -78;
    const shoulderY = heavy ? -122 : -126;
    const headY = heavy ? -146 : -150;
    const bob = f.state === 'idle' || f.state === 'walk' ? Math.sin(t * 3 + f.x * 0.01) * 2 : 0;
    const lean = f.state === 'hit' ? -0.22 : f.state === 'attack' && f.move?.name.includes('Rush') ? 0.18 : 0;
    const airY = f.y - FIELD.groundY; // 0 on the ground, negative in the air
    ctx.save();
    ctx.translate(f.x, f.y + bob * 0.4);
    ctx.scale(f.facing, 1);
    if (f.state === 'ko') {
      drawKnockedOut(f);
      ctx.restore();
      return;
    }
    ctx.rotate(lean);
    if (airY < 0) ctx.translate(0, airY);

    const legW = heavy ? 15 : 11;
    const armW = heavy ? 13 : 9;
    const torsoW = heavy ? 54 : 36;
    const isKicking = f.state === 'attack' && f.move === def.moves.kick;
    const isPunching = f.state === 'attack' && (f.move === def.moves.jab || f.move === def.moves.special);
    const attackT = f.state === 'attack' ? Math.min(1, f.moveTime / (f.move.startup + 1)) : 0;
    const walkSwing = f.state === 'walk' ? Math.sin(f.walkPhase) * 26 : 0;

    // Tail (Kira's fox tail, Bram's short stub) — behind the body.
    if (def.id === 'kira') {
      const wag = Math.sin(t * 4 + f.x * 0.02) * 8;
      ctx.strokeStyle = def.dark;
      ctx.lineWidth = 16;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-torsoW / 2, hipY + 6);
      ctx.quadraticCurveTo(-58, hipY - 6 + wag, -66, hipY - 42 + wag);
      ctx.stroke();
      ctx.strokeStyle = def.light;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(-58, hipY - 14 + wag);
      ctx.quadraticCurveTo(-64, hipY - 26 + wag, -66, hipY - 40 + wag);
      ctx.stroke();
    } else {
      disc(-torsoW / 2 - 2, hipY - 2, 9, def.dark);
    }

    // Legs.
    if (isKicking) {
      limb(-6, hipY, -14, 0, legW, def.dark); // standing leg
      const ext = 30 + attackT * 62;
      limb(6, hipY, ext, -52, legW + 2, def.colour); // extended kick
      disc(ext + 6, -52, 9, def.light); // foot
    } else if (f.state === 'jump') {
      limb(-8, hipY, -26, -8, legW, def.dark);
      limb(8, hipY, 30, -14, legW, def.colour);
    } else {
      limb(-8, hipY, -14 + walkSwing, 0, legW, def.dark);
      limb(8, hipY, 14 - walkSwing, 0, legW, def.colour);
    }

    // Torso.
    ctx.fillStyle = def.colour;
    ctx.beginPath();
    ctx.roundRect(-torsoW / 2, shoulderY, torsoW, hipY - shoulderY + 6, 12);
    ctx.fill();
    // Belly patch.
    ctx.fillStyle = def.light;
    ctx.beginPath();
    ctx.roundRect(-torsoW / 2 + 6, shoulderY + 16, torsoW - 12, hipY - shoulderY - 14, 8);
    ctx.fill();
    // Belt.
    ctx.fillStyle = def.dark;
    ctx.fillRect(-torsoW / 2, hipY - 10, torsoW, 9);

    // Back arm.
    const armSwing = f.state === 'walk' ? walkSwing * 0.5 : 0;
    if (f.state === 'block') {
      limb(-torsoW / 2 + 4, shoulderY + 6, torsoW / 2 + 16, shoulderY + 26, armW, def.dark);
      limb(torsoW / 2 - 2, shoulderY + 6, torsoW / 2 + 10, shoulderY - 6, armW, def.colour);
    } else if (f.state === 'win') {
      limb(-torsoW / 2 + 4, shoulderY + 6, -torsoW / 2 - 14, shoulderY - 34, armW, def.dark);
      limb(torsoW / 2 - 4, shoulderY + 6, torsoW / 2 + 16, shoulderY - 34, armW, def.colour);
    } else if (f.state === 'hit') {
      limb(-torsoW / 2 + 4, shoulderY + 6, -torsoW / 2 - 22, shoulderY - 8, armW, def.dark);
      limb(torsoW / 2 - 4, shoulderY + 6, torsoW / 2 - 20, shoulderY - 16, armW, def.colour);
    } else if (f.state === 'jump') {
      limb(-torsoW / 2 + 4, shoulderY + 6, -torsoW / 2 - 6, shoulderY - 26, armW, def.dark);
      limb(torsoW / 2 - 4, shoulderY + 6, torsoW / 2 + 8, shoulderY - 28, armW, def.colour);
    } else {
      limb(-torsoW / 2 + 4, shoulderY + 6, -torsoW / 2 - 4 + armSwing, shoulderY + 34, armW, def.dark);
    }

    // Head.
    const headR = heavy ? 26 : 23;
    disc(4, headY, headR, def.colour);
    // Ears.
    if (def.id === 'kira') {
      ctx.fillStyle = def.colour;
      ctx.beginPath();
      ctx.moveTo(-12, headY - headR + 6);
      ctx.lineTo(-20, headY - headR - 16);
      ctx.lineTo(-2, headY - headR - 2);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(12, headY - headR + 6);
      ctx.lineTo(20, headY - headR - 16);
      ctx.lineTo(26, headY - headR - 2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = def.light;
      ctx.beginPath();
      ctx.moveTo(-13, headY - headR + 2);
      ctx.lineTo(-17, headY - headR - 10);
      ctx.lineTo(-6, headY - headR - 4);
      ctx.closePath();
      ctx.fill();
    } else {
      disc(-14, headY - headR + 4, 8, def.dark);
      disc(16, headY - headR + 4, 8, def.dark);
      // Badger stripe.
      ctx.fillStyle = '#f4f1e8';
      ctx.beginPath();
      ctx.ellipse(6, headY - 8, 7, 14, 0.15, 0, TAU);
      ctx.fill();
    }
    // Eye (determined, facing forward) and headband / brow.
    ctx.fillStyle = '#1c1024';
    disc(14, headY - 4, 4, '#1c1024');
    ctx.fillStyle = def.accent;
    ctx.fillRect(-2, headY - 14, 30, 5);
    // Snout.
    if (def.id === 'kira') {
      ctx.fillStyle = def.light;
      ctx.beginPath();
      ctx.ellipse(20, headY + 8, 10, 7, 0, 0, TAU);
      ctx.fill();
      disc(28, headY + 6, 3, '#1c1024');
    } else {
      ctx.fillStyle = def.dark;
      ctx.beginPath();
      ctx.ellipse(18, headY + 10, 11, 8, 0, 0, TAU);
      ctx.fill();
      disc(27, headY + 8, 3.5, '#1c1024');
    }

    // Front arm — the one that throws punches.
    if (isPunching) {
      const ext = 26 + attackT * 66;
      const punchY = f.move === def.moves.special ? shoulderY - 4 : shoulderY + 12;
      limb(torsoW / 2 - 4, shoulderY + 6, torsoW / 2 + ext, punchY, armW + 2, def.colour);
      disc(torsoW / 2 + ext + 6, punchY, 10, def.light);
      if (f.move === def.moves.special && f.moveTime > f.move.startup) {
        ctx.globalAlpha = 0.55;
        disc(torsoW / 2 + ext + 6, punchY, 22 + Math.sin(t * 20) * 5, def.light);
        ctx.globalAlpha = 1;
      }
    } else if (f.state === 'block') {
      // Front forearm already drawn above.
    } else if (f.state === 'win' || f.state === 'hit' || f.state === 'jump') {
      // Back arm poses already cover both arms.
    } else {
      limb(torsoW / 2 - 4, shoulderY + 6, torsoW / 2 + 8 - armSwing, shoulderY + 34, armW, def.colour);
    }

    // Hit flash: a white silhouette blink while stunned.
    if (f.flash > 0 && f.state === 'hit') {
      ctx.globalAlpha = 0.45;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(-torsoW / 2, headY - headR, torsoW, hipY - headY + headR + 8, 12);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  /** A knocked-out fighter lying flat on the floor, stars circling. */
  function drawKnockedOut(f) {
    const def = f.def;
    const heavy = def.build === 'heavy';
    const w = heavy ? 150 : 130;
    ctx.rotate(0);
    ctx.translate(0, -14);
    // Body, horizontal.
    ctx.fillStyle = def.colour;
    ctx.beginPath();
    ctx.roundRect(-w / 2, -22, w, 34, 14);
    ctx.fill();
    ctx.fillStyle = def.light;
    ctx.beginPath();
    ctx.roundRect(-w / 2 + 18, -18, w - 40, 26, 10);
    ctx.fill();
    // Head at the far end.
    const hx = -w / 2 - 18;
    disc(hx, -6, heavy ? 24 : 21, def.colour);
    if (def.id === 'kira') {
      ctx.fillStyle = def.colour;
      ctx.beginPath();
      ctx.moveTo(hx - 8, -24);
      ctx.lineTo(hx - 16, -42);
      ctx.lineTo(hx + 2, -28);
      ctx.closePath();
      ctx.fill();
    } else {
      disc(hx - 12, -24, 7, def.dark);
    }
    ctx.fillStyle = '#1c1024';
    // X eyes.
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(hx - 8, -14);
    ctx.lineTo(hx, -6);
    ctx.moveTo(hx, -14);
    ctx.lineTo(hx - 8, -6);
    ctx.stroke();
    // Limbs sprawled.
    limb(-w / 2 + 10, 8, -w / 2 - 6, 26, 10, def.dark);
    limb(w / 2 - 10, 8, w / 2 + 14, 24, 10, def.colour);
    limb(w / 2 - 20, -18, w / 2 + 6, -30, 10, def.colour);
    // Circling stars.
    const st = performance.now() / 400;
    for (let i = 0; i < 3; i += 1) {
      const a = st + (i * TAU) / 3;
      const sx = hx + Math.cos(a) * 34;
      const sy = -34 + Math.sin(a) * 10;
      ctx.fillStyle = '#ffe27a';
      ctx.font = `700 18px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('★', sx, sy);
    }
  }

  // ---- hit sparks and particles ----
  function drawParticles(world) {
    for (const p of world.particles) {
      ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
      disc(p.x, p.y, p.size, p.colour);
    }
    ctx.globalAlpha = 1;
  }

  // ---- the HUD: health bars, timer, round pips, meters ----
  function healthBar(x, y, w, h, frac, colour, flip) {
    ctx.fillStyle = PALETTE.healthBack;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 6);
    ctx.fill();
    const fw = Math.max(0, Math.min(1, frac)) * w;
    ctx.fillStyle = frac < 0.25 ? PALETTE.healthLow : PALETTE.healthFull;
    ctx.beginPath();
    if (flip) ctx.roundRect(x + w - fw, y + 2, fw, h - 4, 5);
    else ctx.roundRect(x, y + 2, fw, h - 4, 5);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);
    // Damage ticks every quarter.
    ctx.strokeStyle = 'rgba(20,10,30,0.5)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i += 1) {
      const tx = x + (w / 4) * i;
      ctx.beginPath();
      ctx.moveTo(tx, y);
      ctx.lineTo(tx, y + h);
      ctx.stroke();
    }
  }

  function drawHud(world, ui) {
    const [a, b] = world.fighters;
    // Health bars.
    healthBar(48, 36, 480, 26, a.hp / 100, a.def.colour, false);
    healthBar(752, 36, 480, 26, b.hp / 100, b.def.colour, true);
    text(a.def.name, 48, 78, 24, a.def.colour, 'left', 900);
    text(b.def.name, 1232, 78, 24, b.def.colour, 'right', 900);
    text(a.def.title, 48, 100, 14, PALETTE.muted, 'left', 600);
    text(b.def.title, 1232, 100, 14, PALETTE.muted, 'right', 600);
    // Round pips.
    for (let i = 0; i < 2; i += 1) {
      disc(64 + i * 28, 118, 9, a.rounds > i ? '#ffd23e' : 'rgba(255,255,255,0.18)');
      disc(1216 - i * 28, 118, 9, b.rounds > i ? '#ffd23e' : 'rgba(255,255,255,0.18)');
    }
    text(`ROUND ${world.round}`, 640, 118, 15, PALETTE.muted, 'center', 700);
    // Timer.
    disc(640, 52, 34, 'rgba(20,10,30,0.8)');
    ctx.strokeStyle = world.timer <= 10 ? '#ff4b3e' : '#ffd23e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(640, 52, 34, 0, TAU);
    ctx.stroke();
    text(String(Math.ceil(world.timer)), 640, 54, 30, world.timer <= 10 ? '#ff6b5e' : '#fff3e0', 'center', 900);
    // Meters, bottom corners.
    const meterLabel = (f) => (f.meter >= 50 ? `${f.def.moves.special.name.toUpperCase()} READY` : f.def.moves.special.name.toUpperCase());
    ctx.fillStyle = 'rgba(20,10,30,0.7)';
    ctx.beginPath();
    ctx.roundRect(48, 668, 300, 14, 7);
    ctx.fill();
    ctx.fillStyle = PALETTE.meter;
    ctx.beginPath();
    ctx.roundRect(48, 668, 300 * Math.min(1, a.meter / 100), 14, 7);
    ctx.fill();
    text(meterLabel(a), 48, 652, 13, a.meter >= 50 ? '#5ee6ff' : PALETTE.muted, 'left', 800);
    ctx.fillStyle = 'rgba(20,10,30,0.7)';
    ctx.beginPath();
    ctx.roundRect(932, 668, 300, 14, 7);
    ctx.fill();
    ctx.fillStyle = PALETTE.meter;
    ctx.beginPath();
    ctx.roundRect(932 + 300 * (1 - Math.min(1, b.meter / 100)), 668, 300 * Math.min(1, b.meter / 100), 14, 7);
    ctx.fill();
    text(meterLabel(b), 1232, 652, 13, b.meter >= 50 ? '#5ee6ff' : PALETTE.muted, 'right', 800);
    // CPU tag.
    if (ui.cpu) text('P2: CPU', 1232, 140, 13, PALETTE.muted, 'right', 700);
  }

  function drawBanner(world) {
    const pop = world.phase === PHASE_INTRO
      ? Math.min(1, world.phaseTime / 0.25)
      : world.phase === PHASE_ROUND_END
        ? Math.min(1, world.phaseTime / 0.2)
        : 1;
    const scale = 0.7 + 0.3 * pop;
    const colour = world.banner === 'K.O.!' ? '#ff4b3e' : world.banner === 'FIGHT!' ? '#ffd23e' : '#fff3e0';
    bannerText(world.banner, 640, 300, world.banner === 'K.O.!' ? 120 : 84, colour, scale);
  }

  // ---- screens ----
  function drawTitle(world, ui, t) {
    // Fighters posed mid-stage behind the logo.
    drawFighter(world.fighters[0], t);
    drawFighter(world.fighters[1], t);
    ctx.fillStyle = 'rgba(20,10,30,0.45)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    bannerText('EMBER CLASH', 640, 150, 96, '#ffd23e', 1);
    text('DUEL OF THE TWIN FLAMES  •  A TWO-PLAYER FIGHTING GAME', 640, 215, 20, PALETTE.text, 'center', 700);
    // Menu.
    const pulse = 0.75 + 0.25 * Math.sin(t * 4);
    ctx.globalAlpha = pulse;
    text(ui.cpu ? '▶  VS CPU — press ENTER to fight the computer' : '▶  2 PLAYERS — press ENTER to fight', 640, 330, 26, '#fff3e0', 'center', 800);
    ctx.globalAlpha = 1;
    text('Press C to switch between 2 Players and VS CPU', 640, 362, 16, PALETTE.muted, 'center', 600);
    // Controls, two columns.
    ctx.fillStyle = PALETTE.panel;
    ctx.beginPath();
    ctx.roundRect(190, 400, 420, 190, 14);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(670, 400, 420, 190, 14);
    ctx.fill();
    text('PLAYER 1 — KIRA', 400, 428, 20, '#ff7a2f', 'center', 900);
    text('PLAYER 2 — BRAM', 880, 428, 20, '#3ec6b8', 'center', 900);
    const p1Lines = ['A / D — move', 'W — jump    S — block', 'F — Ember Jab', 'G — Fox Tail Kick', 'H — Flame Rush (50 meter)'];
    const p2Lines = ['◀ / ▶ — move', '▲ — jump    ▼ — block', ', — Stone Jab', '. — Badger Stomp', '/ — Quake Slam (50 meter)'];
    p1Lines.forEach((line, i) => text(line, 400, 458 + i * 24, 16, PALETTE.text, 'center', 600));
    p2Lines.forEach((line, i) => text(line, 880, 458 + i * 24, 16, PALETTE.text, 'center', 600));
    text('Best of 3 rounds  •  60 second timer  •  P pause  •  M mute', 640, 628, 16, PALETTE.muted, 'center', 600);
    if (ui.record) text(`Match record — You ${ui.record.wins} : ${ui.record.losses} CPU`, 640, 660, 15, PALETTE.muted, 'center', 600);
    // Clicking anywhere on the title starts the fight (see main.js).
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(16,8,24,0.72)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    bannerText('PAUSED', 640, 300, 72, '#fff3e0', 1);
    text('P or Esc — resume  •  R — restart the match', 640, 380, 20, PALETTE.muted, 'center', 600);
  }

  function drawMatchEnd(world) {
    const winner = world.fighters[world.winner];
    ctx.fillStyle = 'rgba(16,8,24,0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    bannerText(`${winner.def.name} WINS!`, 640, 250, 96, winner.def.colour, 1);
    text(`${winner.def.title} takes the match ${winner.rounds} — ${world.fighters[world.loser].rounds}`, 640, 330, 24, PALETTE.text, 'center', 700);
    const pulse = 0.75 + 0.25 * Math.sin(performance.now() / 250);
    ctx.globalAlpha = pulse;
    text('Press R or ENTER for a rematch', 640, 420, 24, '#ffd23e', 'center', 800);
    ctx.globalAlpha = 1;
  }

  return {
    draw(world, screen, ui, t) {
      ctx.save();
      if (world.shake > 0) {
        ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
      }
      drawStage(t);
      if (screen === SCREEN_TITLE) {
        drawTitle(world, ui, t);
      } else {
        drawFighter(world.fighters[0], t);
        drawFighter(world.fighters[1], t);
        drawParticles(world);
        drawHud(world, ui);
        if (world.phase === PHASE_INTRO || world.phase === PHASE_ROUND_END) drawBanner(world);
        else if (world.phase === PHASE_FIGHT && world.banner === 'FIGHT!' && world.phaseTime < 0.6) drawBanner(world);
        if (screen === SCREEN_PAUSED) drawPaused();
        if (screen === SCREEN_OVER || world.phase === PHASE_MATCH_END) drawMatchEnd(world);
      }
      ctx.restore();
    },
  };
}
