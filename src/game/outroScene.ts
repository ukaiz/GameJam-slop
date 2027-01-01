/**
 * Static-panel Outro Cutscene (10.5s) supporting both Snow Surprise endings:
 *   - 'finish_empress': Still impact panel -> Still KO/star-glint panel -> Still dawn champion panel
 *   - 'spare_empress' : Still mercy panel -> Still winter wedding panel -> Still happily ever after panel
 *
 * Design decisions guided by awesome-gamedev-agent-skills:
 *   - No sprite bounce/spin/zoom animations (crisp static comic/VN framing).
 *   - game-feel: decaying trauma shake via summed sines + capped flash (< 3/sec).
 *   - audio-design: distinct beat SFX cues layered with typewriter ticks in OutroOverlay.
 *   - visual-novel: clean static panels that hold comfortably for reading.
 */
import { Assets, Container, Graphics, Sprite, Text, Texture, type Application, type Ticker } from 'pixi.js';
import { OUTRO_DURATION, setOutroElapsed } from '../data/outroLines.ts';
import type { OutroBranch } from '../state/store.ts';
import { sfx } from './audio.ts';
import type { Stage } from './stage.ts';
import type { Scene } from './boxingScene.ts';

interface Particle {
    x: number;
    y: number;
    vx: number;
    vy: number;
    size: number;
    color: number;
    alpha: number;
    life: number;
    maxLife: number;
    kind: 'snow' | 'confetti' | 'heart' | 'spark';
    phase: number;
}

function getTex(alias: string, fallback?: string): Texture {
    try {
        const t = Assets.get<Texture>(alias);
        if (t && t !== Texture.WHITE && t !== Texture.EMPTY) return t;
    } catch { /* fallback below */ }
    if (fallback) {
        try {
            const f = Assets.get<Texture>(fallback);
            if (f && f !== Texture.WHITE && f !== Texture.EMPTY) return f;
        } catch { /* ignore */ }
    }
    return Texture.EMPTY;
}

function coverStatic(sprite: Sprite, tex: Texture, w: number, h: number): void {
    const tw = tex.width || 1280;
    const th = tex.height || 720;
    const scale = Math.max(w / tw, h / th);
    sprite.scale.set(scale);
    sprite.position.set(w * 0.5, h * 0.5);
}

