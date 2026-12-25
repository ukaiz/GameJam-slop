// @ts-check
import { hash2, valueNoise, rampAt } from './engine/pixelcore.js';

export const W = 480;
export const H = 270;

/** Paint a stylized layered pine/spruce tree with optional snow-capped boughs. */
export function drawSnowPine(pb, cx, baseY, h, w, ramp, seed, snow = true) {
  const trunkW = Math.max(2, Math.round(w * 0.14));
  const trunkH = Math.max(4, Math.round(h * 0.16));
  pb.brush({ nx: 0, ny: 0 });
  pb.rect(Math.round(cx - trunkW / 2), Math.round(baseY - trunkH), trunkW, trunkH, rampAt(ramp, 0));

  const tiers = Math.max(4, Math.round(h / 12));
  for (let i = 0; i < tiers; i++) {
    const t = i / (tiers - 1); // 0 bottom -> 1 top
    const ty = baseY - trunkH * 0.7 - t * (h - trunkH);
    const tierH = Math.max(6, (h / tiers) * (1.65 - t * 0.45));
    const hw = Math.max(2, (w * 0.5) * (1 - t * 0.78) + (hash2(i, 1, seed) - 0.5) * 3);
    const lean = Math.round((hash2(i, 2, seed) - 0.5) * 2);
    const topY = Math.round(ty - tierH);
    const botY = Math.round(ty);
    for (let y = topY; y <= botY; y++) {
      const f = (y - topY) / Math.max(1, botY - topY);
      const rw = Math.max(1, Math.round(hw * f + (f > 0.75 ? Math.sin(y * 1.4 + seed) : 0)));
      const x0 = Math.round(cx + lean - rw);
      const x1 = Math.round(cx + lean + rw);
      for (let x = x0; x <= x1; x++) {
        const u = (x - (cx + lean)) / Math.max(1, rw);
        const shade = u < -0.2 ? 0.5 : u > 0.35 ? -0.5 : 0;
        pb.brush({ nx: u * 0.7, ny: f < 0.35 ? -0.6 : 0.25 });
        let step = 1 + (shade > 0 ? 1 : shade < 0 ? -1 : 0);
        if (f > 0.85 && hash2(x, i, seed + 3) < 0.3) continue; // ragged bough tips
        if (snow && (f < 0.34 || (f < 0.55 && u < -0.15 && hash2(x >> 1, y >> 1, seed + 7) > 0.22))) {
          step = u < 0.25 ? ramp.length - 1 : ramp.length - 2;
          pb.brush({ nx: -0.25, ny: -0.7 });
        }
        pb.put(x, y, rampAt(ramp, step));
      }
    }
  }
  pb.brush({ nx: 0, ny: 0 });
}

/** Paint a vertical cascading waterfall column with multi-tone streaks and splash foam. */
export function drawWaterfall(pb, x, y0, y1, w, ramp, seed, emis = 0) {
  const prevEmis = pb.emis;
  for (let y = Math.round(y0); y <= Math.round(y1); y++) {
    const t = (y - y0) / Math.max(1, y1 - y0);
    const sway = Math.round(Math.sin(y * 0.08 + seed) * 1.2);
    const cw = Math.max(2, Math.round(w * (0.94 + t * 0.14)));
    const xl = Math.round(x - cw / 2 + sway);
    for (let i = 0; i < cw; i++) {
      const u = i / Math.max(1, cw - 1);
      const edge = u < 0.12 || u > 0.88;
      const st = valueNoise((i + sway) * 0.45, y * 0.075, seed);
      const crest = t < 0.08 || t > 0.91;
      let step = edge ? 1 : st > 0.7 ? 4 : st > 0.46 ? 3 : st > 0.25 ? 2 : 1;
      if (crest && st > 0.32) step = ramp.length - 1;
      pb.brush({
        nx: (u - 0.5) * 0.4,
        ny: crest ? -0.4 : 0.1,
        emis: emis && step >= ramp.length - 2 ? emis : 0,
      });
      pb.put(xl + i, y, rampAt(ramp, step));
    }
  }
  // Splash foam mound at base
  const rx = w * 0.88;
  for (let dy = -5; dy <= 4; dy++) {
    for (let dx = -Math.ceil(rx); dx <= Math.ceil(rx); dx++) {
      const q = (dx * dx) / (rx * rx) + (dy * dy) / 22;
      if (q > 1) continue;
      if (q > 0.65 && hash2(dx + x, dy + y1, seed + 19) < 0.42) continue;
      const hot = q < 0.35 && dy < 1;
      pb.brush({ nx: 0, ny: -0.5, emis: emis && hot ? Math.round(emis * 0.8) : 0 });
      pb.put(Math.round(x + dx), Math.round(y1 + dy), rampAt(ramp, hot ? ramp.length - 1 : ramp.length - 2));
    }
  }
  pb.brush({ nx: 0, ny: 0, emis: prevEmis });
}

