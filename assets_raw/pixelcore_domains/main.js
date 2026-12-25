// @ts-check
import {
  createApp, setFrame, withUrlEnv, mergeEnv, layerStack, bakeScene,
  keyLight, registerPalette, hexToLinear,
} from './engine/pixelcore.js';
import { paletteForDomain } from './palettes.js';
import { chillyChampStages, jackGiftStages, coalYetiStages } from './scenes_part1.js';
import { baronPeppermintStages, empressGlacierStages } from './scenes_part2.js';
import { W, H } from './helpers.js';

setFrame(W, H);

const params = new URLSearchParams(globalThis.location?.search ?? '');
const DOMAIN = params.get('domain') || 'chilly_champ';
const NO_PAL = params.get('nopal') === '1';

const CONFIGS = {
  chilly_champ: {
    seed: 101,
    stages: chillyChampStages,
    haze: { color: 0x99caf5, near: 0x6ca4dc, from: 0.14, to: 0.42 },
    ambient: { near: [0.56, 0.64, 0.78], far: [0.7, 0.8, 0.96] },
    key: { azimuth: 132, elevation: 42, color: hexToLinear(0xfcf3e1), intensity: 1.05, face: 0.92 },
    litClamp: 1.02,
    lights: [],
    bloom: { enabled: true, threshold: 1.0, intensity: 0.7, radius: 6, halo: 0 },
  },
  jack_gift: {
    seed: 501,
    stages: jackGiftStages,
    haze: { color: 0x371a26, near: 0x1c152b, from: 0.14, to: 0.44 },
    ambient: { near: [0.34, 0.34, 0.5], far: [0.42, 0.32, 0.48] },
    key: { azimuth: 42, elevation: 38, color: hexToLinear(0xbcd4ea), intensity: 0.65, face: 0.85 },
    litClamp: 0.95,
    lights: [
      { name: 'lanternL', x: 148, y: 154, radius: 95, color: hexToLinear(0xf59e0b), intensity: 0.95, kind: 'point', soft: true },
      { name: 'lanternR', x: 332, y: 154, radius: 95, color: hexToLinear(0xf59e0b), intensity: 0.95, kind: 'point', soft: true },
      { name: 'shopL', x: 56, y: 156, radius: 75, color: hexToLinear(0xfde047), intensity: 0.45, kind: 'point', soft: true },
      { name: 'shopR', x: 424, y: 156, radius: 75, color: hexToLinear(0xf59e0b), intensity: 0.45, kind: 'point', soft: true },
    ],
    bloom: { enabled: true, threshold: 0.85, intensity: 1.15, radius: 8, halo: 0.05 },
  },
  coal_yeti: {
    seed: 601,
    stages: coalYetiStages,
    haze: { color: 0x4b2a34, near: 0x223338, from: 0.14, to: 0.48 },
    ambient: { near: [0.36, 0.38, 0.46], far: [0.48, 0.32, 0.38] },
    key: { azimuth: 95, elevation: 40, color: hexToLinear(0xd8c8c0), intensity: 0.72, face: 0.85 },
    litClamp: 0.95,
    lights: [
      { name: 'ventL', x: 118, y: 186, radius: 88, color: hexToLinear(0xf97316), intensity: 0.85, kind: 'point', soft: true },
      { name: 'ventR', x: 362, y: 186, radius: 88, color: hexToLinear(0xf97316), intensity: 0.85, kind: 'point', soft: true },
    ],
    bloom: { enabled: true, threshold: 0.85, intensity: 1.15, radius: 8, halo: 0.05 },
  },
  baron_peppermint: {
    seed: 701,
    stages: baronPeppermintStages,
    haze: { color: 0x164a4a, near: 0x0b262a, from: 0.12, to: 0.42 },
    ambient: { near: [0.36, 0.56, 0.58], far: [0.28, 0.52, 0.54] },
    key: { azimuth: 90, elevation: 55, color: hexToLinear(0xbffcf2), intensity: 0.8, face: 0.9 },
    litClamp: 0.96,
    lights: [
      { name: 'crysL', x: 50, y: 170, radius: 92, color: hexToLinear(0x2dd4bf), intensity: 0.8, kind: 'point', soft: true },
      { name: 'crysR', x: 430, y: 170, radius: 92, color: hexToLinear(0x2dd4bf), intensity: 0.8, kind: 'point', soft: true },
      { name: 'fallL', x: 86, y: 175, radius: 68, color: hexToLinear(0x99f6e4), intensity: 0.45, kind: 'point', soft: true },
      { name: 'fallR', x: 394, y: 175, radius: 68, color: hexToLinear(0x99f6e4), intensity: 0.45, kind: 'point', soft: true },
    ],
    bloom: { enabled: true, threshold: 0.85, intensity: 1.1, radius: 8, halo: 0.04 },
  },
  empress_glacier: {
    seed: 801,
    stages: () => empressGlacierStages(false),
    haze: { color: 0x242854, near: 0x131d3d, from: 0.14, to: 0.44 },
    ambient: { near: [0.36, 0.44, 0.68], far: [0.34, 0.36, 0.64] },
    key: { azimuth: 112, elevation: 44, color: hexToLinear(0xd4eaff), intensity: 0.78, face: 0.88 },
    litClamp: 0.98,
    lights: [
      { name: 'spireL', x: 72, y: 145, radius: 100, color: hexToLinear(0x38bdf8), intensity: 0.65, kind: 'point', soft: true },
      { name: 'spireR', x: 408, y: 145, radius: 100, color: hexToLinear(0x818cf8), intensity: 0.65, kind: 'point', soft: true },
    ],
    bloom: { enabled: true, threshold: 0.88, intensity: 1.15, radius: 9, halo: 0.04 },
  },
  empress_glacier_p2: {
    seed: 801,
    stages: () => empressGlacierStages(true),
    haze: { color: 0x2c286c, near: 0x142654, from: 0.14, to: 0.42 },
    ambient: { near: [0.42, 0.52, 0.82], far: [0.42, 0.44, 0.8] },
    key: { azimuth: 96, elevation: 48, color: hexToLinear(0xe0f9ff), intensity: 0.92, face: 0.92 },
    litClamp: 1.05,
    lights: [
      { name: 'spireL', x: 72, y: 145, radius: 120, color: hexToLinear(0x22d3ee), intensity: 1.05, kind: 'point', soft: true },
      { name: 'spireR', x: 408, y: 145, radius: 120, color: hexToLinear(0xc084fc), intensity: 1.05, kind: 'point', soft: true },
      { name: 'centerAura', x: 240, y: 196, radius: 95, color: hexToLinear(0x67e8f9), intensity: 0.5, kind: 'point', soft: true },
    ],
    bloom: { enabled: true, threshold: 0.78, intensity: 1.45, radius: 10, halo: 0.06 },
  },
};

