// @ts-check
import {
  Plate, skyGradient, cloudField, starField, discBody, ridgeline, cliffFace,
  buildWall, buildRoof, wallOpenings, frameRock, frameRail, embers,
  reflectBand, rampAt, hash2, valueNoise,
} from './engine/pixelcore.js';
import { R } from './palettes.js';
import { W, H, drawSnowPine, drawWaterfall, drawLanternPost, drawArenaFloor } from './helpers.js';

/** Round 1: Chilly Champ — Alpine Snowfield Arena (Winter ref daylight + warm cream snow). */
export function chillyChampStages() {
  return [
    {
      name: 'sky',
      paint(ctx) {
        const sky = ctx.layers.sky;
        sky.brush({ z: 1.0, occ: 0, emis: 0 });
        skyGradient(sky, 0, 0, W, 178, R.wSky, {
          seam: 6, warp: 7, seed: 11,
          glow: { x: 105, y: 42, r: 95, steps: 2 },
        });
        discBody(sky, 98, 40, 14, [0xa8d4f8, 0xdeeefb, 0xfcf3e1, 0xffffff], {
          markings: false, light: [-0.4, -0.5], seam: 0.3,
        });
        const cp = new Plate(W, 130);
        cloudField(cp, {
          top: 22, bottom: 112, cover: 0.38, cell: [84, 22], light: [-1, -0.5],
          tones: { shade: 1, body: 2, lit: 3, rim: 4 }, seed: 23,
        });
        cp.flush(sky, [0x7cb6ee, 0xb6dcf9, 0xdeeefb, 0xfcf3e1]);
      },
    },
    {
      name: 'mountains',
      paint(ctx) {
        const bg3 = ctx.layers.bg3;
        bg3.brush({ z: 0.9, occ: 0, emis: 0 });
        const p = new Plate(W, H);
        ridgeline(p, { base: 0.62, amp: 0.34, tone: 2, lit: 4, dark: 1, litW: 5, lightX: -1, ridge: 0.8, freq: 0.009, seed: 101 });
        // Keep central sky slightly lower so boss silhouette pops cleanly
        p.flush(bg3, [0x4c7db5, 0x6ba4dc, 0x99caf5, 0xdeeefb]);
        cliffFace(bg3, 0, 60, W, 140, { ramp: R.wPeak, body: 2, lightX: -1, size: [22, 26], tilt: 0.45, crack: 0.25, seed: 105 });
      },
    },
    {
      name: 'mid_ridge',
      paint(ctx) {
        const bg2 = ctx.layers.bg2;
        bg2.brush({ z: 0.78, occ: 0, emis: 0 });
        const p = new Plate(W, H);
        const top = ridgeline(p, { base: 0.72, amp: 0.2, tone: 2, lit: 3, dark: 1, litW: 4, lightX: -1, ridge: 0.45, freq: 0.011, seed: 202 });
        p.flush(bg2, [0x3d638c, 0x608ec0, 0x97bce3, 0xdeeefb]);
        // Subtle distant frozen stream/cascade on the left valley edge (Pokemon nod)
        drawWaterfall(bg2, 74, Math.max(132, top[74] + 10), 192, 10, R.wIce, 207, 0);
        // Distant pine treeline silhouettes on flanks
        for (let i = 0; i < 14; i++) {
          const x = i < 7 ? 12 + i * 21 : 336 + (i - 7) * 21;
          const by = Math.min(182, Math.max(145, top[Math.min(W - 1, x)] + 18));
          drawSnowPine(bg2, x, by, 28 + (hash2(i, 3, 211) * 18), 16 + (hash2(i, 4, 211) * 8), R.wPine, 211 + i, true);
        }
      },
    },
    {
      name: 'fore_pines_fence',
      paint(ctx) {
        const bg1 = ctx.layers.bg1;
        bg1.brush({ z: 0.66, occ: 0, emis: 0 });
        const trees = [
          [18, 198, 92, 42], [58, 194, 72, 34], [96, 192, 54, 26],
          [382, 193, 56, 26], [420, 195, 76, 36], [462, 198, 96, 44],
        ];
        trees.forEach(([x, y, h, w], idx) => drawSnowPine(bg1, x, y, h, w, R.wPine, 300 + idx * 7, true));
        // Cozy wooden alpine arena fence along horizon edges
        frameRail(bg1, { x0: 0, x1: 128, y: 174, h: 18, ramp: R.wWood, body: 2, gap: 32, post: 4, rail: 3, seed: 330 });
        frameRail(bg1, { x0: 352, x1: W - 1, y: 174, h: 18, ramp: R.wWood, body: 2, gap: 32, post: 4, rail: 3, seed: 331 });
        // Snow caps on rail tops
        bg1.hline(0, 130, 173, 0xfcf3e1);
        bg1.hline(350, W - 1, 173, 0xfcf3e1);
      },
    },
    {
      name: 'snow_arena',
      paint(ctx) {
        const play = ctx.layers.surface;
        play.brush({ z: 0.42, occ: 0, emis: 0 });
        drawArenaFloor(play, 184, R.wSnow, 401, {
          ringY: 218, rx: 132, ry: 22, rimCol: 0x5d85b2, crackCol: 0x97bce3,
        });
        // Corner ring posts with red/blue winter caps
        for (const [px, col] of [[104, 0xef4444], [376, 0x3b82f6]]) {
          play.rect(px - 2, 166, 5, 28, rampAt(R.wWood, 2));
          play.rect(px - 3, 163, 7, 4, col);
          play.hline(px - 2, px + 2, 162, 0xfcf3e1);
        }
      },
    },
  ];
}

