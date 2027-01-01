/**
 * Snow Surprise: Boxing Rush — Front-facing pixel-art winter boxing boss rush
 * using PixiJS v8 sprites (processed via codixel) + patch-gg/pixelfx.
 */
import {
    Assets,
    Container,
    Graphics,
    Sprite,
    Text,
    TextStyle,
    Texture,
    type Application,
    type Ticker,
} from 'pixi.js';
import * as blizzardVortexFx from 'pixelfx/fx/ice/blizzard-vortex';
import * as frostNovaFx from 'pixelfx/fx/ice/frost-nova';
import * as iceShatterFx from 'pixelfx/fx/ice/ice-shatter';
import * as iceSpikesFx from 'pixelfx/fx/ice/ice-spikes';
import * as snowflakeBurstFx from 'pixelfx/fx/ice/snowflake-burst';
import * as fireRingFx from 'pixelfx/fx/fire/fire-ring';
import * as fireTornadoFx from 'pixelfx/fx/fire/fire-tornado';
import * as fireworkBurstFx from 'pixelfx/fx/explosions/firework-burst';
import * as holyPillarFx from 'pixelfx/fx/holy/holy-pillar';
import * as starFallFx from 'pixelfx/fx/arcane/star-fall';
import * as splashFx from 'pixelfx/fx/water/splash';
import * as runeCircleFx from 'pixelfx/fx/arcane/rune-circle';
import * as poofFx from 'pixelfx/fx/spawn/poof';
import * as bluntHitFx from 'pixelfx/fx/impacts/blunt-hit';
import * as critHitFx from 'pixelfx/fx/impacts/crit-hit';
import * as groundSlamFx from 'pixelfx/fx/impacts/ground-slam';
import * as heavyLandingFx from 'pixelfx/fx/impacts/heavy-landing';
import * as parryFx from 'pixelfx/fx/impacts/parry';
import * as cartoonPowFx from 'pixelfx/fx/explosions/cartoon-pow';
import * as smallExplosionFx from 'pixelfx/fx/explosions/small-explosion';
import * as confettiFx from 'pixelfx/fx/ui/confetti';
import * as exclamationFx from 'pixelfx/fx/ui/exclamation';
import * as uppercutFx from 'pixelfx/fx/melee/uppercut';
import * as divineShieldFx from 'pixelfx/fx/holy/divine-shield';
import * as timeStopFx from 'pixelfx/fx/arcane/time-stop';
import * as slowedFx from 'pixelfx/fx/status/slowed';
import * as frostBreathFx from 'pixelfx/fx/ice/frost-breath';
import { BOSSES, DRAGON_ATTACKS, type BossAttackDef, type BossDef } from './bosses.ts';
import { sfx } from './audio.ts';
import { PixelFxLayer, type DomainFxId } from './pixelFxLayer.ts';
import { createTouchController } from './touchControls.ts';
import type { Stage } from './stage.ts';
import RundotGameAPI from '@series-inc/rundot-game-sdk/api';
import { getRouteType, store, type BossDecision, type StolenSkillId } from '../state/store.ts';
import { clearCheckpoint, saveCheckpoint, type CheckpointData } from './save.ts';

export interface Scene {
    destroy(): void;
}

export type PunchDir = 'left' | 'right' | 'up';

export type PlayerAction =
    | 'dodge_left'
    | 'dodge_right'
    | 'guard'
    | 'jab_left'
    | 'jab_right'
    | 'jab_up'
    | 'skill_uppercut'
    | 'skill_spring'
    | 'skill_thermal'
    | 'skill_mint'
    | 'restart'
    | 'next_boss'
    | 'spare_boss'
    | 'eliminate_boss';

type BossPhaseState =
    | 'disguise'
    | 'reveal'
    | 'phase_shift'
    | 'idle'
    | 'windup'
    | 'strike'
    | 'open'
    | 'ko'
    | 'eliminate_dissolve';

// TEMPORARY TEST FLAG: set to true to jump straight to Empress Glacier Phase 2
const DEV_TEST_FINAL_PHASE = false;
// TEMPORARY TEST FLAG: set to true for one-hit kill on bosses
const DEV_ONE_HIT_KILL = false;
// TEMPORARY TEST FLAG: set to true so player HP never drops below 1 (cannot die)
const DEV_GOD_MODE = false;

const ACTION_LISTENERS = new Set<(action: PlayerAction) => void>();

let pendingCheckpoint: CheckpointData | null = null;

export function queueCheckpointResume(data: CheckpointData | null): void {
    pendingCheckpoint = data;
}

export function dispatchBoxingAction(action: PlayerAction): void {
    for (const fn of ACTION_LISTENERS) fn(action);
}

function getTex(alias: string): Texture {
    try {
        const tex = Assets.get<Texture>(alias);
        if (tex) {
            tex.source.scaleMode = 'nearest';
            return tex;
        }
    } catch {
        /* fallback */
    }
    return Texture.WHITE;
}

