/**
 * No-jump pixel RPG typewriter overlay synced to outroScene.ts elapsed time.
 * Full line layout is reserved invisibly so text never jumps/reflows while typing
 * (visual-novel skill Pattern 1), and plays pitch-varied typewriter SFX ticks
 * per character (audio-design skill).
 */
import { useEffect, useRef, useState } from 'react';
import {
    OUTRO_LINES,
    getOutroElapsed,
    subscribeOutroElapsed,
} from '../data/outroLines.ts';
import { sfx } from '../game/audio.ts';
import type { OutroBranch } from '../state/store.ts';

interface OutroOverlayProps {
    branch: OutroBranch;
}

const CHARS_PER_SEC = 28;

export default function OutroOverlay({ branch }: OutroOverlayProps) {
    const [elapsed, setElapsed] = useState(() => getOutroElapsed());
    const lastTickRef = useRef<{ lineId: string; charCount: number }>({
        lineId: '',
        charCount: 0,
    });

    useEffect(() => {
        setElapsed(getOutroElapsed());
        lastTickRef.current = { lineId: '', charCount: 0 };
        return subscribeOutroElapsed(setElapsed);
    }, [branch]);

    const lines = OUTRO_LINES[branch];
    const active = lines.find((l) => elapsed >= l.start && elapsed < l.end);

    useEffect(() => {
        if (!active) return;
        const shownCount = Math.min(
            active.text.length,
            Math.max(0, Math.floor((elapsed - active.start) * CHARS_PER_SEC)),
        );
        const prev = lastTickRef.current;
        if (prev.lineId !== active.id) {
            lastTickRef.current = { lineId: active.id, charCount: shownCount };
            if (shownCount > 0) {
                sfx.typeTick(active.voice);
            }
            return;
        }
        if (shownCount > prev.charCount) {
            // Play a tick for every visible non-space character step (throttled cleanly to 1 per frame)
            const ch = active.text[shownCount - 1];
            lastTickRef.current = { lineId: active.id, charCount: shownCount };
            if (ch && ch !== ' ') {
                sfx.typeTick(active.voice);
            }
        }
    }, [active, elapsed]);

    if (!active) return null;

    const charCount = Math.min(
        active.text.length,
        Math.max(1, Math.floor((elapsed - active.start) * CHARS_PER_SEC)),
    );
    const shown = active.text.slice(0, charCount);
    const hidden = active.text.slice(charCount);
    const isComplete = charCount >= active.text.length;
    const isFinal =
        active.id === 'finish_3' || active.id === 'spare_3' || active.id === 'finish_all_3';
    const isWedding = branch === 'spare_empress';
    const showCursor = !isComplete || Math.floor(elapsed * 2.5) % 2 === 0;

    return (
        <div className="pointer-events-none absolute inset-x-0 bottom-4 z-40 flex justify-center pl-4 pr-28 sm:px-28 pb-safe-bottom">
            <div
                className={`max-w-2xl px-4 sm:px-6 py-2.5 sm:py-3 text-center font-mono ${
                    isFinal
                        ? isWedding
                            ? 'px-panel-pink text-pink-100'
                            : 'px-panel-gold text-amber-100'
                        : isWedding
                          ? 'px-panel-pink text-slate-100'
                          : 'px-panel-ice text-slate-100'
                }`}
            >
                <div
                    className={`mb-1 text-[10px] sm:text-xs font-black tracking-[0.2em] uppercase px-shadow ${
                        isWedding ? 'text-pink-300' : 'text-sky-300'
                    }`}
                >
                    {active.speaker}
                </div>
                <div className="text-xs sm:text-base font-bold tracking-wide leading-relaxed">
                    <span>{shown}</span>
                    {!isComplete && (
                        <span
                            className={`inline-block w-[0.55em] text-left ${
                                isWedding ? 'text-pink-300' : 'text-sky-300'
                            }`}
                        >
                            {showCursor ? '▌' : ''}
                        </span>
                    )}
                    <span className="invisible">{hidden}</span>
                    {isComplete && (
                        <span
                            className={`ml-1 inline-block text-[10px] align-middle ${
                                showCursor ? 'opacity-100' : 'opacity-0'
                            } ${isWedding ? 'text-pink-300' : 'text-amber-300'}`}
                        >
                            ▼
                        </span>
                    )}
                </div>
            </div>
        </div>
    );
}
