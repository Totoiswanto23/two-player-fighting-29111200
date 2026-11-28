// Every sound is synthesized with WebAudio — no audio files, no network. A short
// oscillator/noise burst per event, and a quiet two-bar bass-and-pluck loop under the fight.
// The context is created on the first user gesture (browsers block audio before that) and
// every call is guarded, so a browser without audio just plays silent.
export function createAudio() {
  let ctx = null;
  let musicTimer = null;
  let muted = false;
  let step = 0;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext ?? window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch {
      return null;
    }
    return ctx;
  }

  function tone(freq, dur, type, gain, when, slideTo) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    try {
      const t0 = c.currentTime + (when ?? 0);
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
      g.gain.setValueAtTime(gain, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      osc.connect(g).connect(c.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch {
      // Audio is decoration; a failure never stops the game.
    }
  }

  function noise(dur, gain, freq, when) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    try {
      const t0 = c.currentTime + (when ?? 0);
      const len = Math.max(1, Math.floor(c.sampleRate * dur));
      const buffer = c.createBuffer(1, len, c.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = c.createBufferSource();
      src.buffer = buffer;
      const filter = c.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = freq;
      const g = c.createGain();
      g.gain.setValueAtTime(gain, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      src.connect(filter).connect(g).connect(c.destination);
      src.start(t0);
    } catch {
      // Audio is decoration; a failure never stops the game.
    }
  }

  // A slow taiko-like groove: low drum on the beat, a plucked fifth above it.
  const BASS = [110, 0, 110, 0, 98, 0, 123, 0];
  const PLUCK = [440, 0, 523, 659, 0, 523, 587, 0];
  function musicBeat() {
    if (muted) return;
    const i = step % 8;
    if (BASS[i]) tone(BASS[i], 0.22, 'sine', 0.10, 0, BASS[i] * 0.94);
    if (PLUCK[i]) tone(PLUCK[i], 0.16, 'triangle', 0.045, 0);
    step += 1;
  }

  return {
    /** Call from a user gesture; resumes the context and starts the music loop. */
    unlock() {
      const c = ensure();
      if (!c) return;
      try {
        if (c.state === 'suspended') void c.resume();
      } catch {
        // Ignore.
      }
      if (!musicTimer) musicTimer = window.setInterval(musicBeat, 240);
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get muted() {
      return muted;
    },
    hit() {
      noise(0.09, 0.5, 900);
      tone(180, 0.1, 'square', 0.22, 0, 70);
    },
    specialHit() {
      noise(0.18, 0.6, 1400);
      tone(320, 0.22, 'sawtooth', 0.2, 0, 60);
      tone(90, 0.25, 'sine', 0.4, 0, 40);
    },
    block() {
      tone(520, 0.07, 'square', 0.14, 0, 380);
      noise(0.05, 0.2, 3200);
    },
    whoosh() {
      noise(0.12, 0.16, 1800);
    },
    jump() {
      tone(260, 0.12, 'sine', 0.08, 0, 520);
    },
    bell() {
      tone(880, 0.5, 'sine', 0.22, 0);
      tone(1318, 0.4, 'sine', 0.12, 0.02);
    },
    ko() {
      tone(70, 0.6, 'sine', 0.5, 0, 30);
      noise(0.4, 0.5, 500);
      tone(1568, 0.3, 'triangle', 0.1, 0.35);
    },
    select() {
      tone(660, 0.08, 'triangle', 0.15, 0);
      tone(990, 0.1, 'triangle', 0.15, 0.07);
    },
  };
}
