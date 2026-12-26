# Stolen Skills (Signature Moves)

**Status:** in design · **Updated:** 2026-12-25 · [GDD](../../GDD.md)

Every boss **owns and uses** a signature move during combat. Defeating that boss lets the player **steal that exact technique**, converting the Frost Meter into tactical counter-play—not just raw damage. Serves the **Every Victory Changes How You Fight** pillar.

## VFX & Asset Pipeline Rule
Generate base VFX/sprites via **`rundot` first** (current balance: `10,190 credits` as of `2026-12-25`), then pass into **`pixelfx`** for canvas integration. Only fall back to procedural/hand-coded VFX when `rundot` credits are exhausted.

## Boss Signature Moves ↔ Stolen Player Skills

| Boss | Signature Move Used by Boss (Telegraph & Threat) | Stolen Skill (Player Cast) | Tactical Effect (Beyond Damage) |
|---|---|---|---|
| **1. Chilly Champ** (`chilly_champ`) | **Icicle Uppercut:** Frost pillar windup (`overhead_slam`); applies **Brittle/Chip pressure** if blocked instead of ducked. | **Icicle Uppercut** (`[1]`, `40` Frost) | **Shatters Ice Armor** instantly, forces `1.15s` stun (`open`), interrupts enemy windup. |
| **2. Jack-in-the-Gift** (`jack_gift`) | **Spring-Snap Parry / Coil Guard:** Boss briefly coils behind a spring shield during idle/windup; careless jabs get **boing-deflected**. | **Spring-Snap Parry** (`[2]`, `45` Frost) | `0.85s` active parry stance; catching a boss strike **negates damage, stuns `1.25s`, and refunds Frost momentum**. |
| **3. Coal-Crusher Yeti** (`coal_yeti`) | **Thermal Dash-Jab:** Furnace-fist rush (`left/right` combo); chains fast pressure after a missed dodge. | **Thermal Dash-Jab** (`[3]`, `35` Frost) | **Stun extender & stamina breather:** on an `open` boss, adds **`+0.45s` stun** and **refunds `+1` Stamina** so combos keep flowing. |
| **4. Baron Peppermint** (`baron_peppermint`) | **Mint Freeze-Step:** Chills the ring air before a sweep (`flurry`), briefly slowing player jab recovery if un-dodged. | **Mint Freeze-Step** (`[4]`, `40` Frost) | `4.0s` arena chill: **slows boss windups by `40%`** and boosts player **CRIT damage by `+50%`** (`18` → `27`). |

## Core Rules
1. Player builds `frostMeter` (`0..100`, starts at `25`) via jabs (`+3`), crits (`+14`), and clean dodges (`+18`).
2. Skills cannot be cast if `runStatus !== 'fighting'` or if not in `unlockedSkills`.
3. Pressing `Space` smart-casts in priority order: **Icicle Uppercut** (if armored) → **Thermal Dash-Jab** (if open) → **Spring-Snap Parry** → **Mint Freeze-Step** → **Icicle Uppercut**.
4. **Boss Ownership Rule:** Before a player can steal any skill, the corresponding boss **must telegraph and execute** that signature attack pattern in its own fight so the "steal" feels earned and immediately readable.

## Open Next Steps (Implementation)
1. Wire boss-side signature behaviors in `src/game/bosses.ts` and `src/game/boxingScene.ts` (Jack's brief spring-coil guard deflect, Chilly's icy uppercut visual telegraph, Yeti's rush combo, Baron's frost-mist chill on hit).
2. Generate base VFX sprites/effects via `rundot generate` → integrate via `pixelfx` (`src/game/pixelFxLayer.ts`).
3. Verify keyboard + touch controls and rebuild (`npm run build`).
