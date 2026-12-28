/**
 * React ↔ Pixi boundary. React owns WHEN the game exists (mount/unmount with
 * the 'playing' phase); Pixi owns everything inside the canvas. No React
 * state flows in per-frame — game → UI communication goes through the store.
 *
 * StrictMode-safe: dev double-mount is handled by the `disposed` flag (the
 * first mount's async init resolves, sees it was cancelled, and destroys its
 * app before the second mount's app appears).
 */
import { useEffect, useRef } from 'react';
import type { Application } from 'pixi.js';
import { createPixiApp } from './pixiApp.ts';
import { createStage, type Stage } from './stage.ts';
import { createBoxingScene, type Scene } from './boxingScene.ts';
import { createIntroScene } from './introScene.ts';
import { createOutroScene } from './outroScene.ts';
import { store, useStore, type OutroBranch } from '../state/store.ts';

export default function GameCanvas() {
    const hostRef = useRef<HTMLDivElement | null>(null);
    const appRef = useRef<Application | null>(null);
    const paused = useStore((s) => s.paused);

    useEffect(() => {
        let disposed = false;
        let scene: Scene | null = null;
        let stage: Stage | null = null;
        (async () => {
            // hostRef is always attached by the time the effect runs.
            const app = await createPixiApp(hostRef.current!);
            if (disposed) {
                app.destroy({ removeView: true }, { children: true });
                return;
            }
            appRef.current = app;
            // Design-resolution stage: scenes position in design units, not
            // pixels, so layout is proportional on every device (stage.ts).
            stage = createStage(app);
            // Play dramatic boss lineup intro while introActive is true; otherwise jump straight to fight.
            let unsubIntro: (() => void) | null = null;
            let unsubOutro: (() => void) | null = null;
            let currentOutro: OutroBranch | null = store.get().outroActive;
            let holdingVictoryFrame = false;

            const watchOutro = () => {
                unsubOutro?.();
                unsubOutro = store.subscribe(() => {
                    if (disposed) return;
                    const s = store.get();
                    const nextOutro = s.outroActive;
                    if (nextOutro === currentOutro) {
                        if (holdingVictoryFrame && nextOutro === null && s.runStatus !== 'victory') {
                            holdingVictoryFrame = false;
                            try { scene?.destroy(); } catch { /* already destroyed */ }
                            scene = createBoxingScene(app, stage!);
                        }
                        return;
                    }
                    const prevOutro = currentOutro;
                    currentOutro = nextOutro;
                    if (nextOutro) {
                        holdingVictoryFrame = false;
                        try { scene?.destroy(); } catch { /* already destroyed */ }
                        scene = createOutroScene(app, stage!, nextOutro, () => {
                            store.patch({ outroActive: null });
                        });
                    } else if (prevOutro && s.runStatus === 'victory') {
                        // Keep the final cutscene frame visible behind Hud's victory/score/retry box.
                        holdingVictoryFrame = true;
                    } else {
                        holdingVictoryFrame = false;
                        try { scene?.destroy(); } catch { /* already destroyed */ }
                        scene = createBoxingScene(app, stage!);
                    }
                });
            };

            const startFight = () => {
                if (disposed) return;
                unsubIntro?.();
                unsubIntro = null;
                try { scene?.destroy(); } catch { /* already destroyed */ }
                scene = createBoxingScene(app, stage!);
                watchOutro();
            };

            if (store.get().introActive) {
                unsubIntro = store.subscribe(() => {
                    if (!store.get().introActive) startFight();
                });
                scene = createIntroScene(app, stage, () => {
                    store.patch({ introActive: false });
                });
            } else if (currentOutro) {
                scene = createOutroScene(app, stage, currentOutro, () => {
                    store.patch({ outroActive: null });
                });
                watchOutro();
            } else {
                scene = createBoxingScene(app, stage);
                watchOutro();
            }
            // Respect a pause that landed while the canvas was initializing.
            if (store.get().paused) app.ticker.stop();
        })();
        return () => {
            disposed = true;
            try { scene?.destroy(); } catch { /* scene already torn down */ }
            try { stage?.destroy(); } catch { /* stage already torn down */ }
            if (appRef.current) {
                appRef.current.destroy({ removeView: true }, { children: true });
                appRef.current = null;
            }
        };
    }, []);

    // Host lifecycle pause/resume → freeze/unfreeze the whole ticker.
    useEffect(() => {
        const app = appRef.current;
        if (!app) return;
        if (paused) app.ticker.stop();
        else app.ticker.start();
    }, [paused]);

    return <div ref={hostRef} className="absolute inset-0" />;
}
