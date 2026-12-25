// @ts-check
import {
  Plate, skyGradient, starField, lightCurtain, discBody, ridgeline, cliffFace,
  frameRock, beards, reflectBand, rampAt, hash2, valueNoise,
} from './engine/pixelcore.js';
import { R } from './palettes.js';
import { W, H, drawWaterfall, drawCrystalSpire, drawArenaFloor } from './helpers.js';

/** Round 4: Baron Peppermint — Mint Cascade Grotto (Pokemon jade waterfall shifted cool mint). */
export function baronPeppermintStages() {
  return [
    {
      name: 'cavern_vault',
      paint(ctx) {
        const sky = ctx.layers.sky;
        sky.brush({ z: 1.0, occ: 0, emis: 0 });
        skyGradient(sky, 0, 0, W, 190, R.mSky, {
          seam: 5, warp: 6, seed: 701,
          glow: { x: 240, y: 138, r: 165, ry: 80, steps: 2 },
        });
      },
    },
    {
      name: 'far_arch',
      paint(ctx) {
        const bg3 = ctx.layers.bg3;
        bg3.brush({ z: 0.9, occ: 0, emis: 0 });
        const p = new Plate(W, H);
        ridgeline(p, { base: 0.72, amp: 0.16, tone: 1, lit: 2, litW: 3, lightX: 0, ridge: 0.4, freq: 0.009, seed: 710 });
        p.flush(bg3, [0x072426, 0x11413b, 0x1d594e]);
      },
    },
    {
      name: 'mint_waterfalls',
      paint(ctx) {
        const bg2 = ctx.layers.bg2;
        bg2.brush({ z: 0.78, occ: 0, emis: 0 });
        // Canyon ledges left & right with calm dark backdrop in center for Baron readability
        const p = new Plate(W, H);
        p.poly([0, 32, 138, 42, 174, 192, 0, 192], 2);
        p.poly([W, 30, 342, 42, 306, 192, W, 192], 2);
        // Low ledge bridging back center
        p.rect(140, 128, 200, 64, 1);
        p.flush(bg2, [0x082c2a, 0x11413b, 0x1d594e]);
        cliffFace(bg2, 0, 30, 178, 164, { ramp: R.mRock, body: 2, lightX: 1, size: [18, 24], crack: 0.4, seed: 720 });
        cliffFace(bg2, 302, 30, 178, 164, { ramp: R.mRock, body: 2, lightX: -1, size: [18, 24], crack: 0.4, seed: 721 });
        // Tiered mint-jade cascading waterfalls framing the arena
        drawWaterfall(bg2, 86, 46, 190, 30, R.mWater, 730, 65);
        drawWaterfall(bg2, 134, 86, 190, 18, R.mWater, 731, 45);
        drawWaterfall(bg2, 346, 86, 190, 18, R.mWater, 732, 45);
        drawWaterfall(bg2, 394, 46, 190, 30, R.mWater, 733, 65);
        // Gentle central cascade muted behind Baron so silhouette stays crisp
        drawWaterfall(bg2, 240, 132, 188, 26, R.mRock.slice(1, 6), 734, 0);
      },
    },
    {
      name: 'grotto_frame',
      paint(ctx) {
        const bg1 = ctx.layers.bg1;
        bg1.brush({ z: 0.66, occ: 0, emis: 0 });
        // Overhanging stalactite roof framing upper corners
        const p = new Plate(W, 88);
        p.rect(0, 0, W, 14, 1);
        p.poly([0, 0, 128, 0, 74, 46, 0, 64], 1);
        p.poly([W, 0, 352, 0, 406, 46, W, 64], 1);
        beards(p, 2, 745, { density: 0.45, min: 6, max: 28, y0: 6, y1: 62 });
        p.flush(bg1, [0x032220, 0x11413b, 0x2c7563]);
        // Glowing mint crystal clusters tucked along flanks
        drawCrystalSpire(bg1, 42, 194, 46, 18, R.mGlow, 750, 145);
        drawCrystalSpire(bg1, 58, 194, 28, 12, R.mGlow, 751, 130);
        drawCrystalSpire(bg1, 438, 194, 48, 18, R.mGlow, 752, 145);
        drawCrystalSpire(bg1, 420, 194, 30, 12, R.mGlow, 753, 130);
        frameRock(bg1, { x: 24, y: 196, w: 66, h: 28, from: 'bottom', n: 6, ramp: R.mRock, body: 1, seed: 758 });
        frameRock(bg1, { x: 456, y: 196, w: 66, h: 28, from: 'bottom', n: 6, ramp: R.mRock, body: 1, seed: 759 });
      },
    },
    {
      name: 'mirror_pool',
      paint(ctx) {
        const play = ctx.layers.surface;
        play.brush({ z: 0.42, occ: 0, emis: 0 });
        // Base glassy jade pool with baked waterfall & crystal reflections
        for (let y = 186; y < H; y++) {
          const step = y < 204 ? 2 : y < 236 ? 1 : 0;
          play.hline(0, W - 1, y, rampAt(R.mFloor, step));
        }
        reflectBand(play, ctx.layers.bg2, {
          x: 0, y: 186, w: W, h: 80, srcY: 186, gap: 0.35, jitter: 2, row: 2, stretch: 0.9, emis: 0.45, seed: 770,
        });
        // Carved mint-stone central fighting dais rim
        drawArenaFloor(play, 196, R.mFloor, 775, {
          invert: true, ringY: 222, rx: 132, ry: 22, rimCol: 0x5eead4, crackCol: 0x072426,
        });
        // Specular ripple dashes on the flanking water
        for (let i = 0; i < 36; i++) {
          const rx = i % 2 === 0 ? Math.floor(hash2(i, 1, 780) * 120) : 360 + Math.floor(hash2(i, 1, 780) * 116);
          const ry = 192 + Math.floor(hash2(i, 2, 780) * 68);
          play.hline(rx, rx + 5 + ((hash2(i, 3, 780) * 8) | 0), ry, 0x99f6e4);
        }
      },
    },
  ];
}

