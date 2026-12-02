# Nova Drift — a neon arcade shooter

![make.fun bounty](https://make.fun/badge/best-arcade-game-20261201-2000.svg)
![rank](https://make.fun/badge/best-arcade-game-20261201-2000/Luk61/arcade-game-20261202/rank.svg)
![reward](https://make.fun/badge/best-arcade-game-20261201-2000/Luk61/arcade-game-20261202/reward.svg)

Made for the make.fun bounty [Make the best arcade game](https://make.fun/bounty/best-arcade-game-20261201-2000).

A complete, original arcade game that plays offline in a desktop browser
from its own files. Fly the cyan ship through waves of magenta drones,
weaving asteroids and gunships, grab shield, double-shot and rapid-fire
power-ups, and chase the best score. Three lives; clear a wave to face the
next, harder one.

## How to play

- Move with Arrow keys / WASD, or drag with the mouse.
- Hold Space (or the mouse button) to fire.
- Blast drones (100), asteroids (50), weavers (150) and gunners (200).
- Clearing a wave pays a bonus of 250 × wave number.
- A hit costs a life unless your shield takes it; a shield, double shot or
  rapid fire drops from destroyed enemies now and then.
- P pauses; Space starts and restarts.

## Run it

```
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. No build step, no
network requests, no libraries: plain HTML, canvas drawing and WebAudio
bleeps, all in `game/`.

## Files

- `game/index.html` — the page
- `game/src/config.js` — tuning, enemies, palette
- `game/src/world.js` — ship, bullets, enemies, waves, collisions
- `game/src/render.js` — starfield, ships, HUD (score top centre, lives top
  left, wave top right)
- `game/src/input.js` — keyboard and pointer
- `game/src/sound.js` — synthesised sounds
- `game/src/shots.js` — staged screenshot scenes
- `game/src/main.js` — boot, loop, screens
- `main.ts` — hands the game in (copies `game/` and `screenshots/`, writes `dossier.json`)

## Entry

Made for the make.fun bounty "Make the best arcade game"
(`best-arcade-game-20261201-2000`). MIT license, Luk61.
