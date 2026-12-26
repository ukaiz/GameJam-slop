/**
 * Decoupled pixel RPG story overlay synced to introScene.ts elapsed time.
 * Uses pointer-events-none and clears bottom-right margin so SKIP never overlaps.
 */
import { useEffect, useState } from 'react';
import {
    INTRO_STORY_LINES,
    getIntroElapsed,
    subscribeIntroElapsed,
} from '../data/storyLines.ts';

export default function StoryOverlay() {
    const [elapsed, setElapsed] = useState(() => getIntroElapsed());

    useEffect(() => {
        setElapsed(getIntroElapsed());
        return subscribeIntroElapsed(setElapsed);
    }, []);

    const active = INTRO_STORY_LINES.find((l) => elapsed >= l.start && elapsed < l.end);
    if (!active) return null;

    const lineProgress = Math.min(1, (elapsed - active.start) / 1.25);
    const charCount = Math.max(1, Math.floor(active.text.length * lineProgress));
    const shown = active.text.slice(0, charCount);
    const isFinal = active.id === 'line_3';

    return (
        <div className="pointer-events-none absolute inset-x-0 bottom-4 z-40 flex justify-center pl-4 pr-28 sm:px-28 pb-safe-bottom">
            <div
                className={`max-w-2xl border-2 bg-[#050814]/85 px-4 sm:px-5 py-2 sm:py-2.5 text-center font-mono text-xs sm:text-base font-bold tracking-wide shadow-[4px_4px_0_#020617] ${
                    isFinal
                        ? 'border-sky-300 text-sky-100 shadow-[0_0_20px_rgba(56,189,248,0.5),4px_4px_0_#020617]'
                        : 'border-slate-300/90 text-slate-100'
                }`}
                style={{ imageRendering: 'pixelated' }}
            >
                {shown}
            </div>
        </div>
    );
}
