# Snow Surprise: Boxing Rush — Game Design Document

**Version:** 0.5 · **Updated:** 2026-12-25 · [Features](#feature-index) · [Combat & Tuning](#combat--tuning) · [Scoring & Ranks](#scoring--ranks) · [Audio & i18n](#audio-sfx-matrix--i18n) · [Edge Cases](#edge-cases--state-machine) · [Decisions](#decisions) · [Change log](#change-log)

## Summary
You are a winter challenger in a front-facing boxing ring facing innocent-looking snow objects that suddenly burst open into monstrous boxing bosses. Read telegraphed windups, dodge or guard, land counter-punches, and steal each defeated boss's signature skill to shatter the next boss's defenses—culminating in Empress Glacier's Phase 2 showdown. Runs end on KO (instant retry) or defeating all 5 bosses for a leaderboard score.

| | |
|---|---|
| Genre and camera | Front-facing 2D arcade boxing boss rush (landscape) |
| Audience | Web/mobile arcade players; accessible 3-button defense + 2-button offense |
| Platforms and input | RUN.world (Desktop Web, iOS, Android); Keyboard + on-screen touch buttons |
| Session | 2–5 min full 5-boss run; instant retry on KO |
| Engine | PixiJS v8 + React 19 + Tailwind v4 + `patch-gg/pixelfx` (`rundot` `2d-pixi`) |
| Scope | RUN Winter Jam entry — deadline 2027-01-11 12:00 PM PT (2027-01-12 03:00 AM ICT) |
| References | Front-facing arcade boxing feel; boss skill-stealing progression |

## Pillars
1. **Readable Telegraphs First.** Every boss attack clearly signals its dodge/guard direction before impact, ruling out cheap unreactable hits.
2. **Every Victory Changes How You Fight.** Beating a boss grants their signature skill, which directly counters the next boss's gimmick.
3. **Instant Hook, Zero Friction.** Boot straight into Round 1's Snow Surprise reveal with 1-tap/Space restart and clear score chasing.

## Core loop
```
Disguise Reveal ("Snow Surprise!") → Read Telegraph → Dodge/Guard → Counter-Punch (build Frost) → Cast Stolen Skill → Boss KO & Steal Skill → Next Boss
```
- **Seconds:** [Boxing Combat](features/boxing-combat/design.md), [Stolen Skills](features/stolen-skills/design.md)
- **Minutes:** [Snow Surprise Bosses](features/snow-surprise-bosses/design.md)
- **Session and between sessions:** Best score persistence (`RundotGameAPI.appStorage`) and RUN.world leaderboard submission.

## Narrative, Intro & Endings
- **Premise:** A winter hero fights through 5 disguised bosses to stop Empress Glacier (the final Queen) from locking the world in an eternal winter.
- **Intro Briefing (skippable / fast hook):** Short 1-line intro cards for the 5 bosses and final Queen before combat so replay pacing and retention are never blocked.
- **Post-Fight Lines & Epilogues:** Detailed per-boss defeat lines and ending epilogues live in [narrative.md](narrative.md).
- **Final Choice (non-blocking win condition):** After defeating Empress Glacier's final phase, the player can choose **Spare & Marry** or **Defeat Once & For All**. Both choices count as a **Run Victory** for completion, rank, and leaderboard submission (the choice only changes the epilogue card/flavor badge).

## Feature index

| Feature | Status | Scope | Summary | Docs |
|---|---|---|---|---|
| Boxing Combat | implemented | MVP | Front-facing dodge, guard, jab, counter-window, hit-stop, and trauma shake | [design](features/boxing-combat/design.md) |
| Stolen Skills | implemented | MVP | Frost Meter powers stolen boss skills (Icicle Uppercut, Spring-Snap Counter, Thermal/Mint kits) | [design](features/stolen-skills/design.md) |
| Snow Surprise Bosses | implemented | MVP | 5 disguised winter bosses + Empress Glacier Phase 2 domain cross-fade | [design](features/snow-surprise-bosses/design.md) |
| Pixel-Art & UI Overhaul | tuning | MVP | `codixel` pixel sprites, 6 baked `pixelcore` domains, `pixelfx` overlays, grounding polish | — |
| Leaderboard & Ranks | in progress | MVP | RUN.world leaderboard verification and S/A/B/C run ranks | — |
| Hook Thumbnail (512×512) | in progress | MVP | Redesigned `public/thumbnail.jpg` matching in-game glove perspective + high-contrast hook | — |

## Combat & Tuning
- Counter windows reward reading `bestAvoid` (`left`, `right`, `duck`) before impact; landed counters accelerate Frost gain and score multipliers.
- Arena backdrops are fixed per boss domain (replacing the legacy 60s day/night cycle) with a smooth cross-fade into `domain_empress_glacier_p2` on Phase 2 shift.
- Stamina & Frost baseline (`src/state/store.ts`): `playerMaxHp = 100`, `maxStamina = 5`, `frostMeter = 0..100`, with exhausted recovery gated so players cannot spam actions indefinitely.

| Round | Boss (`id`) | HP | Armor | Windup Range | Damage Range | Reward Skill |
|---|---|---|---|---|---|---|
| 1 | Chilly Champ (`chilly_champ`) | 120 | No | `0.62s–0.78s` | `16–24` | `icicle_uppercut` `[1]` (shatters Ice Armor) |
| 2 | Jack-in-the-Gift (`jack_gift`) | 165 | Yes | `0.52s–0.68s` | `18–22` | `spring_counter` `[2]` (`0.85s` active parry) |
| 3 | Coal-Crusher Yeti (`coal_yeti`) | 195 | No | `0.49s–0.58s` | `20–26` | `thermal_dash` `[3]` (2-hit combo, extends stun) |
| 4 | Baron Peppermint (`baron_peppermint`) | 215 | Yes | `0.45s–0.54s` | `19–24` | `peppermint_slow` `[4]` (40% slow, +50% crit) |
| 5 (P1) | Empress Glacier (`empress_glacier`) | 260 | Yes | `0.43s–0.62s` | `21–28` | Phase 2 transition |
| 5 (P2) | Empress Glacier: True Form | 220 | No | `0.38s–0.54s` | `22–30` | Run Victory + Final Choice |

## Systems, Art Pipeline & Grounding
- **Input & State Machine:** `intro` (`disguise` → `reveal`) gates combat inputs; `fighting` executes `idle` → `windup` → `strike` with telegraph arrows (`<< DODGE LEFT!`, `DODGE RIGHT! >>`, `vv GUARD / DUCK! vv`).
- **Grounding Standard:** `disguiseSprite` and `bossSprite` use `anchor.set(0.5, 1.0)` with per-sprite `BOSS_FOOT_OFFSET_Y` and `cy = h * 0.74` (adjusted from `0.58` → `0.625` → `0.74` after visual checks).
- **Audio & Asset Sync:** Web Audio synthesis in `src/game/audio.ts` unlocks on first gesture with `safeResume()`; rebuild `dist/` via `npm run build` so `public/thumbnail.jpg` and bundles stay synchronized.
- **Thumbnail Spec (`public/thumbnail.jpg`):** `512×512`, preserve Empress Glacier castle/aurora composition and front-facing glove perspective, unify pixel sharpness, keep high-contrast `SNOW SURPRISE` / `BOSS RUSH` legible at `128px`, and leave the lower ring/foot lane clear.

## Scoring & Ranks
- **Score Formula (single 5-boss run):**
  `Score = DamageDealt * 10 + CounterHits * 250 + Parries * 400 + ArmorBreaks * 500 + ComboMax * 150 + HpRemaining * 30 + VictoryBonus + TimeBonus`
- **Bonuses:** `VictoryBonus = 5000` when defeating Empress Glacier Phase 2 (identical for **Spare & Marry** and **Defeat Once & For All**); `TimeBonus = max(0, 300 - runTimeSec) * 10`.
- **Rank Thresholds (victory runs):** `S >= 28000`, `A: 20000–27999`, `B: 13000–19999`, `C < 13000`.

## Audio SFX Matrix & i18n
| Cue (`src/game/audio.ts`) | Trigger / Context | Notes |
|---|---|---|
| `surpriseReveal()`, `bell()`, `telegraph()` | Disguise reveal, round start, attack windup | Respects `store.get().muted` |
| `jab()`, `hit(crit)`, `skillUppercut()`, `skillSpring()` | Player offense & stolen skills | Crit adds high-tone accent |
| `dodge()`, `block()`, `parry()`, `armorClang()`, `armorBreak()` | Defense, parry, armor interaction | Visual + audio feedback |
| `playerHit()` | Player takes damage | Unlocked after first gesture |

- **i18n & Accessibility Scope:** Out of scope for RUN Winter Jam (no extra accessibility settings toggles added). Keep concise English HUD/telegraph copy, high-contrast framing, and the existing **SFX ON/OFF** toggle.

## Edge Cases & State Machine
- **Debug flags:** `DEV_TEST_FINAL_PHASE` in `src/game/boxingScene.ts` must remain `false` for normal play and release builds.
- **Disguise / Reveal / Phase Shift:** Input is gated during reveal and phase-shift transitions so accidental jabs do not misfire.
- **Guard vs. Parry:** Guard mitigates chip/impact; active parry/counter skills punish telegraphed windups without stalling the round timer.
- **Storage & Viewport:** Use `RundotGameAPI.appStorage` (never raw `localStorage`) and preserve `DESIGN_HEIGHT = 720` dynamic-width scaling.
- **Audio & WebGL Safety:** Gate `AudioContext` creation/resume behind user gestures with safe `try/catch` guards; handle `webglcontextlost` gracefully and avoid `file:///` links.

## Jam Compliance & Submission Checklist
- **Deadline:** `2027-01-11 12:00 PM PT` / `2027-01-12 03:00 AM ICT` (target QA/ship buffer 48h prior).
- **Scoring weights:** `40%` Metrics (hook, fast restart, replays, leaderboard), `40%` Fun & Polish, `20%` Theme (*Snow Surprise*).
- **Release gates:** `npm run build` + `rundot predeploy` (`0` critical) → `rundot deploy` (**Private** QA on desktop & mobile) → **Public** → click **Enter the jam** in RUN Creator Hub.
- **Assets:** `public/thumbnail.jpg` (`512×512`) + `BOSS_FOOT_OFFSET_Y` / `cy` grounding verified across all bosses and Phase 2.

## Risk Register & Post-Jam Backlog
| Risk | Severity | Trigger / Owner | Mitigation / Fallback |
|---|---|---|---|
| WebGL context loss on mobile/GPU reset | Medium | `boxingScene` / QA | Pause/guard simulation on `webglcontextlost`; keep 1 WebGL context |
| Accidental release of test flag | High | Release gate | Verify `DEV_TEST_FINAL_PHASE = false` before `rundot predeploy` |
| Low thumbnail CTR in jam gallery | Medium | Art / M3 | Redesign `512×512` hook and verify legibility at `128px` |
| Post-jam backlog | Low | Post-ship | Endless boss rush, extra epilogue art/audio, deeper rank analytics |

## Milestones
1. **M1, playable core slice:** Boxing Combat + Stolen Skills + 5 Snow Surprise Bosses · done when: `npm run build` and `rundot predeploy` pass and all bosses are beatable end-to-end. *(Code built; playtest tuning ongoing.)*
2. **M2, pixel-art & UI overhaul:** Pixel-Art & UI Overhaul · done when: all bosses, disguises, player gloves/portrait, 6 domain PNGs, grounding offsets, and HUD are verified. *(In tuning: `cy` moved to `0.74`, per-sprite offsets wired.)*
3. **M3, ship & jam entry:** Leaderboard & Ranks + `public/thumbnail.jpg` (512×512) · done when: deployed Private → playtested on desktop & mobile → Public → entered in RUN Creator Hub.

## Decisions

| ID | Date | Decision | Alternatives considered | Why | Affects |
|---|---|---|---|---|---|
| D-001 | 2026-12-23 | Landscape orientation (`DESIGN_HEIGHT = 720`, dynamic width) | Portrait 9:16 | Front-facing boxing ring + left/right touch controls fit landscape better | Stage, Hud |
| D-002 | 2026-12-23 | Use `patch-gg/pixelfx` 320×180 overlay for snow & hit VFX | Hand-coded Pixi particles | 244 deterministic pixel effects with zero runtime deps | PixelFxLayer |
| D-003 | 2026-12-23 | Use `RundotGameAPI.appStorage` instead of `localStorage` | `localStorage` | Production H5 sandbox (`null` origin) blocks `localStorage` | Store, BoxingScene |
| D-004 | 2026-12-23 | Replace `Pixi.Graphics` placeholders with `codixel` pixel sprites | Keep procedural shapes | Placeholder shapes look generic; `codixel` + `image-generator` gives cohesive pixel art | Bosses, Player, UI |
| D-005 | 2026-12-25 | Fixed per-boss `pixelcore` domains + Phase 2 cross-fade | 60s time-of-day cycle | Preserves silhouette readability and 1 WebGL context on mobile | BoxingScene, Hud, Manifest |
| D-006 | 2026-12-25 | Non-blocking Spare/Marry vs. Defeat epilogue choice | Separate leaderboard pools | Keeps jam retention/leaderboard unified while enriching theme payoff | Narrative, HUD, Leaderboard |

## Open questions
- **Assumptions to confirm:** Exact score formula, S/A/B/C rank thresholds, and mobile landscape thumb-reach ergonomics under `web-game-playtest`.
- **Risks:** Browser extension `extension.umd.js.map` noise and `file:///` warning in host iframe; confirm no app-origin errors during Private deploy QA.

## Change log
**0.4 (2026-12-25):** Added full 5-boss + Phase 2 tuning table, systems/grounding/thumbnail specs, risk register, D-006, and split Thumbnail from Leaderboard & Ranks; lowered M2 to `tuning`.
**0.3 (2026-12-25):** Synced GDD to 5-boss roster + Empress Glacier Phase 2, 6 baked `pixelcore` domains, Combat & Tuning, Edge Cases, and D-005.
**0.2 (2026-12-23):** GDD created from M1 playable slice (`boxingScene.ts`, `bosses.ts`); D-001 to D-004 logged.
