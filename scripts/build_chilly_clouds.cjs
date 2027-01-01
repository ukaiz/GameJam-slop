const path = require('path');
const P = require('../.agents/skills/codixel/core/pixel.js');

const W = 480;
const H = 134;

// Exact cCloud palette from assets_raw/pixelcore_domains/palettes.js
const cCloud = [0x6095cb, 0x84b4e2, 0xb2d3f0, 0xddecf8, 0xfbf8ef];
const sunX = 96;
const sunY = 34;

function hash2(x, y, seed = 0) {
  let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(seed | 0, 1442695041);
  n = (n ^ (n >>> 13)) | 0;
  n = Math.imul(n, 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function valueNoise(x, y, seed = 0) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi, seed);
  const b = hash2(xi + 1, yi, seed);
  const c = hash2(xi, yi + 1, seed);
  const d = hash2(xi + 1, yi + 1, seed);
  return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
}

// Codixel wrapping buffer: right edge wraps seamlessly to left edge
const buf = new P.WBuf(W, H);
const toneGrid = new Uint8Array(W * H);

const putTone = (x, y, t) => {
  if (y < 0 || y >= H) return;
  const wx = ((x % W) + W) % W;
  toneGrid[y * W + wx] = t;
};
const getTone = (x, y) => {
  if (y < 0 || y >= H) return 0;
  const wx = ((x % W) + W) % W;
  return toneGrid[y * W + wx];
};

// 1. Subtle distant wispy cirrus streaks (same as scenes_part1.js drawAlpineClouds)
const wisps = [
  [168, 24, 58, 4], [248, 19, 76, 5], [356, 28, 68, 4], [30, 56, 44, 4],
];
for (let i = 0; i < wisps.length; i++) {
  const [wx, wy, ww, wh] = wisps[i];
  for (let dx = 0; dx < ww; dx++) {
    const u = dx / Math.max(1, ww - 1);
    const env = Math.sin(u * Math.PI);
    const h = Math.max(0, Math.round(wh * env * (0.65 + 0.55 * valueNoise(dx * 0.08, i * 2.1, 31))));
    const yBase = wy + Math.round((valueNoise(dx * 0.05, i * 1.3, 33) - 0.5) * 3);
    for (let dy = 0; dy < h; dy++) {
      putTone(wx + dx, yBase - dy, dy >= h - 1 ? 4 : dy === 0 ? 2 : 3);
    }
  }
}

// 2. Original sculpted billowing alpine cumulus clusters from scenes_part1.js
const clusters = [
  [48, 96, 62, 34, 41],
  [138, 108, 56, 26, 47],
  [232, 118, 44, 16, 53],
  [326, 108, 58, 28, 59],
  [418, 96, 68, 38, 67],
];

for (const [cx, baseY, halfW, maxH, sd] of clusters) {
  const puffs = Math.max(7, Math.round(halfW / 7.5));
  for (let k = 0; k < puffs; k++) {
    const u = (k / Math.max(1, puffs - 1)) * 2 - 1;
    const arch = Math.pow(Math.max(0, 1 - u * u), 0.72);
    const px = cx + u * halfW * 0.88 + (hash2(k, 1, sd) - 0.5) * 10;
    const prx = 12 + arch * 14 + hash2(k, 2, sd) * 8;
    const pry = 8 + arch * (maxH * 0.56) + hash2(k, 3, sd) * 6;
    const py = baseY - pry * 0.42 - arch * (maxH * 0.34);

    for (let y = Math.floor(py - pry); y <= Math.min(baseY, Math.ceil(py + pry)); y++) {
      for (let x = Math.floor(px - prx); x <= Math.ceil(px + prx); x++) {
        const dx = (x + 0.5 - px) / prx;
        const dy = (y + 0.5 - py) / pry;
        const d2 = dx * dx + dy * dy;
        if (d2 > 1) continue;
        const n = valueNoise(x * 0.14, y * 0.14, sd + 11);
        if (d2 > 0.78 && n < 0.25) continue;
        const lx = sunX - x;
        const ly = sunY - y;
        const ll = Math.hypot(lx, ly) || 1;
        const dot = dx * (lx / ll) + dy * (ly / ll);
        const botDist = baseY - y;
        let tone = 3;
        if (botDist <= 3 || dy > 0.45) tone = 1;
        else if (botDist <= 7 || dot < -0.25) tone = 2;
        else if (dot > 0.42 && dy < -0.25) tone = 5;
        else if (dot > 0.12 && dy < 0.1) tone = 4;
        const prev = getTone(x, y);
        if (prev === 0 || (y <= baseY - 2 && tone >= prev) || (tone === 1 && y >= baseY - 3)) {
          putTone(x, y, tone);
        }
      }
    }
  }
  for (let x = Math.floor(cx - halfW - 14); x <= Math.ceil(cx + halfW + 14); x++) {
    const lift = Math.round(valueNoise(x * 0.08, 2.5, sd) * 2);
    for (let y = baseY - lift + 1; y < Math.min(H, baseY + 12); y++) putTone(x, y, 0);
    if (getTone(x, baseY - lift) > 0) putTone(x, baseY - lift, 1);
  }
}

for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    const t = toneGrid[y * W + x];
    if (t > 0) {
      const hex = cCloud[Math.min(cCloud.length - 1, t - 1)];
      buf.pset(x, y, hex);
    }
  }
}

const outPath = path.resolve(__dirname, '../public/images/chilly_clouds.png');
P.save(buf, outPath);
console.log('Saved seamless Codixel cloud layer:', outPath, `${W}x${H}`);

// Save quick Codixel preview sheet (on sky blue so clouds are visible)
const preview = new P.Buf(W, H);
preview.rect(0, 0, W, H, 0x3f84d1);
P.wrapBlit(preview, buf, 0);
const previewPath = path.resolve(__dirname, '../assets_raw/chilly_clouds_preview.png');
P.save(P.sheet([{ buf: preview, label: 'SEAMLESS CLOUDS (CODIXEL)' }], { scale: 1 }), previewPath);
console.log('Saved preview:', previewPath);
