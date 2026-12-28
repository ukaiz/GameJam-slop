// @ts-check
// 10s pixelcore film: "FINAL BLOW: I'LL BE BACK!"
// Uses pixelcore's WebGL2 deferred lighting engine + procedural layered world
// + dynamic FX batch + real-time point lights + crisp bitmap pixel typography.
import {
  createApp, setFrame, withUrlEnv, STEP, layerStack, bakeScene,
  buildPalette, registerPalette, hexToLinear, makeRng, font, FONT_BOLD, FONT_UI,
} from './engine/pixelcore.js';

const W = 480;
const H = 270;
const T = 10.0; // Total film duration (seconds)
const SEED = 20261228;
setFrame(W, H);

// ─── Palette (winter aurora twilight + hero gold/crimson + empress cyan/violet) ───
const PAL_COLORS = [
  // Sky & deep night
  0x040716, 0x080e28, 0x0f183d, 0x162454, 0x1e336e, 0x2a4585,
  // Violet / glacier haze
  0x1a1338, 0x2c1d54, 0x422a75, 0x5c3a94, 0x7a50b5, 0x9b72d4,
  // Ice cyan / aurora
  0x0c3448, 0x12546e, 0x1a7e9e, 0x28b2d4, 0x52dcf2, 0xa2f2ff, 0xd8fbff,
  // Snow & ice surfaces
  0x2c3c5c, 0x465a7e, 0x677ea3, 0x8fa6c9, 0xb8cce6, 0xdbe8f7, 0xf2f7fc, 0xffffff,
  // Hero (navy coat, crimson scarf, warm skin, gold glove)
  0x111524, 0x212942, 0x38466b,
  0x6b111c, 0xa61c2c, 0xe03242, 0xff6b73,
  0x8a5438, 0xc7825a, 0xebb28a,
  0x8a5208, 0xcf8414, 0xffb82e, 0xffe478,
  // Empress (plum bodice, crystal teal, pale lavender hair)
  0x2b1236, 0x522163, 0x823696, 0xbe64cc,
  0x8a82ad, 0xc2b9e0, 0xe8e2fa,
  // Comic & spark tones
  0x0a0a12, 0x1a1a28, 0xffde59, 0xff6b35,
];
registerPalette('finalblow', buildPalette({ colors: PAL_COLORS }));

const STACK = layerStack({
  planes: [
    { name: 'mid', z: 0.70, parallax: 0.45 },
    { name: 'far', z: 0.82, parallax: 0.2 },
  ],
  near: 0,
  sky: true,
  play: 'SURFACE',
});

const ENV = withUrlEnv(STACK.apply({
  palette: 'finalblow',
  loop: T,
  ambient: { color: hexToLinear(0x526b9c), intensity: 0.72 },
  bloom: { threshold: 0.68, intensity: 0.45, halo: 0 },
  lights: { dither: 0.01 },
  fog: { color: hexToLinear(0x162454), start: 0.55, end: 1.0, density: 0.38 },
}));

// Deterministic star & snow tables
const rng = makeRng(SEED);
const STARS = Array.from({ length: 78 }, () => ({
  x: Math.floor(rng() * W),
  y: Math.floor(rng() * 148),
  r: rng() > 0.85 ? 2 : 1,
  phase: rng() * Math.PI * 2,
  speed: 1.2 + rng() * 2.4,
  col: rng() > 0.65 ? 0xd8fbff : rng() > 0.35 ? 0xe8e2fa : 0xffe478,
}));

const SNOW = Array.from({ length: 68 }, () => ({
  x: rng() * W,
  y: rng() * H,
  vx: -18 - rng() * 26,
  vy: 22 + rng() * 38,
  sz: rng() > 0.78 ? 2 : 1,
  col: rng() > 0.4 ? 0xf2f7fc : 0xa2f2ff,
}));

const SPARKS = Array.from({ length: 42 }, () => ({
  ang: rng() * Math.PI * 2,
  spd: 55 + rng() * 210,
  life: 0.35 + rng() * 0.55,
  sz: rng() > 0.55 ? 2 : 1,
  col: rng() > 0.65 ? 0xffffff : rng() > 0.35 ? 0xa2f2ff : 0xffe478,
}));

