[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/captainhez666/aurora-street-cup/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/captainhez666/aurora-street-cup/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

# Aurora Street Cup — 5-a-side soccer under the lights

An entry for [make.fun's best soccer game bounty](https://make.fun/bounty/best-soccer-game-20261207-1600):
a complete 5-a-side street soccer game that runs offline from static files.
Ember Foxes vs Tide Sharks, two minutes on the clock, most goals when the
whistle blows takes the cup.

## How it plays

- **You are the ringed Fox.** The shirt switches to the Fox nearest the ball,
  so you are always in the move.
- **Move** with WASD or arrow keys. **Shift** sprints — sprinting drains the
  stamina bar under your shirt; walk a while and it comes back.
- **J / Z** passes to the best teammate ahead of you; **clicking the pitch**
  passes toward the click. **K / X / Space** shoots at the goal — a hard shot
  rises off the grass. **P** pauses, **R** restarts after full time, **M**
  mutes.
- The other Foxes hold a shape, make runs and press; the Sharks press your
  carrier, fall back into shape and shoot when they are close. Goalkeepers
  hold their line and rush a loose ball near the goal.
- A goal brings a banner, a crowd roar and a celebration; the conceding team
  kicks off again. At 0:00 the whistle blows three times and the full-time
  screen shows the score, shots and passes.

## What is in the game

- `game/src/config.js` — every tuning number: pitch, teams, speeds, stamina.
- `game/src/match.js` — the match: kickoff, clock, score, control, goals.
- `game/src/physics.js` — ball flight (with height), players, tackles, posts.
- `game/src/ai.js` — team brains: pressing, shape, support runs, shooting.
- `game/src/input.js` — keyboard and mouse.
- `game/src/render.js` — arena, crowd, pitch, kits, ball, scoreboard, banners.
- `game/src/audio.js` — all sound synthesised with WebAudio; no audio files.
- `game/src/shots.js` — staged scenes for the screenshots.
- `game/src/main.js` — boot and the fixed-step loop.
- `game/src/random.js` — seeded random for replays and the crowd.

## Play it

Open `game/index.html` in a desktop browser (or serve `game/` with any
static server). No network request, no build step. `?shot=start|play|goal|end`
stages a scene for a screenshot.