const cfg = CONFIGS[DOMAIN] || CONFIGS.chilly_champ;
const stack = layerStack({
  planes: [
    { name: 'bg1', z: 0.66, parallax: 0.75 },
    { name: 'bg2', z: 0.78, parallax: 0.5 },
    { name: 'bg3', z: 0.9, parallax: 0.25 },
  ],
  play: 'SURFACE',
  near: 0,
  sky: true,
  haze: { ...cfg.haze, daylight: false, limit: false },
  fog: { hue: 0.35, form: 0.45 },
  quiet: true,
});

if (!NO_PAL) {
  registerPalette('domain', paletteForDomain(DOMAIN));
}

let env = mergeEnv(
  stack.apply({
    palette: NO_PAL ? null : 'domain',
    ambient: cfg.ambient,
    litClamp: cfg.litClamp,
    emissiveGain: 0.55,
    lights: { dither: 0.02, wobble: 0.3 },
    bloom: cfg.bloom,
    grade: { dither: 0.02, shoulder: 0.72 },
  }),
  keyLight(cfg.key),
);
env = withUrlEnv(env);

const scene = (app) => ({
  camera: { x: 0, y: 0 },
  enter() {
    const baked = bakeScene({
      layers: stack.layers,
      stages: cfg.stages(),
      view: [W, H],
      size: [W, H],
      seed: cfg.seed,
    });
    app.renderer.setEnvironment(env);
    if (!NO_PAL) app.renderer.preloadPalette('domain');
    app.setLayers(baked);
  },
  render(r) {
    for (const l of cfg.lights) r.addLight(l);
  },
  inspect: () => ({ domain: DOMAIN, palette: !NO_PAL }),
});

await createApp({
  canvas: /** @type {HTMLCanvasElement} */ (document.getElementById('view')),
  width: W,
  height: H,
  seed: cfg.seed,
  rendererOptions: { depth: stack.depth },
  scenes: { main: scene },
  initial: 'main',
}).then((app) => app.start());
