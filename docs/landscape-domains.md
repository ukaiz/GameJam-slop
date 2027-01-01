# Boss Landscape Domains Spec (Option A — `pixelcore` WebGL2)

**Status:** completed & deployed (all 6 domains upgraded via `pixelcore` WebGL2) · **Updated:** 2026-12-29  
**Pipeline:** `pixelcore` procedural WebGL2 scenes (`.agents/skills/pixelcore/assets/engine/`), 0 credits, `480×270` internal resolution, nearest-neighbor (`image-rendering: pixelated`), baked static PNGs + live atmospheric overlays in `src/game/pixelFxLayer.ts` (1 WebGL context for mobile safety).

## 1. Visual Craft Lessons from `assets_raw/ref/`

All references in `assets_raw/ref/` were reviewed (contact sheet `video_ref_contact_sheet.png`, environment JPGs in `assets_raw/ref/img/`, and live wallpaper videos in `assets_raw/ref/video/`).

| Reference | Key Craft Lesson Applied |
|---|---|
| `video_ref_contact_sheet.png` — **Winter Alpine** | Bright daylight blues (`#3c85cb` → `#74b9f5` → `#deeefb`), sunlit cream snow (`#fcf3e1`) paired with cool blue cast shadows (`#97bce3`). |
| `video_ref_contact_sheet.png` — **Pokemon Emerald Waterfall** | Deep moody canyon framing, organic cascading water with foam/mist crests, calm reflective pools below. |
| `video_ref_contact_sheet.png` — **ups.mp4** | Deep indigo/plum twilight sky (`#090911` → `#371a26` → `#512c38`), subtle ambient shimmer, calm slate reflection plane. |
| `bf1edda8b5d925954bb85908a003b39a.jpg` | Clustered pixel snow-laden pines, peach/pink twilight clouds, hue-shifted lavender snow shadows, asymmetric architecture. |
| `d6daf8a71fa1b53e063ccd616de19812.jpg` | Billowing indigo clouds backlit by moon, organic pine ridge silhouette, warm glowing recessed windows. |
| `f3a2c56dfe7597c229e77780f747f892.jpg` | Glowing crystal clusters casting real colored light onto stepped cavern walls, reflective underground river, dark calm center void. |
| `3afa3803dd4a80e5b1b91fe00e7c0586.jpg` & `a250d7132fa73d37febcdb7c8874b76a.jpg` | Diagonal volumetric light shafts, crisp leafy/foliage clusters, dark framing pillars/arches. |
| `5c45fad02e4a87e021eb7bc8b382696c.jpg` | Warm hearth/furnace falloff radiating onto stepped rocky cavern alcoves without harsh banding. |
| `0bb93ebc0004bcb6e4878e531f0fda30.jpg`, `3469b203ab5d9012eb886cfd8e9eeec6.jpg`, `2af3abb47847aa05271e6364d541576a.jpg` | Smooth clustered aurora/nebula ribbons with crisp rim edges against deep starry night skies. |
| `68b93fbe440bc244c564ff7feae16e07.jpg` & `92daa11d718793a458ceec182f190204.jpg` | Mirror glacial lake & icy citadel architectural silhouettes. |

*(Note: the 3 anime live wallpaper videos in `assets_raw/ref/video/` inform mood lighting, god-rays, stepped clouds, and soft bloom; environment pixel-craft standards come primarily from the static environment JPGs and `video_ref_contact_sheet.png`.)*

## 2. Hard Rules & Framing Contract (`src/game/boxingScene.ts`)

- **1 art pixel = 1 internal pixel (`480×270`)**, nearest-neighbor scaling, `≤ 256` palette colors (computed via `litRamp` + `mixRamps` + `airRamps`).
- **Clusters, not speckle:** Marks `≥ 2 px`, specks `< 0.15%`, stipple `< 0.25%`, `lights.dither ≤ 0.02`, zero "camouflage" noise patches.
- **Depth planes:** 4–5 distinct planes (`sky` → `far` → `mid` → `play` → optional `near` edge wings), progressive haze & lower detail farther back, **~70% calm / 30% detail**.
- **Computed light only:** Every mass has a **shape + form + material** (`formRelief`, `formPlane`, `formRound`, `formFacet`). Local emitters cast real `soft: true` light + `areasFromEmitters` + `bakeOcclusion` contact shadows + `bakeReflection` on water/ice.
- **Cover-scaling safe zones:** `boxingScene.ts` scales `480×270` using `Math.max(w/480, h/270)`.
  - Desktop `16:9` shows full `x: 0..480`.
  - Mobile/portrait crops horizontally around `x = 240`.
  - **Boss position:** `cx = 0.50`, feet at **`cy = 0.74` (`y ≈ 200 px`)**, body height `310–355 / 720` (`y ≈ 68..200 px`).
  - **Horizon / back ring edge:** `y ≈ 0.62..0.66` (`168..178 px`).
  - **Center calm zone (behind boss):** `x: 0.34..0.66, y: 0.20..0.72` kept calm & lower-contrast so boss silhouettes, telegraphs, and `pixelfx` hits pop at 1×.
  - **Key landmarks:** placed within `x: 0.14..0.86`; edge framing wings occupy `0..0.14` and `0.86..1.0`.
