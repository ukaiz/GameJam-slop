# Boss Landscape Domains Spec (Option A — `pixelcore`)

**Status:** draft (awaiting user clarification on open questions below) · **Updated:** 2026-12-25
**Pipeline:** `pixelcore` procedural WebGL2 scenes (`.agents/skills/pixelcore/assets/engine/`), 0 credits, `480×270` internal resolution, `image-rendering: pixelated`.

## 1. Reference Videos (Extracted via CapCut `ffmpeg.exe`)

Contact sheet: `assets_raw/ref/video_ref_contact_sheet.png` (top to bottom: Winter, Pokemon, Ups, Current arenas).
Keyframes: `assets_raw/ref/video_frames/{winter,pokemon,ups}/f_XX.png` (`fps=0.5`).

| Video | Size / Length | Mood & Motion | Measured Palette Highlights |
|---|---|---|---|
| **Pixel Winter Landscape** | `736×414`, 15.02 s (8 frames) | Bright daylight alpine (`84.2%` cool, `3.5%` dark, `42.8%` bright). Active sky motion (`22.0%` >8 diff). Horizon jumps at `72–74%` and `93–94%`. | Sky: `#3c85cb`, `#5398dd`, `#7cb6ee`<br>Peaks/Pines: `#74b9f5`, `#deeefb`, `#4d698c`<br>Ground snow: `#fcf3e1` (warm cream), `#97bce3` (cool shadow) |
| **Pokemon Emerald Waterfall** | `720×1280`, 12.01 s (6 frames) | Deep moody jade/emerald canyon (`75.1%` dark, `sat=0.67`, `32.0%` green-dom). Animated canopy & vertical waterfall (`2.7–8.2%` >8 diff). | Canopy/Rock: `#032220`, `#0f191a`, `#265b3e`<br>Waterfall/Water: `#174c3c`, `#2c8a71`, `#7da875` |
| **ups.mp4** | `720×1280`, 14.97 s (7 frames) | Calm deep indigo/plum twilight (`81.8%` dark, `0.0%` bright >190). Very gentle ambient glow/shimmer (`0.4%` >5 diff). | Sky: `#090911`, `#0e0f1b`<br>Dusk wash: `#221223`, `#371a26`, `#512c38`<br>Reflection plane: `#10172e`, `#2d4065`, `#4a5470` |

**Key contrast finding vs. current `arena_day.png` (`480×270`):**
Current `arena_day.png` drops to `#0b152b` across `50–71%` of the bottom half (`lum=45`), whereas the Winter reference keeps luminous warm-cream snow (`#fcf3e1`) paired with cool blue cast shadows (`#97bce3`, `lum=188`).

## 2. Five Proposed Boss Domains (`src/game/bosses.ts`)

| Round | Boss (Accent Colors) | Domain Concept | Ref DNA Blend | Contrast Strategy (Boss Readability) |
|---|---|---|---|---|
| **1** | **Chilly Champ** (`#e2e8f0` / `#38bdf8` / `#ef4444`) | **Alpine Snowfield Arena** *(current style kept & upgraded)* | Primary: **Winter** (`#3c85cb` sky, `#fcf3e1` snow, layered blue pines) + **Pokemon** subtle distant frozen stream/cascade | Cool mid-blue mountains behind bright cream-white boss & red gloves; luminous snow ground with soft cast shadows |
| **2** | **Jack-in-the-Gift** (`#f43f5e` / `#facc15` / `#22c55e`) | **Twilight Toyshop Courtyard** | Primary: **ups** deep indigo-plum sky + warm lantern glow; **Winter** snow-capped eaves & evergreen fence | Dark slate-violet backdrop makes bright red/gold/emerald gift-mech pop; glowing warm window/lantern rim accents |
| **3** | **Coal-Crusher Yeti** (`#64748b` / `#f97316` / `#ea580c`) | **Ember-Spring Ridge** | Primary: **Pokemon** cliff framing + steaming geothermal waterfall; **ups** smoky dusk-plum sky (`#371a26` / `#512c38`) | Deep cool charcoal-teal canyon mist separates slate fur while fiery orange gloves echo subtle background ember vents |
| **4** | **Baron Peppermint** (`#312e81` / `#2dd4bf` / `#14b8a6`) | **Mint Cascade Grotto** | Primary: **Pokemon** animated emerald-teal waterfall & mirror pool (shifted cool mint/jade `#0f3a3c` → `#5eead4`); **ups** indigo cavern roof | Shadowed deep-teal waterfall backdrop lets Baron's crisp white/mint duelist accents & crisp outlines stay readable |
| **5** | **Empress Glacier** (`#818cf8` / `#22d3ee` / `#c084fc`) | **Glacial Aurora Citadel** *(+ Phase 2 True Form lighting shift)* | Primary: **ups** twilight indigo-violet sky + **Pokemon** twin crystalline waterfalls & mirror ice lake + **Winter** jagged alpine spires | Dark starry indigo/plum backdrop makes Phase 1 & P2 glowing cyan/lilac silhouette pop; Phase 2 shifts sky/aurora & bloom higher |

## 3. Technical Notes (PixiJS v8 + `pixelcore`)
- `src/game/pixiApp.ts` already uses `backgroundAlpha: 0`, allowing a live `pixelcore` WebGL2 `<canvas>` (`480×270`, `image-rendering: pixelated`) directly beneath PixiJS, OR pre-rendered/baked seamless PNG loops if mobile WebGL context limits are preferred.
- Every scene should keep its central fighting zone calm (low motion & clean value separation) so punch telegraphs and `pixelfx` hits stay readable on desktop and mobile.