// ─── Procedural baked pixelcore landscape (no bitmaps) ───
function hexRgb(h) {
  return [(h >> 16) & 255, (h >> 8) & 255, h & 255];
}
function fillBand(pb, y0, y1, colorHex, zByte, mat = 0) {
  pb.brush({ z: zByte / 255, occ: 0, emis: 0 });
  for (let y = Math.max(0, y0); y < Math.min(H, y1); y++) {
    for (let x = 0; x < W; x++) {
      pb.put(x, y, colorHex);
    }
  }
}
function paintMountainRange(pb, baseLine, amp, freq, phase, cLight, cMid, cDark, zByte) {
  pb.brush({ z: zByte / 255, occ: 0, emis: 0 });
  for (let x = 0; x < W; x++) {
    const t = x * freq + phase;
    const h1 = Math.abs(Math.sin(t)) * amp;
    const h2 = Math.abs(Math.sin(t * 2.17 + 1.3)) * (amp * 0.42);
    const h3 = Math.abs(Math.cos(t * 4.3 + 0.7)) * (amp * 0.14);
    const peakY = Math.round(baseLine - h1 - h2 - h3);
    const slope = Math.cos(t) + 0.42 * Math.cos(t * 2.17 + 1.3);
    const col = slope > 0.18 ? cLight : slope > -0.25 ? cMid : cDark;
    for (let y = Math.max(0, peakY); y < H; y++) {
      const snowCap = (y - peakY) < (6 + (h2 > 8 ? 5 : 0));
      pb.put(x, y, snowCap ? 0xd8eeff : col);
    }
  }
}

const STAGES = [
  {
    name: 'world',
    paint: ({ layers }) => {
    // 1. Sky gradient (unlit)
    const sky = layers.sky;
    const stops = [0x040716, 0x080e28, 0x0f183d, 0x162454, 0x1e336e, 0x2c1d54, 0x422a75];
    const bandH = Math.ceil(H / stops.length);
    for (let i = 0; i < stops.length; i++) {
      fillBand(sky, i * bandH, (i + 1) * bandH + 2, stops[i], 250, 0);
    }
    // 2. Far glacial peaks
    paintMountainRange(layers.far, 186, 56, 0.022, 0.5, 0x677ea3, 0x2c3c5c, 0x162454, 210);
    // 3. Mid jagged ice cliffs
    paintMountainRange(layers.mid, 214, 42, 0.036, 2.2, 0x8fa6c9, 0x465a7e, 0x1a1338, 165);
    // 4. Snowfield boxing ring floor (lit surface)
    const surf = layers.surface;
    surf.brush({ z: 120 / 255, occ: 0, emis: 0 });
    for (let y = 202; y < H; y++) {
      const f = (y - 202) / (H - 202);
      for (let x = 0; x < W; x++) {
        // Subtle ring-edge crack / snow mound bands
        const ridge = Math.sin(x * 0.045) * 2.5 + Math.cos(x * 0.09 + 1.1) * 1.2;
        if (y < 204 + ridge) continue;
        let col = f < 0.25 ? 0xdbe8f7 : f < 0.65 ? 0x8fa6c9 : 0x465a7e;
        if (Math.abs(y - 210) < 1.2 && x > 40 && x < W - 40) col = 0x28b2d4;
        const rim = Math.abs(y - 236) < 1.1 && x > 18 && x < W - 18;
        if (rim) col = 0xdbe8f7;
        surf.put(x, y, col);
      }
    }
    },
  },
];

