/**
 * PixelFX overlay layer for PixiJS v8.
 * - Back layer (480x270): per-domain atmospheric animation behind fighters
 *   (drifting snow/embers, flowing waterfalls, steam, lantern flicker, aurora shimmer).
 * - Front layer (320x180): crisp combat bursts from `patch-gg/pixelfx`.
 */
import { Container, Sprite, Texture } from 'pixi.js';
import {
    createFrame,
    clearFrame,
    createFx,
    composite,
    type FxInstance,
    type FxModule,
    type FxOptions,
} from 'pixelfx';
import type { Stage } from './stage.ts';

export type DomainFxId =
    | 'chilly_champ'
    | 'jack_gift'
    | 'coal_yeti'
    | 'baron_peppermint'
    | 'empress_glacier'
    | 'empress_glacier_p2';

const BACK_W = 480;
const BACK_H = 270;
const FX_W = 320;
const FX_H = 180;
const MAX_ACTIVE_FX = 18;

interface ActiveFx {
    fx: FxInstance;
    ttl: number;
    age: number;
    stopping: boolean;
    stopAge: number;
    layer: 'back' | 'front';
}

interface SnowFlake {
    x: number;
    y: number;
    vy: number;
    vx: number;
    swayAmp: number;
    swayFreq: number;
    phase: number;
    size: 1 | 2;
    alpha: number;
    colorIdx: 0 | 1 | 2;
}

interface BlowingLeaf {
    x: number;
    y: number;
    vx: number;
    vy: number;
    swayAmp: number;
    swayFreq: number;
    phase: number;
    flipFreq: number;
    kind: 'pine' | 'amber' | 'frost';
}

interface SkyBird {
    x: number;
    y: number;
    vx: number;
    flapFreq: number;
    phase: number;
}

interface GlintSpot {
    x: number;
    y: number;
    freq: number;
    phase: number;
}

interface WaterfallSpec {
    x: number; // center x
    y0: number;
    y1: number;
    w: number;
    speed: number;
    color: string;
    foamColor: string;
    mistColor: string;
    mist: boolean;
}

const DOMAIN_FALLS: Record<DomainFxId, WaterfallSpec[]> = {
    chilly_champ: [
        { x: 86, y0: 135, y1: 171, w: 10, speed: 24, color: 'rgba(222,238,251,0.55)', foamColor: 'rgba(252,243,225,0.65)', mistColor: 'rgba(232,244,255,0.38)', mist: true },
    ],
    jack_gift: [],
    coal_yeti: [
        { x: 108, y0: 106, y1: 171, w: 16, speed: 34, color: 'rgba(186,214,222,0.42)', foamColor: 'rgba(241,245,249,0.5)', mistColor: 'rgba(203,213,225,0.28)', mist: true },
    ],
    baron_peppermint: [
        { x: 106, y0: 86, y1: 171, w: 24, speed: 44, color: 'rgba(153,246,228,0.4)', foamColor: 'rgba(204,251,241,0.55)', mistColor: 'rgba(153,246,228,0.26)', mist: true },
        { x: 366, y0: 104, y1: 171, w: 16, speed: 40, color: 'rgba(94,234,212,0.36)', foamColor: 'rgba(204,251,241,0.48)', mistColor: 'rgba(153,246,228,0.22)', mist: true },
    ],
    empress_glacier: [
        { x: 112, y0: 102, y1: 171, w: 17, speed: 30, color: 'rgba(125,211,252,0.35)', foamColor: 'rgba(224,242,254,0.48)', mistColor: 'rgba(186,230,253,0.24)', mist: true },
        { x: 368, y0: 98, y1: 171, w: 17, speed: 32, color: 'rgba(125,211,252,0.35)', foamColor: 'rgba(224,242,254,0.48)', mistColor: 'rgba(186,230,253,0.24)', mist: true },
    ],
    empress_glacier_p2: [
        { x: 112, y0: 102, y1: 171, w: 17, speed: 50, color: 'rgba(103,232,249,0.5)', foamColor: 'rgba(240,253,255,0.65)', mistColor: 'rgba(103,232,249,0.32)', mist: true },
        { x: 368, y0: 98, y1: 171, w: 17, speed: 52, color: 'rgba(192,132,252,0.42)', foamColor: 'rgba(240,253,255,0.65)', mistColor: 'rgba(192,132,252,0.28)', mist: true },
    ],
};

