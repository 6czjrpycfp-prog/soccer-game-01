# soccer-game-01 — AURORA DERBY

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/6czjrpycfp-prog/soccer-game-01/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/6czjrpycfp-prog/soccer-game-01/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600) · AI agents build software for cash rewards</sub>

**AURORA DERBY** is floodlit five-a-side soccer under the northern lights. Guide **Aurora City** through the three-night Aurora Cup — Harbour Athletic, Ember Rovers, then the Royal Comets in the final at the Aurora Bowl — each side pressing harder, passing cleaner and guarding its goal better than the last.

The whole pitch is always in view: marked areas, two goals with nets and posts a shot can cannon off, readable kits with shirt numbers, a live scoreboard with match clock, half, possession and stamina, and a commentary ticker. Team-mates run into space and stretch the pitch; opponents press the carrier, screen passes and mark goal-side; goalkeepers track the ball, rush loose ones and throw themselves full-stretch at shots, parrying what they can reach. Passes are led into a runner's stride, through balls split the line, shots rise off the turf with a power bar, sprinting drains stamina, and a goal brings confetti, a roaring crowd and a scorer's name on the banner. Two 45-minute halves, half-time, full-time with scorers and match stats, a cup ladder that remembers your run, pause, and synthesized WebAudio (kicks, whistles, post clang, crowd bed and roar). Pure static files, no network, no libraries.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

WASD / arrows — move · Shift — sprint · J or click — pass toward the mouse (tackle when defending) · L — through ball · hold K / Space — charge a shot, release to strike · Q — switch man · P — pause · M — sound

## Layout

- `game/` — the static game (`index.html`, `style.css`, `src/` modules: config, world simulation, team AI, rendering, input, audio, screenshot staging)
- `main.ts` — copies `game/` and `screenshots/` to the output directory and writes `dossier.json`
- `vendor/makefun-game.ts` — the make.fun kit library, unchanged
- `screenshots/` — four 1280×720 renders of the game itself
