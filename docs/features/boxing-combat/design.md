# Boxing Combat

**Status:** in progress · **Updated:** 2026-12-24 · [GDD](../../GDD.md)

Front-facing arcade boxing where the player reads telegraphed boss windups, commits to timed dodges or guards, manages a 5-pip stamina bar, and punishes open windows with counter-jabs. Serves the **Readable Telegraphs First** pillar.

## Rules
1. Player starts each run with `100` HP, `5` Stamina pips, and `25` Frost Meter.
2. Actions commit with **no instant cancel**: dodging (`0.36s` active + `0.22s` recovery), guarding (`0.42s` active + `0.28s` recovery), and jabbing (`0.22s` swing + `0.16s` recovery, ~2.6 jabs/s max).
3. Dodging, guarding, and non-counter jabs cost `1` Stamina (`+1.65/s` regen while idle). Hitting `0` triggers a `1.1s` `EXHAUSTED` lockout.
4. During `windup`, a directional cue (`<< DODGE LEFT!`, `DODGE RIGHT! >>`, `vv GUARD / DUCK! vv`) is shown.
5. Matching the attack's `bestAvoid` when `windup` ends negates damage, refunds `+2` Stamina (clears `EXHAUSTED`), grants `+18` Frost Meter, and puts the boss into `open` (`counterWindowSec`).
6. Guarding a hook without matching `bestAvoid` reduces damage to `30%` (rounded). Unblocked hits deal full damage and reset `combo` to `0`.
7. Jabs deal `3` chip damage (`+3` Frost) on non-open bosses, or `18` CRIT damage (`27` with Mint Slow, `+14` Frost, `0` Stamina cost) when the boss is `open`.
8. If `bossArmor` is active, normal jabs clang for `0` damage until broken by **Icicle Uppercut**.

## Numbers
| Name | Value | Unit | What to watch in playtests |
|---|---|---|---|
| Player Max HP / Stamina | 100 / 5 | HP / pips | Should reward clean reads over mashing |
| Dodge active / cooldown | 0.36 / 0.58 | s | `0.22s` recovery prevents dodge-spam |
| Guard active / cooldown | 0.42 / 0.70 | s | `0.28s` recovery prevents guard-spam |
| Jab swing / cooldown | 0.22 / 0.38 | s | ~2.6 punches/s max |
| Exhausted lockout | 1.1 | s | Punishes hitting 0 stamina |
| Chip / Crit Jab | 3 / 18 (27) | damage | Big payoff for dodging into counter windows |
| Crit Hit-stop | 0.055 | s | Punchy freeze without eating inputs |

## Edge cases
- Input during `disguise`, `reveal`, `ko`, or `exhausted` is ignored so players cannot skip reveals or mash out of exhaustion.
- `trauma` decays in real time (`2.4/s`) even during `hitStopTimer` so screen shake never freezes.

## Open questions
- [ASSUMPTION] `1.65/s` stamina regen and `0.58s` dodge cooldown feel fair on Boss 5 (`0.43s` windup) on mobile touchscreens.

## History
- 2026-12-24: rebalanced with commitment locks, cooldowns, 5-pip stamina bar, and reduced idle chip damage.
- 2026-12-23: implemented in `src/game/boxingScene.ts`; documented in GDD v0.2.
