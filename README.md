# Ketapel Karts — Tail Them, Sling Past Them!

[![make.fun](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/jajanb923-netizen/best-kart-racer-game-20261222-1600/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/jajanb923-netizen/best-kart-racer-game-20261222-1600/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)

Entry for the make.fun bounty: https://make.fun/bounty/best-kart-racer-game-20261222-1600

A complete browser kart racer on the Nusa Loop, an island circuit with a
volcano, grandstand, warung houses and a bamboo shortcut. Eight karts, three
laps, seven AI rivals — and one named hook: the **Ketapel Sling**. Sit in a
rival's slipstream and the ketapel meter winds up; full meter slings you past
the pack. Drift corners to bank boost (blue sparks, then gold), and grab
item crates for comeback tools weighted to your position: Sambal Surge boost,
Bamboo Bubble shield, Durian Drop hazard, and the homing Magnet Mango.

## How to play

Open `game/index.html` in desktop Chrome (or serve `game/` with any static
server). No network, no build step.

- Drive: WASD / arrow keys · Drift: SHIFT · Use item: SPACE
- Pause: P / ESC · Restart: R
- Mouse: click buttons; hold on the track to steer toward the pointer
- Tail a rival closely to wind the KETAPEL SLING meter in the HUD
- The bamboo SHORTCUT cuts the northern hairpin — narrower, but shorter

## Structure

- `game/src/track-layout.js` — circuit spline, shortcut, gates, item rows, grid
- `game/src/kart-physics-drift.js` — grip, drift-charge boost, spin-outs, ketapel slipstream
- `game/src/ai-rivals.js` — racing lines, braking, drift, item use, rubber-banding
- `game/src/items-comeback.js` — crates, position-weighted roulette, four items
- `game/src/race-state-laps.js` — countdown, checkpoint gates, laps, positions, finish
- `game/src/render-track-scenery.js` — pre-rendered island, kerbs, gantry, scenery
- `game/src/render-karts-effects.js` — karts by colour, smoke, flames, crates, projectiles
- `game/src/hud-menus.js` — lap/position/clock, standings, item slot, ketapel meter, minimap
- `game/src/input-keyboard-mouse.js` · `game/src/procedural-audio.js` · `game/src/main-game-loop.js`

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
to the output directory and writes `dossier.json` via `vendor/makefun-game.ts`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

MIT licensed; original name, art, sounds and track.
