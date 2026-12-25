# RUN Winter Jam — Snow Surprise: Boxing Rush

- **Jam:** RUN.world Winter Jam (`https://run.world/jams/winterjam`)
- **Deadline:** Monday, Jan 11, 2027 at 12:00 PM PT / **Tuesday, Jan 12, 2027 at 03:00 AM ICT**
- **Rules:** 100% original IP/art/code | Desktop Web + iOS + Android | Submit via `rundot deploy` → Public → click **Enter the jam** in RUN Creator Hub (Public alone does NOT enter).
- **Judging:** 40% Metrics (instant hook, fast restart, replays, leaderboard) | 40% Fun & Polish (controls, juice, crisp pixel art) | 20% Theme ("Snow Surprise").
- **Concept:** You dodge, guard, and counter-punch disguised winter bosses in a Giga Queen-style ring, stealing each boss's signature skill to shatter the next.

## Production Workflow (Real Milestones)
1. **M1 — Playable Core Slice (Done):** `rundot init --template 2d-pixi`, `patch-gg/pixelfx`, 3-boss loop, keyboard + touch controls, `RundotGameAPI.appStorage`, `npm run build` + `rundot predeploy`.
2. **M2 — Pixel-Art & UI Overhaul (Next):** Replace placeholder `Pixi.Graphics` shapes with `codixel`-processed pixel-art sprites (bosses, disguises, player gloves, HUD portrait, arena) + Deltarune-style pixel-framed UI.
3. **M3 — Juice, Audio & Retention Polish:** Tune telegraph/counter timing, add run quests/rank grades (S/A/B/C), music/SFX polish, and `RundotGameAPI.leaderboard` verification.
4. **M4 — QA & Ship Buffer (48h before deadline):** Playtest on desktop + mobile touch (`web-game-playtest`), replace `public/thumbnail.jpg` (512×512), `rundot predeploy`, deploy **Private** → test in RUN host → **Public** → **Enter the jam**.

## Feature Triage
- **MVP (Must Ship):** Boxing combat (dodge/guard/jab/counter), 3 Snow Surprise bosses (disguise → reveal), 2 stolen skills (Icicle Uppercut, Spring-Snap Counter), pixel-art sprites + `pixelfx`, Deltarune-style HUD, instant restart, score/leaderboard.
- **Stretch (Cut Order if Behind):**
  1. Endless / Rematch Boss Rush mode
  2. Boss-specific mid-fight mystery snowballs
  3. Chiptune background music loop (keep Web Audio SFX)
  4. Rank grades (S/A/B/C) & no-hit bonus badges

## Cut Log
- *(none yet)*
