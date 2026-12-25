# Stolen Skills

**Status:** in progress · **Updated:** 2026-12-23 · [GDD](../../GDD.md)

Defeating a boss steals their signature technique, turning the Frost Meter into tactical counter-tools for the next boss's gimmick. Serves the **Every Victory Changes How You Fight** pillar.

## Rules
1. Player builds `frostMeter` (`0..100`) by landing jabs (`+9`), crits (`+16`), and clean dodges (`+18`).
2. **Icicle Uppercut** (unlocked after Boss 1, costs `40` Frost): shatters `bossArmor` if active (`35` dmg + `1.35s` stun) or deals `30` heavy dmg + `1.0s` stun.
3. **Spring-Snap Counter** (unlocked after Boss 2, costs `45` Frost): grants `1.8s` auto-parry stance; any incoming boss strike is parried for `40` dmg + `1.25s` stun.
4. Pressing `Space` smart-casts **Icicle Uppercut** if the boss has `bossArmor`, otherwise casts **Spring-Snap Counter** if ready.

## Numbers
| Name | Value | Unit | What to watch in playtests |
|---|---|---|---|
| Starting Frost Meter | 25 | % | Lets player reach first skill after ~1–2 dodges |
| Icicle Uppercut cost / dmg | 40 / 30–35 | % / dmg | Must be affordable before Boss 2 chips player down |
| Spring-Snap Counter cost / duration | 45 / 1.8 | % / s | Window long enough to catch Queen Frostbite's flurry |

## Edge cases
- Skills cannot be cast if `runStatus !== 'fighting'` or if the skill is not in `unlockedSkills`.

## Open questions
- [ASSUMPTION] Boss 3 Empress Glacier is beatable even if Frost Meter is temporarily empty (dodges still build meter).

## History
- 2026-12-23: implemented in `src/game/boxingScene.ts`; documented in GDD v0.2.
