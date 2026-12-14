# Tidebound Banner

[![make.fun bounty](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![make.fun rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/srakart28/tidebound-banner/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![make.fun reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/srakart28/tidebound-banner/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)

Entry for the make.fun bounty **"Make the best turn-based tactics game"**:
https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600

Four banner-keepers cross a drowning causeway to raise the Sunken Standard
before the tide takes the last road. A complete turn-based tactics campaign in
the browser: a **12×8 grid**, units with **moves and ranges** shown as blue and
red overlays, an **initiative turn order** bar, and an **enemy force to defeat
on maps that end** — three missions, the last against Captain Morvane himself.

## The campaign

- **Mission 1 · The Drowned Causeway** — learn the road: kelpwood cover, high
  reef, shallows that expose you, reef rock that blocks sight.
- **Mission 2 · Bellreef Ambush** — a brute, spitters on the flanks, and
  reinforcements delivered by the round-3 tide.
- **Mission 3 · The Sunken Standard** — Morvane holds the banner stone, rings
  the drowned bell at half health, and does not go quietly.

HP, XP and levels carry between missions; the party mends 45% on the road.
Finish all three for a grade from C to S.

## Tactics that matter

- **Damage preview before you commit** — hit %, damage, crit, and the counter
  coming back, with every modifier named ("Kelpwood +20 evade · High ground
  +10 hit · Flanked +10"). Misses are explained in the combat log.
- **Four keepers, four jobs** — Warden (spear 1–2, Shieldwall), Longbow
  (range 2–4, Volley 3×3), Tidecaller (Mend, Wave push), Skirmisher (fast,
  backstab, Dash). Abilities combine: push a brute off high ground, volley the
  shallows, shieldwall the choke point.
- **Terrain is the plan** — forest cover, high-ground range, exposed shallows,
  sight-blocking rock. Enemy AI scores kills, focuses the wounded, heals its
  own, and keeps its spitters at range.

## How to play

Open `game/index.html` in a desktop browser (offline, no build step), or run
`node serve.ts` and visit the printed address.

- **Click a blue tile** to move, a **red foe** to attack; hover any foe for
  the damage preview. **Undo move** before you act.
- **1** attack · **2** ability · **3** mend (Tidecaller) · **Space** wait ·
  **Arrows + Enter** move the cursor and confirm · **Esc** cancel ·
  **R** restart mission · **M** mute.

## Layout

- `game/index.html` + `game/src/*.js` — the game, one job per file:
  `config` (tuning/palette/terrain), `random` (seeded RNG), `units` (classes
  and abilities as data), `missions` (maps and objectives), `state`
  (initiative queue, campaign carry-over), `pathing` (move ranges, line of
  sight), `combat` (preview maths, abilities), `ai` (enemy plans + hero bot),
  `art` (terrain and unit silhouettes), `hud` (turn order, preview, log),
  `render` (every screen), `input`, `audio` (synthesised cues), `shots`
  (deterministic screenshot scenes), `main` (boot and turn flow).
- `main.ts` — hands the entry in: validates game + screenshots, copies them
  to the output directory and writes `dossier.json` via
  `vendor/makefun-game.ts`.
- `serve.ts` — tiny local static server for development.
- `screenshots/` — four real renders (`?shot=battle|campaign|wave|boss&seed=1`).

MIT licensed; see `LICENSE`.
