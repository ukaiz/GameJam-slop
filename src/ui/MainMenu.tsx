/**
 * Main Menu for Snow Surprise: Boss Rush — sharp pixel-framed arcade style.
 */
import { dispatchBoxingAction } from '../game/boxingScene.ts';
import { store, useStore } from '../state/store.ts';

export default function MainMenu() {
    const bestScore = useStore((s) => s.bestScore);
    const hasActiveRun = useStore((s) => s.hasActiveRun);

    const handleResume = () => {
        store.patch({ phase: 'playing', paused: false });
    };

    const handleNewRun = () => {
        dispatchBoxingAction('restart');
        store.patch({ phase: 'playing', paused: false, introActive: false, hasActiveRun: true });
    };

    return (
        <div
            className="flex h-full flex-col items-center justify-center gap-5 px-6 text-center font-mono bg-cover bg-center"
            style={{
                backgroundImage:
                    'linear-gradient(rgba(5, 8, 20, 0.72), rgba(5, 8, 20, 0.85)), url("images/domain_chilly_champ.png")',
                imageRendering: 'pixelated',
            }}
        >
            <div className="flex items-center gap-4 border-4 border-white bg-[#050814]/95 px-6 py-4 shadow-[8px_8px_0_#020617]">
                <img
                    src="images/player_portrait.png"
                    alt="Challenger"
                    className="h-20 w-20 border-2 border-sky-300 bg-[#090d16]"
                    style={{ imageRendering: 'pixelated' }}
                />
                <div className="text-left">
                    <p className="text-[11px] font-black tracking-[0.22em] text-sky-300 uppercase">
                        RUN.world Winter Jam
                    </p>
                    <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-white">
                        <span className="text-sky-400">BOXING RUSH</span>
                    </h1>
                    <p className="mt-1 max-w-md text-xs text-slate-300">
                        Innocent winter objects hide monstrous boxing bosses. Dodge telegraphs,
                        counter-punch, steal their skills, and defeat Empress Glacier!
                    </p>
                </div>
            </div>

            <div className="border-2 border-sky-300 bg-[#050814]/90 px-4 sm:px-6 py-3 text-xs text-slate-200 space-y-1 shadow-[4px_4px_0_#020617]">
                <div className="hidden md:block space-y-1">
                    <p>
                        <strong className="text-amber-300">DODGE:</strong> A / D or ← / → &nbsp;|&nbsp;
                        <strong className="text-amber-300">GUARD:</strong> S or ↓
                    </p>
                    <p>
                        <strong className="text-amber-300">PUNCH:</strong> ← / → / ↑ + J (or Z) &nbsp;|&nbsp;
                        <strong className="text-amber-300">STOLEN SKILLS:</strong> 1–4 / SPACE
                    </p>
                </div>
                <div className="md:hidden space-y-1">
                    <p>
                        <strong className="text-amber-300">SWIPE:</strong> ← / → / ↓ DODGE &nbsp;|&nbsp;
                        <strong className="text-amber-300">↖ / ↑ / ↗:</strong> PUNCH
                    </p>
                    <p>
                        <strong className="text-amber-300">STOLEN SKILLS:</strong> TAP 1–4
                    </p>
                </div>
                {bestScore > 0 && (
                    <p className="pt-1 text-emerald-300 font-black">
                        BEST SCORE: {bestScore.toLocaleString()}
                    </p>
                )}
            </div>

            {hasActiveRun ? (
                <div className="flex flex-wrap items-center justify-center gap-3">
                    <button
                        type="button"
                        className="border-4 border-white bg-emerald-400 px-10 py-3.5 text-lg font-black text-slate-950 shadow-[6px_6px_0_#020617] transition-transform active:translate-y-0.5"
                        onClick={handleResume}
                    >
                        ▶ RESUME
                    </button>
                    <button
                        type="button"
                        className="border-4 border-white bg-sky-400 px-8 py-3.5 text-lg font-black text-slate-950 shadow-[6px_6px_0_#020617] transition-transform active:translate-y-0.5"
                        onClick={handleNewRun}
                    >
                        * NEW RUN
                    </button>
                </div>
            ) : (
                <button
                    type="button"
                    className="border-4 border-white bg-sky-400 px-10 py-3.5 text-lg font-black text-slate-950 shadow-[6px_6px_0_#020617] transition-transform active:translate-y-0.5"
                    onClick={handleResume}
                >
                    * RING THE BELL!
                </button>
            )}
        </div>
    );
}
