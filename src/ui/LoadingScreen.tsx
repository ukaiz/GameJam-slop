/**
 * Loading screen shown while warmAssets() runs. Rendered by React, revealed
 * when the boot cover lifts, driven by store.loadProgress.
 *
 * Styled in RUN's brand (run-* colors and fonts in styles/app.css), not the
 * game palette, so the hand-off from the RUN app into the game feels seamless.
 */
import { useStore } from '../state/store.ts';

export default function LoadingScreen() {
    const progress = useStore((s) => s.loadProgress);
    const pct = Math.round(progress * 100);
    return (
        <div className="relative flex h-full flex-col items-center justify-center gap-5 bg-[#050814] px-8 font-mono">
            <div className="px-scanlines absolute inset-0" />
            <div className="px-panel-ice relative z-10 flex w-full max-w-sm flex-col items-center gap-4 px-6 py-6">
                <p className="text-[10px] font-black tracking-[0.28em] text-sky-300 uppercase px-shadow">
                    RUN.world Winter Jam
                </p>
                <h1 className="text-center text-3xl sm:text-4xl font-black tracking-wider text-sky-300 px-title-shadow">
                    BOXING RUSH
                </h1>
                <div
                    className="px-bar h-4 w-full"
                    role="progressbar"
                    aria-valuenow={pct}
                    aria-valuemin={0}
                    aria-valuemax={100}
                >
                    <div
                        className="px-bar-fill bg-sky-400 transition-[width] duration-150 ease-out"
                        style={{ width: `${pct}%` }}
                    />
                </div>
                <p className="text-xs font-black tracking-widest tabular-nums text-amber-300 uppercase px-shadow">
                    LOADING... {pct}%
                </p>
            </div>
        </div>
    );
}