/** Round 5: Empress Glacier — Glacial Aurora Citadel (Phase 1 & Phase 2 True Form share layout). */
export function empressGlacierStages(phase2 = false) {
  const skyTones = phase2 ? R.gSky2 : R.gSky1;
  const iceRamp = phase2 ? R.gIce2 : R.gIce;
  const auraTones = phase2 ? R.gAura2 : R.gAura1;
  const runeEmis = phase2 ? 215 : 0;

  return [
    {
      name: 'sky',
      paint(ctx) {
        const sky = ctx.layers.sky;
        sky.brush({ z: 1.0, occ: 0, emis: 0 });
        skyGradient(sky, 0, 0, W, 186, skyTones, {
          seam: 5, warp: 6, seed: 801,
          glow: { x: 240, y: 88, r: phase2 ? 210 : 150, ry: phase2 ? 110 : 75, steps: 2 },
        });
        starField(sky, 0, 0, W, 145, [0x4a5f88, 0x818cf8, 0xbfe6ff, 0xffffff], {
          density: phase2 ? 26 : 18, bright: phase2 ? 0.14 : 0.08, emis: phase2 ? 130 : 90, seed: 805,
        });
        // Full glacial moon framing upper-left sky
        discBody(sky, 186, 46, 17, R.gMoon, { light: [-0.4, -0.5], spots: 2, seed: 809, seam: 0.3 });
        // Hanging Aurora Borealis curtains (calm in P1, electrified & sweeping in P2)
        lightCurtain(sky, {
          x0: 14, x1: W - 14, y: 82, len: phase2 ? 78 : 54,
          tones: auraTones, seed: 815, amp: 14, freq: 0.011, dir: -1,
          streak: 3, gaps: phase2 ? 0.1 : 0.28, emis: phase2 ? 145 : 70,
        });
        if (phase2) {
          lightCurtain(sky, {
            x0: 44, x1: W - 44, y: 112, len: 58,
            tones: R.gAura2.slice(1), seed: 819, amp: 10, freq: 0.015, dir: -1,
            streak: 4, gaps: 0.18, emis: 165,
          });
        }
      },
    },
    {
      name: 'citadel_spires',
      paint(ctx) {
        const bg3 = ctx.layers.bg3;
        bg3.brush({ z: 0.9, occ: 0, emis: 0 });
        const p = new Plate(W, H);
        ridgeline(p, { base: 0.68, amp: 0.28, tone: 2, lit: 4, dark: 1, litW: 3, lightX: 0, ridge: 0.9, freq: 0.011, seed: 830 });
        p.flush(bg3, [0x0d152c, 0x1a284e, 0x2d4065, 0x6baee8]);
        // Distant glacial citadel towers flanking the grand sky window
        const towers = [[48, 165, 92, 18], [86, 168, 66, 14], [394, 168, 66, 14], [432, 165, 96, 18]];
        for (const [tx, ty, th, tw] of towers) {
          drawCrystalSpire(bg3, tx, ty, th, tw, iceRamp, 835 + tx, phase2 ? 155 : 0);
        }
      },
    },
    {
      name: 'glacier_cliffs',
      paint(ctx) {
        const bg2 = ctx.layers.bg2;
        bg2.brush({ z: 0.78, occ: 0, emis: 0 });
        const p = new Plate(W, H);
        p.poly([0, 44, 114, 58, 146, 192, 0, 192], 2);
        p.poly([W, 44, 366, 58, 334, 192, W, 192], 2);
        p.flush(bg2, [0x0d152c, 0x16254a, 0x243e73]);
        cliffFace(bg2, 0, 42, 150, 152, { ramp: iceRamp, body: 2, lightX: 1, size: [16, 26], crack: 0.35, seed: 850 });
        cliffFace(bg2, 330, 42, 150, 152, { ramp: iceRamp, body: 2, lightX: -1, size: [16, 26], crack: 0.35, seed: 851 });
        // Twin crystalline waterfalls streaming down left & right cliffs
        drawWaterfall(bg2, 108, 72, 188, 22, phase2 ? R.gIce2 : R.gIce, 860, phase2 ? 135 : 40);
        drawWaterfall(bg2, 372, 72, 188, 22, phase2 ? R.gIce2 : R.gIce, 861, phase2 ? 135 : 40);
      },
    },
    {
      name: 'ice_colonnade',
      paint(ctx) {
        const bg1 = ctx.layers.bg1;
        bg1.brush({ z: 0.66, occ: 0, emis: 0 });
        // Foreground faceted crystal pillars framing Empress Glacier
        drawCrystalSpire(bg1, 32, 198, 128, 28, iceRamp, 870, runeEmis);
        drawCrystalSpire(bg1, 72, 196, 84, 20, iceRamp, 871, runeEmis);
        drawCrystalSpire(bg1, 134, 192, 46, 14, iceRamp, 872, runeEmis);
        drawCrystalSpire(bg1, 448, 198, 130, 28, iceRamp, 873, runeEmis);
        drawCrystalSpire(bg1, 408, 196, 86, 20, iceRamp, 874, runeEmis);
        drawCrystalSpire(bg1, 346, 192, 46, 14, iceRamp, 875, runeEmis);
      },
    },
    {
      name: 'mirror_ice_lake',
      paint(ctx) {
        const play = ctx.layers.surface;
        play.brush({ z: 0.42, occ: 0, emis: 0 });
        for (let y = 184; y < H; y++) {
          const t = (y - 184) / (H - 184);
          const col = t < 0.28 ? R.gLake[2] : t < 0.68 ? R.gLake[1] : R.gLake[0];
          play.hline(0, W - 1, y, col);
        }
        // Mirror reflections of aurora sky & glacier cliffs
        reflectBand(play, ctx.layers.sky, {
          x: 0, y: 184, w: W, h: 86, srcY: 162, gap: phase2 ? 0.3 : 0.48, jitter: 2, row: 2, stretch: 0.85, emis: phase2 ? 0.55 : 0.35, seed: 890,
        });
        reflectBand(play, ctx.layers.bg2, {
          x: 0, y: 184, w: W, h: 80, srcY: 184, gap: 0.42, jitter: 1, row: 2, stretch: 0.9, emis: phase2 ? 0.5 : 0.3, seed: 891,
        });
        // Cracked glass-ice fighting circle & glowing Phase 2 frost rune ring
        drawArenaFloor(play, 196, R.gLake, 895, {
          invert: true, ringY: 222, rx: 132, ry: 22,
          rimCol: phase2 ? 0x67e8f9 : 0x38bdf8,
          crackCol: phase2 ? 0xc084fc : 0x10172e,
          ringEmis: phase2 ? 150 : 0,
        });
        // Fine crystalline surface glints on outer lake
        for (let i = 0; i < 28; i++) {
          const gx = i % 2 === 0 ? Math.floor(hash2(i, 1, 899) * 110) : 370 + Math.floor(hash2(i, 1, 899) * 106);
          const gy = 190 + Math.floor(hash2(i, 2, 899) * 70);
          play.brush({ emis: phase2 ? 120 : 0 });
          play.hline(gx, gx + 4 + ((valueNoise(gx * 0.1, gy * 0.1, 899) * 7) | 0), gy, phase2 ? 0x67e8f9 : 0x80a8d8);
        }
        play.brush({ emis: 0 });
      },
    },
  ];
}
