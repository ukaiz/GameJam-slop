/**
 * Timeline lines & elapsed-time bridge for outroScene.ts <-> OutroOverlay.tsx.
 * Mirrors the decoupled pattern of src/data/storyLines.ts.
 */
import type { OutroBranch } from '../state/store.ts';

export type OutroVoice = 'hero' | 'empress' | 'narrator';

export interface OutroLine {
    id: string;
    start: number;
    end: number;
    speaker: string;
    voice: OutroVoice;
    text: string;
}

export const OUTRO_DURATION = 10.5;

export const OUTRO_LINES: Record<OutroBranch, OutroLine[]> = {
    finish_empress: [
        {
            id: 'finish_1',
            start: 0.25,
            end: 3.35,
            speaker: 'HERO',
            voice: 'hero',
            text: 'One final uppercut... to shatter the eternal winter!',
        },
        {
            id: 'finish_2',
            start: 3.65,
            end: 6.75,
            speaker: 'EMPRESS GLACIER',
            voice: 'empress',
            text: "NOOO! I'll be back... next winter!!",
        },
        {
            id: 'finish_3',
            start: 7.05,
            end: OUTRO_DURATION,
            speaker: 'NARRATOR',
            voice: 'narrator',
            text: 'The blizzard breaks. Dawn warms the Snow Surprise arena.',
        },
    ],
    spare_empress: [
        {
            id: 'spare_1',
            start: 0.25,
            end: 3.35,
            speaker: 'NARRATOR',
            voice: 'narrator',
            text: 'Her dragon rises through the aurora and carries her away.',
        },
        {
            id: 'spare_2',
            start: 3.65,
            end: 6.75,
            speaker: 'NARRATOR',
            voice: 'narrator',
            text: 'At the snowy crossroads, the fighters wave and part ways.',
        },
        {
            id: 'spare_3',
            start: 7.05,
            end: OUTRO_DURATION,
            speaker: 'NARRATOR',
            voice: 'narrator',
            text: 'Dawn warms the village as everyone heads home in peace.',
        },
    ],
    finish_all: [
        {
            id: 'finish_all_1',
            start: 0.25,
            end: 3.35,
            speaker: 'NARRATOR',
            voice: 'narrator',
            text: 'Only fading trails of snow remain where they once stood.',
        },
        {
            id: 'finish_all_2',
            start: 3.65,
            end: 6.75,
            speaker: 'NARRATOR',
            voice: 'narrator',
            text: 'The crystal tower shatters as golden dawn breaks the storm.',
        },
        {
            id: 'finish_all_3',
            start: 7.05,
            end: OUTRO_DURATION,
            speaker: 'NARRATOR',
            voice: 'narrator',
            text: 'Dawn warms the quiet ring. Only faint echoes linger behind you.',
        },
    ],
};

let currentOutroElapsed = 0;
const outroListeners = new Set<(elapsed: number) => void>();

export function getOutroElapsed(): number {
    return currentOutroElapsed;
}

export function setOutroElapsed(elapsed: number): void {
    currentOutroElapsed = elapsed;
    for (const l of outroListeners) l(elapsed);
}

export function subscribeOutroElapsed(listener: (elapsed: number) => void): () => void {
    outroListeners.add(listener);
    return () => {
        outroListeners.delete(listener);
    };
}