/** Round 2: Jack-in-the-Gift — Twilight Toyshop Courtyard (ups indigo-plum + warm lanterns). */
export function jackGiftStages() {
  return [
    {
      name: 'sky',
      paint(ctx) {
        const sky = ctx.layers.sky;
        sky.brush({ z: 1.0, occ: 0, emis: 0 });
        skyGradient(sky, 0, 0, W, 184, R.uSky, {
          seam: 5, warp: 5, seed: 501,
          glow: { x: 240, y: 170, r: 190, ry: 72, steps: 2 },
        });
        starField(sky, 0, 0, W, 128, [0x4a5470, 0x8fa8d4, 0xdeeefb, 0xfffbeb], { density: 18, bright: 0.1, emis: 95, seed: 505 });
        discBody(sky, 368, 44, 13, [0x512c38, 0x94a3b8, 0xdeeefb, 0xfffbeb], { phase: 0.34, light: [-0.8, -0.5], markings: false });
      },
    },
    {
      name: 'distant_hills',
      paint(ctx) {
        const bg3 = ctx.layers.bg3;
        bg3.brush({ z: 0.9, occ: 0, emis: 0 });
        const p = new Plate(W, H);
        ridgeline(p, { base: 0.68, amp: 0.18, tone: 2, lit: 3, dark: 1, litW: 3, lightX: 1, ridge: 0.3, freq: 0.008, seed: 520 });
        p.flush(bg3, [0x110e1d, 0x1d162c, 0x352239]);
      },
    },
    {
      name: 'toyshop_cottages',
      paint(ctx) {
        const bg2 = ctx.layers.bg2;
        bg2.brush({ z: 0.78, occ: 0, emis: 0 });
        // Left Toyshop gable
        const opsL = wallOpenings(96, 68, { doors: 1, windows: 3, lit: 0.85, shuttered: 0, color: 0xfde047, emis: 210, seed: 540 });
        buildWall(bg2, 8, 122, 96, 68, { ramp: R.uWood, body: 2, courses: 'plank', side: 14, sideOn: 'right', eave: 3, deep: true, openings: opsL, seed: 541 });
        buildRoof(bg2, { x: 2, y: 92, w: 122, h: 34, ramp: R.uRoof, body: 2, kind: 'pitched', rows: 'shingle', seed: 542 });
        // Thick snow cap on left roof eaves
        bg2.rect(0, 122, 124, 4, 0xdbeafe);
        // Right Toyshop gable
        const opsR = wallOpenings(96, 68, { doors: 1, windows: 3, lit: 0.85, shuttered: 0, color: 0xf59e0b, emis: 205, seed: 545 });
        buildWall(bg2, 376, 122, 96, 68, { ramp: R.uWood, body: 2, courses: 'plank', side: 14, sideOn: 'left', eave: 3, deep: true, openings: opsR, seed: 546 });
        buildRoof(bg2, { x: 356, y: 92, w: 122, h: 34, ramp: R.uRoof, body: 2, kind: 'pitched', rows: 'shingle', seed: 547 });
        bg2.rect(354, 122, 126, 4, 0xdbeafe);
        // Festive twinkling eaves lights
        bg2.brush({ emis: 210 });
        for (let x = 10; x < 118; x += 11) bg2.rect(x, 127, 2, 2, R.uFest[(x / 11 | 0) % 4]);
        for (let x = 362; x < 470; x += 11) bg2.rect(x, 127, 2, 2, R.uFest[(x / 11 | 0) % 4]);
        bg2.brush({ emis: 0 });
      },
    },
    {
      name: 'courtyard_props',
      paint(ctx) {
        const bg1 = ctx.layers.bg1;
        bg1.brush({ z: 0.66, occ: 0, emis: 0 });
        // Pines tucked beside cottages
        drawSnowPine(bg1, 134, 188, 66, 30, R.wPine, 560, true);
        drawSnowPine(bg1, 346, 188, 68, 30, R.wPine, 561, true);
        // Low courtyard fence behind arena center
        frameRail(bg1, { x0: 148, x1: 332, y: 170, h: 18, ramp: R.uWood, body: 2, gap: 36, post: 4, rail: 3, seed: 565 });
        bg1.hline(148, 332, 169, 0x97bce3);
        // Warm glowing courtyard lanterns framing the boss
        drawLanternPost(bg1, 148, 194, 48, R.uWood, R.uAmber, 235);
        drawLanternPost(bg1, 332, 194, 48, R.uWood, R.uAmber, 235);
        // Tiny wrapped gifts tucked in corners
        for (const [gx, gy, c, r] of [[116, 182, 0xf43f5e, 0xfacc15], [358, 183, 0x22c55e, 0xf43f5e]]) {
          bg1.rect(gx, gy, 10, 9, c);
          bg1.vline(gx + 5, gy, gy + 8, r);
          bg1.hline(gx, gx + 9, gy + 4, r);
        }
      },
    },
    {
      name: 'courtyard_floor',
      paint(ctx) {
        const play = ctx.layers.surface;
        play.brush({ z: 0.42, occ: 0, emis: 0 });
        drawArenaFloor(play, 184, R.uGround, 580, {
          invert: true, brightDrift: true, ringY: 220, rx: 132, ry: 22, rimCol: 0x8f9eb8, crackCol: 0x10172e,
        });
        // Subtle warm light reflection patches under lanterns
        for (const lx of [148, 332]) {
          play.ellipse(lx, 196, 26, 6, 0x5c3648);
          play.ellipse(lx, 195, 13, 3, 0xb45309);
        }
      },
    },
  ];
}

