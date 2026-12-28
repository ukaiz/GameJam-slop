/**
 * Dramatic Meme Template — Exact-Match Pixel Boss Intro Scene (14.35s)
 * Clean, zero-shake rebuild matching assets_raw/ref/video/Dramatic meme Template.mp4:
 *   0.00 -  5.23s : Shot 1 — Group lineup (fixed zoom, pure sub-pixel horizontal pan, dy=0)
 *   5.23          : Hard cut into Shot 2 (no flash, no punch zoom, no shake)
 *   5.23 -  6.93s : Shot 2 — Coal-Crusher Yeti (100% static still)
 *   6.93 -  7.60s : Linear crossfade Shot 2 -> Shot 3
 *   7.60 -  8.63s : Shot 3 — Jack-in-the-Gift (100% static still)
 *   8.63 -  9.10s : Linear crossfade Shot 3 -> Shot 4
 *   9.10 - 10.47s : Shot 4 — Baron Peppermint + right shadow (100% static still)
 *  10.47 - 10.93s : Linear crossfade Shot 4 -> Shot 5
 *  10.93 - 12.30s : Shot 5 — Chilly Champ (100% static still)
 *  12.30 - 12.77s : Linear crossfade Shot 5 -> Shot 6
 *  12.77 - 14.35s : Shot 6 — Empress Glacier (100% static still, no extra FX)
 */
import { Assets, Container, Graphics, Sprite, Texture, type Application } from 'pixi.js';
import { sfx } from './audio.ts';
import { setIntroElapsed } from '../data/storyLines.ts';
import { store } from '../state/store.ts';
import type { Stage } from './stage.ts';
import type { Scene } from './boxingScene.ts';

const TOTAL_DURATION = 14.35;
const SHOT1_END = 5.23;
const SHOT1_ZOOM = 1.14;
const BG_HEX = 0x050814;
const BG_CSS = '#050814';

interface ShotSpec {
    primary: string;
    fallback: string;
    tint: [number, number, number];
    start: number;
    end: number;
    rightShadow?: boolean;
}

const PORTRAIT_SHOTS: ShotSpec[] = [
    { primary: 'intro_coal_yeti', fallback: 'coal_yeti', tint: [226, 232, 240], start: 5.23, end: 6.93 },
    { primary: 'intro_jack_gift', fallback: 'jack_gift', tint: [241, 245, 249], start: 7.60, end: 8.63 },
    {
        primary: 'intro_baron_peppermint',
        fallback: 'baron_peppermint',
        tint: [226, 232, 240],
        start: 9.10,
        end: 10.47,
        rightShadow: true,
    },
    { primary: 'intro_chilly_champ', fallback: 'chilly_champ', tint: [219, 234, 254], start: 10.93, end: 12.30 },
    { primary: 'intro_empress_glacier', fallback: 'empress_glacier_p2', tint: [226, 232, 240], start: 12.77, end: TOTAL_DURATION },
];

const BASE_W = 1280;
const BASE_H = 720;

function getTex(primary: string, fallback: string): Texture {
    try {
        const t = Assets.get<Texture>(primary);
        if (t && t !== Texture.WHITE && t !== Texture.EMPTY) return t;
    } catch { /* fallback below */ }
    try {
        const f = Assets.get<Texture>(fallback);
        if (f && f !== Texture.WHITE && f !== Texture.EMPTY) return f;
    } catch { /* ignore */ }
    return Texture.EMPTY;
}

function getDrawable(tex: Texture): CanvasImageSource | null {
    const res = tex.source?.resource as unknown;
    if (!res) return null;
    if (
        (typeof HTMLImageElement !== 'undefined' && res instanceof HTMLImageElement) ||
        (typeof HTMLCanvasElement !== 'undefined' && res instanceof HTMLCanvasElement) ||
        (typeof ImageBitmap !== 'undefined' && res instanceof ImageBitmap) ||
        (typeof OffscreenCanvas !== 'undefined' && res instanceof OffscreenCanvas)
    ) {
        return res as CanvasImageSource;
    }
    return null;
}

