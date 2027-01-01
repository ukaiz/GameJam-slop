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
                            <button
                                type="button"
                                className="px-btn absolute right-4 bottom-[calc(1rem+env(safe-area-inset-bottom,0px))] z-50 bg-[#050814]/95 px-4 py-2 font-mono text-xs sm:text-sm font-black tracking-widest text-white hover:bg-sky-400 hover:text-slate-950"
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
                                    className="px-btn pointer-events-auto bg-[#050814]/95 px-3 py-1.5 font-mono text-xs font-black text-slate-100 hover:bg-sky-400 hover:text-slate-950"
                                    onClick={() => store.patch({ muted: !muted })}
                                >
                                    {muted ? 'SFX:OFF' : 'SFX:ON'}
                                </button>
                            </div>
                            <button
                                type="button"
                                className="px-btn absolute right-4 bottom-[calc(1rem+env(safe-area-inset-bottom,0px))] z-50 bg-[#050814]/95 px-4 py-2 font-mono text-xs sm:text-sm font-black tracking-widest text-white hover:bg-sky-400 hover:text-slate-950"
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
