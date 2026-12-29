/**
 * Tiny external store bridging game code (Pixi ticker, SDK callbacks, plain
 * modules) and React. Keep per-frame simulation state inside the Pixi scene.
 */
import { useSyncExternalStore } from 'react';

export type StolenSkillId =
    | 'icicle_uppercut'
    | 'spring_counter'
    | 'thermal_dash'
    | 'peppermint_slow';

export type RunStatus = 'intro' | 'fighting' | 'boss_ko' | 'player_ko' | 'final_choice' | 'victory';
export type OutroBranch = 'finish_empress' | 'spare_empress';

export interface AppState {
    phase: 'loading' | 'menu' | 'playing';
    introActive: boolean;
    outroActive: OutroBranch | null;
    hasActiveRun: boolean;
    loadProgress: number;
    paused: boolean;
    muted: boolean;

    // Boxing HUD state
    bossIndex: number; // 0..4 (5 bosses)
    bossName: string;
    bossSubtitle: string;
    bossHp: number;
    bossMaxHp: number;
    bossEnergy: number; // 0..100
    bossEnergySkill: string;
    bossArmor: boolean;
    bossCoilGuardActive: boolean;
    bossPhase: 1 | 2;
    telegraphKind: 'windup' | 'open' | null;
    telegraphDir: 'left' | 'right' | 'down' | 'up' | null;

    playerHp: number;
    playerMaxHp: number;
    stamina: number; // integer pips 0..maxStamina
    maxStamina: number;
    exhausted: boolean;
    dodgeReady: boolean;
    guardReady: boolean;
    jabReady: boolean;
    springActive: boolean;
    mintSlowActive: boolean;
    playerChillActive: boolean;
    frostMeter: number; // 0..100
    combo: number;
    score: number;
    bestScore: number;
    runTimeSec: number;
    domainName: string;

    unlockedSkills: StolenSkillId[];
    runStatus: RunStatus;
    bannerText: string;
    newlyStolenSkill: string | null;
}

const listeners = new Set<() => void>();

let state: AppState = {
    phase: 'loading',
    introActive: true,
    outroActive: null,
    hasActiveRun: false,
    loadProgress: 0,
    paused: false,
    muted: false,

    bossIndex: 0,
    bossName: 'CHILLY CHAMP',
    bossSubtitle: 'Snowman in Disguise',
    bossHp: 120,
    bossMaxHp: 120,
    bossEnergy: 0,
    bossEnergySkill: 'ICICLE UPPERCUT',
    bossArmor: false,
    bossCoilGuardActive: false,
    bossPhase: 1,
    telegraphKind: null,
    telegraphDir: null,

    playerHp: 100,
    playerMaxHp: 100,
    stamina: 5,
    maxStamina: 5,
    exhausted: false,
    dodgeReady: true,
    guardReady: true,
    jabReady: true,
    springActive: false,
    mintSlowActive: false,
    playerChillActive: false,
    frostMeter: 0,
    combo: 0,
    score: 0,
    bestScore: 0,
    runTimeSec: 0,
    domainName: 'ALPINE SNOWFIELD ARENA',

    unlockedSkills: [],
    runStatus: 'intro',
    bannerText: '',
    newlyStolenSkill: null,
};

export const store = {
    get: (): AppState => state,
    patch(partial: Partial<AppState>): void {
        state = { ...state, ...partial };
        for (const l of listeners) l();
    },
    subscribe(l: () => void): () => void {
        listeners.add(l);
        return () => listeners.delete(l);
    },
};

export function useStore<T = AppState>(
    selector: (s: AppState) => T = (s) => s as unknown as T
): T {
    return useSyncExternalStore(store.subscribe, () => selector(state));
}