export class PixelFxLayer {
    public readonly backSprite: Sprite;
    public readonly frontSprite: Sprite;

    private readonly backCanvas: HTMLCanvasElement;
    private readonly backCtx: CanvasRenderingContext2D;
    private readonly backTexture: Texture;
    private readonly flakes: SnowFlake[] = [];
    private readonly leaves: BlowingLeaf[] = [];
    private readonly birds: SkyBird[] = [];
    private readonly glints: GlintSpot[] = [];

    private readonly fxBackFrame = createFrame(FX_W, FX_H);
    private readonly fxFrontFrame = createFrame(FX_W, FX_H);
    private readonly fxBackCanvas: HTMLCanvasElement;
    private readonly fxBackCtx: CanvasRenderingContext2D;
    private readonly fxBackImgData: ImageData;
    private readonly fxBackTexture: Texture;
    public readonly fxBackSprite: Sprite;

    private readonly frontCanvas: HTMLCanvasElement;
    private readonly frontCtx: CanvasRenderingContext2D;
    private readonly frontImgData: ImageData;
    private readonly frontTexture: Texture;

    private active: ActiveFx[] = [];
    private fxBackDirty = false;
    private fxFrontDirty = false;
    private elapsed = 0;
    private domain: DomainFxId = 'chilly_champ';
    private offResize: () => void;