/** Dedicated linear-filtered texture copy for Shot 1 smooth sub-pixel horizontal pan. */
function makeLinearGroupTexture(tex: Texture): { texture: Texture; owned: boolean } {
    const src = getDrawable(tex);
    if (!src || !tex.width || !tex.height) {
        return { texture: tex, owned: false };
    }
    const canvas = document.createElement('canvas');
    canvas.width = tex.width;
    canvas.height = tex.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return { texture: tex, owned: false };
    ctx.drawImage(src, 0, 0, canvas.width, canvas.height);
    const out = Texture.from(canvas);
    out.source.scaleMode = 'linear';
    return { texture: out, owned: true };
}

/** Bake a portrait shot once onto an opaque 1280x720 canvas (nearest scale, tint, optional Baron shadow). */
function bakePortraitTexture(spec: ShotSpec): { texture: Texture; owned: boolean } {
    const tex = getTex(spec.primary, spec.fallback);
    const src = getDrawable(tex);
    if (!src || !tex.width || !tex.height) {
        return { texture: tex, owned: false };
    }

    const tw = tex.width;
    const th = tex.height;
    const scale = Math.max(BASE_W / tw, BASE_H / th);
    const nw = Math.max(1, Math.round(tw * scale));
    const nh = Math.max(1, Math.round(th * scale));
    const ox = Math.floor((BASE_W - nw) / 2);
    const oy = Math.floor((BASE_H - nh) / 2);

    const canvas = document.createElement('canvas');
    canvas.width = BASE_W;
    canvas.height = BASE_H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return { texture: tex, owned: false };

    // Draw scaled portrait onto temp canvas first so RGB tint multiplies only the portrait pixels
    const tmp = document.createElement('canvas');
    tmp.width = nw;
    tmp.height = nh;
    const tctx = tmp.getContext('2d');
    if (!tctx) return { texture: tex, owned: false };
    tctx.imageSmoothingEnabled = false;
    tctx.drawImage(src, 0, 0, nw, nh);

    const [tr, tg, tb] = spec.tint;
    if (tr !== 255 || tg !== 255 || tb !== 255) {
        const img = tctx.getImageData(0, 0, nw, nh);
        const d = img.data;
        const rf = tr / 255;
        const gf = tg / 255;
        const bf = tb / 255;
        for (let i = 0; i < d.length; i += 4) {
            d[i] = Math.round(d[i] * rf);
            d[i + 1] = Math.round(d[i + 1] * gf);
            d[i + 2] = Math.round(d[i + 2] * bf);
        }
        tctx.putImageData(img, 0, 0);
    }

    // Opaque #050814 base so transparent portrait corners never bleed the previous frame during crossfade
    ctx.fillStyle = BG_CSS;
    ctx.fillRect(0, 0, BASE_W, BASE_H);
    ctx.drawImage(tmp, ox, oy);

    if (spec.rightShadow) {
        const steps = 16;
        const startX = BASE_W * 0.48;
        const bandW = (BASE_W - startX) / steps;
        for (let i = 0; i < steps; i++) {
            const t = (i + 1) / steps;
            const alpha = t * t * 0.78;
            ctx.fillStyle = `rgba(2, 6, 23, ${alpha.toFixed(4)})`;
            ctx.fillRect(Math.floor(startX + i * bandW), 0, Math.ceil(bandW) + 1, BASE_H);
        }
    }

    const out = Texture.from(canvas);
    out.source.scaleMode = 'nearest';
    return { texture: out, owned: true };
}

