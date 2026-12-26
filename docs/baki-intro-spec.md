# Pixel Boss Intro Spec (Exact Timing + Expanded Empress Finale)

- **Reference video:** `assets_raw/ref/video/Baki meme Template.mp4` (`1280×720`, `30 fps`, `14.35s`)
- **Contact sheet:** `assets_raw/ref/baki_shots_contact_sheet.png` (29 keyframes, every `0.5s`)
- **Visual Style:** Monochrome cold blue-slate dramatic anime lighting (`#030923` deep shadow, `#1e293b` dark slate, `#618196` midtone, `#b3d1dc` / `#e0f2fe` icy rim highlight) rendered in crisp 16-bit pixel art (`scaleMode = 'nearest'`).

## Shot Breakdown & Boss Mapping

| Shot | Time (s) | Ref Frames | Composition & Expression | SnowSurprise Boss | Asset |
|---|---|---|---|---|---|
| 1. Group Pan | `0.00 – 5.23` | `#00 – #10` | Seamless 16:9 lineup pan/zoom-out revealing all 5 bosses | All 5 Bosses | `public/images/baki_group_lineup.png` |
| 2. Close-up 1 | `5.23 – 7.25` | `#11 – #14` | Heavy-browed bearded brute staring slightly right-center (`introCut()` SFX + punch zoom) | **Coal-Crusher Yeti** | `public/images/baki_coal_yeti.png` |
| 3. Close-up 2 | `7.25 – 8.75` | `#15 – #17` | Extreme close-up manic wide grin, damped buzz/shake (`introCut()` SFX) | **Jack-in-the-Gift** | `public/images/baki_jack_gift.png` |
| 4. Close-up 3 | `8.75 – 10.75` | `#18 – #21` | 3/4 side-eye looking up-right with right-side gradient shadow (`introCut()` SFX) | **Baron Peppermint** | `public/images/baki_baron_peppermint.png` |
| 5. Close-up 4 | `10.75 – 12.25` | `#22 – #24` | Fierce straight glare before final reveal (`introCut()` SFX) | **Chilly Champ** | `public/images/baki_chilly_champ.png` |
| 6. Finale Crossfade | `12.25 – 14.35` | `#25 – #28` | Crossfade (`12.25 – 12.73s`) into **Empress Glacier** finale: `empressReveal()` SFX, `0.07s` white impact frame, radial speedlines, trauma shake, top cinema bar (`FINAL BOSS · EMPRESS GLACIER`), and dual-layer `pixelfx` (`aurora`, `blizzard`, `frost-nova`, flanking `ice-spikes`, floating `ice-crystal`s, `snowflake-burst`s) | **Empress Glacier** | `public/images/baki_empress_glacier.png` *(approved `v3_multiref`, `1024×1024`)* |

## Technical Requirements
- **HUD hidden during intro:** `App.tsx` renders `StoryOverlay` + `SKIP »` (anchored `absolute` inside `#app-frame`) while `introActive` is `true`, and `StoryOverlay` clears the right margin so `SKIP »` never overlaps `line_3`.
- **Frame-locked subtitles:** `introScene.ts` pushes `elapsed` to `src/data/storyLines.ts`, keeping `StoryOverlay` synced when paused or throttled.
- **Crisp pixel scaling & 30 fps FX:** All intro textures enforce `scaleMode = 'nearest'`, positions are pixel-snapped (`Math.round`), and dual-layer `320×180` `pixelfx` buffers update at 30 fps.
- **Safe `pixelfx` lifecycle:** `FxInstance.done()` is typed and invoked as a method in both `introScene.ts` and `pixelFxLayer.ts` (previously checked as a truthy property, which discarded FX on frame 1).