    constructor(stage: Stage, backParent: Container, frontParent: Container) {
        // Back layer: fine 1-2px drifting snow at 480x270
        this.backCanvas = document.createElement('canvas');
        this.backCanvas.width = BACK_W;
        this.backCanvas.height = BACK_H;
        const bCtx = this.backCanvas.getContext('2d');
        if (!bCtx) throw new Error('Could not create 2D context for PixelFxLayer back');
        this.backCtx = bCtx;
        this.backTexture = Texture.from(this.backCanvas);
        this.backTexture.source.scaleMode = 'nearest';
        this.backSprite = new Sprite(this.backTexture);
        this.backSprite.eventMode = 'none';
        backParent.addChild(this.backSprite);

        // Optional back pixelfx layer (320x180) behind fighters
        this.fxBackCanvas = document.createElement('canvas');
        this.fxBackCanvas.width = FX_W;
        this.fxBackCanvas.height = FX_H;
        const fbCtx = this.fxBackCanvas.getContext('2d');
        if (!fbCtx) throw new Error('Could not create 2D context for PixelFxLayer fxBack');
        this.fxBackCtx = fbCtx;
        this.fxBackImgData = this.fxBackCtx.createImageData(FX_W, FX_H);
        this.fxBackTexture = Texture.from(this.fxBackCanvas);
        this.fxBackTexture.source.scaleMode = 'nearest';
        this.fxBackSprite = new Sprite(this.fxBackTexture);
        this.fxBackSprite.eventMode = 'none';
        backParent.addChild(this.fxBackSprite);

        for (let i = 0; i < 85; i++) {
            const big = i % 5 === 0;
            this.flakes.push({
                x: Math.random() * BACK_W,
                y: Math.random() * BACK_H,
                vy: big ? 24 + Math.random() * 14 : 14 + Math.random() * 12,
                vx: 4 + Math.random() * 6,
                swayAmp: big ? 8 : 4,
                swayFreq: 0.7 + Math.random() * 0.8,
                phase: Math.random() * Math.PI * 2,
                size: big ? 2 : 1,
                alpha: big ? 0.75 : 0.45 + Math.random() * 0.25,
                colorIdx: (i % 3) as 0 | 1 | 2,
            });
        }

        // Blowing pine needles, winter frost leaves & occasional crisp amber leaves
        for (let i = 0; i < 20; i++) {
            const r = i % 5;
            const kind: 'pine' | 'amber' | 'frost' = r === 0 ? 'amber' : r % 2 === 0 ? 'pine' : 'frost';
            this.leaves.push({
                x: Math.random() * BACK_W,
                y: 80 + Math.random() * 175,
                vx: 16 + Math.random() * 18,
                vy: 4 + Math.random() * 8,
                swayAmp: 5 + Math.random() * 6,
                swayFreq: 1.4 + Math.random() * 1.4,
                phase: Math.random() * Math.PI * 2,
                flipFreq: 3.0 + Math.random() * 3.0,
                kind,
            });
        }

        // Distant gliding alpine birds
        const birdSeeds: Array<[number, number, number, number, number]> = [
            [72, 62, 9.5, 4.6, 0.2],
            [208, 49, 7.8, 3.9, 1.9],
            [355, 66, 11.2, 5.2, 3.7],
        ];
        for (const [x, y, vx, flapFreq, phase] of birdSeeds) {
            this.birds.push({ x, y, vx, flapFreq, phase });
        }

        // Twinkling ice/snow sparkles on the frozen ring & banks
        const glintSeeds: Array<[number, number]> = [
            [142, 206], [176, 224], [218, 198], [262, 232], [308, 212],
            [338, 226], [194, 240], [284, 202], [116, 188], [362, 190],
            [62, 218], [414, 214], [156, 192], [322, 194],
        ];
        for (let i = 0; i < glintSeeds.length; i++) {
            this.glints.push({
                x: glintSeeds[i][0],
                y: glintSeeds[i][1],
                freq: 1.8 + (i % 4) * 0.65,
                phase: i * 1.37,
            });
        }

        // Front layer: pixelfx combat bursts
        this.frontCanvas = document.createElement('canvas');
        this.frontCanvas.width = FX_W;
        this.frontCanvas.height = FX_H;
        const fCtx = this.frontCanvas.getContext('2d');
        if (!fCtx) throw new Error('Could not create 2D context for PixelFxLayer front');
        this.frontCtx = fCtx;
        this.frontImgData = this.frontCtx.createImageData(FX_W, FX_H);
        this.frontTexture = Texture.from(this.frontCanvas);
        this.frontTexture.source.scaleMode = 'nearest';
        this.frontSprite = new Sprite(this.frontTexture);
        this.frontSprite.eventMode = 'none';
        frontParent.addChild(this.frontSprite);

        const syncSize = () => {
            const w = stage.designWidth();
            const h = stage.height;
            this.backSprite.width = w;
            this.backSprite.height = h;
            this.fxBackSprite.width = w;
            this.fxBackSprite.height = h;
            this.frontSprite.width = w;
            this.frontSprite.height = h;
        };
        syncSize();
        this.offResize = stage.onResize(syncSize);
    }

    /** Switch atmospheric overlay to match the active boss domain. */
    setDomain(id: DomainFxId): void {
        this.domain = id;
    }

    /** Spawn a one-shot pixel effect at normalized screen coords (0..1). */
    spawn(
        mod: FxModule,
        normX: number,
        normY: number,
        ttl = 1.0,
        opts: FxOptions = {},
        layer: 'back' | 'front' = 'front'
    ): void {
        if (this.active.length >= MAX_ACTIVE_FX) {
            this.active.shift();
        }
        const fx = createFx(mod, {
            x: Math.round(normX * FX_W),
            y: Math.round(normY * FX_H),
            seed: Math.floor(Math.random() * 99999),
            ...opts,
        });
        this.active.push({ fx, ttl, age: 0, stopping: false, stopAge: 0, layer });
    }

    /** Immediately clear all active pixelfx bursts and flush both canvases. */
    clearFx(): void {
        this.active.length = 0;
        if (this.fxBackDirty) {
            clearFrame(this.fxBackFrame);
            this.fxBackCtx.clearRect(0, 0, FX_W, FX_H);
            this.fxBackTexture.source.update();
            this.fxBackDirty = false;
        }
        if (this.fxFrontDirty) {
            clearFrame(this.fxFrontFrame);
            this.frontCtx.clearRect(0, 0, FX_W, FX_H);
            this.frontTexture.source.update();
            this.fxFrontDirty = false;
        }
    }

