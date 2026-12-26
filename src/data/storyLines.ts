/**
 * Decoupled intro backstory lines (synced with introScene.ts beats).
 * Also holds a lightweight elapsed-time pub/sub so StoryOverlay stays
 * frame-locked to the Pixi intro ticker (pause & lag-spike safe).
 */
export interface StoryLine {
    id: string;
    start: number;
    end: number;
    text: string;
}

export const INTRO_STORY_LINES: StoryLine[] = [
    {
        id: 'line_1',
        start: 0.0,
        end: 5.23,
        text: 'Winter will not let go.',
    },
    {
        id: 'line_2',
        start: 5.23,
        end: 12.25,
        text: 'Four guards and their queen are holding spring hostage.',
    },
    {
        id: 'line_3',
        start: 12.25,
        end: 14.35,
        text: 'Only one way to warm things up: step in the ring and knock them all out.',
    },
];

let introElapsed = 0;
const elapsedListeners = new Set<(t: number) => void>();

export function getIntroElapsed(): number {
    return introElapsed;
}

export function setIntroElapsed(t: number): void {
    introElapsed = t;
    for (const fn of elapsedListeners) fn(t);
}

export function subscribeIntroElapsed(fn: (t: number) => void): () => void {
    elapsedListeners.add(fn);
    return () => elapsedListeners.delete(fn);
}
