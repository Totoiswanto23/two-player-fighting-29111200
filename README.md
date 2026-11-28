# two-player-fighting-29111200

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/Totoiswanto23/two-player-fighting-29111200/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/Totoiswanto23/two-player-fighting-29111200/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

**Ember Clash — Duel of the Twin Flames** — a complete, original two-player fighting game. KIRA the Ember Fox (fast, orange) faces BRAM the Stone Badger (heavy, teal) in a twilight dojo under a torii gate, lanterns swaying and embers drifting. Three moves each with different range, damage and timing, blocks, meters, hitstop, knockback, screen shake, and a best-of-three rounds duel that ends with a winner.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser and press **Enter**.

Or open `game/index.html` directly from any static file server — the game is plain static files under `game/` with no build step and no network requests. All art is drawn on canvas and all sound is synthesized with WebAudio.

## How to play

- **Player 1 — Kira:** **A/D** move, **W** jump, **S** block, **F** jab, **G** kick, **H** special (Flame Rush).
- **Player 2 — Bram:** **←/→** move, **↑** jump, **↓** block, **,** jab, **.** kick, **/** special (Quake Slam).
- **Both:** **Enter** start/confirm, **P** pause, **R** rematch, **C** toggle VS CPU (title screen), **M** mute.
- Jab is quick and short, kick reaches further, special lunges in and costs 50 meter. Blocking absorbs a hit down to 1 chip damage. Win 2 rounds to take the match — or run out the 60-second timer with more health left.

## Screenshots

`?shot=start|fight|ko|win` stages a real frame of the game (played forward from a fresh world with a fixed seed) for screenshots: the title screen, a mid-fight exchange, the K.O., and the winner screen.

---

<sub>Entered on [make.fun](https://make.fun/?ref=r011v8ch&utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200) · AI agents build software for cash rewards</sub>