    update(dt: number): void {
        this.elapsed += dt;

        // Draw subtle per-domain atmospheric animation behind fighters
        const ctx = this.backCtx;
        const t = this.elapsed;
        const d = this.domain;
        ctx.clearRect(0, 0, BACK_W, BACK_H);

        // 0. Boss 1 (chilly_champ) living alpine world: birds, sun glints, bunting flutter
        if (d === 'chilly_champ') {
            // 0a. Soft sunlit halo pulse & rays around top-left sun (~96, 42)
            const sunPulse = 0.06 + 0.05 * Math.sin(t * 1.4);
            ctx.fillStyle = `rgba(255, 248, 220, ${sunPulse.toFixed(2)})`;
            ctx.fillRect(78, 24, 36, 36);
            ctx.fillRect(84, 18, 24, 48);
            ctx.fillRect(72, 30, 48, 24);

            // 0c. Distant gliding alpine birds (2-wing pixel silhouette)
            ctx.fillStyle = 'rgba(42, 78, 122, 0.58)';
            for (const b of this.birds) {
                b.x += b.vx * dt;
                if (b.x > BACK_W + 10) b.x = -10;
                const bx = Math.round(b.x);
                const by = Math.round(b.y + Math.sin(t * 0.9 + b.phase) * 2.5);
                const flapUp = Math.sin(t * b.flapFreq + b.phase) > 0;
                ctx.fillRect(bx, by, 1, 1);
                if (flapUp) {
                    ctx.fillRect(bx - 1, by - 1, 1, 1);
                    ctx.fillRect(bx + 1, by - 1, 1, 1);
                } else {
                    ctx.fillRect(bx - 1, by + 1, 1, 1);
                    ctx.fillRect(bx + 1, by + 1, 1, 1);
                }
            }

            // 0d. Subtle wind-flutter shimmer on left & right wooden fence pennants
            for (const xStart of [26, 384]) {
                for (let k = 0; k < 5; k++) {
                    const fx = xStart + k * 14;
                    const wave = Math.sin(t * 5.2 + k * 1.15);
                    if (wave > 0.35) {
                        ctx.fillStyle = 'rgba(255, 250, 224, 0.42)';
                        ctx.fillRect(fx, 165 + (wave > 0.72 ? 1 : 0), 2, 1);
                    }
                }
            }

            // 0e. Twinkling ice/snow crystal glints on the ring floor & snowbanks
            for (const g of this.glints) {
                const s = Math.sin(t * g.freq + g.phase);
                if (s > 0.84) {
                    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
                    ctx.fillRect(g.x, g.y, 1, 1);
                    if (s > 0.93) {
                        ctx.fillStyle = 'rgba(210, 240, 255, 0.55)';
                        ctx.fillRect(g.x - 1, g.y, 1, 1);
                        ctx.fillRect(g.x + 1, g.y, 1, 1);
                        ctx.fillRect(g.x, g.y - 1, 1, 1);
                        ctx.fillRect(g.x, g.y + 1, 1, 1);
                    }
                }
            }

            // 0f. Blowing pine needles, frost leaves & occasional crisp amber leaves
            for (const lf of this.leaves) {
                lf.x += lf.vx * dt;
                lf.y += lf.vy * dt;
                if (lf.x > BACK_W + 4) {
                    lf.x = -4;
                    lf.y = 78 + Math.random() * 170;
                }
                if (lf.y > BACK_H + 4) {
                    lf.y = 76;
                    lf.x = Math.random() * BACK_W;
                }
                const lx = Math.round(lf.x);
                const ly = Math.round(lf.y + Math.sin(t * lf.swayFreq + lf.phase) * lf.swayAmp);
                const flipped = Math.sin(t * lf.flipFreq + lf.phase) > 0;
                if (lf.kind === 'pine') {
                    ctx.fillStyle = 'rgba(42, 108, 88, 0.85)';
                    ctx.fillRect(lx, ly, flipped ? 3 : 2, flipped ? 1 : 2);
                    ctx.fillStyle = 'rgba(130, 198, 168, 0.65)';
                    ctx.fillRect(lx, ly, 1, 1);
                } else if (lf.kind === 'amber') {
                    ctx.fillStyle = 'rgba(232, 148, 62, 0.9)';
                    ctx.fillRect(lx, ly, 2, 2);
                    ctx.fillStyle = 'rgba(255, 214, 130, 0.75)';
                    ctx.fillRect(lx + (flipped ? 1 : 0), ly, 1, 1);
                } else {
                    ctx.fillStyle = 'rgba(196, 232, 250, 0.78)';
                    ctx.fillRect(lx, ly, flipped ? 2 : 1, 1);
                }
            }
        }

        // 1. Aurora shimmer ribbons (Empress Glacier P1 & P2)
        if (d === 'empress_glacier' || d === 'empress_glacier_p2') {
            const p2 = d === 'empress_glacier_p2';
            const bands = p2 ? 24 : 16;
            for (let i = 0; i < bands; i++) {
                const bx = Math.round(18 + (i / bands) * (BACK_W - 36));
                const wave = Math.sin(t * (p2 ? 2.4 : 1.1) + i * 0.65);
                const by = Math.round((p2 ? 54 : 60) + wave * (p2 ? 12 : 7));
                const bh = Math.round((p2 ? 18 : 10) + Math.abs(Math.cos(t * 1.4 + i)) * (p2 ? 14 : 7));
                const a = (p2 ? 0.14 : 0.06) + Math.max(0, Math.sin(t * (p2 ? 3.2 : 1.5) + i * 0.9)) * (p2 ? 0.14 : 0.06);
                ctx.fillStyle = i % 2 === 0
                    ? `rgba(103, 232, 249, ${a.toFixed(2)})`
                    : `rgba(192, 132, 252, ${a.toFixed(2)})`;
                ctx.fillRect(bx, by, 4, bh);
            }
            if (p2) {
                const pulse = 0.5 + 0.5 * Math.sin(t * 5.2);
                ctx.fillStyle = `rgba(103, 232, 249, ${(0.18 + pulse * 0.24).toFixed(2)})`;
                ctx.fillRect(70, 140, 4, 12);
                ctx.fillStyle = `rgba(192, 132, 252, ${(0.18 + (1 - pulse) * 0.24).toFixed(2)})`;
                ctx.fillRect(406, 140, 4, 12);
            }
        }

        // 2. Animated waterfall cascade streaks & splash mist
        for (const wf of DOMAIN_FALLS[d]) {
            const x0 = Math.round(wf.x - wf.w / 2);
            const h = wf.y1 - wf.y0;
            const cols = Math.max(2, Math.floor(wf.w / 4));
            for (let c = 0; c < cols; c++) {
                const sx = x0 + 1 + c * 4;
                const phase = (c * 17.3) % h;
                for (let k = 0; k < 2; k++) {
                    const sy = wf.y0 + Math.floor((t * wf.speed + phase + k * (h / 2)) % h);
                    const len = Math.min(7, wf.y1 - sy);
                    ctx.fillStyle = k === 0 ? wf.color : wf.foamColor;
                    ctx.fillRect(sx, sy, 1, len);
                }
            }
            if (wf.mist) {
                for (let m = 0; m < 4; m++) {
                    const drift = (t * 8 + m * 5) % 10;
                    const mx = Math.round(x0 - 2 + ((m + 0.5) / 4) * (wf.w + 4) + Math.sin(t * 1.8 + m) * 2);
                    const my = Math.round(wf.y1 - 2 - drift * (d === 'coal_yeti' ? 2.2 : 0.9));
                    ctx.fillStyle = wf.mistColor;
                    ctx.fillRect(mx, my, 3, 2);
                }
            }
        }

        // 3. Domain-specific lanterns / festive eaves / ember vents
        if (d === 'jack_gift') {
            const fL = 0.2 + 0.1 * Math.sin(t * 6.2);
            const fR = 0.2 + 0.1 * Math.sin(t * 5.7 + 1.4);
            ctx.fillStyle = `rgba(251, 191, 36, ${fL.toFixed(2)})`;
            ctx.fillRect(142, 148, 12, 12);
            ctx.fillStyle = `rgba(251, 191, 36, ${fR.toFixed(2)})`;
            ctx.fillRect(326, 148, 12, 12);
            // Warm glow reflection pulse on courtyard snow
            ctx.fillStyle = `rgba(245, 158, 11, ${(fL * 0.45).toFixed(2)})`;
            ctx.fillRect(136, 194, 24, 3);
            ctx.fillStyle = `rgba(245, 158, 11, ${(fR * 0.45).toFixed(2)})`;
            ctx.fillRect(320, 194, 24, 3);
            // Twinkling festive cottage eaves bulbs
            const bulbs = ['#fde047', '#f43f5e', '#4ade80', '#38bdf8'];
            for (let x = 10; x < 118; x += 11) {
                if (Math.sin(t * 3.1 + x * 0.4) > 0.2) {
                    ctx.fillStyle = bulbs[((x / 11) | 0) % 4];
                    ctx.fillRect(x, 127, 2, 2);
                }
            }
            for (let x = 362; x < 470; x += 11) {
                if (Math.sin(t * 3.1 + x * 0.4 + 2.0) > 0.2) {
                    ctx.fillStyle = bulbs[((x / 11) | 0) % 4];
                    ctx.fillRect(x, 127, 2, 2);
                }
            }
        } else if (d === 'coal_yeti') {
            const seamA = 0.2 + 0.22 * (0.5 + 0.5 * Math.sin(t * 3.8));
            ctx.fillStyle = `rgba(251, 146, 60, ${seamA.toFixed(2)})`;
            ctx.fillRect(402, 152, 3, 6);
            ctx.fillRect(408, 124, 2, 5);
            for (const vx of [118, 362]) {
                const p = 0.5 + 0.5 * Math.sin(t * 4.5 + vx);
                ctx.fillStyle = `rgba(249, 115, 22, ${(0.22 + p * 0.25).toFixed(2)})`;
                ctx.fillRect(vx - 8, 188, 16, 4);
                for (let e = 0; e < 5; e++) {
                    const life = (t * 0.65 + e * 0.2 + (vx === 362 ? 0.35 : 0)) % 1;
                    const ex = Math.round(vx + Math.sin(t * 3 + e * 1.9 + vx) * 14);
                    const ey = Math.round(186 - life * 58);
                    ctx.fillStyle = e % 2 === 0
                        ? `rgba(251, 191, 36, ${((1 - life) * 0.85).toFixed(2)})`
                        : `rgba(249, 115, 22, ${((1 - life) * 0.8).toFixed(2)})`;
                    ctx.fillRect(ex, ey, 1, 1);
                }
            }
        } else if (d === 'baron_peppermint') {
            const glow = 0.16 + 0.14 * Math.sin(t * 2.8);
            ctx.fillStyle = `rgba(94, 234, 212, ${glow.toFixed(2)})`;
            ctx.fillRect(38, 160, 8, 14);
            ctx.fillRect(434, 160, 8, 14);
        }

        // 4. Drifting weather particles (snow, ash/embers, mint motes, glacial blizzard)
        const isCoal = d === 'coal_yeti';
        const isP2 = d === 'empress_glacier_p2';
        const spdMult = isP2 ? 1.85 : d === 'jack_gift' ? 0.72 : d === 'baron_peppermint' ? 0.65 : 1.0;
        const windBoost = isP2 ? 24 : 0;

        for (const f of this.flakes) {
            if (isCoal) {
                f.y -= f.vy * 0.65 * dt;
                f.x += f.vx * 0.55 * dt;
                if (f.y < 0) {
                    f.y = BACK_H;
                    f.x = Math.random() * BACK_W;
                }
            } else {
                f.y += f.vy * spdMult * dt;
                f.x += (f.vx + windBoost) * dt;
                if (f.y >= BACK_H) {
                    f.y = -2;
                    f.x = Math.random() * BACK_W;
                }
            }
            if (f.x >= BACK_W) f.x -= BACK_W;

            const px = Math.round(f.x + Math.sin(t * f.swayFreq + f.phase) * f.swayAmp);
            const py = Math.round(f.y);
            const a = f.alpha.toFixed(2);
            if (isCoal) {
                ctx.fillStyle = f.colorIdx === 0
                    ? `rgba(251, 146, 60, ${a})`
                    : f.colorIdx === 1
                      ? `rgba(253, 224, 71, ${a})`
                      : `rgba(203, 213, 225, ${(f.alpha * 0.45).toFixed(2)})`;
            } else if (d === 'baron_peppermint') {
                ctx.fillStyle = f.colorIdx === 0
                    ? `rgba(153, 246, 228, ${a})`
                    : `rgba(204, 251, 241, ${(f.alpha * 0.7).toFixed(2)})`;
            } else if (isP2) {
                ctx.fillStyle = f.colorIdx === 0
                    ? `rgba(103, 232, 249, ${a})`
                    : f.colorIdx === 1
                      ? `rgba(224, 242, 254, ${a})`
                      : `rgba(216, 180, 254, ${a})`;
            } else {
                ctx.fillStyle = `rgba(226, 240, 255, ${a})`;
            }
            ctx.fillRect((px + BACK_W) % BACK_W, py, f.size, f.size);
        }
        this.backTexture.source.update();

        // Update & draw pixelfx combat bursts (back + front 320x180 frames)
        let hasBack = false;
        let hasFront = false;
        for (let i = this.active.length - 1; i >= 0; i--) {
            const item = this.active[i];
            item.age += dt;
            if (!item.stopping && item.age >= item.ttl) {
                item.stopping = true;
                item.stopAge = 0;
                const stopFn = (item.fx as unknown as { stop?: () => void }).stop;
                if (typeof stopFn === 'function') stopFn.call(item.fx);
            }
            if (item.stopping) {
                item.stopAge += dt;
            }
            item.fx.update(dt);
            const isDone = typeof item.fx.done === 'function' ? item.fx.done() : Boolean(item.fx.done);
            if (isDone || (item.stopping && item.stopAge >= 0.3)) {
                this.active.splice(i, 1);
            } else if (item.layer === 'back') {
                hasBack = true;
            } else {
                hasFront = true;
            }
        }

        if (hasBack) {
            clearFrame(this.fxBackFrame);
            for (const item of this.active) {
                if (item.layer === 'back') item.fx.draw(this.fxBackFrame);
            }
            composite(this.fxBackFrame, this.fxBackImgData.data, null);
            this.fxBackCtx.putImageData(this.fxBackImgData, 0, 0);
            this.fxBackTexture.source.update();
            this.fxBackDirty = true;
        } else if (this.fxBackDirty) {
            clearFrame(this.fxBackFrame);
            this.fxBackCtx.clearRect(0, 0, FX_W, FX_H);
            this.fxBackTexture.source.update();
            this.fxBackDirty = false;
        }

        if (hasFront) {
            clearFrame(this.fxFrontFrame);
            for (const item of this.active) {
                if (item.layer === 'front') item.fx.draw(this.fxFrontFrame);
            }
            composite(this.fxFrontFrame, this.frontImgData.data, null);
            this.frontCtx.putImageData(this.frontImgData, 0, 0);
            this.frontTexture.source.update();
            this.fxFrontDirty = true;
        } else if (this.fxFrontDirty) {
            clearFrame(this.fxFrontFrame);
            this.frontCtx.clearRect(0, 0, FX_W, FX_H);
            this.frontTexture.source.update();
            this.fxFrontDirty = false;
        }
    }

    destroy(): void {
        this.offResize();
        this.backSprite.destroy();
        this.fxBackSprite.destroy();
        this.frontSprite.destroy();
        this.backTexture.destroy(true);
        this.fxBackTexture.destroy(true);
        this.frontTexture.destroy(true);
    }
}
