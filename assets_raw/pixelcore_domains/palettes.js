// @ts-check
// Measured reference palettes for Snow Surprise: Boxing Rush boss domains.
// Anchors derived from assets_raw/ref/video_frames/{winter,pokemon,ups} (docs/landscape-domains.md).
import { buildPalette, rampFrom } from './engine/pixelcore.js';

export const R = {
  // Winter daylight alpine reference
  wSky: [0x2a66ad, 0x3c85cb, 0x5398dd, 0x7cb6ee, 0xa8d4f8, 0xdeeefb],
  wPeak: rampFrom([0x3b6391, 0x5f8dc4, 0x74b9f5, 0xc3e2fa, 0xfcf3e1], 6),
  wPine: rampFrom([0x172b42, 0x26415f, 0x3d5b7d, 0x57779c, 0x97bce3, 0xdeeefb], 6),
  wSnow: rampFrom([0x5a81b0, 0x7da4d1, 0x97bce3, 0xc5daf2, 0xebf0f5, 0xfcf3e1], 6),
  wWood: rampFrom([0x2d1e1c, 0x4c322b, 0x6f4b3e, 0x9c7258, 0xcba682], 5),
  wIce: rampFrom([0x2b6ea8, 0x4fa3e3, 0x8fd0fa, 0xddf4ff], 4),

  // ups.mp4 twilight indigo-plum reference
  uSky: [0x090911, 0x0e0f1b, 0x181529, 0x221223, 0x371a26, 0x512c38],
  uGround: rampFrom([0x0b0f1f, 0x10172e, 0x1f2b48, 0x2d4065, 0x4a5470, 0x7a8ca8], 6),
  uWood: rampFrom([0x1b121b, 0x311e24, 0x52312e, 0x7b4c39, 0xa87450], 5),
  uRoof: rampFrom([0x181a2f, 0x2b2847, 0x46395a, 0x736b8d, 0xbcd4ea], 5),
  uAmber: rampFrom([0x6b2f16, 0xb45309, 0xf59e0b, 0xfde047, 0xfffbeb], 5),
  uFest: [0xf43f5e, 0x22c55e, 0xfacc15, 0x38bdf8],

  // Ember-Spring Ridge (Pokemon cliff + ups dusk + volcanic embers)
  eSky: [0x0b0812, 0x180f1d, 0x221223, 0x371a26, 0x512c38, 0x7c3a32],
  eRock: rampFrom([0x0d1417, 0x182529, 0x283a3e, 0x415659, 0x62777a, 0x90a3a6], 6),
  eSteam: rampFrom([0x174c3c, 0x2c6e63, 0x5a9e91, 0x9bd2c8, 0xd8f3ee], 5),
  eAsh: rampFrom([0x151a22, 0x232d38, 0x364352, 0x526173, 0x8090a1], 5),
  eEmber: rampFrom([0x5c1914, 0x9a2a12, 0xea580c, 0xf97316, 0xfbbf24, 0xfef08a], 6),

  // Pokemon Emerald Waterfall shifted to cool mint / jade
  mSky: [0x041217, 0x071e24, 0x0c2e33, 0x124447, 0x1b5e5d, 0x2a7a75],
  mRock: rampFrom([0x032220, 0x082c2a, 0x11413b, 0x1d594e, 0x2c7563, 0x529c88], 6),
  mWater: rampFrom([0x093031, 0x134e4a, 0x1e7a6d, 0x2dd4bf, 0x99f6e4, 0xe6fff9], 6),
  mFloor: rampFrom([0x081e21, 0x113638, 0x1c4e4f, 0x2c6e6b, 0x55a8a0, 0xa8e8de], 6),
  mGlow: rampFrom([0x0f766e, 0x2dd4bf, 0x99f6e4, 0xf0fdfa], 4),

  // Glacial Aurora Citadel (Phase 1 & Phase 2)
  gSky1: [0x070812, 0x0b0d1f, 0x141733, 0x1e1d42, 0x2d244d, 0x423060],
  gSky2: [0x070b1a, 0x0d1533, 0x142450, 0x1d2b66, 0x35256b, 0x542c7c],
  gIce: rampFrom([0x0d152c, 0x16254a, 0x243e73, 0x3866a8, 0x6baee8, 0xbfe6ff], 6),
  gIce2: rampFrom([0x0f1a38, 0x193066, 0x26549e, 0x2dd4bf, 0x67e8f9, 0xe0f9ff], 6),
  gLake: rampFrom([0x080c1c, 0x10172e, 0x1a284e, 0x2d4065, 0x4a5f88, 0x80a8d8], 6),
  gAura1: [0x1b4c63, 0x20838f, 0x38bdf8, 0x67e8f9, 0x8b5cf6, 0xc084fc],
  gAura2: [0x1d687d, 0x06b6d4, 0x22d3ee, 0x67e8f9, 0xa855f7, 0xe879f9],
  gMoon: rampFrom([0x3b4d7a, 0x7692c4, 0xbcd4f5, 0xf0f6ff], 4),
};

export function paletteForDomain(id) {
  switch (id) {
    case 'chilly_champ':
      return buildPalette({ ramps: [R.wSky, R.wPeak, R.wPine, R.wSnow, R.wWood, R.wIce], colors: [0xffffff, 0x1b3350, 0xdbeafe, 0xfde68a, 0xef4444, 0x3b82f6] });
    case 'jack_gift':
      return buildPalette({ ramps: [R.uSky, R.uGround, R.uWood, R.uRoof, R.uAmber, R.wSnow], colors: [...R.uFest, 0x382038, 0x5c3648, 0x8f9eb8, 0xffe4b5] });
    case 'coal_yeti':
      return buildPalette({ ramps: [R.eSky, R.eRock, R.eSteam, R.eAsh, R.eEmber], colors: [0x090d11, 0x6e4742, 0xb68a78, 0x475e62, 0xffedd5] });
    case 'baron_peppermint':
      return buildPalette({ ramps: [R.mSky, R.mRock, R.mWater, R.mFloor, R.mGlow], colors: [0x021213, 0x072426, 0x5eead4, 0xccfbf1, 0xffffff, 0x38bdf8] });
    case 'empress_glacier_p2':
      return buildPalette({ ramps: [R.gSky2, R.gIce2, R.gIce, R.gLake, R.gAura2, R.gMoon], colors: [0x050712, 0xf0abfc, 0x22d3ee, 0xc084fc, 0xffffff] });
    case 'empress_glacier':
    default:
      return buildPalette({ ramps: [R.gSky1, R.gIce, R.gLake, R.gAura1, R.gMoon], colors: [0x050712, 0x38bdf8, 0x818cf8, 0xc084fc, 0xe0f2fe] });
  }
}
