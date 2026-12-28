# Project Rules: RUN Winter Jam — Snow Surprise (2D Pixel Art Web)

## 1. Jam Constraints & Goals (Mandatory)
- **Event:** RUN Winter Jam — **Snow Surprise** (theme: *something unexpected waiting in the snow* — a gift, a monster, a secret, or a twist).
- **Theme Integration:** The surprise/twist must be a core gameplay mechanic, NOT just a winter reskin or title screen change.
- **Deadline:** Submit before **Monday, January 11, 2027 at 12:00 PM PT** (**03:00 AM ICT, Jan 12, 2027**).
- **Target Stack:** 2D pixel art web game built and deployed via **`rundot` CLI** for **RUN.world** (must run smoothly on **desktop web, iOS, and Android**).
- **Originality & IP:** 100% original ideas, names, and assets only. No 1:1 clones, copyrighted character names, or ripped art.
- **Scoring Priorities:**
  1. **Metrics (40%):** Instant hook (playable in seconds), fast restart loop, high replayability, and clear score/leaderboard integration.
  2. **Fun & Polish (40%):** Tight responsive controls (keyboard + touch/mobile), punchy juice/hit-feel, and crisp pixel art scaling (`image-rendering: pixelated`).
  3. **Theme (20%):** Make the "Snow Surprise" moment memorable and shareable.

## 2. Skill Routing Rules (2D Pixel Web Only)
Always pick ONE primary skill per task. Do NOT load unrelated skills at the same time:

1. **Core game loop, gameplay code, controls (keyboard + touch), physics, UI flow, leaderboards, or playtesting:**
   -> Load `router` (from `awesome-gamedev-agent-skills`) first and follow its recommendation.
2. **Whole 2D pixel art scene, dynamically lit WebGL2 backdrop, poster, or seamless loop (no sprite sheets):**
   -> Use `pixelcore`.
3. **VFX & combat feel (snow bursts, explosions, hits, hitstop/freeze frames, pickups, weather, transitions):**
   -> Use **`rundot` first** to generate the base asset/VFX, then pass it to **`pixelfx`** (prefer direct JS code integration for web canvas, or export sprite sheets if needed). Only fall back to generating/coding VFX from scratch when `rundot` tokens/credits are exhausted.
4. **Converting a reference image into a 2D pixel sprite, simple spine/bone animation, or dithering/palette rules:**
   -> Use `codixel`.

When a task combines two areas (e.g., player attack logic + snow explosion VFX), split it into two sequential steps: generate/pick the VFX first, then integrate it via `router`.

## 3. Technical & Workflow Standards
- Lock to a crisp low-res internal canvas (e.g., `320×180` or `480×270`) and scale cleanly with `image-rendering: pixelated`.
- Keep changes small and testable; after every major change, verify controls, mobile touch layout, restart flow, and check for runtime console errors.
- **Deployment reminder:** Deploy **Private** first to playtest, then **Public** before the deadline. Remind the user that **publishing to Public alone does NOT enter the jam**—they must click **Enter the jam** in RUN Creator Hub.

## 4. Arena Landscape & Visual Direction (Approved — Option A)
- **Pipeline:** **Option A — `pixelcore` baked WebGL2 PNGs** (0 credits, crisp `480×270` internal resolution scaled via `image-rendering: pixelated`, 1 WebGL context on mobile + live PixiJS/Canvas2D atmosphere overlays). Full design spec & measured palettes live in `docs/landscape-domains.md`.
- **Style Reference Videos (`assets_raw/ref/video/`, keyframes in `assets_raw/ref/video_frames/`, sheet in `assets_raw/ref/video_ref_contact_sheet.png`):**
  1. `Pixel Winter Landscape, Snowy Mountains, Retro Pixel Art, Peaceful Winter Forest.mp4` (`736×414`, 15.02 s) — bright daylight alpine blues & warm sunlit cream snow (`#3c85cb`, `#74b9f5`, `#deeefb`, `#fcf3e1`, `#97bce3`), layered mountains + pine ridges, drifting clouds/snow.
  2. `Pokemon Emerald Waterfall Pixel Live Wallpaper.mp4` (`720×1280`, 12.01 s) — lush dark jade/emerald canyon cliffs, animated vertical waterfall & calm reflective pool (`#032220`, `#174c3c`, `#2c8a71`, `#7da875`).
  3. `ups.mp4` (`720×1280`, 14.97 s) — calm atmospheric deep indigo/plum/dusty-rose twilight (`#090911`, `#111221`, `#371a26`, `#512c38`, `#2d4065`) with subtle ambient glow and slate reflection plane.
