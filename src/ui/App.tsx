/**
 * Screen router. One phase visible at a time; the 'playing' phase stacks the
 * React HUD above the Pixi canvas.
 *
 * #app-frame (styled in styles/app.css) is the device frame: a centered
 * portrait column that fills phones edge-to-edge and letterboxes on desktop.
 * Everything — canvas and DOM UI — lives inside it, so they always align.
 */
import { store, useStore } from '../state/store.ts';
import LoadingScreen from './LoadingScreen.tsx';
import MainMenu from './MainMenu.tsx';
import Hud from './Hud.tsx';
import StoryOverlay from './StoryOverlay.tsx';
import OutroOverlay from './OutroOverlay.tsx';
import GameCanvas from '../game/GameCanvas.tsx';

export default function App() {
    const phase = useStore((s) => s.phase);
    const introActive = useStore((s) => s.introActive);
    const outroActive = useStore((s) => s.outroActive);
    const muted = useStore((s) => s.muted);
    return (
        <div id="app-frame" className="bg-surface text-white">
            {phase === 'loading' && <LoadingScreen />}
            {phase !== 'loading' && (
                <div
                    className={`absolute inset-0 ${
                        phase === 'playing' ? '' : 'invisible pointer-events-none'
                    }`}
                >
                    <GameCanvas />
                    {introActive ? (
                        <>
                            <StoryOverlay />
                            <div className="pointer-events-none absolute right-4 top-3 z-50 pt-safe-top">
                                <button
                                    type="button"
                                    className="pointer-events-auto border-2 border-slate-400 bg-[#050814]/90 px-3 py-1.5 font-mono text-xs font-black text-slate-100 shadow-[3px_3px_0_#020617] active:translate-y-0.5 hover:border-sky-300"
                                    onClick={() => store.patch({ muted: !muted })}
                                >
                                    {muted ? 'SFX:OFF' : 'SFX:ON'}
                                </button>
                            </div>
                            <button
                                type="button"
                                className="absolute right-4 bottom-4 z-50 border-2 border-white bg-[#050814]/90 px-4 py-2 font-mono text-sm font-black tracking-widest text-white shadow-[4px_4px_0_#020617] transition-transform active:translate-y-0.5 hover:bg-sky-400 hover:text-slate-950 pb-safe-bottom"
                                onClick={() => store.patch({ introActive: false })}
                            >
                                SKIP »
                            </button>
                        </>
                    ) : outroActive ? (
                        <>
                            <OutroOverlay branch={outroActive} />
                            <div className="pointer-events-none absolute right-4 top-3 z-50 pt-safe-top">
                                <button
                                    type="button"
                                    className="pointer-events-auto border-2 border-slate-400 bg-[#050814]/90 px-3 py-1.5 font-mono text-xs font-black text-slate-100 shadow-[3px_3px_0_#020617] active:translate-y-0.5 hover:border-sky-300"
                                    onClick={() => store.patch({ muted: !muted })}
                                >
                                    {muted ? 'SFX:OFF' : 'SFX:ON'}
                                </button>
                            </div>
                            <button
                                type="button"
                                className="absolute right-4 bottom-4 z-50 border-2 border-white bg-[#050814]/90 px-4 py-2 font-mono text-sm font-black tracking-widest text-white shadow-[4px_4px_0_#020617] transition-transform active:translate-y-0.5 hover:bg-sky-400 hover:text-slate-950 pb-safe-bottom"
                                onClick={() => store.patch({ outroActive: null })}
                            >
                                SKIP »
                            </button>
                        </>
                    ) : (
                        <Hud />
                    )}
                </div>
            )}
            {phase === 'menu' && (
                <div className="absolute inset-0 z-50">
                    <MainMenu />
                </div>
            )}
        </div>
    );
}