/** Paint a glowing hanging lantern post on a ground anchor. */
export function drawLanternPost(pb, x, baseY, h, woodRamp, amberRamp, emis = 225) {
  pb.brush({ nx: -0.4, ny: 0, emis: 0 });
  pb.rect(x - 1, baseY - h, 3, h, rampAt(woodRamp, 1));
  pb.vline(x - 1, baseY - h, baseY - 1, rampAt(woodRamp, 2));
  // Crossbar arm
  const armY = baseY - h + 3;
  pb.rect(x - 5, armY, 11, 2, rampAt(woodRamp, 2));
  pb.rect(x - 3, baseY - 2, 7, 2, rampAt(woodRamp, 1));
  // Snow cap on crossbar
  pb.hline(x - 4, x + 4, armY - 1, 0xdeeefb);
  // Hanging lantern box
  const lx = x - 3, ly = armY + 2;
  pb.rect(lx, ly, 6, 2, rampAt(woodRamp, 0));
  pb.brush({ emis });
  pb.rect(lx + 1, ly + 2, 4, 5, rampAt(amberRamp, 3));
  pb.rect(lx + 2, ly + 3, 2, 3, rampAt(amberRamp, 4));
  pb.brush({ emis: 0 });
  pb.rect(lx, ly + 7, 6, 1, rampAt(woodRamp, 0));
}

/** Paint a faceted glacial crystal spire standing upward from (cx, baseY). */
export function drawCrystalSpire(pb, cx, baseY, h, baseW, ramp, seed, runeEmis = 0) {
  const lean = (hash2(cx, baseY, seed) - 0.5) * baseW * 0.6;
  for (let j = 0; j < h; j++) {
    const t = j / Math.max(1, h);
    const y = Math.round(baseY - j);
    const hw = Math.max(0.6, (baseW * 0.5) * Math.pow(1 - t, 0.78));
    const mid = cx + lean * t;
    const xl = Math.round(mid - hw);
    const xr = Math.round(mid + hw);
    for (let x = xl; x <= xr; x++) {
      const leftFacet = x < mid;
      const edge = x === xl || x === xr;
      let step = leftFacet ? (edge ? 4 : 3) : (edge ? 1 : 2);
      if (t > 0.78) step = Math.min(ramp.length - 1, step + 1);
      const isVein = runeEmis > 0 && Math.abs(x - (mid + Math.sin(j * 0.16 + seed) * 1.4)) < 0.85 && t > 0.1 && t < 0.82;
      pb.brush({
        nx: leftFacet ? -0.75 : 0.75,
        ny: -0.35,
        emis: isVein ? runeEmis : (runeEmis > 0 && edge && leftFacet ? Math.round(runeEmis * 0.4) : 0),
      });
      pb.put(x, y, rampAt(ramp, isVein ? ramp.length - 1 : step));
    }
  }
  pb.brush({ nx: 0, ny: 0, emis: 0 });
}

/** Soft textured horizon-foreshortened floor with arena ring marking. */
export function drawArenaFloor(pb, floorY, ramp, seed, opts = {}) {
  const cx = W / 2;
  const ringY = opts.ringY ?? (floorY + 34);
  const rx = opts.rx ?? 126;
  const ry = opts.ry ?? 22;
  const rimCol = opts.rimCol ?? rampAt(ramp, ramp.length - 1);
  const crackCol = opts.crackCol ?? rampAt(ramp, 1);

  for (let y = floorY; y < H; y++) {
    const t = (y - floorY) / Math.max(1, H - floorY);
    for (let x = 0; x < W; x++) {
      const drift = valueNoise(x * 0.025, y * 0.085, seed);
      const fine = valueNoise(x * 0.11, y * 0.25, seed + 17);
      // Center clearing stays calmer and cleanly separated
      let baseStep = opts.invert ? (t < 0.28 ? 2 : t < 0.65 ? 3 : 2) : (t < 0.25 ? ramp.length - 1 : t < 0.62 ? ramp.length - 2 : ramp.length - 3);
      if (drift > 0.72) baseStep += opts.brightDrift ? 1 : -1;
      if (drift < 0.24) baseStep -= 1;
      if (fine > 0.85 && Math.abs(x - cx) > 95) baseStep += 1;

      const dx = (x - cx) / rx;
      const dy = (y - ringY) / ry;
      const d = Math.hypot(dx, dy);
      let col = rampAt(ramp, baseStep);
      let ny = -0.35;
      if (opts.drawRing !== false && Math.abs(d - 1.0) < 0.055) {
        col = rimCol;
        ny = -0.65;
      } else if (opts.drawRing !== false && d < 0.94 && Math.abs(d - 0.72) < 0.025 && (x + y) % 5 < 3) {
        col = crackCol;
      }
      pb.brush({ nx: 0, ny, emis: opts.ringEmis && Math.abs(d - 1.0) < 0.04 ? opts.ringEmis : 0 });
      pb.put(x, y, col);
    }
  }
  pb.brush({ nx: 0, ny: 0, emis: 0 });
}