- **Arena Ring Markings (Approved):** Only **`chilly_champ`** has real boxing ring posts/ropes/pennants. All other domains use a **subtle, integrated perspective ring ellipse** blended naturally into snow, stone, or ice.

## 3. Five Boss Domains (+ Phase 2)

| Round | Boss / File | Domain | Build Status | Ref DNA & Palette Strategy |
|---|---|---|---|---|
| **1** | **Chilly Champ** (`domain_chilly_champ.png`) | **Alpine Snowfield Arena** *(only domain with real ring ropes & posts)* | **Deployed** | Winter daylight alpine sky (`#3c85cb` → `#9cd2fb`), soft warm-cream cumulus clouds, asymmetric dual mountain ranges with low calm saddle behind boss, varied pine forest (`stampSet`), distant icy waterfall left, sunlit cream snow (`#fcf3e1`) with hue-shifted cool blue shadows (`#97bce3`). |
| **2** | **Jack-in-the-Gift** (`domain_jack_gift.png`) | **Twilight Toyshop Courtyard** | **Deployed** | Deep indigo-plum dusk (`ups` + `bf1edda8` + `d6daf8a7`), warm peach horizon wash, moon backlighting billowing clouds, asymmetric toyshop gable (left) & bell-tower gate (right) with real warm window/lantern lights (`soft: true`), perspective snow-dusted cobblestone courtyard with subtle ring. |
| **3** | **Coal-Crusher Yeti** (`domain_coal_yeti.png`) | **Ember-Spring Ridge** | **Deployed** | Smoky plum dusk sky (`ups`), stepped organic basalt canyon cliffs (`formRelief`, zero trapezoids), steaming mineral waterfall left vs. glowing ember fissure/hearth right (`5c45fad0`), dark slate stone arena floor with subtle warm rim & reflective hot-spring pool. |
| **4** | **Baron Peppermint** (`domain_baron_peppermint.png`) | **Mint Cascade Grotto** | **Deployed** | Arched indigo-teal crystal cavern (`f3a2c56d` + `3afa3803`), soft diagonal god-rays, organic main waterfall (left) & secondary stepped cascade (right), faceted glowing mint crystal clusters (`formFacet`) & subtle candy-lantern accents, mirror-like shallow pool floor with noble inlaid ring. |
| **5** | **Empress Glacier** (`domain_empress_glacier.png`) | **Glacial Aurora Citadel** | **Deployed** | Deep starry indigo-violet night (`0bb93ebc` + `2af3abb4`), smooth curved aurora ribbons (`airRamps`), backlit moon, faint distant **Glacial Citadel** spires & arches (`92daa11d`) centered calmly behind boss, carved glacial walls + twin frosted ice cascades, mirror ice lake floor (`bakeReflection`) with faint etched rune ring. |
| **5 P2** | **Empress Glacier: True Form** (`domain_empress_glacier_p2.png`) | **Aurora Ascended** | **Deployed** | Same silhouette/layout as P1 for seamless crossfade. Aurora surges taller with cyan → violet → seafoam glow (strict `litClamp`, zero harsh clipping), citadel arches ignite with crystal light, stronger ice-floor reflection & luminous frost cracks. |

## 4. Technical Workflow & Verification
1. Each domain lives in `pixelcore_work/domains/<boss_id>/` (`DECISIONS.md`, `main.js`, `out/still.png`).
2. Verify every build with `pixelcore` views (`final`, `prelut`, `albedo`, `normal`, `light`, `occlusion`) + `round.mjs` checks (`headroom`, `lamp-ramps`, `lone-px`, `plane-shares`).
3. Composite the real boss sprite over both **`16:9` desktop** and **`1:1` / portrait mobile crop** to verify readability at `1×`.
4. Copy approved PNGs to `public/images/domain_*.png` and update `DOMAIN_FALLS` coordinates in `src/game/pixelFxLayer.ts`.
5. Pre-deploy reminder: revert `DEV_TEST_FINAL_PHASE` back to `false` in `src/game/boxingScene.ts` before shipping.
