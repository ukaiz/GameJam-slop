/**
 * Per-boss checkpoint save helper using RundotGameAPI.appStorage.
 * Avoids direct localStorage access because RUN.world production sandboxes block it.
 */
import type { BossDecision, StolenSkillId } from '../state/store.ts';

export const CHECKPOINT_STORAGE_KEY = 'boxing_rush_checkpoint_v1';

export interface CheckpointData {
    currentBossIndex: number; // Next boss index to fight (0..4)
    bossDecisions: Record<string, BossDecision>;
    unlockedSkills: StolenSkillId[];
    score: number;
    runTimeSec: number;
    playerHp: number;
    frostMeter: number;
    savedAt: number;
}

interface AppStorageLike {
    getItem?: (key: string) => Promise<string | null> | string | null;
    setItem?: (key: string, value: string) => Promise<void> | void;
    removeItem?: (key: string) => Promise<void> | void;
}

function getAppStorage(): AppStorageLike | null {
    try {
        const api = (globalThis as unknown as { RundotGameAPI?: { appStorage?: AppStorageLike } })
            .RundotGameAPI;
        if (api?.appStorage) return api.appStorage;
    } catch {
        // Ignore restricted environments.
    }
    return null;
}

export async function saveCheckpoint(data: CheckpointData): Promise<boolean> {
    const storage = getAppStorage();
    if (!storage?.setItem) return false;
    try {
        await storage.setItem(CHECKPOINT_STORAGE_KEY, JSON.stringify(data));
        return true;
    } catch {
        return false;
    }
}

export async function loadCheckpoint(): Promise<CheckpointData | null> {
    const storage = getAppStorage();
    if (!storage?.getItem) return null;
    try {
        const raw = await storage.getItem(CHECKPOINT_STORAGE_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw) as Partial<CheckpointData>;
        if (
            typeof parsed.currentBossIndex !== 'number' ||
            parsed.currentBossIndex < 0 ||
            parsed.currentBossIndex > 4 ||
            !parsed.bossDecisions ||
            typeof parsed.bossDecisions !== 'object' ||
            !Array.isArray(parsed.unlockedSkills)
        ) {
            return null;
        }
        return {
            currentBossIndex: parsed.currentBossIndex,
            bossDecisions: parsed.bossDecisions as Record<string, BossDecision>,
            unlockedSkills: parsed.unlockedSkills as StolenSkillId[],
            score: typeof parsed.score === 'number' ? parsed.score : 0,
            runTimeSec: typeof parsed.runTimeSec === 'number' ? parsed.runTimeSec : 0,
            playerHp: typeof parsed.playerHp === 'number' ? parsed.playerHp : 100,
            frostMeter: typeof parsed.frostMeter === 'number' ? parsed.frostMeter : 25,
            savedAt: typeof parsed.savedAt === 'number' ? parsed.savedAt : Date.now(),
        };
    } catch {
        return null;
    }
}

export async function clearCheckpoint(): Promise<boolean> {
    const storage = getAppStorage();
    if (!storage?.removeItem) return false;
    try {
        await storage.removeItem(CHECKPOINT_STORAGE_KEY);
        return true;
    } catch {
        return false;
    }
}