// ─── Integer-pixel drawing helpers onto FxBatch ───
const px = (fx, x, y, w, h, col, a = 1) => {
  if (a <= 0.01) return;
  fx.rect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h)), col, a);
};
const linePx = (fx, x0, y0, x1, y1, col, a = 1, thick = 1) => {
  const dx = x1 - x0, dy = y1 - y0;
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 2));
  for (let i = 0; i <= steps; i++) {
    const f = i / steps;
    px(fx, x0 + dx * f, y0 + dy * f, thick, thick, col, a);
  }
};
const discPx = (fx, cx, cy, r, col, a = 1) => {
  const rr = Math.round(r);
  for (let dy = -rr; dy <= rr; dy += 2) {
    const hw = Math.round(Math.sqrt(Math.max(0, rr * rr - dy * dy)));
    px(fx, cx - hw, cy + dy, hw * 2 + 1, 2, col, a);
  }
};
const ringPx = (fx, cx, cy, r, thick, col, a = 1) => {
  const segs = Math.max(16, Math.round(r * 1.4));
  for (let i = 0; i < segs; i++) {
    const ang = (i / segs) * Math.PI * 2;
    px(fx, cx + Math.cos(ang) * r, cy + Math.sin(ang) * r * 0.42, thick, thick, col, a);
  }
};

// ─── Draw Hero (boxer with trailing crimson scarf & glowing gold glove) ───
function drawHero(fx, baseX, baseY, t, state) {
  const breathe = Math.sin(t * 4.5) * 1.2;
  const lean = state === 'windup' ? -10 : state === 'punch' ? 18 : state === 'victory' ? 2 : 0;
  const bx = Math.round(baseX + lean);
  const by = Math.round(baseY);

  // Ground shadow
  px(fx, bx - 22, by + 2, 46, 5, 0x0a0a12, 0.55);

  // Back leg & front leg (stance)
  px(fx, bx - 16, by - 22, 10, 22, 0x111524, 1);
  px(fx, bx + 4, by - 20, 11, 20, 0x212942, 1);
  // Boots
  px(fx, bx - 18, by - 6, 14, 6, 0x38466b, 1);
  px(fx, bx + 4, by - 6, 16, 6, 0x38466b, 1);

  // Torso (winter boxer coat)
  px(fx, bx - 14, by - 54 + breathe, 28, 34, 0x212942, 1);
  px(fx, bx - 10, by - 52 + breathe, 10, 28, 0x38466b, 1); // highlight
  px(fx, bx + 2, by - 46 + breathe, 10, 16, 0x111524, 1);  // shadow

  // Flowing crimson scarf trailing behind hero
  const scarfWave = Math.sin(t * 9.0);
  px(fx, bx - 12, by - 56 + breathe, 24, 7, 0xe03242, 1);
  for (let i = 0; i < 6; i++) {
    const sx = bx - 16 - i * 8;
    const sy = by - 53 + breathe + Math.sin(t * 10 - i * 0.85) * (3 + i * 1.4) + scarfWave * 2;
    const col = i < 2 ? 0xe03242 : i < 4 ? 0xa61c2c : 0x6b111c;
    px(fx, sx, sy, 9, 5 - Math.floor(i / 3), col, 1);
  }

  // Head & headband
  px(fx, bx - 8, by - 73 + breathe, 18, 17, 0xc7825a, 1);
  px(fx, bx - 2, by - 71 + breathe, 10, 11, 0xebb28a, 1);
  // Dark spiky hair
  px(fx, bx - 10, by - 79 + breathe, 21, 8, 0x111524, 1);
  px(fx, bx - 13, by - 75 + breathe, 5, 5, 0x111524, 1);
  // Crimson headband
  px(fx, bx - 9, by - 72 + breathe, 20, 4, 0xe03242, 1);
  // Determined glowing eye
  px(fx, bx + 4, by - 66 + breathe, 4, 2, 0xffffff, 1);

  // Back guard glove (blue-steel)
  px(fx, bx + 12, by - 46 + breathe, 14, 12, 0x1a7e9e, 1);
  px(fx, bx + 14, by - 44 + breathe, 6, 4, 0xa2f2ff, 1);

  // Punching arm + glowing golden Ice-Breaker glove!
  let gx = bx - 22, gy = by - 42 + breathe, gSize = 18;
  if (state === 'windup') {
    const p = Math.min(1, t / 1.8);
    gx = bx - 26 - p * 14;
    gy = by - 36 + p * 6;
    gSize = 20;
    // Charge aura rings around fist
    const pulse = 2 + Math.sin(t * 28) * 3;
    discPx(fx, gx + 10, gy + 10, 14 + pulse, 0x52dcf2, 0.35);
    discPx(fx, gx + 10, gy + 10, 9 + pulse * 0.5, 0xffe478, 0.65);
  } else if (state === 'punch') {
    gx = bx + 54;
    gy = by - 58;
    gSize = 26;
    // Arm stretched forward
    linePx(fx, bx + 6, by - 46, gx + 4, gy + 12, 0x38466b, 1, 9);
    // Speed motion smear behind glove
    px(fx, bx + 12, gy + 4, gx - bx - 4, 14, 0xffe478, 0.45);
    px(fx, bx + 20, gy + 8, gx - bx - 14, 6, 0xffffff, 0.7);
  } else if (state === 'victory') {
    // Raised triumphant fist
    gx = bx + 12;
    gy = by - 92 + breathe;
    linePx(fx, bx + 8, by - 50, gx + 8, gy + 10, 0x212942, 1, 8);
    gSize = 16;
  } else {
    gx = bx + 24;
    gy = by - 44 + breathe;
  }

  // Draw the hero's main glove
  px(fx, gx, gy, gSize, gSize - 2, 0xcf8414, 1);
  px(fx, gx + 2, gy + 2, gSize - 6, gSize - 8, 0xffb82e, 1);
  px(fx, gx + 4, gy + 3, Math.max(4, gSize - 12), 4, 0xffe478, 1);
  px(fx, gx, gy + gSize - 4, gSize - 2, 4, 0x8a5208, 1);
}

