/**
 * Main Menu for Snow Surprise: Boss Rush — sharp pixel-framed arcade style.
 */
import { useEffect, useState } from 'react';
import { dispatchBoxingAction, queueCheckpointResume } from '../game/boxingScene.ts';
import { clearCheckpoint, loadCheckpoint, type CheckpointData } from '../game/save.ts';
import { store, useStore } from '../state/store.ts';

export default function MainMenu() {
    const bestScore = useStore((s) => s.bestScore);
    const hasActiveRun = useStore((s) => s.hasActiveRun);
    const [checkpoint, setCheckpoint] = useState<CheckpointData | null>(null);

    useEffect(() => {
        let cancelled = false;
        void loadCheckpoint().then((cp) => {
            if (cancelled) return;
            setCheckpoint(cp);
            if (store.get().hasCheckpoint !== (cp !== null)) {
                store.patch({ hasCheckpoint: cp !== null });
            }
        });
        return () => {
            cancelled = true;
        };
    }, []);

    const handleResume = () => {
        store.patch({ phase: 'playing', paused: false });
    };

    const handleContinue = () => {
        if (!checkpoint) return;
        queueCheckpointResume(checkpoint);
        store.patch({ phase: 'playing', paused: false, introActive: false, hasActiveRun: true });
    };

    const handleNewRun = () => {
        queueCheckpointResume(null);
        void clearCheckpoint();
        setCheckpoint(null);
        dispatchBoxingAction('restart');
        store.patch({
            phase: 'playing',
            paused: false,
            introActive: false,
            hasActiveRun: true,
            hasCheckpoint: false,
        });
    };

    return (
        <div
            className="px-art relative flex h-full flex-col items-center justify-center gap-4 sm:gap-5 px-4 sm:px-6 text-center font-mono bg-cover bg-center"
            style={{
                backgroundImage:
                    'linear-gradient(rgba(5, 8, 20, 0.7), rgba(5, 8, 20, 0.86)), url("images/domain_chilly_champ.png")',
            }}
        >
            <div className="px-scanlines absolute inset-0" />

            <div className="px-panel relative z-10 flex max-w-xl items-center gap-4 px-5 sm:px-6 py-4">
                <img
                    src="images/player_portrait.png"
                    alt="Challenger"
                    className="px-art h-16 w-16 sm:h-20 sm:w-20 shrink-0 border-2 border-sky-300 bg-[#090d16] shadow-[3px_3px_0_#020617]"
                />
                <div className="text-left">
                    <p className="text-[10px] sm:text-[11px] font-black tracking-[0.24em] text-amber-300 uppercase px-shadow">
                        RUN.world Winter Jam
                    </p>
                    <h1 className="text-2xl sm:text-4xl font-black tracking-wider text-sky-300 px-title-shadow">
                        BOXING RUSH
                    </h1>
                    <p className="mt-1 max-w-md text-[11px] sm:text-xs font-bold leading-snug text-slate-200">
                        Winter disguises hide boxing bosses. Dodge telegraphs, counter-punch, steal
                        skills, and face Empress Glacier!
                    </p>
                </div>
            </div>

            <div className="px-panel-ice relative z-10 px-4 sm:px-6 py-3 text-[11px] sm:text-xs font-bold text-slate-100 space-y-1.5">
                <div className="hidden md:block space-y-1.5">
                    <p>
                        <strong className="text-sky-300">DODGE</strong> <span className="px-key">A</span>/<span className="px-key">D</span> or <span className="px-key">←</span>/<span className="px-key">→</span>
                        &nbsp;|&nbsp;
                        <strong className="text-sky-300">GUARD</strong> <span className="px-key">S</span>/<span className="px-key">↓</span>
                    </p>
                    <p>
                        <strong className="text-sky-300">PUNCH</strong> <span className="px-key">←</span>/<span className="px-key">↑</span>/<span className="px-key">→</span>+<span className="px-key">J</span>
                        &nbsp;|&nbsp;
                        <strong className="text-sky-300">SKILLS</strong> <span className="px-key">1–4</span> / <span className="px-key">SPACE</span>
                    </p>
                </div>
                <div className="md:hidden space-y-1">
                    <p>
                        <strong className="text-sky-300">SWIPE</strong> <span className="px-key">←</span> <span className="px-key">→</span> <span className="px-key">↓</span> DODGE
                        &nbsp;|&nbsp;
                        <span className="px-key">↖</span> <span className="px-key">↑</span> <span className="px-key">↗</span> PUNCH
                    </p>
                    <p>
                        <strong className="text-sky-300">SKILLS</strong> TAP <span className="px-key">1–4</span>
                    </p>
                </div>
                {bestScore > 0 && (
                    <p className="pt-1 border-t border-slate-700/80 text-emerald-300 font-black tracking-wider px-shadow">
                        ★ BEST SCORE: {bestScore.toLocaleString()}
                    </p>
                )}
            </div>

            <div className="relative z-10 flex flex-wrap items-center justify-center gap-3">
                {hasActiveRun ? (
                    <>
                        <button
                            type="button"
                            className="px-btn bg-emerald-400 px-8 sm:px-10 py-3 sm:py-3.5 text-base sm:text-lg font-black tracking-wider text-slate-950"
                            onClick={handleResume}
                        >
                            ▶ RESUME
                        </button>
                        <button
                            type="button"
                            className="px-btn bg-sky-400 px-7 sm:px-8 py-3 sm:py-3.5 text-base sm:text-lg font-black tracking-wider text-slate-950"
                            onClick={handleNewRun}
                        >
                            * NEW RUN
                        </button>
                    </>
                ) : checkpoint ? (
                    <>
                        <button
                            type="button"
                            className="px-btn bg-emerald-400 px-7 sm:px-8 py-3 sm:py-3.5 text-base sm:text-lg font-black tracking-wider text-slate-950"
                            onClick={handleContinue}
                        >
                            ▶ CONTINUE (RND {checkpoint.currentBossIndex + 1}/5)
                        </button>
                        <button
                            type="button"
                            className="px-btn bg-sky-400 px-7 sm:px-8 py-3 sm:py-3.5 text-base sm:text-lg font-black tracking-wider text-slate-950"
                            onClick={handleNewRun}
                        >
                            * NEW RUN
                        </button>
                    </>
                ) : (
                    <button
                        type="button"
                        className="px-btn bg-sky-400 px-10 py-3.5 text-lg font-black tracking-wider text-slate-950"
                        onClick={handleResume}
                    >
                        * RING THE BELL!
                    </button>
                )}
            </div>
        </div>
    );
}
