# RUN Winter Jam — Snow Surprise: Boxing Rush

- **Jam:** RUN.world Winter Jam (`https://run.world/jams/winterjam`)
- **Deadline:** Monday, Jan 11, 2027 at 12:00 PM PT / **Tuesday, Jan 12, 2027 at 03:00 AM ICT**
- **Rules:** 100% original IP/art/code | Desktop Web + iOS + Android | Submit via `rundot deploy` → Public → click **Enter the jam** in RUN Creator Hub (Public alone does NOT enter).
- **Judging:** 40% Metrics (instant hook, fast restart, replays, leaderboard) | 40% Fun & Polish (controls, juice, crisp pixel art) | 20% Theme ("Snow Surprise").
- **Concept:** Front-facing 2D arcade boxing boss rush — dodge, guard, and counter-punch **5 disguised winter bosses** (plus **Empress Glacier: True Form** Phase 2), stealing each boss's signature skill (4 total) to shatter the next.

## Production Workflow (Real Milestones)
1. **M1 — Playable Core Slice (Done):** `rundot init --template 2d-pixi`, `patch-gg/pixelfx`, **5-boss + Phase 2** loop (`src/game/bosses.ts`), **4 stolen skills** (`icicle_uppercut`, `spring_counter`, `thermal_dash`, `peppermint_slow`), keyboard + touch controls, `RundotGameAPI.appStorage`, `npm run build` + `rundot predeploy`.
2. **M2 — Pixel-Art & UI Overhaul (Tuning):** `codixel` pixel-art sprites, 6 fixed per-boss `pixelcore` domains (`BOSS_DOMAINS` + `0.85s` Phase 2 cross-fade), player gloves/portrait, grounding (`anchor(0.5, 1.0)`, `cy = h * 0.74`, `BOSS_FOOT_OFFSET_Y`), and Deltarune-style pixel-framed HUD. *Verify `empress_glacier_p2.png` density/quantization consistency vs Phase 1.*
3. **M3 — Juice, Audio & Retention Polish (In Progress):** `src/game/audio.ts` gesture unlock + `safeResume()`, `docs/GDD.md` v0.5 scoring formula & S/A/B/C ranks (`VictoryBonus = 5000`, `S >= 28000`), non-blocking Final Choice epilogues (`Spare & Marry` / `Defeat Once & For All`), `RundotGameAPI.leaderboard` verification.
4. **M4 — QA & Ship Buffer (48h before deadline):** Playtest on desktop + mobile touch (`web-game-playtest`), verify updated `public/thumbnail.jpg` (`512×512`, `101,926` bytes from 2026-12-25) & `128px` legibility, confirm `DEV_TEST_FINAL_PHASE = false` (`line 79`) and `DEV_ONE_HIT_KILL = false` (`line 81`) in `src/game/boxingScene.ts`, reconcile Final Choice bonus (`1000/1200 + playerHp * 5` in code vs `VictoryBonus = 5000` in GDD), run `npm run build` + `rundot predeploy`, deploy **Private** → test in RUN host → **Public** → **Enter the jam**.

## Feature Triage
- **MVP (Must Ship):** Boxing combat (dodge/guard/jab/counter/stamina), **14.35s Pixel Boss Intro** (`intro_*.png` + `intro_theme.mp3`), **5 Snow Surprise bosses + Empress Glacier Phase 2**, **4 stolen skills** (Icicle Uppercut `[1]`, Spring-Snap Parry `[2]`, Thermal Dash-Jab `[3]`, Mint Freeze-Step `[4]`), 6 per-boss `BOSS_DOMAINS`, pixel-art sprites + `pixelfx`, pixel-framed HUD, instant restart, score/ranks & leaderboard.
- **Active Test Flags (Verified Cleared 2026-12-27):**
  - `DEV_TEST_FINAL_PHASE = false` (`src/game/boxingScene.ts:79`) — disabled.
  - `DEV_ONE_HIT_KILL = false` (`src/game/boxingScene.ts:81`) — disabled.
- **Stretch (Cut Order if Behind):**
  1. Endless / Rematch Boss Rush mode
  2. Boss-specific mid-fight mystery snowballs
  3. Chiptune background music loop (keep Web Audio SFX)
  4. Extra epilogue art/audio & no-hit bonus badges

## Cut Log
- *2026-12-25:* Removed legacy 60s DAY → SUNSET → NIGHT → DAWN arena cycle in favor of fixed per-boss `BOSS_DOMAINS` (D-005).
- *2026-12-25:* i18n / extra accessibility toggles marked out of scope for Winter Jam.