// ─── Draw Empress Glacier (standing stunned OR spinning far away) ───
function drawEmpress(fx, cx, cy, scale, spin, t, hitFlash = false) {
  if (scale <= 0.03) return;
  const s = (v) => Math.max(1, Math.round(v * scale));
  const cos = Math.cos(spin);
  const sin = Math.sin(spin);
  const rot = (lx, ly) => [cx + (lx * cos - ly * sin) * scale, cy + (lx * sin + ly * cos) * scale];

  const cHair = hitFlash ? 0xffffff : 0xe8e2fa;
  const cCrown = hitFlash ? 0xffffff : 0x52dcf2;
  const cPlum = hitFlash ? 0xffffff : 0x823696;
  const cDark = hitFlash ? 0xffffff : 0x2b1236;
  const cCape = hitFlash ? 0xffffff : 0x28b2d4;
  const cSkin = hitFlash ? 0xffffff : 0xc2b9e0;

  // Ground shadow only when standing near floor
  if (scale > 0.7 && Math.abs(spin) < 0.1) {
    px(fx, cx - 24, cy + 44, 48, 6, 0x0a0a12, 0.55);
  }

  // Billowing ice cape
  const wave = Math.sin(t * 14) * 5;
  const [cpX, cpY] = rot(-14, -4 + wave * 0.4);
  px(fx, cpX - s(16), cpY - s(14), s(34), s(42), cCape, 0.92);

  // Legs / gown
  const [lgX, lgY] = rot(0, 26);
  px(fx, lgX - s(9), lgY - s(10), s(18), s(28), cDark, 1);
  // Plum bodice
  const [bdX, bdY] = rot(0, 2);
  px(fx, bdX - s(13), bdY - s(14), s(26), s(30), cPlum, 1);
  // Pale lavender hair
  const [hrX, hrY] = rot(0, -24);
  px(fx, hrX - s(14), hrY - s(12), s(28), s(26), cHair, 1);
  // Face
  const [fcX, fcY] = rot(-1, -24);
  px(fx, fcX - s(8), fcY - s(8), s(16), s(16), cSkin, 1);
  // Crystal crown / ice horns
  const [crX, crY] = rot(0, -40);
  px(fx, crX - s(12), crY - s(6), s(24), s(10), cCrown, 1);
  px(fx, crX - s(10), crY - s(15), s(5), s(10), 0xd8fbff, 1);
  px(fx, crX - s(2), crY - s(19), s(5), s(14), 0xffffff, 1);
  px(fx, crX + s(6), crY - s(15), s(5), s(10), 0xd8fbff, 1);
  // Outstretched arms when flying
  if (Math.abs(spin) > 0.05) {
    const [a1x, a1y] = rot(-22, -4);
    const [a2x, a2y] = rot(22, -10);
    px(fx, a1x - s(5), a1y - s(5), s(14), s(8), cSkin, 1);
    px(fx, a2x - s(5), a2y - s(5), s(14), s(8), cSkin, 1);
  }
}