export function createIntroScene(
    app: Application,
    stage: Stage,
    onDone: () => void
): Scene {
    const root = new Container();
    stage.root.addChild(root);

    const bg = new Graphics();
    const groupSprite = new Sprite(Texture.EMPTY);
    groupSprite.anchor.set(0, 0.5);
    groupSprite.visible = false;

    const shotA = new Sprite(Texture.EMPTY);
    shotA.anchor.set(0.5);
    shotA.visible = false;

    const shotB = new Sprite(Texture.EMPTY);
    shotB.anchor.set(0.5);
    shotB.visible = false;

    root.addChild(bg, groupSprite, shotA, shotB);

    const rawGroup = getTex('intro_group_lineup', 'intro_chilly_champ');
    const groupAsset = makeLinearGroupTexture(rawGroup);
    groupSprite.texture = groupAsset.texture;
    groupSprite.roundPixels = false;

    const portraits = PORTRAIT_SHOTS.map((spec) => bakePortraitTexture(spec));
    const ownedTextures: Texture[] = [];
    if (groupAsset.owned) ownedTextures.push(groupAsset.texture);
    for (const p of portraits) {
        if (p.owned) ownedTextures.push(p.texture);
    }

    // Temporarily disable renderer-level roundPixels during Shot 1 pan so Pixi's
    // SpritePipe (renderer._roundPixels | sprite._roundPixels) does not snap X to integers.
    const rendererInternal = app.renderer as unknown as { _roundPixels?: 0 | 1 };
    const savedRoundPixels = rendererInternal._roundPixels ?? 1;
    const setRoundPixels = (val: 0 | 1) => {
        try {
            if (rendererInternal && rendererInternal._roundPixels !== undefined && rendererInternal._roundPixels !== val) {
                rendererInternal._roundPixels = val;
            }
        } catch { /* ignore if renderer internals differ */ }
    };
    setRoundPixels(0);

    let elapsed = 0;
    let lastStoryEmit = -1;
    let lastShot = 0;
    let finished = false;
    let destroyed = false;

    const introAudio = typeof Audio !== 'undefined' ? new Audio('audio/intro_theme.mp3') : null;
    if (introAudio) {
        introAudio.preload = 'auto';
        introAudio.loop = false;
        introAudio.volume = 0.85;
    }
    let audioFailed = false;
    let needsAudioUnlock = false;
    let audioStarted = false;

    const onAudioError = () => {
        audioFailed = true;
    };
    introAudio?.addEventListener('error', onAudioError);

    const stopAudio = () => {
        if (!introAudio) return;
        try {
            introAudio.pause();
            introAudio.currentTime = 0;
        } catch { /* ignore */ }
    };

    const syncAudioPlayback = (forceSeek = false) => {
        if (!introAudio || audioFailed || destroyed || finished) return;
        const { muted, paused } = store.get();
        introAudio.muted = muted;
        if (paused || muted) {
            if (!introAudio.paused) introAudio.pause();
            return;
        }
        if (
            (forceSeek || Math.abs(introAudio.currentTime - elapsed) > 0.2) &&
            introAudio.readyState >= 1
        ) {
            try {
                introAudio.currentTime = Math.max(0, Math.min(TOTAL_DURATION, elapsed));
            } catch { /* ignore seek race */ }
        }
        if (introAudio.paused) {
            const p = introAudio.play();
            if (p && typeof p.then === 'function') {
                p.then(() => {
                    audioStarted = true;
                    needsAudioUnlock = false;
                }).catch(() => {
                    needsAudioUnlock = true;
                });
            } else {
                audioStarted = true;
                needsAudioUnlock = false;
            }
        }
    };

    const onUserGesture = () => {
        if (destroyed || finished) return;
        if (needsAudioUnlock || !audioStarted) {
            syncAudioPlayback(true);
        }
    };

    const unsubStore = store.subscribe(() => {
        syncAudioPlayback(false);
    });

    setIntroElapsed(0);
    syncAudioPlayback(true);

    const finish = () => {
        if (finished || destroyed) return;
        finished = true;
        stopAudio();
        setRoundPixels(savedRoundPixels);
        onDone();
    };

    const onKeyDown = (e: KeyboardEvent) => {
        if (e.code === 'Space' || e.code === 'Enter' || e.code === 'Escape') {
            e.preventDefault();
            finish();
            return;
        }
        onUserGesture();
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('pointerdown', onUserGesture, { passive: true });

    const placeStatic = (sprite: Sprite, texture: Texture, w: number, h: number, alpha: number) => {
        sprite.visible = alpha > 0;
        sprite.texture = texture;
        const tw = texture.width || BASE_W;
        const th = texture.height || BASE_H;
        const cover = Math.max(w / tw, h / th);
        sprite.scale.set(cover);
        sprite.position.set(w * 0.5, h * 0.5);
        sprite.alpha = alpha;
        sprite.tint = 0xffffff;
    };

    const tick = () => {
        if (destroyed || finished) return;
        const dt = Math.min(0.05, app.ticker.deltaMS / 1000);
        elapsed += dt;

        if (elapsed >= TOTAL_DURATION) {
            finish();
            return;
        }

        if (elapsed - lastStoryEmit >= 0.04) {
            lastStoryEmit = elapsed;
            setIntroElapsed(elapsed);
        }

        if (
            introAudio &&
            !audioFailed &&
            !introAudio.paused &&
            !store.get().muted &&
            !store.get().paused &&
            introAudio.readyState >= 2 &&
            Math.abs(introAudio.currentTime - elapsed) > 0.25
        ) {
            try {
                introAudio.currentTime = Math.max(0, Math.min(TOTAL_DURATION, elapsed));
            } catch { /* ignore seek race */ }
        }

        const w = stage.designWidth();
        const h = stage.height;
        bg.clear().rect(0, 0, w, h).fill({ color: BG_HEX });

        if (elapsed < SHOT1_END) {
            if (lastShot !== 1) lastShot = 1;
            setRoundPixels(0);
            groupSprite.visible = true;
            shotA.visible = false;
            shotB.visible = false;
            const tw = groupSprite.texture.width || 1;
            const th = groupSprite.texture.height || 1;
            const scale = Math.max(w / tw, h / th) * SHOT1_ZOOM;
            const overflow = Math.max(0, tw * scale - w);
            const p = Math.max(0, Math.min(1, elapsed / SHOT1_END));
            groupSprite.scale.set(scale);
            groupSprite.position.set(-overflow * p, h * 0.5);
            return;
        }

        setRoundPixels(savedRoundPixels);
        groupSprite.visible = false;

        for (let i = 0; i < PORTRAIT_SHOTS.length; i++) {
            const spec = PORTRAIT_SHOTS[i];
            if (elapsed < spec.end) {
                if (lastShot !== i + 2) {
                    lastShot = i + 2;
                    if (audioFailed || !introAudio) sfx.introCut();
                }
                placeStatic(shotA, portraits[i].texture, w, h, 1);
                shotB.visible = false;
                return;
            }
            if (i + 1 < PORTRAIT_SHOTS.length) {
                const nextSpec = PORTRAIT_SHOTS[i + 1];
                if (elapsed < nextSpec.start) {
                    if (lastShot !== i + 3) {
                        lastShot = i + 3;
                        if (audioFailed || !introAudio) sfx.introCut();
                    }
                    const t = Math.max(0, Math.min(1, (elapsed - spec.end) / Math.max(1e-6, nextSpec.start - spec.end)));
                    placeStatic(shotA, portraits[i].texture, w, h, 1);
                    placeStatic(shotB, portraits[i + 1].texture, w, h, t);
                    return;
                }
            }
        }

        const lastIdx = PORTRAIT_SHOTS.length - 1;
        placeStatic(shotA, portraits[lastIdx].texture, w, h, 1);
        shotB.visible = false;
    };

    app.ticker.add(tick);

    return {
        destroy() {
            if (destroyed) return;
            destroyed = true;
            unsubStore();
            stopAudio();
            if (introAudio) {
                introAudio.removeEventListener('error', onAudioError);
                introAudio.src = '';
                introAudio.load();
            }
            setRoundPixels(savedRoundPixels);
            window.removeEventListener('keydown', onKeyDown);
            window.removeEventListener('pointerdown', onUserGesture);
            app.ticker.remove(tick);
            root.destroy({ children: true });
            for (const tex of ownedTextures) {
                tex.destroy(true);
            }
        },
    };
}
