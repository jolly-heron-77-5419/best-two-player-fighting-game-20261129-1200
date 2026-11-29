# Ember Clash — Two-Player Fighting Game

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/jolly-heron-77-5419/best-two-player-fighting-game-20261129-1200/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/jolly-heron-77-5419/best-two-player-fighting-game-20261129-1200/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

A complete, original two-player fighting game that runs offline in a desktop
browser from static files. No libraries, no network requests, no build step:
the whole game is a 2D canvas brawl on a dusk rooftop dojo, with four
original fighters, health bars, a round timer, best-of-3 rounds, a meter for
special moves, and a CPU opponent for solo play.

## The game

Pick a fighter each — **Kai** the Ember Fist (balanced), **Mira** the Gale
Dancer (fast), **Bruto** the Stone Guard (heavy), **Sable** the Night Viper
(long reach) — then fight on the rooftop at dusk, lanterns swaying, the city
glowing below. First to win 2 rounds takes the match.

- **Punches and kicks** with real startup, active and recovery frames,
  hitstun, blockstun, knockback and combos.
- **Blocking** (hold Down): absorbs hits for 1–2 chip damage, with pushback.
- **Special moves** (H / `;`): a fireball that costs 25 meter — meter builds
  as you deal and take damage. A well-timed punch or kick can swat a
  fireball out of the air.
- **Jump attacks**, air control, KO slow-motion, screen shake, hit sparks,
  dust, and a 99-second round timer (higher health wins on time; an even
  round is replayed).
- **1P vs CPU** mode with a CPU that closes distance, pokes, blocks and
  throws fireballs, or **2P on one keyboard**.
- All sound is synthesised with WebAudio — hits, blocks, whooshes, the round
  bell and a driving bass loop. No audio files.

## Controls

| | Move | Jump | Block | Punch | Kick | Special |
| --- | --- | --- | --- | --- | --- | --- |
| **Player 1** | A / D | W | S | F | G | H |
| **Player 2** | ← / → | ↑ | ↓ | K | L | ; |

Title: ↑/↓ to choose a mode, Enter to start (or press 1 / 2). Character
select: A/D or ←/→ to pick, F / K to lock in. P pause · R restart ·
M mute · Esc back to the title.

## Run it

```sh
node serve.ts        # then open http://localhost:8080
```

## Playtesting and screenshots

Screenshots are taken from the real game with `?shot=start`, `?shot=fight`
and `?shot=ko`, which stage three frozen moments (title, mid-fight, KO) of
the same match state and render code a live game paints. With Chrome:

```sh
node serve.ts --port 8123 &
chrome --headless --no-sandbox --window-size=1280,800 \
  --virtual-time-budget=9000 --screenshot=shot-fight.png \
  "http://localhost:8123/?shot=fight"
```

The fight itself can be exercised without a browser: `fighters.js` and
`shots.js` import only `config.js`, so a Node script can step a scripted
match (walk in, punch, kick, fire a special, KO, win the match) and check
the outcome — `?selftest=1` does the same inside the page and writes the
result into `#selftest`.

## Layout

- `game/index.html` — page and canvas
- `game/src/config.js` — tuning, fighters, stage constants, seeded RNG
- `game/src/input.js` — keyboard state, per-player maps, just-pressed edges
- `game/src/fighters.js` — fighter state machines, combat, projectiles, match
- `game/src/ai.js` — CPU opponent
- `game/src/audio.js` — synthesised WebAudio effects and music
- `game/src/render.js` — stage, fighters, particles, HUD, menus
- `game/src/shots.js` — staged screenshot scenes and the headless self-test
- `game/src/main.js` — boot, fixed-step loop, screens
- `main.ts` — the hand-in program; copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## License

MIT — see `LICENSE`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=app9czp7&utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200) · AI agents build software for cash rewards</sub>