// ─── Draw pixel shout bubble with bitmap font ───
function drawShoutBubble(fx, ui, x, y, text, subtext, popScale, t) {
  const bx = Math.round(x);
  const by = Math.round(y);
  const w = Math.round(182 * popScale);
  const h = Math.round(32 * popScale);
  if (w < 20) return;

  // Jagged outer cyan border + crisp dark interior
  const shake = Math.sin(t * 48) * 1.4;
  px(fx, bx - w / 2 - 3 + shake, by - h / 2 - 3, w + 6, h + 6, 0x52dcf2, 0.95);
  px(fx, bx - w / 2 + shake, by - h / 2, w, h, 0x0a0a12, 0.92);
  // Subtle comic corner spikes
  px(fx, bx - w / 2 - 7 + shake, by - 4, 6, 8, 0xd8fbff, 0.9);
  px(fx, bx + w / 2 + 1 + shake, by - 4, 6, 8, 0xd8fbff, 0.9);

  if (popScale > 0.72) {
    const tw = font.measure(text, FONT_BOLD);
    font.draw(ui, text, Math.round(bx - tw / 2 + shake), Math.round(by - 8), { font: FONT_BOLD, color: 0xffe478, alpha: 1 });
    if (subtext) {
      const sw = font.measure(subtext, FONT_UI);
      font.draw(ui, subtext, Math.round(bx - sw / 2 + shake), Math.round(by + 4), { font: FONT_UI, color: 0xa2f2ff, alpha: 1 });
    }
  }
}