/** Round 3: Coal-Crusher Yeti — Ember-Spring Ridge (Pokemon canyon + ups smoky dusk + ember vents). */
export function coalYetiStages() {
  return [
    {
      name: 'sky',
      paint(ctx) {
        const sky = ctx.layers.sky;
        sky.brush({ z: 1.0, occ: 0, emis: 0 });
        skyGradient(sky, 0, 0, W, 185, R.eSky, {
          seam: 6, warp: 8, seed: 601,
          glow: { x: 240, y: 175, r: 210, ry: 68, steps: 2 },
        });
        const cp = new Plate(W, 120);
        cloudField(cp, {
          top: 16, bottom: 96, cover: 0.45, cell: [96, 20], light: [0, 1],
          tones: { shade: 1, body: 2, lit: 3 }, seed: 609,
        });
        cp.flush(sky, [0x1c101f, 0x371a26, 0x5a2f34]);
      },
    },
    {
      name: 'volcanic_ridge',
      paint(ctx) {
        const bg3 = ctx.layers.bg3;
        bg3.brush({ z: 0.9, occ: 0, emis: 0 });
        const p = new Plate(W, H);
        ridgeline(p, { base: 0.65, amp: 0.25, tone: 2, lit: 3, dark: 1, litW: 3, lightX: 0, ridge: 0.85, freq: 0.01, seed: 620 });
        p.flush(bg3, [0x16121b, 0x2a1f28, 0x4d3035]);
      },
    },
    {
      name: 'canyon_cliffs',
      paint(ctx) {
        const bg2 = ctx.layers.bg2;
        bg2.brush({ z: 0.78, occ: 0, emis: 0 });
        // Left & right steep canyon walls framing the center
        const p = new Plate(W, H);
        p.poly([0, 48, 86, 56, 128, 124, 148, 192, 0, 192], 2);
        p.poly([W, 44, 392, 54, 352, 122, 332, 192, W, 192], 2);
        p.flush(bg2, [0x182529, 0x283a3e, 0x415659]);
        cliffFace(bg2, 0, 40, 152, 155, { ramp: R.eRock, body: 2, lightX: 1, size: [18, 24], crack: 0.45, seed: 635 });
        cliffFace(bg2, 328, 40, 152, 155, { ramp: R.eRock, body: 2, lightX: -1, size: [18, 24], crack: 0.45, seed: 636 });
        // Steaming geothermal waterfall cascading down the left canyon cliff
        drawWaterfall(bg2, 108, 106, 188, 16, R.eSteam, 642, 0);
        // Subtle glowing lava/ember seam inside right cliff crack
        bg2.brush({ emis: 195 });
        bg2.line(412, 118, 402, 156, 0xea580c, 2);
        bg2.line(402, 156, 408, 184, 0xf97316, 1);
        bg2.brush({ emis: 0 });
      },
    },
    {
      name: 'ridge_props',
      paint(ctx) {
        const bg1 = ctx.layers.bg1;
        bg1.brush({ z: 0.66, occ: 0, emis: 0 });
        frameRock(bg1, { x: 46, y: 194, w: 94, h: 38, from: 'bottom', n: 7, ramp: R.eRock, body: 1, seed: 660 });
        frameRock(bg1, { x: 432, y: 194, w: 98, h: 42, from: 'bottom', n: 7, ramp: R.eRock, body: 1, seed: 661 });
        // Low glowing ember vents left & right (echo Coal-Crusher Yeti's fists!)
        for (const vx of [118, 362]) {
          bg1.ellipse(vx, 190, 18, 6, 0x151a22);
          bg1.brush({ emis: 215 });
          bg1.ellipse(vx, 190, 11, 3, 0xea580c);
          bg1.ellipse(vx, 189, 5, 2, 0xfbbf24);
          bg1.brush({ emis: 0 });
        }
        embers(bg1, 78, 130, 74, 58, { colors: R.eEmber.slice(2), count: 16, seed: 668, emis: [110, 235] });
        embers(bg1, 330, 128, 74, 58, { colors: R.eEmber.slice(2), count: 18, seed: 669, emis: [110, 235] });
      },
    },
    {
      name: 'ridge_floor',
      paint(ctx) {
        const play = ctx.layers.surface;
        play.brush({ z: 0.42, occ: 0, emis: 0 });
        drawArenaFloor(play, 184, R.eAsh, 680, {
          invert: true, ringY: 220, rx: 132, ry: 22, rimCol: 0x8090a1, crackCol: 0x151a22,
        });
        // Shallow mineral hot-spring pools flanking the stone ring with subtle reflection
        for (const [px, pw] of [[0, 108], [372, 108]]) {
          play.rect(px, 192, pw, H - 192, 0x174c3c);
          reflectBand(play, ctx.layers.bg2, {
            x: px, y: 192, w: pw, h: 48, srcY: 190, gap: 0.45, jitter: 2, row: 2, stretch: 0.9, emis: 0.55, seed: 690 + px,
          });
        }
        // Subtle orange glow cast on basalt rim by side ember vents
        play.ellipse(118, 194, 20, 5, 0x9a2a12);
        play.ellipse(362, 194, 20, 5, 0x9a2a12);
      },
    },
  ];
}