export function createBoxingScene(app: Application, stage: Stage): Scene {
    const world = new Container();
    stage.root.addChild(world);

    const bgLayer = new Container();
    const snowBackLayer = new Container();
    const bossLayer = new Container();
    const playerLayer = new Container();
    const fxFrontLayer = new Container();
    const uiWorldLayer = new Container();
    world.addChild(bgLayer, snowBackLayer, bossLayer, playerLayer, fxFrontLayer, uiWorldLayer);

    // PixelFX: snow sits behind bossLayer; combat bursts sit in fxFrontLayer
    const pixelFx = new PixelFxLayer(stage, snowBackLayer, fxFrontLayer);

    // Per-boss baked pixelcore domains (480x270) — 1 WebGL context for mobile safety
    const BOSS_DOMAINS: Record<
        string,
        { name: string; tex: string; fx: DomainFxId; p2Tex?: string; p2Fx?: DomainFxId }
    > = {
        chilly_champ: {
            name: 'ALPINE SNOWFIELD ARENA',
            tex: 'domain_chilly_champ',
            fx: 'chilly_champ',
        },
        jack_gift: {
            name: 'TWILIGHT TOYSHOP COURTYARD',
            tex: 'domain_jack_gift',
            fx: 'jack_gift',
        },
        coal_yeti: {
            name: 'EMBER-SPRING RIDGE',
            tex: 'domain_coal_yeti',
            fx: 'coal_yeti',
        },
        baron_peppermint: {
            name: 'MINT CASCADE GROTTO',
            tex: 'domain_baron_peppermint',
            fx: 'baron_peppermint',
        },
        empress_glacier: {
            name: 'GLACIAL AURORA CITADEL',
            tex: 'domain_empress_glacier',
            fx: 'empress_glacier',
            p2Tex: 'domain_empress_glacier_p2',
            p2Fx: 'empress_glacier_p2',
        },
    };
    const arenaCurr = new Sprite(getTex(BOSS_DOMAINS.chilly_champ.tex));
    arenaCurr.anchor.set(0.5);
    const arenaNext = new Sprite(getTex(BOSS_DOMAINS.chilly_champ.tex));
    arenaNext.anchor.set(0.5);
    arenaNext.alpha = 0;
    bgLayer.addChild(arenaCurr, arenaNext);

    // Boss Container + Sprites
    const bossContainer = new Container();
    const bossShadow = new Graphics();
    const disguiseSprite = new Sprite(Texture.WHITE);
    disguiseSprite.anchor.set(0.5, 1.0);

    const bossSprite = new Sprite(Texture.WHITE);
    bossSprite.anchor.set(0.5, 1.0);

    const BOSS_FOOT_OFFSET_Y: Record<string, number> = {
        snowman_disguise: 0,
        chilly_champ: 0,
        gift_disguise: 0,
        jack_gift: 0,
        campfire_disguise: -4,
        coal_yeti: -3,
        cocoa_disguise: -4,
        baron_peppermint: -3,
        snowglobe_disguise: -16,
        empress_glacier: 0,
        empress_glacier_p2: 0,
    };

    const ICE_PALETTE = ['#151a3d', '#212f6b', '#2c58aa', '#3a8bd8', '#62c8f4', '#a6ecff', '#dcfbff', '#ffffff'];
    const SNOW_DUST_PALETTE = ['#1e293b', '#334155', '#475569', '#64748b', '#94a3b8', '#cbd5e1', '#f1f5f9'];
    const SNOW_POOF_PALETTE = ['#334155', '#64748b', '#94a3b8', '#cbd5e1', '#e0f2fe', '#ffffff'];

    const GIFT_POOF_PALETTE = ['#3b0764', '#7e22ce', '#f43f5e', '#fbbf24', '#fef08a', '#ffffff'];
    const GIFT_DUST_PALETTE = ['#2e1065', '#4c1d95', '#7e22ce', '#c084fc', '#f472b6', '#fde047', '#fef9c3'];
    const GIFT_CONFETTI_PALETTE = ['#f43f5e', '#facc15', '#22c55e', '#38bdf8', '#a855f7', '#fb7185', '#fef08a'];
    const GIFT_FIREWORK_PALETTE = ['#4c0519', '#9f1239', '#e11d48', '#f43f5e', '#fb7185', '#fda4af', '#ffffff'];
    const GIFT_FIREWORK_CORE = ['#422006', '#713f12', '#a16207', '#eab308', '#facc15', '#fef08a', '#ffffff'];

    const FIRE_PALETTE = ['#4a1712', '#8a1f17', '#c9281f', '#f2561d', '#ff8a2a', '#ffc23d', '#ffe26b', '#fff3a6', '#ffffff'];
    const EMBER_DUST_PALETTE = ['#1c1917', '#292524', '#44403c', '#78350f', '#c2410c', '#f97316', '#fde68a'];

    const MINT_PALETTE = ['#042f2e', '#115e59', '#0f766e', '#14b8a6', '#2dd4bf', '#5eead4', '#ccfbf1', '#ffffff'];
    const MINT_STEAM_PALETTE = ['#134e4a', '#0f766e', '#2dd4bf', '#99f6e4', '#e0f2fe', '#ffffff'];

    const AURORA_PALETTE = ['#1e1b4b', '#312e81', '#6d28d9', '#06b6d4', '#22d3ee', '#a5f3fc', '#f5d0fe', '#ffffff'];

    /** Spawn grounded, boss-unique entrance effects strictly underneath bossLayer. */
    const spawnBossEntranceFx = (bossId: string, groundY: number, isPhase2 = false) => {
        if (bossId === 'chilly_champ') {
            pixelFx.spawn(frostNovaFx, 0.5, groundY, 1.85, { reach: 96, palette: ICE_PALETTE }, 'back');
            pixelFx.spawn(heavyLandingFx, 0.5, groundY, 1.4, { palette: SNOW_DUST_PALETTE, stone: '#64748b' }, 'back');
            pixelFx.spawn(poofFx, 0.5, groundY, 1.2, { palette: SNOW_POOF_PALETTE, stars: ['#bae6fd', '#e0f2fe', '#ffffff'] }, 'back');
            pixelFx.spawn(snowflakeBurstFx, 0.5, groundY, 1.35, { palette: ICE_PALETTE, count: 10 }, 'back');
        } else if (bossId === 'jack_gift') {
            const burstY = Math.max(0.28, groundY - 0.34);
            pixelFx.spawn(confettiFx, 0.5, groundY, 2.2, { palette: GIFT_CONFETTI_PALETTE }, 'back');
            pixelFx.spawn(fireworkBurstFx, 0.5, burstY, 2.1, { palette: GIFT_FIREWORK_PALETTE, core: GIFT_FIREWORK_CORE }, 'back');
            pixelFx.spawn(poofFx, 0.5, groundY, 1.25, { palette: GIFT_POOF_PALETTE, stars: ['#facc15', '#fef08a', '#ffffff'] }, 'back');
            pixelFx.spawn(heavyLandingFx, 0.5, groundY, 1.35, { palette: GIFT_DUST_PALETTE, stone: '#7e22ce' }, 'back');
        } else if (bossId === 'coal_yeti') {
            pixelFx.spawn(fireRingFx, 0.5, groundY, 1.9, { reach: 102, palette: FIRE_PALETTE }, 'back');
            pixelFx.spawn(groundSlamFx, 0.5, groundY, 1.75, { reach: 100, stone: '#3f353a' }, 'back');
            pixelFx.spawn(fireTornadoFx, 0.27, groundY, 1.45, { height: 64, palette: FIRE_PALETTE }, 'back');
            pixelFx.spawn(fireTornadoFx, 0.73, groundY, 1.45, { height: 64, flip: true, palette: FIRE_PALETTE }, 'back');
            pixelFx.spawn(heavyLandingFx, 0.5, groundY, 1.35, { palette: EMBER_DUST_PALETTE, stone: '#57534e' }, 'back');
        } else if (bossId === 'baron_peppermint') {
            pixelFx.spawn(runeCircleFx, 0.5, groundY, 1.75, { palette: MINT_PALETTE }, 'back');
            pixelFx.spawn(splashFx, 0.5, groundY, 1.55, { palette: MINT_PALETTE, stone: false }, 'back');
            pixelFx.spawn(iceSpikesFx, 0.5, groundY, 1.5, { reach: 80, height: 34, palette: MINT_PALETTE }, 'back');
            pixelFx.spawn(iceSpikesFx, 0.5, groundY, 1.5, { reach: 80, height: 34, flip: true, palette: MINT_PALETTE }, 'back');
            pixelFx.spawn(poofFx, 0.5, groundY, 1.2, { palette: MINT_STEAM_PALETTE, stars: ['#ef4444', '#ffffff', '#5eead4'] }, 'back');
        } else if (bossId === 'empress_glacier' && isPhase2) {
            pixelFx.spawn(holyPillarFx, 0.5, groundY, 2.2, { palette: AURORA_PALETTE, shafts: 9 }, 'back');
            pixelFx.spawn(starFallFx, 0.5, groundY, 2.0, { palette: AURORA_PALETTE }, 'back');
            pixelFx.spawn(frostNovaFx, 0.5, groundY, 2.3, { reach: 122, palette: AURORA_PALETTE }, 'back');
            pixelFx.spawn(runeCircleFx, 0.5, groundY, 2.1, { palette: AURORA_PALETTE }, 'back');
            pixelFx.spawn(iceSpikesFx, 0.5, groundY, 1.7, { reach: 100, height: 44, palette: AURORA_PALETTE }, 'back');
            pixelFx.spawn(iceSpikesFx, 0.5, groundY, 1.7, { reach: 100, height: 44, flip: true, palette: AURORA_PALETTE }, 'back');
            pixelFx.spawn(blizzardVortexFx, 0.26, groundY, 1.85, { height: 64, palette: AURORA_PALETTE }, 'back');
            pixelFx.spawn(blizzardVortexFx, 0.74, groundY, 1.85, { height: 64, palette: AURORA_PALETTE }, 'back');
            pixelFx.spawn(snowflakeBurstFx, 0.5, groundY, 1.7, { palette: AURORA_PALETTE, count: 14 }, 'back');
        } else {
            pixelFx.spawn(holyPillarFx, 0.5, groundY, 2.0, { palette: ICE_PALETTE, shafts: 7 }, 'back');
            pixelFx.spawn(frostNovaFx, 0.5, groundY, 2.1, { reach: 112, palette: ICE_PALETTE }, 'back');
            pixelFx.spawn(runeCircleFx, 0.5, groundY, 1.9, { palette: ICE_PALETTE }, 'back');
            pixelFx.spawn(iceSpikesFx, 0.5, groundY, 1.6, { reach: 92, height: 38, palette: ICE_PALETTE }, 'back');
            pixelFx.spawn(iceSpikesFx, 0.5, groundY, 1.6, { reach: 92, height: 38, flip: true, palette: ICE_PALETTE }, 'back');
            pixelFx.spawn(snowflakeBurstFx, 0.5, groundY, 1.5, { palette: ICE_PALETTE, count: 12 }, 'back');
        }
    };

    const bossAuraGfx = new Graphics();
    const bossShieldGfx = new Graphics();
    const weakTargetGfx = new Graphics();
    const telegraphGfx = new Graphics();
    bossContainer.addChild(bossShadow, bossAuraGfx, disguiseSprite, bossSprite, bossShieldGfx, weakTargetGfx, telegraphGfx);
    bossLayer.addChild(bossContainer);

    // Player Foreground Gloves
    const playerContainer = new Container();
    const playerAuraGfx = new Graphics();
    const gloveTex = getTex('player_glove');
    const playerGloveL = new Sprite(gloveTex);
    playerGloveL.anchor.set(0.5);
    playerGloveL.scale.set(-2.5, 2.5); // Mirrored for left hand

    const playerGloveR = new Sprite(gloveTex);
    playerGloveR.anchor.set(0.5);
    playerGloveR.scale.set(2.5, 2.5);

    playerContainer.addChild(playerAuraGfx, playerGloveL, playerGloveR);
    playerLayer.addChild(playerContainer);

    const telegraphText = new Text({
        text: '',
        style: new TextStyle({
            fontFamily: 'IBM Plex Sans, sans-serif',
            fontSize: 32,
            fontWeight: '900',
            fill: '#fde047',
            stroke: { color: '#050814', width: 7 },
        }),
    });
    telegraphText.anchor.set(0.5);
    uiWorldLayer.addChild(telegraphText);

    // Floating hit popups
    const popups: { text: Text; vy: number; life: number }[] = [];
    const spawnPopup = (label: string, color: string, x: number, y: number, size = 30) => {
        const t = new Text({
            text: label,
            style: new TextStyle({
                fontFamily: 'IBM Plex Sans, sans-serif',
                fontSize: size,
                fontWeight: '900',
                fill: color,
                stroke: { color: '#050814', width: 7 },
            }),
        });
        t.anchor.set(0.5);
        t.position.set(x, y);
        uiWorldLayer.addChild(t);
        popups.push({ text: t, vy: -95, life: 0.75 });
    };

    const fxSprites: { sprite: Sprite; life: number; maxLife: number; vy: number }[] = [];
    const spawnFxSprite = (alias: string, x: number, y: number, size = 180, vy = -40) => {
        const tex = getTex(alias);
        if (!tex || tex === Texture.WHITE) return;
        const s = new Sprite(tex);
        s.anchor.set(0.5);
        const scale = tex.height > 1 ? size / tex.height : 2.5;
        s.scale.set(scale);
        s.position.set(x, y);
        fxFrontLayer.addChild(s);
        fxSprites.push({ sprite: s, life: 0.36, maxLife: 0.36, vy });
    };

    const BOSS_KO_DATA: Record<
        string,
        { hit: string; down: string; debris: number[]; targetH?: number }
    > = {
        chilly_champ: {
            hit: 'ko_hit_chilly_champ',
            down: 'ko_chilly_champ',
            debris: [0xffffff, 0xe0f2fe, 0x38bdf8, 0xef4444],
        },
        jack_gift: {
            hit: 'ko_hit_jack_gift',
            down: 'ko_jack_gift',
            debris: [0xf43f5e, 0xfbbf24, 0x38bdf8, 0xa855f7],
        },
        coal_yeti: {
            hit: 'ko_hit_coal_yeti',
            down: 'ko_coal_yeti',
            debris: [0x334155, 0x64748b, 0xf97316, 0xfacc15],
        },
        baron_peppermint: {
            hit: 'ko_hit_baron_peppermint',
            down: 'ko_baron_peppermint',
            debris: [0xef4444, 0xffffff, 0x2dd4bf, 0xfda4af],
        },
        empress_glacier: {
            hit: 'ko_hit_empress_glacier',
            down: 'ko_empress_glacier',
            debris: [0xe0f2fe, 0x7dd3fc, 0x38bdf8, 0xc084fc],
            targetH: 315,
        },
    };

    const pixelDebris: {
        gfx: Graphics;
        vx: number;
        vy: number;
        life: number;
        maxLife: number;
        floorY: number;
    }[] = [];
    const spawnPixelDebris = (
        x: number,
        y: number,
        colors: number[],
        count: number,
        floorY: number
    ) => {
        for (let i = 0; i < count; i++) {
            const size = 6 + Math.floor(Math.random() * 8);
            const color = colors[Math.floor(Math.random() * colors.length)];
            const g = new Graphics();
            g.rect(-size / 2, -size / 2, size, size).fill({ color });
            g.position.set(x + (Math.random() - 0.5) * 90, y + (Math.random() - 0.5) * 60);
            fxFrontLayer.addChild(g);
            pixelDebris.push({
                gfx: g,
                vx: (Math.random() - 0.5) * 520,
                vy: -220 - Math.random() * 340,
                life: 0.9 + Math.random() * 0.55,
                maxLife: 1.45,
                floorY,
            });
        }
    };

    const setBossCustomSprite = (alias: string, targetH = 310) => {
        const tex = getTex(alias);
        if (!tex || tex === Texture.WHITE) return false;
        bossSprite.texture = tex;
        bossSprite.scale.set(tex.height > 1 ? targetH / tex.height : 2.75);
        bossSprite.position.set(0, 0);
        return true;
    };

    // Simulation state
    let bossIdx = 0;
    let bossDef: BossDef = BOSSES[0];
    let bossPhase: 1 | 2 = 1;
    let phaseSwapped = false;
    let dragonActive = false;
    const DRAGON_MAX_HP = 220;
    let bossHp = bossDef.maxHp;
    let bossEnergy = 0;
    let lastSyncedBossEnergy = -1;
    let bossArmor = bossDef.startsWithArmor;
    let bossState: BossPhaseState = 'disguise';
    let stateTimer = 0;
    let koElapsed = 0;
    let koDuration = 1.8;
    let koFxStep = 0;
    let pendingKoHud: Parameters<typeof syncHud>[0] | null = null;
    let respawnTimer = 0;
    let simTime = 0;
    let bufferedAction: PlayerAction | null = null;
    let bufferTimer = 0;
    const idleCooldown = 0.85;
    let currentAttack: BossAttackDef | null = null;
    let bossHitFlash = 0;
    let bossShake = 0;

    const activePhase2 = () => (bossPhase === 2 && bossDef.phase2 ? bossDef.phase2 : null);
    const activeMaxHp = () => (dragonActive ? DRAGON_MAX_HP : (activePhase2()?.maxHp ?? bossDef.maxHp));
    const activeAttacks = () => (dragonActive ? DRAGON_ATTACKS : (activePhase2()?.attacks ?? bossDef.attacks));
    const activeBossSignatureAttack = (): BossAttackDef | null => {
        const list = activeAttacks();
        const sigs = list.filter((a) => Boolean(a.signature || a.bossSignature));
        if (bossPhase === 2 && !dragonActive && bossDef.id === 'empress_glacier') {
            // 50/50: her own signature skill OR the original random pick from Phase 2 skills
            if (sigs.length > 0 && Math.random() < 0.5) {
                return sigs[Math.floor(Math.random() * sigs.length)];
            }
            const normals = list.filter((a) => !a.signature && !a.bossSignature);
            if (normals.length > 0) {
                return normals[Math.floor(Math.random() * normals.length)];
            }
        }
        if (sigs.length > 0) return sigs[Math.floor(Math.random() * sigs.length)];
        const heavy = list.find((a) => a.kind === 'flurry' || a.kind === 'overhead_slam');
        return heavy ?? list[list.length - 1] ?? null;
    };
    const activeBossSignatureLabel = (): string => {
        const list = activeAttacks();
        const sig = list.find((a) => Boolean(a.signature || a.bossSignature));
        if (sig) return sig.label.replace(/ [LR]$/, '');
        const heavy = list.find((a) => a.kind === 'flurry' || a.kind === 'overhead_slam');
        return heavy?.label ?? 'SIGNATURE';
    };
    const activeBossTexture = () =>
        dragonActive ? 'boss_dragon' : (activePhase2()?.bossTexture ?? bossDef.bossTexture);
    const activeBossName = () => (dragonActive ? 'GLACIAL WYVERN' : (activePhase2()?.name ?? bossDef.name));
    const activeBossSubtitle = () =>
        dragonActive
            ? 'Awakened Dragon'
            : bossState === 'disguise'
              ? bossDef.disguiseLabel
              : (activePhase2()?.subtitle ?? bossDef.surpriseTitle);

    let playerHp = 100;
    const playerMaxHp = 100;
    const maxStamina = 5;
    let stamina = maxStamina;
    let lastSyncedStamina = maxStamina;
    let exhaustedTimer = 0;
    let frostMeter = 25;
    let combo = 0;
    let score = 0;
    let runTimeSec = 0;
    let activeDomainName = BOSS_DOMAINS.chilly_champ.name;
    let domainFade = 1;
    let firstDomainLoad = true;
    const DOMAIN_FADE_SEC = 0.85;
    let unlockedSkills: StolenSkillId[] = [];
    let bossDecisions: Record<string, BossDecision> = {};
    const SPARE_DIALOGUES: Record<string, string> = {
        chilly_champ: 'Chilly Champ tips his snowman hat: "Fair match, champ! I’ll guard your back."',
        jack_gift: 'Jack-in-the-Gift bows out of his box: "No hard springs! Have a merry gift!"',
        coal_yeti: 'Coal-Crusher Yeti grins warmly: "You spared this old furnace. Respect!"',
        baron_peppermint: 'Baron Peppermint salutes: "Sweet mercy! The kingdom owes you a mint."',
    };

    const setArenaDomain = (texKey: string, fxId: DomainFxId, name: string, instant = false) => {
        activeDomainName = name;
        pixelFx.setDomain(fxId);
        const targetTex = getTex(texKey);
        if (instant || arenaCurr.texture === targetTex) {
            arenaCurr.texture = targetTex;
            arenaNext.alpha = 0;
            domainFade = 1;
        } else {
            arenaNext.texture = targetTex;
            arenaNext.alpha = 0;
            domainFade = 0;
        }
    };

    // Player pose & commitment timers (no instant cancels, no mash spam)
    let dodgeDir: -1 | 0 | 1 = 0;
    let dodgeTimer = 0;
    let dodgeCooldown = 0;
    let guardTimer = 0;
    let guardCooldown = 0;
    let springCounterTimer = 0;
    let mintSlowTimer = 0;
    let playerChillTimer = 0;
    let bossCoilGuardTimer = 0;
    let jabSide: 'L' | 'R' | null = null;
    let jabDir: PunchDir | null = null;
    let jabTimer = 0;
    let jabCooldown = 0;
    let playerHitFlash = 0;

    // Directional punch & boss dodge state
    let bossWeakDir: PunchDir = 'left';
    let bossDodgeTimer = 0;
    let bossDodgeOffsetX = 0;
    let bossDodgeOffsetY = 0;
    const heldKeys = new Set<string>();
    const pickWeakDir = (): PunchDir => {
        const dirs: PunchDir[] = ['left', 'right', 'up'];
        return dirs[Math.floor(Math.random() * dirs.length)];
    };
    const weakDirLabel = (d: PunchDir) =>
        d === 'left'
            ? '<< HIT LEFT! [←+J]'
            : d === 'right'
              ? 'HIT RIGHT! [→+J] >>'
              : '^^ HIT UP! [↑+J] ^^';

    // Juice: trauma shake + hit-stop
    let trauma = 0;
    let hitStopTimer = 0;
    let shakeTime = 0;

    const addTrauma = (amount: number) => {
        trauma = Math.min(1, trauma + amount);
    };

    const triggerHitStop = (sec: number) => {
        hitStopTimer = Math.max(hitStopTimer, sec);
    };

    const syncHud = (extra: Partial<ReturnType<typeof store.get>> = {}) => {
        const best = Math.max(store.get().bestScore, score);
        if (best > store.get().bestScore) {
            try {
                RundotGameAPI?.appStorage?.setItem?.('snow_surprise_best', String(best))?.catch(() => {});
            } catch {
                /* ignore */
            }
        }
        store.patch({
            bossIndex: bossIdx,
            bossName: activeBossName(),
            bossSubtitle: activeBossSubtitle(),
            bossHp: Math.max(0, Math.round(bossHp)),
            bossMaxHp: activeMaxHp(),
            bossEnergy: Math.min(100, Math.round(bossEnergy)),
            bossEnergySkill: activeBossSignatureLabel(),
            bossArmor,
            bossCoilGuardActive: bossCoilGuardTimer > 0,
            bossPhase,
            playerHp: Math.max(0, Math.round(playerHp)),
            playerMaxHp,
            stamina: Math.floor(stamina),
            maxStamina,
            exhausted: exhaustedTimer > 0,
            dodgeReady: exhaustedTimer <= 0 && dodgeCooldown <= 0 && stamina >= 1,
            guardReady: exhaustedTimer <= 0 && guardCooldown <= 0 && stamina >= 1,
            jabReady: exhaustedTimer <= 0 && jabCooldown <= 0 && (bossState === 'open' || stamina >= 1),
            springActive: springCounterTimer > 0,
            mintSlowActive: mintSlowTimer > 0,
            playerChillActive: playerChillTimer > 0,
            frostMeter: Math.min(100, Math.round(frostMeter)),
            combo,
            score,
            bestScore: best,
            runTimeSec,
            domainName: activeDomainName,
            unlockedSkills: [...unlockedSkills],
            ...extra,
        });
    };

    const layoutArena = () => {
        const w = stage.designWidth();
        const h = stage.height;
        const s = stage.scale();
        // Cover the full viewport height on portrait mobile so there are no black bars above/below the arena
        const fullH = Math.max(h, app.screen.height / s);
        const centerY = (app.screen.height * 0.5 - stage.root.y) / s;
        const scale = Math.max(w / 480, fullH / 270);
        arenaCurr.scale.set(scale);
        arenaCurr.position.set(w / 2, centerY);
        arenaNext.scale.set(scale);
        arenaNext.position.set(w / 2, centerY);
    };

    const syncBossSprites = () => {
        const isDisguise = bossState === 'disguise';
        disguiseSprite.visible = isDisguise;
        bossSprite.visible = !isDisguise;

        if (isDisguise) {
            const dTex = getTex(bossDef.disguiseTexture);
            disguiseSprite.texture = dTex;
            const dScale = dTex.height > 1 ? 210 / dTex.height : 2.8;
            disguiseSprite.scale.set(dScale);
            const footY = BOSS_FOOT_OFFSET_Y[bossDef.disguiseTexture] ?? 0;
            disguiseSprite.position.set(0, footY);
            bossShadow.clear();
            bossShadow.ellipse(0, footY + 4, 76, 16).fill({ color: 0x020617, alpha: 0.62 });
            bossShieldGfx.visible = false;
            bossAuraGfx.clear();
        } else {
            const texKey = bossPhase === 2 && phaseSwapped ? activeBossTexture() : bossDef.bossTexture;
            const bTex = getTex(texKey);
            bossSprite.texture = bTex;
            const p2 = activePhase2();
            const targetH = dragonActive
                ? 400
                : p2 && phaseSwapped
                  ? (p2.targetHeight ?? 355)
                  : bossDef.id === 'empress_glacier'
                    ? 340
                    : 310;
            const bScale = bTex.height > 1 ? targetH / bTex.height : 2.75;
            bossSprite.scale.set(bScale);
            const footY = BOSS_FOOT_OFFSET_Y[texKey] ?? 0;
            bossSprite.position.set(0, footY);
            bossShadow.clear();
            bossShadow.ellipse(0, footY + 4, 114, 22).fill({ color: 0x020617, alpha: 0.62 });
            bossSprite.tint = bossHitFlash > 0 ? 0xff9999 : 0xffffff;

            bossShieldGfx.clear();
            bossShieldGfx.visible = bossArmor;
            if (bossArmor) {
                bossShieldGfx
                    .rect(-135, footY - 325, 270, 325)
                    .fill({ color: 0x38bdf8, alpha: 0.16 })
                    .stroke({ color: 0x7dd3fc, width: 5 });
            }
        }
    };

    const clearTransientFx = () => {
        pixelFx.clearFx();
        for (const fx of fxSprites) fx.sprite.destroy();
        fxSprites.length = 0;
        for (const p of popups) p.text.destroy();
        popups.length = 0;
        for (const d of pixelDebris) d.gfx.destroy();
        pixelDebris.length = 0;
    };

    const startBoss = (index: number) => {
        bossIdx = index;
        bossDef = BOSSES[index];
        bossPhase = 1;
        phaseSwapped = false;
        dragonActive = false;
        const dom = BOSS_DOMAINS[bossDef.id] ?? BOSS_DOMAINS.chilly_champ;
        setArenaDomain(dom.tex, dom.fx, dom.name, firstDomainLoad);
        firstDomainLoad = false;
        const testFinal = DEV_TEST_FINAL_PHASE && index === BOSSES.length - 1;
        bossHp = testFinal ? 1 : bossDef.maxHp;
        bossEnergy = 0;
        lastSyncedBossEnergy = -1;
        bossArmor = testFinal ? false : bossDef.startsWithArmor;
        if (testFinal) {
            unlockedSkills = ['icicle_uppercut', 'spring_counter', 'thermal_dash', 'peppermint_slow'];
            frostMeter = 100;
        } else if (DEV_ONE_HIT_KILL) {
            frostMeter = 100;
        }
        bossState = 'disguise';
        stateTimer = 1.05;
        currentAttack = null;
        bossHitFlash = 0;
        bossShake = 0;
        koElapsed = 0;
        koFxStep = 0;
        pendingKoHud = null;
        bossSprite.tint = 0xffffff;
        bossContainer.rotation = 0;
        bossContainer.scale.set(1, 1);
        bossContainer.alpha = 1;
        telegraphText.text = '';
        telegraphGfx.clear();
        clearTransientFx();
        bufferedAction = null;
        bufferTimer = 0;
        syncBossSprites();
        syncHud({
            runStatus: 'intro',
            bannerText: `ROUND ${index + 1}: ${bossDef.disguiseLabel}`,
            newlyStolenSkill: null,
        });
    };

    const resetCombatState = () => {
        playerHp = playerMaxHp;
        stamina = maxStamina;
        lastSyncedStamina = maxStamina;
        exhaustedTimer = 0;
        frostMeter = 25;
        combo = 0;
        respawnTimer = 0;
        dodgeDir = 0;
        dodgeTimer = 0;
        dodgeCooldown = 0;
        guardTimer = 0;
        guardCooldown = 0;
        springCounterTimer = 0;
        mintSlowTimer = 0;
        playerChillTimer = 0;
        bossCoilGuardTimer = 0;
        jabSide = null;
        jabDir = null;
        jabTimer = 0;
        jabCooldown = 0;
        bossDodgeTimer = 0;
        bossDodgeOffsetX = 0;
        bossDodgeOffsetY = 0;
        bossWeakDir = pickWeakDir();
        clearTransientFx();
        bufferedAction = null;
        bufferTimer = 0;
    };

    const resetRun = () => {
        pendingCheckpoint = null;
        score = 0;
        runTimeSec = 0;
        unlockedSkills = [];
        bossDecisions = {};
        void clearCheckpoint();
        resetCombatState();
        startBoss(DEV_TEST_FINAL_PHASE ? BOSSES.length - 1 : 0);
    };

    const respawnCurrentBoss = () => {
        resetCombatState();
        startBoss(bossIdx);
    };

    const submitLeaderboardSafe = (finalScore: number) => {
        try {
            const fn = RundotGameAPI?.leaderboard?.submitScore as unknown as
                | ((payload: { score: number; duration: number }) => Promise<void>)
                | undefined;
            fn?.({ score: finalScore, duration: Math.round(runTimeSec) })?.catch(() => {});
        } catch {
            /* ignore when offline or outside host */
        }
    };

    const triggerBossDodge = (incomingDir: PunchDir) => {
        bossDodgeTimer = 0.28;
        if (incomingDir === 'left') {
            bossDodgeOffsetX = 95;
            bossDodgeOffsetY = 0;
        } else if (incomingDir === 'right') {
            bossDodgeOffsetX = -95;
            bossDodgeOffsetY = 0;
        } else {
            bossDodgeOffsetX = 0;
            bossDodgeOffsetY = -42;
        }
        sfx.dodge();
        const hint =
            bossWeakDir === 'left'
                ? '←+J'
                : bossWeakDir === 'right'
                  ? '→+J'
                  : '↑+J';
        spawnPopup(`DODGED! TRY ${hint}`, '#93c5fd', stage.designWidth() / 2, stage.height * 0.42, 26);
    };

    const damageBoss = (amount: number, isCrit: boolean, isSkill = false, dir?: PunchDir) => {
        if (
            bossState === 'disguise' ||
            bossState === 'reveal' ||
            bossState === 'phase_shift' ||
            bossState === 'ko'
        ) {
            return;
        }

        if (!isSkill && dir && dir !== bossWeakDir && !DEV_ONE_HIT_KILL) {
            triggerBossDodge(dir);
            return;
        }

        const getBossCenterY = () => {
            const h = stage.height || 720;
            const cy = h * 0.74;
            const footY = BOSS_FOOT_OFFSET_Y[activeBossTexture()] ?? 0;
            const spriteH = bossSprite.visible && bossSprite.height > 10 ? bossSprite.height : 320;
            return Math.max(0.25, Math.min(0.68, (cy + footY - spriteH * 0.5) / h));
        };
        const hitY = getBossCenterY();

        if (bossArmor && !isSkill && !DEV_ONE_HIT_KILL) {
            sfx.armorClang();
            addTrauma(0.18);
            pixelFx.spawn(parryFx, 0.5, hitY, 0.45, { palette: ICE_PALETTE });
            pixelFx.spawn(snowflakeBurstFx, 0.5, hitY, 0.42, { palette: ICE_PALETTE });
            spawnPopup('BLOCKED!', '#7dd3fc', stage.designWidth() / 2 + (Math.random() - 0.5) * 40, stage.height * Math.max(0.22, hitY - 0.14), 26);
            bossShake = 0.2;
            return;
        }

        if (bossCoilGuardTimer > 0 && !isSkill && !DEV_ONE_HIT_KILL) {
            bossCoilGuardTimer = 0;
            sfx.parry();
            addTrauma(0.22);
            pixelFx.spawn(parryFx, 0.5, hitY, 0.55);
            spawnFxSprite('fx_spring_parry', stage.designWidth() / 2, stage.height * hitY, 190, -25);
            bossShake = 0.24;
            return;
        }

        const effectiveAmount = DEV_ONE_HIT_KILL ? Math.max(amount, bossHp) : amount;
        bossHp = Math.max(0, bossHp - effectiveAmount);
        bossEnergy = Math.min(100, bossEnergy + (isSkill ? 5 : 8));
        bossHitFlash = 0.12;
        bossShake = isCrit ? 0.3 : 0.15;
        if (isCrit || isSkill) combo += 1;
        const frostGain = isSkill ? 0 : isCrit ? 14 : 3;
        frostMeter = Math.min(100, frostMeter + frostGain);
        score += Math.round(amount * (1 + combo * 0.1));
        syncBossSprites();

        if (isCrit) {
            sfx.hit(true);
            triggerHitStop(0.055);
            addTrauma(0.45);
            pixelFx.spawn(critHitFx, 0.5, hitY, 0.55);
            spawnPopup(`CRIT -${amount}!`, '#fde047', stage.designWidth() / 2 + (Math.random() - 0.5) * 80, stage.height * Math.max(0.22, hitY - 0.12), 34);
        } else {
            sfx.hit(false);
            triggerHitStop(0.02);
            addTrauma(0.14);
            pixelFx.spawn(bluntHitFx, 0.5, hitY, 0.35);
        }

        if (bossHp <= 0) {
            if (bossPhase === 1 && bossDef.phase2) {
                bossState = 'phase_shift';
                stateTimer = 1.65;
                phaseSwapped = false;
                currentAttack = null;
                telegraphText.text = '';
                telegraphGfx.clear();
                score += 300;
                sfx.armorBreak();
                addTrauma(0.65);
                triggerHitStop(0.09);
                pixelFx.spawn(snowflakeBurstFx, 0.5, 0.74, 1.1, { palette: AURORA_PALETTE });
                syncHud({
                    runStatus: 'intro',
                    bannerText: 'HER SUIT IS BREAKING...!',
                });
                return;
            }

            currentAttack = null;
            telegraphText.text = '';
            telegraphGfx.clear();

            if (bossDef.rewardSkill && !unlockedSkills.includes(bossDef.rewardSkill)) {
                unlockedSkills.push(bossDef.rewardSkill);
            }

            if (bossIdx >= BOSSES.length - 1) {
                // Final boss (Empress Glacier Phase 2): auto-route ending from prior Spare/Eliminate decisions
                const route = getRouteType(bossDecisions);
                if (route === 'all_eliminate' && !dragonActive) {
                    // Finish End secret finale: Empress falls, her dragon grows giant and attacks
                    dragonActive = true;
                    bossHp = DRAGON_MAX_HP;
                    bossEnergy = 0;
                    bossArmor = false;
                    bossState = 'phase_shift';
                    phaseSwapped = true;
                    stateTimer = 1.4;
                    playerHp = Math.min(playerMaxHp, playerHp + 20);
                    frostMeter = Math.min(100, frostMeter + 35);
                    stamina = maxStamina;
                    exhaustedTimer = 0;
                    lastSyncedStamina = Math.floor(stamina);
                    bossHitFlash = 0;
                    score += 500;
                    sfx.armorBreak();
                    sfx.bell();
                    addTrauma(0.85);
                    triggerHitStop(0.1);
                    pixelFx.spawn(snowflakeBurstFx, 0.5, 0.55, 1.3, { palette: AURORA_PALETTE });
                    pixelFx.spawn(exclamationFx, 0.5, 0.2, 0.9);
                    syncBossSprites();
                    syncHud({
                        runStatus: 'intro',
                        bannerText: 'HER DRAGON AWAKENS!',
                    });
                    return;
                }
                const timeBonus = Math.max(0, Math.round(300 - runTimeSec)) * 10;
                score += 5000 + timeBonus;
                submitLeaderboardSafe(score);
                void clearCheckpoint();
                koElapsed = 0;
                koFxStep = 0;
                let outroActive: 'spare_empress' | 'finish_empress' | 'finish_all' = 'finish_empress';
                let defeatBanner = `${bossDef.name} DEFEATED!`;
                if (route === 'all_spare') {
                    bossState = 'ko';
                    koDuration = 2.6;
                    sfx.bell();
                    pixelFx.spawn(snowflakeBurstFx, 0.5, 0.42, 1.1, { palette: AURORA_PALETTE });
                    outroActive = 'spare_empress';
                } else if (route === 'all_eliminate') {
                    bossState = 'eliminate_dissolve';
                    koDuration = 2.8;
                    sfx.armorBreak();
                    addTrauma(0.8);
                    triggerHitStop(0.12);
                    // Dissolve both dragon and queen into snowflakes
                    pixelFx.spawn(snowflakeBurstFx, 0.5, 0.42, 1.4, { palette: AURORA_PALETTE });
                    pixelFx.spawn(snowflakeBurstFx, 0.5, 0.6, 1.2);
                    outroActive = 'finish_all';
                    defeatBanner = 'GLACIAL WYVERN DEFEATED!';
                } else {
                    bossState = 'ko';
                    koDuration = 2.6;
                    sfx.ko();
                    addTrauma(0.6);
                    triggerHitStop(0.09);
                    pixelFx.spawn(snowflakeBurstFx, 0.5, 0.42, 1.1);
                }
                stateTimer = koDuration;
                pendingKoHud = {
                    bossDecisions: { ...bossDecisions },
                    hasCheckpoint: false,
                    runStatus: 'victory',
                    outroActive,
                    bannerText: '',
                    newlyStolenSkill: null,
                };
                syncHud({
                    bossDecisions: { ...bossDecisions },
                    hasCheckpoint: false,
                    runStatus: 'fighting',
                    bannerText: defeatBanner,
                    newlyStolenSkill: null,
                });
            } else {
                bossState = 'ko';
                koElapsed = 0;
                koDuration = 1.4;
                koFxStep = 0;
                stateTimer = koDuration;
                score += 400;
                const healAmount = Math.round(playerMaxHp / 4);
                playerHp = Math.min(playerMaxHp, playerHp + healAmount);
                sfx.ko();
                addTrauma(0.75);
                triggerHitStop(0.11);
                pendingKoHud = {
                    runStatus: 'boss_choice',
                    bannerText: `${bossDef.name} DEFEATED!`,
                    newlyStolenSkill: bossDef.rewardLabel,
                };
                syncHud({
                    runStatus: 'fighting',
                    bannerText: '',
                });
            }
        } else {
            syncHud();
        }
    };

    const handleAction = (action: PlayerAction) => {
        const status = store.get().runStatus;
        if (action === 'restart') {
            resetRun();
            return;
        }
        if (action === 'next_boss') {
            if (status === 'boss_ko' && bossIdx < BOSSES.length - 1) {
                startBoss(bossIdx + 1);
            }
            return;
        }
        if (action === 'spare_boss' || action === 'eliminate_boss') {
            if (status !== 'boss_choice' || bossIdx >= BOSSES.length - 1) return;
            const decision: BossDecision = action === 'spare_boss' ? 'spare' : 'eliminate';
            bossDecisions = { ...bossDecisions, [bossDef.id]: decision };
            void saveCheckpoint({
                currentBossIndex: bossIdx + 1,
                bossDecisions,
                unlockedSkills: [...unlockedSkills],
                score,
                runTimeSec,
                playerHp,
                frostMeter,
                savedAt: Date.now(),
            });
            if (decision === 'spare') {
                sfx.bell();
                bossContainer.alpha = 1;
                syncHud({
                    bossDecisions: { ...bossDecisions },
                    hasCheckpoint: true,
                    runStatus: 'boss_ko',
                    bannerText: SPARE_DIALOGUES[bossDef.id] ?? `${bossDef.name} SPARED!`,
                    newlyStolenSkill: bossDef.rewardLabel,
                });
            } else {
                // Final punch + snowflake dissolve before showing the Soul card
                jabSide = 'R';
                jabDir = 'up';
                jabTimer = 0.24;
                sfx.hit(true);
                sfx.armorBreak();
                addTrauma(0.75);
                triggerHitStop(0.1);
                bossState = 'eliminate_dissolve';
                koElapsed = 0;
                koDuration = 1.15;
                koFxStep = 0;
                bossContainer.alpha = 1;
                pendingKoHud = {
                    bossDecisions: { ...bossDecisions },
                    hasCheckpoint: true,
                    runStatus: 'boss_ko',
                    bannerText: `${bossDef.name} ELIMINATED!`,
                    newlyStolenSkill: bossDef.rewardLabel,
                };
                syncHud({
                    bossDecisions: { ...bossDecisions },
                    hasCheckpoint: true,
                    runStatus: 'fighting',
                    bannerText: '',
                });
            }
            return;
        }
        if (status !== 'fighting') return;
        if (bossState === 'ko' || bossState === 'eliminate_dissolve' || bossState === 'phase_shift' || bossState === 'disguise' || bossState === 'reveal') return;

        // Helper: commit check (no instant cancels between dodge/guard/jab)
        const isBusy = dodgeTimer > 0 || guardTimer > 0 || jabTimer > 0;
        const spendStamina = (cost: number) => {
            stamina = Math.max(0, stamina - cost);
            if (stamina <= 0.01) {
                stamina = 0;
                exhaustedTimer = 1.1;
            }
            lastSyncedStamina = Math.floor(stamina);
            syncHud();
        };

        if (action === 'dodge_left' || action === 'dodge_right') {
            if (exhaustedTimer > 0 || isBusy || dodgeCooldown > 0 || stamina < 1) {
                if (isBusy || dodgeCooldown > 0) { bufferedAction = action; bufferTimer = 0.14; }
                return;
            }
            dodgeDir = action === 'dodge_left' ? -1 : 1;
            dodgeTimer = 0.36;
            dodgeCooldown = 0.58; // 0.36s active + 0.22s recovery
            sfx.dodge();
            spendStamina(1);
        } else if (action === 'guard') {
            if (exhaustedTimer > 0 || isBusy || guardCooldown > 0 || stamina < 1) {
                if (isBusy || guardCooldown > 0) { bufferedAction = action; bufferTimer = 0.14; }
                return;
            }
            guardTimer = 0.42;
            guardCooldown = 0.7; // 0.42s active + 0.28s recovery
            sfx.block();
            spendStamina(1);
        } else if (action === 'jab_left' || action === 'jab_right' || action === 'jab_up') {
            if (exhaustedTimer > 0 || isBusy || jabCooldown > 0) {
                if (isBusy || jabCooldown > 0) { bufferedAction = action; bufferTimer = 0.14; }
                return;
            }
            const isCrit = bossState === 'open';
            if (!isCrit && stamina < 1) return;
            jabDir = action === 'jab_left' ? 'left' : action === 'jab_right' ? 'right' : 'up';
            jabSide = action === 'jab_left' ? 'L' : 'R';
            jabTimer = 0.22;
            jabCooldown = playerChillTimer > 0 ? 0.5 : 0.38; // Mint chill slows jab recovery briefly
            sfx.jab();
            const baseDmg = isCrit ? (mintSlowTimer > 0 ? 27 : 18) : 3;
            if (!isCrit) spendStamina(1);
            damageBoss(baseDmg, isCrit, false, jabDir);
        } else if (action === 'skill_uppercut') {
            if (!unlockedSkills.includes('icicle_uppercut') || frostMeter < 40) return;
            frostMeter -= 40;
            jabSide = 'R';
            jabTimer = 0.24;
            sfx.skillUppercut();
            pixelFx.spawn(iceShatterFx, 0.5, 0.42, 0.8);
            spawnFxSprite('fx_icicle_uppercut', stage.designWidth() / 2, stage.height * 0.46, 220, -90);
            if (bossArmor || bossState === 'windup') {
                bossArmor = false;
                syncBossSprites();
                sfx.armorBreak();
                bossState = 'open';
                bossWeakDir = pickWeakDir();
                stateTimer = 1.15;
                currentAttack = null;
                telegraphText.text = weakDirLabel(bossWeakDir);
                telegraphGfx.clear();
                damageBoss(28, true, true);
            } else {
                damageBoss(24, bossState === 'open', true);
            }
        } else if (action === 'skill_spring') {
            if (!unlockedSkills.includes('spring_counter') || frostMeter < 45) return;
            frostMeter -= 45;
            springCounterTimer = 0.85; // Tight active parry window: requires timing!
            sfx.skillSpring();
            syncHud();
        } else if (action === 'skill_thermal') {
            if (!unlockedSkills.includes('thermal_dash') || frostMeter < 35) return;
            frostMeter -= 35;
            jabSide = 'L';
            jabTimer = 0.24;
            sfx.skillUppercut();
            spawnFxSprite('fx_thermal_dash', stage.designWidth() / 2, stage.height * 0.5, 210, -50);
            if (bossState === 'open') {
                stateTimer += 0.45; // Extends stun window
                stamina = Math.min(maxStamina, stamina + 1); // Refunds stamina to keep combo flowing
                lastSyncedStamina = Math.floor(stamina);
                damageBoss(28, true, true);
            } else {
                damageBoss(12, false, true);
            }
        } else if (action === 'skill_mint') {
            if (!unlockedSkills.includes('peppermint_slow') || frostMeter < 40) return;
            frostMeter -= 40;
            mintSlowTimer = 4.0;
            sfx.skillSpring();
            pixelFx.spawn(frostNovaFx, 0.5, 0.74, 1.25, { palette: MINT_PALETTE });
            spawnFxSprite('fx_mint_freeze', stage.designWidth() / 2, stage.height * 0.45, 220, -25);
            syncHud();
        }
    };

    ACTION_LISTENERS.add(handleAction);

    const resolvePunchAction = (fallback: 'jab_left' | 'jab_right'): PlayerAction => {
        if (heldKeys.has('ArrowUp') || heldKeys.has('KeyW')) return 'jab_up';
        if (heldKeys.has('ArrowLeft')) return 'jab_left';
        if (heldKeys.has('ArrowRight')) return 'jab_right';
        return fallback;
    };

    const onKeyUp = (e: KeyboardEvent) => {
        heldKeys.delete(e.code);
    };

    const onKeyDown = (e: KeyboardEvent) => {
        const k = e.key.toLowerCase();
        const isGameKey =
            k === 'a' ||
            k === 'd' ||
            k === 's' ||
            k === 'w' ||
            k === 'j' ||
            k === 'z' ||
            k === 'x' ||
            k === '1' ||
            k === '2' ||
            k === '3' ||
            k === '4' ||
            k === ' ' ||
            k === 'arrowleft' ||
            k === 'arrowright' ||
            k === 'arrowup' ||
            k === 'arrowdown';
        if (!isGameKey) return;
        e.preventDefault();
        heldKeys.add(e.code);
        if (e.repeat) return;

        if (store.get().runStatus === 'boss_choice') {
            if (k === 'z') handleAction('spare_boss');
            else if (k === 'x') handleAction('eliminate_boss');
            return;
        }

        if (k === 'a' || k === 'arrowleft') {
            if (bossState !== 'open') handleAction('dodge_left');
        } else if (k === 'd' || k === 'arrowright') {
            if (bossState !== 'open') handleAction('dodge_right');
        } else if (k === 's' || k === 'arrowdown') handleAction('guard');
        else if (k === 'j' || k === 'z') handleAction(resolvePunchAction('jab_left'));
        else if (k === '1') handleAction('skill_uppercut');
        else if (k === '2') handleAction('skill_spring');
        else if (k === '3') handleAction('skill_thermal');
        else if (k === '4') handleAction('skill_mint');
        else if (k === ' ') {
            if (store.get().runStatus === 'boss_ko') handleAction('next_boss');
            else if (store.get().runStatus === 'player_ko' || store.get().runStatus === 'victory') handleAction('restart');
            else if (unlockedSkills.includes('icicle_uppercut') && bossArmor && frostMeter >= 40) handleAction('skill_uppercut');
            else if (unlockedSkills.includes('thermal_dash') && bossState === 'open' && frostMeter >= 35) handleAction('skill_thermal');
            else if (unlockedSkills.includes('spring_counter') && frostMeter >= 45) handleAction('skill_spring');
            else if (unlockedSkills.includes('peppermint_slow') && frostMeter >= 40) handleAction('skill_mint');
            else if (unlockedSkills.includes('icicle_uppercut') && frostMeter >= 40) handleAction('skill_uppercut');
        }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    // Touch gesture trail overlay (only draws for touch pointers on mobile)
    const swipeTrailGfx = new Graphics();
    const edgeTelegraphGfx = new Graphics();
    fxFrontLayer.addChild(edgeTelegraphGfx, swipeTrailGfx);

    let lastTelegraphKind: 'windup' | 'open' | null = null;
    let lastTelegraphDir: 'left' | 'right' | 'down' | 'up' | null = null;
    const syncTelegraph = (
        kind: 'windup' | 'open' | null,
        dir: 'left' | 'right' | 'down' | 'up' | null
    ) => {
        if (lastTelegraphKind === kind && lastTelegraphDir === dir) return;
        lastTelegraphKind = kind;
        lastTelegraphDir = dir;
        store.patch({ telegraphKind: kind, telegraphDir: dir });
    };

    const drawChevron = (
        g: Graphics,
        x: number,
        y: number,
        size: number,
        facing: 'left' | 'right' | 'down' | 'up',
        color: number,
        alpha: number
    ) => {
        if (facing === 'left') {
            g.moveTo(x + size, y - size)
                .lineTo(x, y)
                .lineTo(x + size, y + size)
                .stroke({ color, width: 10, alpha, cap: 'round', join: 'round' });
        } else if (facing === 'right') {
            g.moveTo(x - size, y - size)
                .lineTo(x, y)
                .lineTo(x - size, y + size)
                .stroke({ color, width: 10, alpha, cap: 'round', join: 'round' });
        } else if (facing === 'down') {
            g.moveTo(x - size, y - size * 0.65)
                .lineTo(x, y + size * 0.35)
                .lineTo(x + size, y - size * 0.65)
                .stroke({ color, width: 10, alpha, cap: 'round', join: 'round' });
        } else {
            g.moveTo(x - size, y + size * 0.65)
                .lineTo(x, y - size * 0.35)
                .lineTo(x + size, y + size * 0.65)
                .stroke({ color, width: 10, alpha, cap: 'round', join: 'round' });
        }
    };

    const drawEdgeTelegraph = (
        kind: 'windup' | 'open' | null,
        dir: 'left' | 'right' | 'down' | 'up' | null,
        _w: number,
        _h: number
    ) => {
        edgeTelegraphGfx.clear();
        // Keep the arena edges clean by hiding windup edge arrows & bars.
        void kind;
        void dir;
    };

    const canvasEl = app.canvas as unknown as HTMLElement;
    const touchCtrl = createTouchController(canvasEl, {
        isActive: () => store.get().runStatus === 'fighting' && !store.get().paused,
        isBossOpen: () => bossState === 'open',
        onAction: (action) => {
            if (action === 'dodge_left' || action === 'dodge_right') {
                if (bossState !== 'open') handleAction(action);
            } else {
                handleAction(action);
            }
        },
        onTrail: (points, kind) => {
            swipeTrailGfx.clear();
            if (!kind || points.length < 2) return;
            const rect = canvasEl.getBoundingClientRect();
            if (rect.width <= 0 || rect.height <= 0) return;
            const dw = stage.designWidth();
            const dh = stage.height;
            const color = kind === 'punch' ? 0xfacc15 : 0x7dd3fc;
            for (let i = 1; i < points.length; i++) {
                const p0 = points[i - 1];
                const p1 = points[i];
                const x0 = ((p0.x - rect.left) / rect.width) * dw;
                const y0 = ((p0.y - rect.top) / rect.height) * dh;
                const x1 = ((p1.x - rect.left) / rect.width) * dw;
                const y1 = ((p1.y - rect.top) / rect.height) * dh;
                const alpha = (i / points.length) * 0.85;
                const width = 2 + (i / points.length) * 6;
                swipeTrailGfx.moveTo(x0, y0).lineTo(x1, y1).stroke({ color, width, alpha });
            }
        },
    });

    layoutArena();
    if (pendingCheckpoint) {
        const cp = pendingCheckpoint;
        pendingCheckpoint = null;
        unlockedSkills = [...cp.unlockedSkills];
        bossDecisions = { ...cp.bossDecisions };
        score = cp.score;
        runTimeSec = cp.runTimeSec;
        playerHp = Math.min(playerMaxHp, Math.max(1, cp.playerHp));
        frostMeter = Math.min(100, Math.max(0, cp.frostMeter));
        startBoss(Math.min(BOSSES.length - 1, Math.max(0, cp.currentBossIndex)));
    } else {
        startBoss(DEV_TEST_FINAL_PHASE ? BOSSES.length - 1 : 0);
    }

    const offResize = stage.onResize(() => {
        layoutArena();
    });

    const tick = (ticker: Ticker) => {
        const rawDt = Math.min(0.05, ticker.deltaMS / 1000);

        if (trauma > 0) {
            trauma = Math.max(0, trauma - 2.4 * rawDt);
            shakeTime += rawDt * 42;
            const mag = trauma * trauma * 18;
            world.position.set(Math.sin(shakeTime * 1.7) * mag, Math.sin(shakeTime * 2.3) * mag * 0.7);
        } else {
            world.position.set(0, 0);
        }

        if (hitStopTimer > 0) {
            hitStopTimer -= rawDt;
            return;
        }

        const dt = rawDt;
        simTime += dt;
        if (store.get().runStatus === 'fighting' && bossState !== 'ko' && bossState !== 'eliminate_dissolve') {
            runTimeSec += dt;
        }
        pixelFx.update(dt);
        const w = stage.designWidth();
        const h = stage.height;
        const cx = w / 2;
        const cy = h * 0.74;

        if (dodgeTimer > 0) {
            dodgeTimer -= dt;
            if (dodgeTimer <= 0) dodgeDir = 0;
        }
        if (dodgeCooldown > 0) dodgeCooldown -= dt;
        if (guardTimer > 0) guardTimer -= dt;
        if (guardCooldown > 0) guardCooldown -= dt;
        if (springCounterTimer > 0) springCounterTimer -= dt;
        if (mintSlowTimer > 0) mintSlowTimer -= dt;
        if (playerChillTimer > 0) playerChillTimer -= dt;
        if (bossCoilGuardTimer > 0) bossCoilGuardTimer -= dt;
        for (let i = fxSprites.length - 1; i >= 0; i--) {
            const fx = fxSprites[i];
            fx.life -= dt;
            fx.sprite.y += fx.vy * dt;
            fx.sprite.alpha = Math.max(0, fx.life / fx.maxLife);
            if (fx.life <= 0) {
                fx.sprite.destroy();
                fxSprites.splice(i, 1);
            }
        }
        for (let i = pixelDebris.length - 1; i >= 0; i--) {
            const d = pixelDebris[i];
            d.life -= dt;
            d.vy += 980 * dt;
            d.gfx.x += d.vx * dt;
            d.gfx.y += d.vy * dt;
            if (d.gfx.y >= d.floorY) {
                d.gfx.y = d.floorY;
                d.vy *= -0.35;
                d.vx *= 0.72;
            }
            d.gfx.alpha = Math.max(0, Math.min(1, d.life / 0.4));
            if (d.life <= 0) {
                d.gfx.destroy();
                pixelDebris.splice(i, 1);
            }
        }
        if (bossDodgeTimer > 0) {
            bossDodgeTimer = Math.max(0, bossDodgeTimer - dt);
        }
        const dodgeEase = bossDodgeTimer > 0 ? Math.sin((bossDodgeTimer / 0.28) * Math.PI) : 0;
        const bDodgeX = bossDodgeOffsetX * dodgeEase;
        const bDodgeY = bossDodgeOffsetY * dodgeEase;

        if (jabTimer > 0) {
            jabTimer -= dt;
            if (jabTimer <= 0) {
                jabSide = null;
                jabDir = null;
            }
        }
        if (jabCooldown > 0) jabCooldown -= dt;
        if (bufferTimer > 0) {
            bufferTimer -= dt;
            if (bufferTimer <= 0) bufferedAction = null;
            else if (bufferedAction && dodgeTimer <= 0 && guardTimer <= 0 && jabTimer <= 0) {
                const act = bufferedAction;
                bufferedAction = null;
                bufferTimer = 0;
                handleAction(act);
            }
        }

        // Stamina recovery when not mid-action (slower recovery when exhausted)
        if (store.get().runStatus === 'fighting') {
            if (exhaustedTimer > 0) {
                exhaustedTimer -= dt;
                stamina = Math.min(2, stamina + dt * 1.4);
                if (exhaustedTimer <= 0) {
                    stamina = Math.max(2, stamina);
                    syncHud();
                }
            } else if (dodgeTimer <= 0 && guardTimer <= 0 && jabTimer <= 0 && stamina < maxStamina) {
                stamina = Math.min(maxStamina, stamina + dt * 1.65);
            }
            const curPip = Math.floor(stamina);
            if (curPip !== lastSyncedStamina) {
                lastSyncedStamina = curPip;
                syncHud();
            }

            // Charge Boss Energy bar passively so every boss reliably unleashes its signature skill
            if (bossState !== 'ko' && bossState !== 'eliminate_dissolve' && bossState !== 'disguise' && bossState !== 'reveal' && bossState !== 'phase_shift') {
                const baseChargeRate = dragonActive ? 28 : bossPhase === 2 ? 24 : 20;
                const chargeRate = baseChargeRate * (mintSlowTimer > 0 ? 0.6 : 1);
                bossEnergy = Math.min(100, bossEnergy + dt * chargeRate);
                const bucket = bossEnergy >= 100 ? 100 : Math.floor(bossEnergy / 5) * 5;
                if (bucket !== lastSyncedBossEnergy) {
                    lastSyncedBossEnergy = bucket;
                    syncHud();
                }
            }
        }
        if (bossHitFlash > 0) {
            bossHitFlash -= dt;
            if (bossHitFlash <= 0 && bossState !== 'phase_shift') syncBossSprites();
        }
        if (playerHitFlash > 0) playerHitFlash -= dt;
        if (bossShake > 0) bossShake -= dt;

        // Pulsing icy aura behind Phase 2 True Form
        bossAuraGfx.clear();
        weakTargetGfx.clear();
        if (bossState === 'open' || bossState === 'idle') {
            const isOpen = bossState === 'open';
            const pulse = 0.5 + 0.5 * Math.sin((simTime * 1000) * (isOpen ? 0.016 : 0.008));
            const tx = bossWeakDir === 'left' ? -92 : bossWeakDir === 'right' ? 92 : 0;
            const ty = bossWeakDir === 'up' ? -258 : -162;
            const color = isOpen ? 0xfde047 : 0x38bdf8;
            const ringR = (isOpen ? 28 : 22) + pulse * (isOpen ? 8 : 4);
            const alpha = isOpen ? 0.72 + pulse * 0.28 : 0.38 + pulse * 0.24;
            weakTargetGfx
                .circle(tx, ty, ringR)
                .fill({ color, alpha: alpha * 0.22 })
                .stroke({ color, width: isOpen ? 4 : 3, alpha });
            if (bossWeakDir === 'left') {
                weakTargetGfx
                    .poly([tx - 16, ty, tx + 6, ty - 12, tx + 6, ty + 12])
                    .fill({ color, alpha });
            } else if (bossWeakDir === 'right') {
                weakTargetGfx
                    .poly([tx + 16, ty, tx - 6, ty - 12, tx - 6, ty + 12])
                    .fill({ color, alpha });
            } else {
                weakTargetGfx
                    .poly([tx, ty - 16, tx - 12, ty + 6, tx + 12, ty + 6])
                    .fill({ color, alpha });
            }
        }
        if (bossPhase === 2 && phaseSwapped && bossState !== 'disguise' && bossState !== 'ko') {
            const pulse = 0.5 + 0.5 * Math.sin((simTime * 1000) * 0.008);
            const r = 148 + pulse * 24;
            bossAuraGfx
                .circle(0, -175, r)
                .fill({ color: 0x22d3ee, alpha: 0.1 + pulse * 0.08 })
                .stroke({ color: 0x67e8f9, width: 4, alpha: 0.38 + pulse * 0.3 });
            bossAuraGfx
                .circle(0, -175, r * 0.72)
                .stroke({ color: 0xc084fc, width: 2, alpha: 0.28 + (1 - pulse) * 0.25 });
        }

        // Ground contact ring & log marker (once per boss) for visual verification
        const activeFootY =
            bossState === 'disguise'
                ? (BOSS_FOOT_OFFSET_Y[bossDef.disguiseTexture] ?? 0)
                : (BOSS_FOOT_OFFSET_Y[bossPhase === 2 && phaseSwapped ? activeBossTexture() : bossDef.bossTexture] ?? 0);
        for (let i = popups.length - 1; i >= 0; i--) {
            const p = popups[i];
            p.life -= dt;
            p.text.y += p.vy * dt;
            p.text.alpha = Math.max(0, p.life / 0.75);
            if (p.life <= 0) {
                p.text.destroy();
                popups.splice(i, 1);
            }
        }

        const status = store.get().runStatus;
        if (status === 'fighting') {
            runTimeSec += dt;
        }

        // Smooth domain cross-fade (round transitions & Phase 2 aurora shift)
        if (domainFade < 1) {
            domainFade = Math.min(1, domainFade + dt / DOMAIN_FADE_SEC);
            arenaNext.alpha = domainFade;
            if (domainFade >= 1) {
                arenaCurr.texture = arenaNext.texture;
                arenaNext.alpha = 0;
            }
        }

        if (status === 'player_ko' || status === 'victory') {
            telegraphText.text = '';
            telegraphGfx.clear();
            edgeTelegraphGfx.clear();
            syncTelegraph(null, null);
            bossContainer.rotation = 0;
            bossContainer.scale.set(1, 1);
            const bob = Math.sin((simTime * 1000) * 0.004) * 4;
            bossContainer.position.set(cx, cy + bob);
            if (status === 'player_ko' && respawnTimer > 0) {
                respawnTimer -= dt;
                if (respawnTimer <= 0) {
                    respawnCurrentBoss();
                }
            }
        } else if (bossState === 'disguise') {
            stateTimer -= dt;
            const wobble = Math.sin((simTime * 1000) * 0.012) * 4;
            bossContainer.position.set(cx + (stateTimer < 0.35 ? (Math.random() - 0.5) * 14 : 0), cy + wobble);
            bossContainer.scale.set(1.0);
            if (stateTimer <= 0) {
                bossState = 'reveal';
                stateTimer = 0.75;
                sfx.surpriseReveal();
                sfx.bell();
                addTrauma(0.5);
                const groundY = (cy + (BOSS_FOOT_OFFSET_Y[bossDef.bossTexture] ?? 0)) / h;
                spawnBossEntranceFx(bossDef.id, groundY, false);
                pixelFx.spawn(exclamationFx, 0.5, 0.22, 0.8);
                syncBossSprites();
                syncHud({
                    runStatus: 'intro',
                    bannerText: bossDef.surpriseTitle,
                });
            }
        } else if (bossState === 'reveal') {
            stateTimer -= dt;
            const pop = 1 + Math.sin((1 - stateTimer / 0.75) * Math.PI) * 0.24;
            bossContainer.position.set(cx, cy);
            bossContainer.scale.set(pop);
            if (stateTimer <= 0) {
                bossState = 'idle';
                stateTimer = idleCooldown;
                bossContainer.scale.set(1);
                syncHud({ runStatus: 'fighting', bannerText: '' });
            }
        } else if (bossState === 'phase_shift') {
            stateTimer -= dt;
            if (!phaseSwapped) {
                const shake = (Math.random() - 0.5) * 26;
                const swell = 1 + Math.sin((1.65 - stateTimer) * 14) * 0.08;
                bossContainer.position.set(cx + shake, cy);
                bossContainer.rotation = (Math.random() - 0.5) * 0.1;
                bossContainer.scale.set(swell);
                bossSprite.tint = Math.floor(stateTimer * 18) % 2 === 0 ? 0x7dd3fc : 0xffffff;

                if (stateTimer <= 1.05 && bossDef.phase2) {
                    const p2 = bossDef.phase2;
                    bossPhase = 2;
                    phaseSwapped = true;
                    bossHp = p2.maxHp;
                    bossArmor = p2.startsWithArmor;
                    playerHp = Math.min(playerMaxHp, playerHp + 15);
                    frostMeter = Math.min(100, frostMeter + 25);
                    stamina = maxStamina;
                    exhaustedTimer = 0;
                    lastSyncedStamina = Math.floor(stamina);
                    bossHitFlash = 0;
                    bossContainer.rotation = 0;
                    const dom = BOSS_DOMAINS[bossDef.id];
                    if (dom?.p2Tex && dom.p2Fx) {
                        setArenaDomain(dom.p2Tex, dom.p2Fx, dom.name, false);
                    }
                    sfx.surpriseReveal();
                    sfx.bell();
                    addTrauma(0.8);
                    triggerHitStop(0.08);
                    const groundY = (cy + (BOSS_FOOT_OFFSET_Y[activeBossTexture()] ?? 0)) / h;
                    spawnBossEntranceFx(bossDef.id, groundY, true);
                    pixelFx.spawn(exclamationFx, 0.5, 0.2, 0.9);
                    syncBossSprites();
                    syncHud({
                        runStatus: 'intro',
                        bannerText: p2.revealTitle,
                    });
                }
            } else {
                const progress = Math.max(0, Math.min(1, 1 - stateTimer / 1.05));
                const pop = 1 + Math.sin(progress * Math.PI) * 0.26;
                bossContainer.position.set(cx, cy - Math.sin(progress * Math.PI) * 18);
                bossContainer.rotation = 0;
                bossContainer.scale.set(pop);

                if (stateTimer <= 0) {
                    bossState = 'idle';
                    stateTimer = activePhase2()?.idleCooldown ?? 0.5;
                    bossContainer.position.set(cx, cy);
                    bossContainer.scale.set(1);
                    syncHud({ runStatus: 'fighting', bannerText: '' });
                }
            }
        } else if (bossState === 'idle') {
            const bob = Math.max(0, Math.sin((simTime * 1000) * 0.006) * 2.5);
            const shakeX = bossShake > 0 ? (Math.random() - 0.5) * 12 : 0;
            bossContainer.position.set(cx + shakeX + bDodgeX, cy - bob + bDodgeY);
            bossContainer.rotation = 0;
            bossContainer.scale.set(1, 1 - bob * 0.008);
            telegraphText.text = '';
            telegraphGfx.clear();
            edgeTelegraphGfx.clear();
            syncTelegraph(null, null);

            stateTimer -= dt;
            if (stateTimer <= 0) {
                const list = activeAttacks();
                if (bossEnergy >= 100) {
                    const sigAtk = activeBossSignatureAttack();
                    currentAttack = sigAtk ?? list[Math.floor(Math.random() * list.length)];
                    bossEnergy = 0;
                    lastSyncedBossEnergy = 0;
                    bossState = 'windup';
                    stateTimer = currentAttack.windupSec;
                    sfx.telegraph();
                    pixelFx.spawn(exclamationFx, 0.5, 0.2, 0.65);

                    if (currentAttack.mustParry) {
                        if (frostMeter < 45) frostMeter = 45;
                        sfx.armorBreak();
                        sfx.skillSpring();
                        pixelFx.spawn(blizzardVortexFx, 0.5, 0.58, 1.35, { palette: AURORA_PALETTE });
                        pixelFx.spawn(frostBreathFx, 0.5, 0.62, 1.2, { palette: AURORA_PALETTE });
                    } else if (currentAttack.signature === 'icicle_uppercut') {
                        sfx.skillUppercut();
                        pixelFx.spawn(uppercutFx, 0.5, 0.62, 0.85);
                        pixelFx.spawn(iceSpikesFx, 0.5, 0.72, 1.05);
                    } else if (currentAttack.signature === 'spring_counter') {
                        sfx.skillSpring();
                        bossCoilGuardTimer = 0.55; // Visible spring-coil guard deflect during windup
                        pixelFx.spawn(divineShieldFx, 0.5, 0.62, 0.58);
                        pixelFx.spawn(parryFx, 0.5, 0.52, 0.72);
                    } else if (currentAttack.signature === 'thermal_dash') {
                        sfx.skillUppercut();
                        pixelFx.spawn(smallExplosionFx, 0.5, 0.72, 0.8);
                        pixelFx.spawn(critHitFx, 0.5, 0.58, 0.65);
                    } else if (currentAttack.bossSignature === 'empress_aurora') {
                        sfx.armorBreak();
                        sfx.skillUppercut();
                        pixelFx.spawn(starFallFx, 0.5, 0.35, 1.05, { palette: AURORA_PALETTE });
                        pixelFx.spawn(frostNovaFx, 0.5, 0.72, 1.35, { palette: AURORA_PALETTE });
                    } else if (currentAttack.signature === 'peppermint_slow') {
                        sfx.skillSpring();
                        pixelFx.spawn(timeStopFx, 0.5, 0.52, 0.95);
                        pixelFx.spawn(slowedFx, 0.5, 0.64, 1.05);
                    } else {
                        pixelFx.spawn(frostNovaFx, 0.5, 0.74, 1.25);
                    }
                    syncHud();
                } else {
                    const normalList = list.filter((a) => !a.signature && !a.bossSignature);
                    const pool = normalList.length > 0 ? normalList : list;
                    currentAttack = pool[Math.floor(Math.random() * pool.length)];
                    bossState = 'windup';
                    stateTimer = currentAttack.windupSec;
                    sfx.telegraph();
                    pixelFx.spawn(exclamationFx, 0.5, 0.2, 0.45);
                }
            }
        } else if (bossState === 'windup' && currentAttack) {
            stateTimer -= dt * (mintSlowTimer > 0 ? 0.6 : 1);
            const lean =
                currentAttack.bestAvoid === 'right'
                    ? -0.07
                    : currentAttack.bestAvoid === 'left'
                      ? 0.07
                      : 0;
            bossContainer.rotation = lean;
            bossContainer.position.set(cx + lean * 110, cy);
            bossContainer.scale.set(1.06, 0.94);

            const arrow = currentAttack.mustParry
                ? '★ PARRY ONLY! [2] ★'
                : currentAttack.bestAvoid === 'left'
                  ? '<< DODGE LEFT!'
                  : currentAttack.bestAvoid === 'right'
                    ? 'DODGE RIGHT! >>'
                    : 'vv GUARD / DUCK! vv';
            const avoidDir: 'left' | 'right' | 'down' | 'up' = currentAttack.mustParry
                ? 'up'
                : currentAttack.bestAvoid === 'left'
                  ? 'left'
                  : currentAttack.bestAvoid === 'right'
                    ? 'right'
                    : 'down';
            // Keep world text out of the top HUD on portrait; edge chevrons + HUD pill stay clear
            telegraphText.text = arrow;
            telegraphText.position.set(cx, h * 0.44);
            drawEdgeTelegraph('windup', avoidDir, w, h);
            syncTelegraph('windup', avoidDir);

            if (stateTimer <= 0) {
                edgeTelegraphGfx.clear();
                syncTelegraph(null, null);
                bossState = 'strike';
                stateTimer = 0.16;
                bossContainer.rotation = -lean * 1.4;
                bossContainer.scale.set(1.18, 1.18);

                if (springCounterTimer > 0) {
                    springCounterTimer = 0;
                    frostMeter = Math.min(100, frostMeter + 15);
                    sfx.parry();
                    pixelFx.spawn(parryFx, 0.5, 0.45, 0.65);
                    spawnFxSprite('fx_spring_parry', cx, cy - 170, 210, -45);
                    bossState = 'open';
                    stateTimer = 1.25;
                    telegraphText.text = '';
                    damageBoss(32, true, true);
                } else if (currentAttack.mustParry) {
                    // Un-dodgeable & un-guardable signature move — only Spring-Snap Parry [2] stops it!
                    playerHp = Math.max(DEV_GOD_MODE ? 1 : 0, playerHp - currentAttack.damage);
                    combo = 0;
                    playerHitFlash = 0.3;
                    playerChillTimer = 1.6;
                    sfx.playerHit();
                    sfx.armorBreak();
                    addTrauma(0.75);
                    triggerHitStop(0.08);
                    pixelFx.spawn(frostNovaFx, 0.5, 0.72, 1.1, { palette: AURORA_PALETTE });
                } else {
                    const avoided =
                        (currentAttack.bestAvoid === 'left' && dodgeDir === -1) ||
                        (currentAttack.bestAvoid === 'right' && dodgeDir === 1) ||
                        (currentAttack.bestAvoid === 'duck' && guardTimer > 0);

                    if (avoided) {
                        sfx.parry();
                        frostMeter = Math.min(100, frostMeter + 18);
                        // Reward a clean read: refund stamina & clear exhausted!
                        stamina = Math.min(maxStamina, stamina + 2);
                        exhaustedTimer = 0;
                        lastSyncedStamina = Math.floor(stamina);
                        pixelFx.spawn(parryFx, 0.5, 0.62, 0.5);
                        bossState = 'open';
                        bossWeakDir = pickWeakDir();
                        stateTimer = currentAttack.counterWindowSec + 0.35;
                        telegraphText.text = weakDirLabel(bossWeakDir);
                        syncHud();
                    } else if (guardTimer > 0) {
                        const chip =
                            currentAttack.signature === 'icicle_uppercut'
                                ? Math.round(currentAttack.damage * 0.42)
                                : Math.round(currentAttack.damage * 0.3);
                        playerHp = Math.max(DEV_GOD_MODE ? 1 : 0, playerHp - chip);
                        sfx.block();
                        addTrauma(0.2);
                    } else {
                        playerHp = Math.max(DEV_GOD_MODE ? 1 : 0, playerHp - currentAttack.damage);
                        combo = 0;
                        playerHitFlash = 0.22;
                        if (currentAttack.signature === 'peppermint_slow') {
                            playerChillTimer = 1.6;
                        }
                        sfx.playerHit();
                        addTrauma(0.55);
                        triggerHitStop(0.06);
                        pixelFx.spawn(bluntHitFx, 0.5, 0.72, 0.45);
                    }
                }
                if (bossState === 'strike') {
                    if (playerHp <= 0) {
                        submitLeaderboardSafe(score);
                        respawnTimer = 1.4;
                        syncHud({ runStatus: 'player_ko', bannerText: 'KNOCKED OUT! RESPAWNING...' });
                    } else {
                        syncHud();
                    }
                }
            }
        } else if (bossState === 'strike') {
            stateTimer -= dt;
            if (stateTimer <= 0) {
                bossState = 'idle';
                bossContainer.rotation = 0;
                bossContainer.scale.set(1, 1);
                stateTimer =
                    currentAttack?.signature === 'thermal_dash'
                        ? 0.38
                        : (activePhase2()?.idleCooldown ?? Math.max(0.45, idleCooldown - bossIdx * 0.12));
            }
        } else if (bossState === 'open') {
            stateTimer -= dt;
            const sway = Math.sin((simTime * 1000) * 0.03);
            bossContainer.rotation = sway * 0.06;
            bossContainer.position.set(cx + sway * 10 + bDodgeX, cy + 4 + bDodgeY);
            bossContainer.scale.set(1.03, 0.96);
            telegraphText.text = weakDirLabel(bossWeakDir);
            telegraphText.position.set(cx, h * 0.44);
            drawEdgeTelegraph('open', bossWeakDir, w, h);
            syncTelegraph('open', bossWeakDir);
            if (stateTimer <= 0) {
                bossState = 'idle';
                bossContainer.rotation = 0;
                bossContainer.scale.set(1, 1);
                stateTimer = bossPhase === 2 ? 0.48 : 0.65;
                telegraphText.text = '';
                edgeTelegraphGfx.clear();
                syncTelegraph(null, null);
            }
        } else if (bossState === 'eliminate_dissolve') {
            koElapsed += dt;
            const hitDur = 0.22;
            if (koElapsed < hitDur) {
                if (koFxStep === 0) {
                    koFxStep = 1;
                    pixelFx.spawn(cartoonPowFx, 0.5, 0.48, 0.95);
                    spawnPixelDebris(cx, cy - 110, [0xffffff, 0xe0f2fe, 0x7dd3fc], 18, cy + 95);
                }
                const jitter = (Math.random() - 0.5) * 28;
                bossContainer.position.set(cx + jitter, cy - 12);
                bossContainer.scale.set(1.06, 0.94);
                bossContainer.alpha = 1;
                bossSprite.tint = Math.floor(koElapsed * 32) % 2 === 0 ? 0xffffff : 0x7dd3fc;
            } else {
                const p = Math.min(1, (koElapsed - hitDur) / Math.max(0.01, koDuration - hitDur));
                if (koFxStep === 1) {
                    koFxStep = 2;
                    spawnPixelDebris(cx, cy - 90, [0xffffff, 0xe0f2fe, 0xbae6fd], 26, cy + 95);
                }
                bossSprite.tint = 0xe0f2fe;
                bossContainer.position.set(cx + Math.sin(koElapsed * 12) * 3, cy - p * 26);
                bossContainer.scale.set(1 + p * 0.06, 1 - p * 0.04);
                bossContainer.alpha = Math.max(0, 1 - p);
            }
            if (koElapsed >= koDuration && pendingKoHud) {
                bossContainer.alpha = 0;
                bossSprite.tint = 0xffffff;
                const hudPatch = pendingKoHud;
                pendingKoHud = null;
                syncHud(hudPatch);
            }
        } else if (bossState === 'ko') {
            koElapsed += dt;
            const koInfo = BOSS_KO_DATA[bossDef.id] ?? BOSS_KO_DATA.chilly_champ;
            const floorOffsetY = bossDef.id === 'empress_glacier' ? 75 : 85;
            const hitDur = 0.24;

            if (koElapsed < hitDur) {
                // Phase 1: Impact recoil sprite + heavy hit flash & shake
                if (koFxStep === 0) {
                    koFxStep = 1;
                    setBossCustomSprite(koInfo.hit, koInfo.targetH ?? 315);
                    spawnPixelDebris(cx, cy - 110, koInfo.debris, 22, cy + floorOffsetY + 120);
                    const koCenterY = Math.max(0.25, Math.min(0.68, (cy + (BOSS_FOOT_OFFSET_Y[activeBossTexture()] ?? 0) - (bossSprite.height > 10 ? bossSprite.height : 315) * 0.5) / h));
                    pixelFx.spawn(cartoonPowFx, 0.5, koCenterY, 0.9);
                }
                const jitter = (Math.random() - 0.5) * 26;
                bossContainer.position.set(cx + jitter, cy - 18);
                bossContainer.rotation = 0;
                bossContainer.scale.set(1.06, 0.96);
                bossContainer.alpha = 1;
                bossSprite.tint = Math.floor(koElapsed * 32) % 2 === 0 ? 0xffffff : 0xf87171;
            } else {
                // Phase 2: Swap to KO down sprite, drop to ring floor with 1 bounce, stay visible
                const downElapsed = koElapsed - hitDur;
                const dropDur = 0.42;
                bossSprite.tint = 0xffffff;
                bossContainer.rotation = 0;
                bossContainer.alpha = 1;

                if (koFxStep === 1) {
                    koFxStep = 2;
                    setBossCustomSprite(koInfo.down, koInfo.targetH ?? 300);
                    spawnPixelDebris(cx, cy - 60, koInfo.debris, 28, cy + floorOffsetY + 120);
                    if (bossDef.id === 'jack_gift') {
                        pixelFx.spawn(confettiFx, 0.5, 0.4, 1.8);
                    } else if (bossDef.id !== 'chilly_champ' && bossDef.id !== 'baron_peppermint' && bossDef.id !== 'empress_glacier') {
                        pixelFx.spawn(bluntHitFx, 0.5, 0.52, 0.95);
                    }
                }

                if (downElapsed < dropDur) {
                    const f = downElapsed / dropDur;
                    const dropY = f * f * floorOffsetY;
                    bossContainer.position.set(cx, cy + dropY);
                    bossContainer.scale.set(1.0, 1.0);
                } else {
                    const bElapsed = downElapsed - dropDur;
                    if (koFxStep === 2) {
                        koFxStep = 3;
                        addTrauma(0.5);
                    }
                    const bounce = bElapsed < 0.24 ? Math.sin((bElapsed / 0.24) * Math.PI) * 18 : 0;
                    const squash = bElapsed < 0.12 ? Math.sin((bElapsed / 0.12) * Math.PI) * 0.1 : 0;
                    bossContainer.position.set(cx, cy + floorOffsetY - bounce);
                    bossContainer.scale.set(1 + squash, 1 - squash);
                }
            }

            stateTimer = Math.max(0, koDuration - koElapsed);
            if (koElapsed >= koDuration && pendingKoHud) {
                const hudPatch = pendingKoHud;
                pendingKoHud = null;
                syncHud(hudPatch);
            }
        }

        // Player gloves positioning & spring aura
        playerAuraGfx.clear();
        if (springCounterTimer > 0) {
            playerAuraGfx.rect(-180, -80, 360, 160).stroke({ color: 0x4ade80, width: 5, alpha: 0.85 });
        }

        const dodgeOffset = dodgeDir * 145;
        const guardOffsetY = guardTimer > 0 ? 48 : 0;
        const jabOffsetLY = jabSide === 'L' ? (jabDir === 'up' ? -215 : -160) : 0;
        const jabOffsetRY = jabSide === 'R' ? (jabDir === 'up' ? -215 : -160) : 0;
        const tint = playerHitFlash > 0 ? 0xf87171 : exhaustedTimer > 0 ? 0x64748b : 0xffffff;

        playerContainer.position.set(cx + dodgeOffset, h * 0.79 + guardOffsetY);
        playerGloveL.position.set(-140 + (jabSide === 'L' ? 75 : 0), jabOffsetLY);
        playerGloveR.position.set(140 - (jabSide === 'R' ? 75 : 0), jabOffsetRY);
        playerGloveL.scale.set(jabSide === 'L' ? -2.0 : -2.5, jabSide === 'L' ? 2.0 : 2.5);
        playerGloveR.scale.set(jabSide === 'R' ? 2.0 : 2.5, jabSide === 'R' ? 2.0 : 2.5);
        playerGloveL.tint = tint;
        playerGloveR.tint = tint;
    };

    app.ticker.add(tick);

    return {
        destroy() {
            app.ticker.remove(tick);
            window.removeEventListener('keydown', onKeyDown);
            window.removeEventListener('keyup', onKeyUp);
            touchCtrl.destroy();
            ACTION_LISTENERS.delete(handleAction);
            offResize();
            clearTransientFx();
            pixelFx.destroy();
            world.destroy({ children: true });
        },
    };
}