// ─── Scene wiring ───
const scene = (app) => {
  let simT = 0;

  const update = (dt) => {
    simT = Math.min(T, simT + dt);
  };

  const render = (r) => {
    const t = simT;
    const fx = r.fx;

    // 1. Aurora sky ribbons (animated across entire clip)
    for (let i = 0; i < 3; i++) {
      const baseY = 38 + i * 24;
      const col = i === 0 ? 0x52dcf2 : i === 1 ? 0x28b2d4 : 0x9b72d4;
      for (let x = 0; x < W; x += 4) {
        const wy = baseY + Math.sin(x * 0.018 + t * (1.2 + i * 0.4) + i * 1.7) * (10 + i * 3);
        const hRib = 14 + Math.cos(x * 0.03 - t * 0.9 + i) * 7;
        px(fx, x, wy, 4, hRib, col, 0.14 + (i === 0 ? 0.06 : 0));
      }
    }

    // 2. Twinkling stars
    for (const st of STARS) {
      const tw = 0.45 + 0.55 * Math.sin(t * st.speed + st.phase);
      px(fx, st.x, st.y, st.r, st.r, st.col, tw);
    }

    // 3. Camera shake on impact (1.80s -> 2.45s)
    let shakeX = 0, shakeY = 0;
    if (t >= 1.8 && t < 2.55) {
      const k = 1 - (t - 1.8) / 0.75;
      shakeX = Math.sin(t * 95) * 9 * k * k;
      shakeY = Math.cos(t * 112) * 7 * k * k;
    }

    // 4. Characters & beat state machine
    let heroState = 'idle';
    let empX = 278, empY = 178, empScale = 1.0, empSpin = 0, empVisible = true;
    let impactLight = 0;
    let impactX = 236, impactY = 158;

    if (t < 1.8) {
      // Beat 1: Windup & tension
      heroState = 'windup';
      empX = 278 + Math.sin(t * 22) * 1.5; // nervous wobble
      empY = 178;
      // Converging charge streaks toward hero fist
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2 + t * 4;
        const dist = 36 - ((t * 40 + i * 11) % 32);
        px(fx, 108 + Math.cos(ang) * dist, 182 + Math.sin(ang) * dist, 3, 2, 0xffe478, 0.75);
      }
      impactLight = 0.35 + (t / 1.8) * 0.55;
      impactX = 108;
      impactY = 182;
    } else if (t < 2.25) {
      // Beat 2: HITSTOP & IMPACT!
      heroState = 'punch';
      empX = 266;
      empY = 170;
      impactLight = 2.6;
      impactX = 228;
      impactY = 158;
      // Radial speedlines from contact point
      for (let i = 0; i < 28; i++) {
        const ang = (i / 28) * Math.PI * 2 + (i % 2) * 0.05;
        const r0 = 26 + (i % 3) * 12;
        const r1 = 260;
        const col = i % 3 === 0 ? 0xffffff : i % 3 === 1 ? 0xa2f2ff : 0xffe478;
        linePx(fx, impactX + Math.cos(ang) * r0, impactY + Math.sin(ang) * r0,
          impactX + Math.cos(ang) * r1, impactY + Math.sin(ang) * r1, col, 0.85, i % 2 ? 2 : 1);
      }
      // Blinding comic impact flash on first 0.14s
      if (t < 1.94) {
        px(fx, 0, 0, W, H, 0xffffff, 0.55);
      }
      discPx(fx, impactX, impactY, 34, 0xffffff, 0.92);
      discPx(fx, impactX, impactY, 22, 0xffe478, 0.85);
    } else if (t < 7.55) {
      // Beat 3: LAUNCH & PARABOLIC FLIGHT INTO THE SKY!
      heroState = t < 3.1 ? 'punch' : 'victory';
      const u = (t - 2.25) / (7.55 - 2.25); // 0 -> 1
      const ease = 1 - Math.pow(1 - u, 1.45);
      empX = 266 + ease * 156;
      empY = 170 - ease * 134 - Math.sin(u * Math.PI) * 16;
      empScale = Math.max(0.08, 1.0 - ease * 0.92);
      empSpin = u * Math.PI * 10;

      // Glowing contrail behind flying Empress
      for (let i = 1; i <= 26; i++) {
        const bu = Math.max(0, u - i * 0.015);
        const be = 1 - Math.pow(1 - bu, 1.45);
        const tx = 266 + be * 156;
        const ty = 170 - be * 134 - Math.sin(bu * Math.PI) * 16;
        const a = (1 - i / 27) * 0.55;
        const sz = Math.max(1, Math.round((1 - i / 27) * 8 * (1 - u * 0.6)));
        const col = i < 6 ? 0xffffff : i < 14 ? 0x52dcf2 : 0x9b72d4;
        px(fx, tx - sz / 2, ty - sz / 2, sz, sz, col, a);
      }

      // Ground shockwave & burst sparks right after impact
      if (t < 3.2) {
        const sw = (t - 2.25) / 0.95;
        ringPx(fx, 232, 212, 24 + sw * 170, 3, 0xa2f2ff, (1 - sw) * 0.85);
        for (const sp of SPARKS) {
          const st = t - 2.25;
          if (st < sp.life) {
            const sx = 232 + Math.cos(sp.ang) * sp.spd * st;
            const sy = 158 + Math.sin(sp.ang) * sp.spd * st + st * st * 95;
            px(fx, sx, sy, sp.sz, sp.sz, sp.col, 1 - st / sp.life);
          }
        }
      }
      impactLight = Math.max(0.25, 1.4 * (1 - u * 0.7));
      impactX = empX;
      impactY = empY;
    } else if (t < 8.85) {
      // Beat 4: Star-glint "PING!" vanishing point in the sky
      heroState = 'victory';
      empVisible = false;
      const g = (t - 7.55) / 1.3;
      const starX = 422, starY = 36;
      const pulse = Math.sin(g * Math.PI);
      const arm = 6 + pulse * 36;
      // Horizontal + vertical cross rays
      px(fx, starX - arm, starY - 1, arm * 2, 3, 0x52dcf2, pulse * 0.9);
      px(fx, starX - 1, starY - arm, 3, arm * 2, 0x52dcf2, pulse * 0.9);
      px(fx, starX - arm * 0.65, starY - 1, arm * 1.3, 2, 0xffffff, pulse);
      px(fx, starX - 1, starY - arm * 0.65, 2, arm * 1.3, 0xffffff, pulse);
      discPx(fx, starX, starY, 3 + pulse * 6, 0xffffff, pulse);
      impactLight = 1.6 * pulse;
      impactX = starX;
      impactY = starY;
    } else {
      // Beat 5: Calm hero victory hold
      heroState = 'victory';
      empVisible = false;
      impactLight = 0.2;
      impactX = 148;
      impactY = 128;
    }

    // Draw Hero & Empress
    drawHero(fx, 138 + shakeX, 224 + shakeY, t, heroState);
    if (empVisible) {
      const flash = t >= 1.8 && t < 2.02;
      drawEmpress(fx, empX + shakeX, empY + shakeY, empScale, empSpin, t, flash);
    }

    // 5. Shout bubble while flying ("I WILL COME BACK!!")
    if (t >= 3.45 && t < 7.45) {
      const inP = Math.min(1, (t - 3.45) / 0.22);
      const outP = t > 7.05 ? Math.max(0, 1 - (t - 7.05) / 0.4) : 1;
      const pop = inP * outP;
      const sub = t >= 5.25 ? '...NEXT WINTER!!' : '';
      drawShoutBubble(fx, r.ui, 290, 82, 'I WILL COME BACK!!', sub, pop, t);
      // Connecting dotted scream trail toward flying Empress
      const bx = Math.round(empX - 6), by = Math.round(empY - 8);
      linePx(fx, 368, 96, bx, by, 0xa2f2ff, pop * 0.6, 2);
    }

    // 6. Victory caption at bottom during ending
    if (t >= 8.55) {
      const endTitle = 'K.O.!  -  TO BE CONTINUED...';
      const tw = font.measure(endTitle, FONT_BOLD);
      const a = Math.min(1, (t - 8.55) / 0.45);
      px(fx, W / 2 - tw / 2 - 12, H - 30, tw + 24, 18, 0x0a0a12, a * 0.85);
      px(fx, W / 2 - tw / 2 - 12, H - 30, tw + 24, 2, 0x52dcf2, a);
      font.draw(r.ui, endTitle, Math.round(W / 2 - tw / 2), H - 25, { font: FONT_BOLD, color: 0xffe478, alpha: a });
    }

    // 7. Continuous drifting snow particles
    for (const s of SNOW) {
      const sx = ((s.x + s.vx * t) % W + W) % W;
      const sy = ((s.y + s.vy * t) % H + H) % H;
      px(fx, sx, sy, s.sz, s.sz, s.col, 0.72);
    }

    // 8. Real-time pixelcore WebGL2 dynamic point light
    if (impactLight > 0.05) {
      r.addLight({
        name: 'impact',
        x: Math.round(impactX),
        y: Math.round(impactY),
        radius: 170,
        intensity: impactLight,
        color: hexToLinear(t < 2.3 ? 0xffe478 : 0x52dcf2),
        kind: 'point',
      });
    }
    // Soft ambient moonlight high left
    r.addLight({
      name: 'aurora_key',
      x: 160,
      y: 65,
      radius: 260,
      intensity: 0.45,
      color: hexToLinear(0x52dcf2),
      kind: 'point',
      soft: true,
    });
  };

  return {
    camera: { x: 0, y: 0 },
    enter() {
      const baked = bakeScene({ layers: STACK.layers, stages: STAGES, view: [W, H], size: [W, H], seed: SEED });
      app.renderer.setEnvironment(ENV);
      app.renderer.preloadPalette('finalblow');
      app.setLayers(baked);
    },
    update() { update(STEP); },
    time(t) { simT = Math.max(0, Math.min(T, t)); },
    render,
    inspect: () => ({ loop: T, warnings: [] }),
    boxes: () => [],
  };
};

await createApp({
  canvas: /** @type {HTMLCanvasElement} */ (document.getElementById('view')),
  width: W,
  height: H,
  seed: SEED,
  rendererOptions: { depth: STACK.depth },
  scenes: { main: scene },
  initial: 'main',
}).then((app) => app.start());