- **Shared Style Rules:** Layered atmospheric depth planes (sky → far silhouette → midground landmarks → animated feature/weather → calm ground/water plane), controlled 12–16 tone ramps with crisp warm/cool contrast, gentle ambient motion (avoid visual noise behind boss telegraphs), and clear center contrast space behind the boss sprite.
- **5 Boss Landscape Domains (1 per boss in `src/game/bosses.ts`):**
  1. **Chilly Champ** (`chilly_champ`) — Keep current snowy mountain arena style, upgraded to match the 3 reference videos (brighter cream/blue alpine ground instead of dark `#0b152b` floor, layered peaks, pines, subtle drifting snow/clouds).
  2. **Jack-in-the-Gift** (`jack_gift`) — Festive twilight courtyard / toyshop pines (`ups` dusk mood, warm lanterns, snowy garden floor).
  3. **Coal-Crusher Yeti** (`coal_yeti`) — Geothermal ember ridge / steamy mineral falls (volcanic slate cliffs, warm furnace glow, `pokemon` waterfall silhouette + `ups` smoky sky).
  4. **Baron Peppermint** (`baron_peppermint`) — Frosted mint waterfall / midnight cocoa grotto (`pokemon` cascade shifted to teal-mint crystal water, dark indigo canopy, candy-striped lanterns).
  5. **Empress Glacier** (`empress_glacier`) — Glacial crystal citadel & aurora abyss (`ups` deep indigo-plum sky, crystal spires, twin frozen falls, glass ice floor) with a high-energy **Phase 2: True Form** lighting shift.
- **Pre-deploy check:** Flip `DEV_TEST_FINAL_PHASE = true` back to `false` (or remove it) in `src/game/boxingScene.ts` before shipping.

## 5. Iterative Visual Self-Review Loop (Mandatory for Ref-Based Tasks)
When building animations, intros, VFX, or scenes based on a reference video/image:

1. **Extract & Measure Ref:** Extract keyframes and build a contact sheet under `assets_raw/ref/` (never guess timing or camera angles).
2. **Write Spec First:** Record exact timestamps, camera framing, character mapping, palette, and VFX beats in a dedicated spec file under `docs/` (e.g., `docs/baki-intro-spec.md`).
3. **Implement & Register Safely:** Generate/build assets sequentially (respect `rundot` rate limits). Only register asset aliases in `src/assets/manifest.ts` **after** the PNG exists on disk.
4. **Side-by-Side Self-Review:** Capture rendered output frames at the same timestamps as the ref contact sheet and score each criterion:
   - **Composition & Camera:** framing, facing direction, character placement.
   - **Timing & Cuts:** cut points, freeze frames, zoom beats.
   - **Pixel Crispness & Palette:** clean pixel edges, consistent contrast/colors.
   - **Motion & VFX:** speedlines, flashes, screen shake, text/banner placement.
5. **Iterate with a Stop Condition:** Fix only the failing items and re-check. Stop when **all 4 criteria PASS**, or after **3–5 iterations** (if further fixes require spending more `rundot` credits, ask the user before generating more assets).

## 6. Persistent Memory (Obsidian Vault)
- Whenever saving project decisions, status updates, bug fixes, or session takeaways to the Obsidian vault, **use the global `obsidian-memory` skill** (`C:\Users\nguye\.gemini\config\skills\obsidian-memory\SKILL.md`).
- **Target Vault Folder:** `C:\Users\nguye\OneDrive\Documents\Obsidian Vault\02 - DevGame\Snow Surprise (RUN Winter Jam)\`
- **Rules:** Distill high-signal facts only; update canonical notes in place (no duplicates); explicitly mark replaced facts `Superseded (YYYY-MM-DD): <reason>`; write UTF-8 directly for long notes or Windows paths; never store secrets.
