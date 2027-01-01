/**
 * Boss definitions for Snow Surprise: Boxing Rush (5-Boss Lineup).
 * Each boss starts disguised as an innocent winter object ("Snow Surprise!"),
 * transforms into an over-the-top boxer, and grants a balanced, skill-based move on KO.
 */
import type { StolenSkillId } from '../state/store.ts';

export type AttackKind = 'left_hook' | 'right_hook' | 'overhead_slam' | 'flurry' | 'surprise_gift';

export interface BossAttackDef {
    kind: AttackKind;
    windupSec: number;
    damage: number;
    counterWindowSec: number;
    bestAvoid: 'left' | 'right' | 'duck';
    label: string;
    signature?: StolenSkillId;
    bossSignature?: 'empress_aurora';
    mustParry?: boolean;
}

export interface BossPhase2Def {
    name: string;
    subtitle: string;
    revealTitle: string;
    bossTexture: string;
    maxHp: number;
    startsWithArmor: boolean;
    primaryColor: number;
    accentColor: number;
    gloveColor: number;
    idleCooldown?: number;
    targetHeight?: number;
    attacks: BossAttackDef[];
}

export interface BossDef {
    id: string;
    name: string;
    disguiseLabel: string;
    surpriseTitle: string;
    disguiseTexture: string;
    bossTexture: string;
    maxHp: number;
    startsWithArmor: boolean;
    primaryColor: number;
    accentColor: number;
    gloveColor: number;
    rewardSkill: StolenSkillId | null;
    rewardLabel: string | null;
    attacks: BossAttackDef[];
    phase2?: BossPhase2Def;
}