export function createOutroScene(
    app: Application,
    stage: Stage,
    branch: OutroBranch,
    onDone: () => void,
): Scene {
    const root = new Container();
    stage.root.addChild(root);

    const w = stage.designWidth();
    const h = stage.height;

    const bg = new Graphics();
    const sceneLayer = new Container();
    const fxLayer = new Graphics();
    const overlayGfx = new Graphics();

    const titleText = new Text({
        text: '',
        style: {
            fontFamily: 'monospace',
            fontSize: 40,
            fontWeight: '900',
            fill: 0xfef08a,
            stroke: { color: 0x050814, width: 8 },
            align: 'center',
            letterSpacing: 3,
        },
    });
    titleText.anchor.set(0.5);
    titleText.position.set(w * 0.5, h * 0.14);

    const subtitleText = new Text({
        text: '',
        style: {
            fontFamily: 'monospace',
            fontSize: 19,
            fontWeight: '700',
            fill: 0xe0f2fe,
            stroke: { color: 0x050814, width: 5 },
            align: 'center',
            letterSpacing: 2,
        },
    });
    subtitleText.anchor.set(0.5);
    subtitleText.position.set(w * 0.5, h * 0.21);

    const bgPrevSprite = new Sprite(Texture.EMPTY);
    bgPrevSprite.anchor.set(0.5);

    const bgSprite = new Sprite(Texture.EMPTY);
    bgSprite.anchor.set(0.5);

    const heroSprite = new Sprite(Texture.EMPTY);
    heroSprite.anchor.set(0.5, 1.0);

    const empressSprite = new Sprite(Texture.EMPTY);
    empressSprite.anchor.set(0.5, 1.0);

    const gloveSprite = new Sprite(Texture.EMPTY);
    gloveSprite.anchor.set(0.5, 0.5);

    const defeat1Tex = getTex('ending_defeat_1', 'domain_empress_glacier_p2');
    const defeat2Tex = getTex('ending_defeat_2', 'domain_empress_glacier_p2');
    const defeat3Tex = getTex('ending_defeat_3', 'domain_chilly_champ');
    const spare1Tex = getTex('ending_all_spare_1', 'ending_spare_1');
    const spare2Tex = getTex('ending_all_spare_2', 'ending_spare_2');
    const spare3Tex = getTex('ending_all_spare_3', 'ending_spare_3');
    const finishAll1Tex = getTex('ending_finish_all_1', 'ending_defeat_1');
    const finishAll2Tex = getTex('ending_finish_all_2', 'domain_chilly_champ');
    const finishAll3Tex = getTex('ending_finish_all_3', 'ending_defeat_3');

    sceneLayer.addChild(bgPrevSprite, bgSprite, empressSprite, heroSprite, gloveSprite);
    root.addChild(bg, sceneLayer, fxLayer, titleText, subtitleText, overlayGfx);

    const particles: Particle[] = [];
    const spawnBurst = (
        cx: number,
        cy: number,
        count: number,
        kind: Particle['kind'],
        palette: number[],
        speed = 220,
    ) => {
        for (let i = 0; i < count; i++) {
            const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
            const spd = speed * (0.45 + Math.random() * 0.8);
            particles.push({
                x: cx,
                y: cy,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd - (kind === 'confetti' || kind === 'heart' ? 110 : 30),
                size: kind === 'heart' ? 7 + Math.random() * 5 : 3 + Math.random() * 4,
                color: palette[Math.floor(Math.random() * palette.length)],
                alpha: 1,
                life: 0,
                maxLife: 1.0 + Math.random() * 1.1,
                kind,
                phase: Math.random() * Math.PI * 2,
            });
        }
    };

    // Subtle drifting ambient snow (background effect only, characters stay still)
    for (let i = 0; i < 36; i++) {
        particles.push({
            x: Math.random() * w,
            y: Math.random() * h,
            vx: -14 - Math.random() * 18,
            vy: 28 + Math.random() * 42,
            size: 2 + Math.random() * 2.5,
            color: branch === 'spare_empress' ? 0xfce7f3 : 0xe0f2fe,
            alpha: 0.32 + Math.random() * 0.42,
            life: 0,
            maxLife: 999,
            kind: 'snow',
            phase: Math.random() * Math.PI * 2,
        });
    }

    let elapsed = 0;
    let finished = false;
    let beat = -1;
    let crossfade = 1;
    let flash = 0;
    let trauma = 0;
    let shakeT = 0;
    let twinkleFired = false;

    setOutroElapsed(0);

    const finish = () => {
        if (finished) return;
        finished = true;
        setOutroElapsed(OUTRO_DURATION);
        onDone();
    };

    const onKeyDown = (e: KeyboardEvent) => {
        if (e.code === 'Space' || e.code === 'Enter' || e.code === 'Escape') {
            e.preventDefault();
            finish();
        }
    };
    window.addEventListener('keydown', onKeyDown);

    const applyStaticPanel = (currentBeat: number) => {
        if (bgSprite.visible && bgSprite.texture !== Texture.EMPTY) {
            bgPrevSprite.texture = bgSprite.texture;
            coverStatic(bgPrevSprite, bgSprite.texture, w, h);
            bgPrevSprite.visible = true;
            bgPrevSprite.alpha = 1;
            crossfade = 0;
        } else {
            bgPrevSprite.visible = false;
            crossfade = 1;
        }

        bgSprite.visible = true;
        heroSprite.visible = false;
        empressSprite.visible = false;
        gloveSprite.visible = false;
        titleText.text = '';
        subtitleText.text = '';
        empressSprite.rotation = 0;
        empressSprite.alpha = 1;
        heroSprite.alpha = 1;
        gloveSprite.alpha = 1;
        bgSprite.alpha = crossfade;

        if (branch === 'finish_empress') {
            if (currentBeat === 0) {
                bgSprite.texture = defeat1Tex;
                coverStatic(bgSprite, defeat1Tex, w, h);
            } else if (currentBeat === 1) {
                bgSprite.texture = defeat2Tex;
                coverStatic(bgSprite, defeat2Tex, w, h);
            } else {
                bgSprite.texture = defeat3Tex;
                coverStatic(bgSprite, defeat3Tex, w, h);

                titleText.text = 'BLIZZARD CHAMPION';
                titleText.style.fill = 0xfef08a;
                subtitleText.text = 'ETERNAL WINTER DEFEATED';
                subtitleText.style.fill = 0xbae6fd;
            }
        } else if (branch === 'finish_all') {
            if (currentBeat === 0) {
                bgSprite.texture = finishAll1Tex;
                coverStatic(bgSprite, finishAll1Tex, w, h);
            } else if (currentBeat === 1) {
                bgSprite.texture = finishAll2Tex;
                coverStatic(bgSprite, finishAll2Tex, w, h);
            } else {
                bgSprite.texture = finishAll3Tex;
                coverStatic(bgSprite, finishAll3Tex, w, h);
            }
        } else {
            if (currentBeat === 0) {
                bgSprite.texture = spare1Tex;
                coverStatic(bgSprite, spare1Tex, w, h);
            } else if (currentBeat === 1) {
                bgSprite.texture = spare2Tex;
                coverStatic(bgSprite, spare2Tex, w, h);
            } else {
                bgSprite.texture = spare3Tex;
                coverStatic(bgSprite, spare3Tex, w, h);
            }
        }
    };

    const triggerBeat = (nextBeat: number) => {
        if (beat === nextBeat) return;
        beat = nextBeat;
        applyStaticPanel(nextBeat);

        if (branch === 'finish_empress') {
            if (nextBeat === 0) {
                flash = 0.82;
                trauma = 0.88;
                sfx.endingImpact();
                spawnBurst(w * 0.5, h * 0.45, 28, 'spark', [0xffffff, 0x7dd3fc, 0xfef08a], 300);
            } else if (nextBeat === 1) {
                flash = 0.5;
                trauma = 0.48;
                sfx.ko();
                spawnBurst(w * 0.5, h * 0.46, 20, 'spark', [0x38bdf8, 0xc084fc, 0xffffff], 230);
            } else if (nextBeat === 2) {
                flash = 0.38;
                trauma = 0.14;
                sfx.bell();
                sfx.victoryChime();
                spawnBurst(w * 0.5, h * 0.28, 26, 'confetti', [0xfef08a, 0x7dd3fc, 0xffffff, 0xf97316], 200);
            }
        } else if (branch === 'finish_all') {
            if (nextBeat === 0) {
                flash = 0.55;
                trauma = 0.3;
                sfx.armorBreak();
                spawnBurst(w * 0.5, h * 0.44, 26, 'spark', [0xe0f2fe, 0x7dd3fc, 0xffffff], 180);
            } else if (nextBeat === 1) {
                flash = 0.38;
                trauma = 0.0;
                sfx.bell();
                spawnBurst(w * 0.5, h * 0.35, 18, 'spark', [0xfef08a, 0xe0f2fe, 0xffffff], 130);
            } else if (nextBeat === 2) {
                flash = 0.3;
                trauma = 0.0;
                sfx.victoryChime();
            }
        } else {
            if (nextBeat === 0) {
                flash = 0.35;
                trauma = 0.0;
                sfx.gloveDrop();
                spawnBurst(w * 0.5, h * 0.52, 16, 'spark', [0x7dd3fc, 0xe0f2fe, 0xfef08a], 145);
            } else if (nextBeat === 1) {
                flash = 0.32;
                trauma = 0.0;
                sfx.bell();
                spawnBurst(w * 0.5, h * 0.42, 18, 'confetti', [0x7dd3fc, 0xfef08a, 0xffffff, 0xfda4af], 170);
            } else if (nextBeat === 2) {
                flash = 0.36;
                trauma = 0.0;
                sfx.victoryChime();
                spawnBurst(w * 0.5, h * 0.3, 22, 'spark', [0x7dd3fc, 0xfef08a, 0xfbcfe8, 0xffffff], 165);
            }
        }
    };

    const drawHeart = (g: Graphics, x: number, y: number, r: number, color: number, alpha: number) => {
        g.fill({ color, alpha });
        g.circle(x - r * 0.38, y - r * 0.2, r * 0.42);
        g.circle(x + r * 0.38, y - r * 0.2, r * 0.42);
        g.moveTo(x - r * 0.78, y - r * 0.05);
        g.lineTo(x, y + r * 0.85);
        g.lineTo(x + r * 0.78, y - r * 0.05);
        g.closePath();
    };

    const drawRadialLines = (g: Graphics, cx: number, cy: number, color: number, alpha: number) => {
        const rays = 14;
        for (let i = 0; i < rays; i++) {
            const ang = (Math.PI * 2 * i) / rays;
            const r1 = 170;
            const r2 = Math.max(w, h) * 0.72;
            g.moveTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
            g.lineTo(cx + Math.cos(ang) * r2, cy + Math.sin(ang) * r2);
            g.stroke({ color, width: i % 2 === 0 ? 3 : 1.5, alpha });
        }
    };

    const tick = (ticker: Ticker) => {
        if (finished) return;
        const dt = Math.min(0.05, ticker.deltaMS / 1000);
        elapsed += dt;
        setOutroElapsed(elapsed);

        if (elapsed >= OUTRO_DURATION) {
            finish();
            return;
        }

        const currentBeat = elapsed < 3.5 ? 0 : elapsed < 7.0 ? 1 : 2;
        triggerBeat(currentBeat);

        // Secondary sky-twinkle sound cue on finish beat 1
        if (branch === 'finish_empress' && currentBeat === 1 && !twinkleFired && elapsed >= 4.4) {
            twinkleFired = true;
            sfx.starTwinkle();
        }

        // Smooth cross-fade between static ending panels (~0.4s)
        if (crossfade < 1) {
            crossfade = Math.min(1, crossfade + dt * 2.5);
            bgSprite.alpha = crossfade;
            if (crossfade >= 1) {
                bgPrevSprite.visible = false;
            }
        }

        // Real-time decaying trauma shake via summed sines (game-feel skill)
        flash = Math.max(0, flash - dt * 2.1);
        trauma = Math.max(0, trauma - dt * 1.4);
        shakeT += dt * 32;
        const shakeAmt = trauma * trauma;
        const sx = shakeAmt * 14 * Math.sin(shakeT * 1.7);
        const sy = shakeAmt * 10 * Math.sin(shakeT * 2.3);
        sceneLayer.position.set(sx, sy);

        // Clear frame background
        bg.clear();
        bg.rect(0, 0, w, h).fill(branch === 'spare_empress' ? 0x1c0f24 : 0x050814);

        // FX layer: ambient snow, impact rays, star glint, burst particles
        fxLayer.clear();

        if (branch === 'finish_empress' && currentBeat === 0) {
            drawRadialLines(fxLayer, w * 0.5, h * 0.44, 0xe0f2fe, 0.22);
        } else if (branch === 'finish_empress' && currentBeat === 1 && elapsed >= 4.35) {
            const sp = Math.min(1, (elapsed - 4.35) / 1.1);
            const glint = Math.sin(sp * Math.PI);
            if (glint > 0.05) {
                fxLayer.star(w * 0.72, h * 0.22, 4, 28 * glint, 6 * glint).fill({
                    color: 0xffffff,
                    alpha: glint * 0.9,
                });
            }
        } else if (branch === 'finish_all' && currentBeat === 2) {
            // Subtle pixel soul wisps clinging right onto the back of the hoodie (x=0.233..0.377, y=0.278..0.552)
            const wispColors = [0xbae6fd, 0xfbcfe8, 0xfde68a, 0x99f6e4];
            const anchors = [0.285, 0.305, 0.322, 0.298];
            for (let i = 0; i < 4; i++) {
                const bx = w * anchors[i];
                const driftT = (elapsed * 0.45 + i * 0.27) % 1;
                const fade = Math.sin(driftT * Math.PI);
                const baseAlpha = (0.26 + 0.14 * (0.5 + 0.5 * Math.sin(elapsed * 1.8 + i * 1.7))) * fade;
                // Pixel ribbon trail clinging close up the hoodie fabric
                for (let s = 0; s < 5; s++) {
                    const segT = Math.max(0, driftT - s * 0.055);
                    const px = bx + Math.sin(elapsed * 1.6 + i * 2.1 + s * 0.9) * (4 + s * 1.2);
                    const py = h * (0.52 - segT * 0.2);
                    const sz = s === 0 ? 5 : s < 3 ? 4 : 3;
                    const a = baseAlpha * (1 - s * 0.16);
                    fxLayer.rect(Math.round(px), Math.round(py), sz, sz).fill({
                        color: s === 0 ? 0xffffff : wispColors[i],
                        alpha: a,
                    });
                }
            }
        }

        for (let i = particles.length - 1; i >= 0; i--) {
            const pt = particles[i];
            pt.life += dt;
            if (pt.kind === 'snow') {
                pt.x += (pt.vx + Math.sin(elapsed * 1.3 + pt.phase) * 10) * dt;
                pt.y += pt.vy * dt;
                if (pt.y > h + 8) pt.y = -8;
                if (pt.x < -8) pt.x = w + 8;
                fxLayer.rect(pt.x, pt.y, pt.size, pt.size).fill({ color: pt.color, alpha: pt.alpha });
            } else {
                pt.x += pt.vx * dt;
                pt.y += pt.vy * dt;
                pt.vy += (pt.kind === 'heart' ? -38 : 280) * dt;
                const a = Math.max(0, 1 - pt.life / pt.maxLife);
                if (pt.life >= pt.maxLife) {
                    particles.splice(i, 1);
                    continue;
                }
                if (pt.kind === 'heart') {
                    drawHeart(fxLayer, pt.x, pt.y, pt.size, pt.color, a);
                } else {
                    fxLayer.rect(pt.x, pt.y, pt.size, pt.size).fill({ color: pt.color, alpha: a });
                }
            }
        }

        // Overlay tint veil, letterbox bars, and impact flash
        overlayGfx.clear();
        if (currentBeat === 2) {
            overlayGfx.rect(0, 0, w, h).fill({
                color: branch === 'spare_empress' ? 0xf472b6 : 0xfbbf24,
                alpha: 0.13,
            });
        }
        overlayGfx.rect(0, 0, w, 28).fill(0x050814);
        overlayGfx.rect(0, h - 28, w, 28).fill(0x050814);
        if (flash > 0.01) {
            overlayGfx.rect(0, 0, w, h).fill({ color: 0xffffff, alpha: flash * 0.8 });
        }
    };

    app.ticker.add(tick);

    return {
        destroy() {
            finished = true;
            window.removeEventListener('keydown', onKeyDown);
            app.ticker.remove(tick);
            root.destroy({ children: true });
        },
    };
}
