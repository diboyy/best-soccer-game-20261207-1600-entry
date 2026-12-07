# Riverside Derby

[![make.fun](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/diboyy/best-soccer-game-20261207-1600-entry/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/diboyy/best-soccer-game-20261207-1600-entry/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)

An original top-down 2D soccer game built for the [make.fun](https://make.fun/bounty/best-soccer-game-20261207-1600) competition **best-soccer-game-20261207-1600** ("Make the best soccer game").

A neighbourhood derby at dusk on a riverside pitch: the Riverside Blues host the Dockside Reds for a 2-minute match under the floodlights. You control the home striker — shape the move with passes, press, sprint on stamina, and shoot when the opening comes. The crowd cheers when the ball crosses the line, and the full-time whistle settles it.

## How to play

- **Arrows / WASD** — move your player (ringed in gold).
- **X** — pass to the best-placed teammate; the ball travels with a visible trail and control follows the receiver.
- **Space** — shoot: the shot rises off the grass and bends toward goal.
- **Shift** — sprint; the stamina bar under the scoreboard drains and refills.
- **Click a blue teammate** — switch control to them.
- **M** — mute. **Enter** — kick off. **R** — play again after full time.

## The match

- 5v5: keeper, defender, two midfielders, striker per side. The Blues attack the right-hand goal.
- Keepers track the ball and dive at fast shots. Teammates push up to support an attack and drop goalside to defend.
- The ball has real momentum: dribble it, pass it with a lead, or shoot it rising and bending.
- Scoreboard (Blues vs Reds) and a 2:00 match clock count down in the top bar; a goal flashes the board, bursts the crowd and holds a GOAL banner before the kick-off resumes. At 0:00 the whistle blows and the result screen shows the final score.

## Play it

Serve `game/` with any static server and open `game/index.html` in a desktop browser:

```sh
node serve.ts   # http://localhost:8080
```

No libraries, no network requests, no build step — vanilla JavaScript and Canvas 2D, with sounds synthesised in WebAudio. `?shot=kickoff|pass|goal|fulltime` drops the game straight into that moment (used for the screenshots).

## Layout

- `game/index.html` — the page.
- `game/src/config.js` — every fixed number: pitch, teams, timing.
- `game/src/random.js` — the seeded generator (crowd, kick-off).
- `game/src/audio.js` — synthesised kick, pass, whistle and crowd cheer.
- `game/src/world.js` — the match: kick-off, ball physics, passing, shooting, keeper dives, team AI, goals.
- `game/src/input.js` — keyboard and mouse, turned into game input.
- `game/src/render.js` — the dusk pitch, floodlights, kits, ball, scoreboard and screens.
- `game/src/shots.js` — the four staged screenshot scenes, played by the real rules.
- `game/src/main.js` — boot and the fixed-timestep loop.
- `main.ts` — hands the game, its screenshots, and `dossier.json` to make.fun.