export const BOSSES: BossDef[] = [
    {
        id: 'chilly_champ',
        name: 'CHILLY CHAMP',
        disguiseLabel: 'Just a Cute Snowman...',
        surpriseTitle: 'SURPRISE! BUFF SNOW-GOLEM!',
        disguiseTexture: 'snowman_disguise',
        bossTexture: 'chilly_champ',
        maxHp: 120,
        startsWithArmor: false,
        primaryColor: 0xe2e8f0,
        accentColor: 0x38bdf8,
        gloveColor: 0xef4444,
        rewardSkill: 'icicle_uppercut',
        rewardLabel: 'ICICLE UPPERCUT [1] — 40 Frost · Shatters Ice Armor & interrupts windup (1.15s stun).',
        attacks: [
            {
                kind: 'left_hook',
                windupSec: 0.62,
                damage: 16,
                counterWindowSec: 0.65,
                bestAvoid: 'right',
                label: 'LEFT FROST HOOK',
            },
            {
                kind: 'right_hook',
                windupSec: 0.62,
                damage: 16,
                counterWindowSec: 0.65,
                bestAvoid: 'left',
                label: 'RIGHT FROST HOOK',
            },
            {
                kind: 'overhead_slam',
                windupSec: 0.78,
                damage: 24,
                counterWindowSec: 0.8,
                bestAvoid: 'duck',
                label: 'ICICLE UPPERCUT',
                signature: 'icicle_uppercut',
            },
        ],
    },
    {
        id: 'jack_gift',
        name: 'JACK-IN-THE-GIFT',
        disguiseLabel: 'A Peaceful Holiday Present...',
        surpriseTitle: 'SURPRISE! SPRING-GLOVE MECH!',
        disguiseTexture: 'gift_disguise',
        bossTexture: 'jack_gift',
        maxHp: 165,
        startsWithArmor: true,
        primaryColor: 0xf43f5e,
        accentColor: 0xfacc15,
        gloveColor: 0x22c55e,
        rewardSkill: 'spring_counter',
        rewardLabel: 'SPRING-SNAP PARRY [2] — 45 Frost · 0.85s parry blocks hit, stuns 1.25s & refunds +15 Frost.',
        attacks: [
            {
                kind: 'left_hook',
                windupSec: 0.52,
                damage: 18,
                counterWindowSec: 0.58,
                bestAvoid: 'right',
                label: 'SPRING JAB L',
            },
            {
                kind: 'right_hook',
                windupSec: 0.52,
                damage: 18,
                counterWindowSec: 0.58,
                bestAvoid: 'left',
                label: 'SPRING JAB R',
            },
            {
                kind: 'surprise_gift',
                windupSec: 0.68,
                damage: 22,
                counterWindowSec: 0.72,
                bestAvoid: 'duck',
                label: 'SPRING-SNAP PARRY',
                signature: 'spring_counter',
            },
        ],
    },
    {
        id: 'coal_yeti',
        name: 'COAL-CRUSHER YETI',
        disguiseLabel: 'A Cozy Winter Campfire...',
        surpriseTitle: 'SURPRISE! FURNACE-FIST YETI!',
        disguiseTexture: 'campfire_disguise',
        bossTexture: 'coal_yeti',
        maxHp: 195,
        startsWithArmor: false,
        primaryColor: 0x64748b,
        accentColor: 0xf97316,
        gloveColor: 0xea580c,
        rewardSkill: 'thermal_dash',
        rewardLabel: 'THERMAL DASH-JAB [3] — 35 Frost · On OPEN: 28 CRIT, +0.45s stun & +1 Stamina.',
        attacks: [
            {
                kind: 'left_hook',
                windupSec: 0.49,
                damage: 20,
                counterWindowSec: 0.55,
                bestAvoid: 'right',
                label: 'THERMAL DASH-JAB L',
                signature: 'thermal_dash',
            },
            {
                kind: 'right_hook',
                windupSec: 0.49,
                damage: 20,
                counterWindowSec: 0.55,
                bestAvoid: 'left',
                label: 'THERMAL DASH-JAB R',
                signature: 'thermal_dash',
            },
            {
                kind: 'overhead_slam',
                windupSec: 0.58,
                damage: 26,
                counterWindowSec: 0.75,
                bestAvoid: 'duck',
                label: 'FURNACE CRUSH',
            },
        ],
    },
    {
        id: 'baron_peppermint',
        name: 'BARON PEPPERMINT',
        disguiseLabel: 'A Warm Mug of Cocoa...',
        surpriseTitle: 'SURPRISE! POLAR DUELIST MECH!',
        disguiseTexture: 'cocoa_disguise',
        bossTexture: 'baron_peppermint',
        maxHp: 215,
        startsWithArmor: true,
        primaryColor: 0x312e81,
        accentColor: 0x2dd4bf,
        gloveColor: 0x14b8a6,
        rewardSkill: 'peppermint_slow',
        rewardLabel: 'MINT FREEZE-STEP [4] — 40 Frost · For 4s: slows boss 40% & +50% CRIT dmg.',
        attacks: [
            {
                kind: 'left_hook',
                windupSec: 0.45,
                damage: 19,
                counterWindowSec: 0.52,
                bestAvoid: 'right',
                label: 'MINT FLICK L',
            },
            {
                kind: 'right_hook',
                windupSec: 0.45,
                damage: 19,
                counterWindowSec: 0.52,
                bestAvoid: 'left',
                label: 'MINT FLICK R',
            },
            {
                kind: 'flurry',
                windupSec: 0.54,
                damage: 24,
                counterWindowSec: 0.72,
                bestAvoid: 'duck',
                label: 'MINT FREEZE-STEP',
                signature: 'peppermint_slow',
            },
        ],
    },
    {
        id: 'empress_glacier',
        name: 'EMPRESS GLACIER',
        disguiseLabel: 'A Cozy Snow Globe...',
        surpriseTitle: 'SURPRISE! EMPRESS GLACIER!',
        disguiseTexture: 'snowglobe_disguise',
        bossTexture: 'empress_glacier',
        maxHp: 260,
        startsWithArmor: true,
        primaryColor: 0x818cf8,
        accentColor: 0x22d3ee,
        gloveColor: 0xc084fc,
        rewardSkill: null,
        rewardLabel: null,
        attacks: [
            {
                kind: 'left_hook',
                windupSec: 0.43,
                damage: 21,
                counterWindowSec: 0.52,
                bestAvoid: 'right',
                label: 'ROYAL FROST HOOK',
            },
            {
                kind: 'right_hook',
                windupSec: 0.43,
                damage: 21,
                counterWindowSec: 0.52,
                bestAvoid: 'left',
                label: 'GLACIER CROSS',
            },
            {
                kind: 'flurry',
                windupSec: 0.56,
                damage: 26,
                counterWindowSec: 0.8,
                bestAvoid: 'duck',
                label: 'BLIZZARD BARRAGE',
            },
            {
                kind: 'overhead_slam',
                windupSec: 0.62,
                damage: 28,
                counterWindowSec: 0.75,
                bestAvoid: 'duck',
                label: 'TITAN GLACIER SLAM',
            },
        ],
        phase2: {
            name: 'EMPRESS GLACIER: TRUE FORM',
            subtitle: 'Unbound Ice Queen!',
            revealTitle: 'SURPRISE! HER TRUE FORM!',
            bossTexture: 'empress_glacier_p2',
            maxHp: 220,
            startsWithArmor: false,
            primaryColor: 0x06b6d4,
            accentColor: 0x67e8f9,
            gloveColor: 0x22d3ee,
            idleCooldown: 0.42,
            targetHeight: 355,
            attacks: [
                {
                    kind: 'left_hook',
                    windupSec: 0.38,
                    damage: 22,
                    counterWindowSec: 0.48,
                    bestAvoid: 'right',
                    label: 'STARLIGHT HOOK L',
                },
                {
                    kind: 'right_hook',
                    windupSec: 0.38,
                    damage: 22,
                    counterWindowSec: 0.48,
                    bestAvoid: 'left',
                    label: 'STARLIGHT HOOK R',
                },
                {
                    kind: 'flurry',
                    windupSec: 0.48,
                    damage: 27,
                    counterWindowSec: 0.72,
                    bestAvoid: 'duck',
                    label: 'CRESCENT BLIZZARD',
                },
                {
                    kind: 'overhead_slam',
                    windupSec: 0.54,
                    damage: 30,
                    counterWindowSec: 0.7,
                    bestAvoid: 'duck',
                    label: 'ABSOLUTE ZERO SLAM',
                },
                {
                    kind: 'overhead_slam',
                    windupSec: 0.62,
                    damage: 32,
                    counterWindowSec: 0.72,
                    bestAvoid: 'duck',
                    label: 'AURORA CATACLYSM',
                    bossSignature: 'empress_aurora',
                },
            ],
        },
    },
];

export const DRAGON_ATTACKS: BossAttackDef[] = [
    {
        kind: 'left_hook',
        windupSec: 0.42,
        damage: 24,
        counterWindowSec: 0.55,
        bestAvoid: 'right',
        label: 'WYVERN CLAW L',
    },
    {
        kind: 'right_hook',
        windupSec: 0.42,
        damage: 24,
        counterWindowSec: 0.55,
        bestAvoid: 'left',
        label: 'WYVERN CLAW R',
    },
    {
        kind: 'overhead_slam',
        windupSec: 0.56,
        damage: 30,
        counterWindowSec: 0.72,
        bestAvoid: 'duck',
        label: 'TAIL CRUSH',
    },
    {
        kind: 'flurry',
        windupSec: 0.85,
        damage: 36,
        counterWindowSec: 0.9,
        bestAvoid: 'duck',
        label: 'GLACIAL ROAR',
        signature: 'spring_counter',
        mustParry: true,
    },
];
