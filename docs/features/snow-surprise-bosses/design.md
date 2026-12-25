# Snow Surprise Bosses

**Status:** in progress · **Updated:** 2026-12-23 · [GDD](../../GDD.md)

Every encounter opens with an innocent winter disguise that bursts into a boxing boss ("Snow Surprise!"), escalating from basic hooks to Ice Armor and multi-hit flurries. Serves the **Instant Hook, Zero Friction** pillar.

## Rules
1. Each boss starts in `disguise` (`1.05s`) before triggering `reveal` (`0.75s`) with `pixelfx` `frost-nova` + `snowflake-burst` + `exclamation`.
2. **Boss 1 — Chilly Champ** (`120` HP, no armor): teaches Left Hook (`0.62s`), Right Hook (`0.62s`), Overhead Slam (`0.78s`). Rewards **Icicle Uppercut**.
3. **Boss 2 — Jack-in-the-Gift** (`165` HP, starts with `bossArmor`): faster `0.50s` spring jabs + `0.68s` pop-out uppercut. Rewards **Spring-Snap Counter**.
4. **Boss 3 — Empress Glacier** (`230` HP, starts with `bossArmor`): `0.45s` royal hooks, `0.60s` Blizzard Barrage, `0.66s` Titan Glacier Slam.
5. Defeating Boss 3 awards `+1000 + playerHp * 5` bonus points and submits `score` to `RundotGameAPI.leaderboard`.

## Numbers
| Name | Value | Unit | What to watch in playtests |
|---|---|---|---|
| Disguise / Reveal duration | 1.05 / 0.75 | s | Quick enough for fast retries, dramatic enough to read |
| Boss HP (B1 / B2 / B3) | 120 / 165 / 230 | HP | Target ~35–60s per boss |
| Fastest windup (B1 / B2 / B3) | 0.62 / 0.50 / 0.45 | s | Watch if 0.45s is too fast on mobile touch |

## Edge cases
- Bosses cannot take damage during `disguise`, `reveal`, or `ko`.

## Open questions
- [ASSUMPTION] 3 bosses is the ideal jam scope; Endless Rematch mode is on the stretch list in `JAM.md`.

## History
- 2026-12-23: implemented in `src/game/bosses.ts`; documented in GDD v0.2.
