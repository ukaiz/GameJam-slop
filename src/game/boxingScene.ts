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
import * as frostNovaFx from 'pixelfx/fx/ice/frost-nova';
import * as iceShatterFx from 'pixelfx/fx/ice/ice-shatter';
import * as snowflakeBurstFx from 'pixelfx/fx/ice/snowflake-burst';
import * as bluntHitFx from 'pixelfx/fx/impacts/blunt-hit';
import * as critHitFx from 'pixelfx/fx/impacts/crit-hit';
import * as parryFx from 'pixelfx/fx/impacts/parry';
import * as shieldBlockFx from 'pixelfx/fx/impacts/shield-block';
import * as cartoonPowFx from 'pixelfx/fx/explosions/cartoon-pow';
import * as confettiFx from 'pixelfx/fx/ui/confetti';
import * as exclamationFx from 'pixelfx/fx/ui/exclamation';
import { BOSSES, type BossAttackDef, type BossDef } from './bosses.ts';
import { sfx } from './audio.ts';
import { PixelFxLayer, type DomainFxId } from './pixelFxLayer.ts';
import type { Stage } from './stage.ts';
import { store, type StolenSkillId } from '../state/store.ts';

export interface Scene {
    destroy(): void;
}

export type PlayerAction =
    | 'dodge_left'
    | 'dodge_right'
    | 'guard'
    | 'jab_left'
    | 'jab_right'
    | 'skill_uppercut'
    | 'skill_spring'
    | 'skill_thermal'
    | 'skill_mint'
    | 'restart'
    | 'next_boss';

type BossPhaseState =
    | 'disguise'
    | 'reveal'
    | 'phase_shift'
    | 'idle'
    | 'windup'
    | 'strike'
    | 'open'
    | 'ko';

// TEMPORARY TEST FLAG: set to true to jump straight to Empress Glacier Phase 2
const DEV_TEST_FINAL_PHASE = false;

const ACTION_LISTENERS = new Set<(action: PlayerAction) => void>();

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

    const bossAuraGfx = new Graphics();
    const bossShieldGfx = new Graphics();
    const telegraphGfx = new Graphics();
    bossContainer.addChild(bossShadow, bossAuraGfx, disguiseSprite, bossSprite, bossShieldGfx, telegraphGfx);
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

    // Simulation state
    let bossIdx = 0;
    let bossDef: BossDef = BOSSES[0];
    let bossPhase: 1 | 2 = 1;
    let phaseSwapped = false;
    let bossHp = bossDef.maxHp;
    let bossArmor = bossDef.startsWithArmor;
    let bossState: BossPhaseState = 'disguise';
    let stateTimer = 0;
    const idleCooldown = 0.85;
    let currentAttack: BossAttackDef | null = null;
    let bossHitFlash = 0;
    let bossShake = 0;

    const activePhase2 = () => (bossPhase === 2 && bossDef.phase2 ? bossDef.phase2 : null);
    const activeMaxHp = () => activePhase2()?.maxHp ?? bossDef.maxHp;
    const activeAttacks = () => activePhase2()?.attacks ?? bossDef.attacks;
    const activeBossTexture = () => activePhase2()?.bossTexture ?? bossDef.bossTexture;
    const activeBossName = () => activePhase2()?.name ?? bossDef.name;
    const activeBossSubtitle = () =>
        bossState === 'disguise'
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
    let jabSide: 'L' | 'R' | null = null;
    let jabTimer = 0;
    let jabCooldown = 0;
    let playerHitFlash = 0;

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
                const api = (window as unknown as {
                    RundotGameAPI?: { appStorage?: { setItem?: (k: string, v: string) => Promise<void> } };
                }).RundotGameAPI;
                api?.appStorage?.setItem?.('snow_surprise_best', String(best))?.catch(() => {});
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
            bossArmor,
            bossPhase,
            playerHp: Math.max(0, Math.round(playerHp)),
            playerMaxHp,
            stamina: Math.floor(stamina),
            maxStamina,
            exhausted: exhaustedTimer > 0,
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
        const scale = Math.max(w / 480, h / 270);
        arenaCurr.scale.set(scale);
        arenaCurr.position.set(w / 2, h / 2);
        arenaNext.scale.set(scale);
        arenaNext.position.set(w / 2, h / 2);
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
            const targetH =
                p2 && phaseSwapped ? (p2.targetHeight ?? 355) : bossDef.id === 'empress_glacier' ? 340 : 310;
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

    const startBoss = (index: number) => {
        bossIdx = index;
        bossDef = BOSSES[index];
        bossPhase = 1;
        phaseSwapped = false;
        const dom = BOSS_DOMAINS[bossDef.id] ?? BOSS_DOMAINS.chilly_champ;
        setArenaDomain(dom.tex, dom.fx, dom.name, firstDomainLoad);
        firstDomainLoad = false;
        const testFinal = DEV_TEST_FINAL_PHASE && index === BOSSES.length - 1;
        bossHp = testFinal ? 1 : bossDef.maxHp;
        bossArmor = testFinal ? false : bossDef.startsWithArmor;
        if (testFinal) {
            unlockedSkills = ['icicle_uppercut', 'spring_counter', 'thermal_dash', 'peppermint_slow'];
            frostMeter = 100;
        }
        bossState = 'disguise';
        stateTimer = 1.05;
        currentAttack = null;
        bossHitFlash = 0;
        bossShake = 0;
        bossContainer.rotation = 0;
        bossContainer.alpha = 1;
        telegraphText.text = '';
        telegraphGfx.clear();
        syncBossSprites();
        syncHud({
            runStatus: 'intro',
            bannerText: `ROUND ${index + 1}: ${bossDef.disguiseLabel}`,
            newlyStolenSkill: null,
        });
    };

    const resetRun = () => {
        playerHp = playerMaxHp;
        stamina = maxStamina;
        lastSyncedStamina = maxStamina;
        exhaustedTimer = 0;
        frostMeter = 25;
        combo = 0;
        score = 0;
        runTimeSec = 0;
        unlockedSkills = [];
        dodgeDir = 0;
        dodgeTimer = 0;
        dodgeCooldown = 0;
        guardTimer = 0;
        guardCooldown = 0;
        springCounterTimer = 0;
        mintSlowTimer = 0;
        jabSide = null;
        jabTimer = 0;
        jabCooldown = 0;
        startBoss(DEV_TEST_FINAL_PHASE ? BOSSES.length - 1 : 0);
    };

    const submitLeaderboardSafe = (finalScore: number) => {
        try {
            const api = (window as unknown as {
                RundotGameAPI?: { leaderboard?: { submitScore?: (s: number) => Promise<void> } };
            }).RundotGameAPI;
            api?.leaderboard?.submitScore?.(finalScore)?.catch(() => {});
        } catch {
            /* ignore when offline or outside host */
        }
    };

    const damageBoss = (amount: number, isCrit: boolean, isSkill = false) => {
        if (
            bossState === 'disguise' ||
            bossState === 'reveal' ||
            bossState === 'phase_shift' ||
            bossState === 'ko'
        ) {
            return;
        }

        if (bossArmor && !isSkill) {
            sfx.armorClang();
            addTrauma(0.18);
            pixelFx.spawn(shieldBlockFx, 0.5, 0.42, 0.45);
            spawnPopup('ICE ARMOR! USE [1] UPPERCUT!', '#7dd3fc', stage.designWidth() / 2, stage.height * 0.25, 24);
            bossShake = 0.2;
            return;
        }

        bossHp = Math.max(0, bossHp - amount);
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
            pixelFx.spawn(critHitFx, 0.5, 0.4, 0.55);
            pixelFx.spawn(cartoonPowFx, 0.5, 0.38, 0.55);
            spawnPopup(`CRIT -${amount}!`, '#fde047', stage.designWidth() / 2 + (Math.random() - 0.5) * 80, stage.height * 0.3, 34);
        } else {
            sfx.hit(false);
            triggerHitStop(0.02);
            addTrauma(0.14);
            pixelFx.spawn(bluntHitFx, 0.5, 0.42, 0.35);
            spawnPopup(
                isSkill ? `-${amount}` : `CHIP -${amount}`,
                isSkill ? '#ffffff' : '#cbd5e1',
                stage.designWidth() / 2 + (Math.random() - 0.5) * 70,
                stage.height * 0.34,
                isSkill ? 28 : 22
            );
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
                pixelFx.spawn(iceShatterFx, 0.5, 0.42, 1.0);
                pixelFx.spawn(cartoonPowFx, 0.5, 0.4, 0.75);
                spawnPopup('SUIT SHATTERING!', '#7dd3fc', stage.designWidth() / 2, stage.height * 0.25, 34);
                syncHud({
                    runStatus: 'intro',
                    bannerText: 'HER SUIT IS BREAKING...!',
                });
                return;
            }

            bossState = 'ko';
            stateTimer = 2.0;
            currentAttack = null;
            telegraphText.text = '';
            telegraphGfx.clear();
            sfx.ko();
            addTrauma(0.75);
            triggerHitStop(0.11);
            pixelFx.spawn(confettiFx, 0.5, 0.4, 1.8);
            pixelFx.spawn(frostNovaFx, 0.5, 0.45, 1.0);

            if (bossDef.rewardSkill && !unlockedSkills.includes(bossDef.rewardSkill)) {
                unlockedSkills.push(bossDef.rewardSkill);
            }

            if (bossIdx >= BOSSES.length - 1) {
                score += 1000 + playerHp * 5;
                submitLeaderboardSafe(score);
                syncHud({
                    runStatus: 'victory',
                    bannerText: 'EMPRESS GLACIER DEFEATED! YOU WIN!',
                    newlyStolenSkill: 'BLIZZARD CHAMPION!',
                });
            } else {
                score += 400;
                syncHud({
                    runStatus: 'boss_ko',
                    bannerText: `${bossDef.name} KO!`,
                    newlyStolenSkill: bossDef.rewardLabel,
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
        if (status !== 'fighting') return;

        // Helper: commit check (no instant cancels between dodge/guard/jab)
        const isBusy = dodgeTimer > 0 || guardTimer > 0 || jabTimer > 0;
        const spendStamina = (cost: number) => {
            stamina = Math.max(0, stamina - cost);
            if (stamina <= 0.01) {
                stamina = 0;
                exhaustedTimer = 1.1;
                spawnPopup('EXHAUSTED!', '#f87171', stage.designWidth() / 2, stage.height * 0.64, 26);
            }
            lastSyncedStamina = Math.floor(stamina);
            syncHud();
        };

        if (action === 'dodge_left' || action === 'dodge_right') {
            if (exhaustedTimer > 0 || isBusy || dodgeCooldown > 0 || stamina < 1) return;
            dodgeDir = action === 'dodge_left' ? -1 : 1;
            dodgeTimer = 0.36;
            dodgeCooldown = 0.58; // 0.36s active + 0.22s recovery
            sfx.dodge();
            spendStamina(1);
        } else if (action === 'guard') {
            if (exhaustedTimer > 0 || isBusy || guardCooldown > 0 || stamina < 1) return;
            guardTimer = 0.42;
            guardCooldown = 0.7; // 0.42s active + 0.28s recovery
            sfx.block();
            spendStamina(1);
        } else if (action === 'jab_left' || action === 'jab_right') {
            if (exhaustedTimer > 0 || isBusy || jabCooldown > 0) return;
            const isCrit = bossState === 'open';
            if (!isCrit && stamina < 1) return;
            jabSide = action === 'jab_left' ? 'L' : 'R';
            jabTimer = 0.22;
            jabCooldown = 0.38; // ~2.6 punches/sec max (was ~9/sec)
            sfx.jab();
            const baseDmg = isCrit ? (mintSlowTimer > 0 ? 27 : 18) : 3;
            if (!isCrit) spendStamina(1);
            damageBoss(baseDmg, isCrit, false);
        } else if (action === 'skill_uppercut') {
            if (!unlockedSkills.includes('icicle_uppercut') || frostMeter < 40) return;
            frostMeter -= 40;
            jabSide = 'R';
            jabTimer = 0.24;
            sfx.skillUppercut();
            pixelFx.spawn(iceShatterFx, 0.5, 0.42, 0.8);
            pixelFx.spawn(frostNovaFx, 0.5, 0.45, 0.8);
            if (bossArmor) {
                bossArmor = false;
                syncBossSprites();
                sfx.armorBreak();
                spawnPopup('ARMOR SHATTERED!', '#38bdf8', stage.designWidth() / 2, stage.height * 0.24, 34);
                bossState = 'open';
                stateTimer = 1.15;
                currentAttack = null;
                telegraphText.text = 'STUNNED!';
                telegraphGfx.clear();
                damageBoss(28, true, true);
            } else {
                damageBoss(24, false, true);
            }
        } else if (action === 'skill_spring') {
            if (!unlockedSkills.includes('spring_counter') || frostMeter < 45) return;
            frostMeter -= 45;
            springCounterTimer = 0.85; // Tight active parry window: requires timing!
            sfx.skillSpring();
            spawnPopup('PARRY STANCE (0.85s)!', '#4ade80', stage.designWidth() / 2, stage.height * 0.65, 26);
            syncHud();
        } else if (action === 'skill_thermal') {
            if (!unlockedSkills.includes('thermal_dash') || frostMeter < 35) return;
            frostMeter -= 35;
            jabSide = 'L';
            jabTimer = 0.24;
            sfx.skillUppercut();
            pixelFx.spawn(cartoonPowFx, 0.5, 0.42, 0.6);
            if (bossState === 'open') {
                stateTimer += 0.45; // Rewards landing during an open stun window!
                spawnPopup('THERMAL COMBO! +STUN', '#fb923c', stage.designWidth() / 2, stage.height * 0.24, 30);
                damageBoss(28, true, true);
            } else {
                spawnPopup('THERMAL DASH!', '#fb923c', stage.designWidth() / 2, stage.height * 0.28, 24);
                damageBoss(12, false, true);
            }
        } else if (action === 'skill_mint') {
            if (!unlockedSkills.includes('peppermint_slow') || frostMeter < 40) return;
            frostMeter -= 40;
            mintSlowTimer = 4.0;
            sfx.skillSpring();
            pixelFx.spawn(frostNovaFx, 0.5, 0.45, 0.7);
            spawnPopup('MINT FREEZE! -40% SPD / +50% CRIT', '#2dd4bf', stage.designWidth() / 2, stage.height * 0.64, 24);
            syncHud();
        }
    };

    ACTION_LISTENERS.add(handleAction);

    const onKeyDown = (e: KeyboardEvent) => {
        const k = e.key.toLowerCase();
        const isGameKey =
            k === 'a' ||
            k === 'd' ||
            k === 's' ||
            k === 'j' ||
            k === 'k' ||
            k === 'z' ||
            k === 'x' ||
            k === '1' ||
            k === '2' ||
            k === '3' ||
            k === '4' ||
            k === ' ' ||
            k === 'arrowleft' ||
            k === 'arrowright' ||
            k === 'arrowdown';
        if (!isGameKey) return;
        e.preventDefault();
        if (e.repeat) return;

        if (k === 'a' || k === 'arrowleft') handleAction('dodge_left');
        else if (k === 'd' || k === 'arrowright') handleAction('dodge_right');
        else if (k === 's' || k === 'arrowdown') handleAction('guard');
        else if (k === 'j' || k === 'z') handleAction('jab_left');
        else if (k === 'k' || k === 'x') handleAction('jab_right');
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

    layoutArena();
    startBoss(DEV_TEST_FINAL_PHASE ? BOSSES.length - 1 : 0);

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

        pixelFx.update(rawDt);

        if (hitStopTimer > 0) {
            hitStopTimer -= rawDt;
            return;
        }

        const dt = rawDt;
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
        if (jabTimer > 0) {
            jabTimer -= dt;
            if (jabTimer <= 0) jabSide = null;
        }
        if (jabCooldown > 0) jabCooldown -= dt;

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
        }
        if (bossHitFlash > 0) {
            bossHitFlash -= dt;
            if (bossHitFlash <= 0 && bossState !== 'phase_shift') syncBossSprites();
        }
        if (playerHitFlash > 0) playerHitFlash -= dt;
        if (bossShake > 0) bossShake -= dt;

        // Pulsing icy aura behind Phase 2 True Form
        bossAuraGfx.clear();
        if (bossPhase === 2 && phaseSwapped && bossState !== 'disguise' && bossState !== 'ko') {
            const pulse = 0.5 + 0.5 * Math.sin(performance.now() * 0.008);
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
        if (typeof window !== 'undefined') {
            const win = window as unknown as { __snowFootLog?: string };
            const key = `${bossDef.id}:${bossPhase}:${bossState}:${activeFootY}:${Math.round(cy)}`;
            if (win.__snowFootLog !== key) {
                win.__snowFootLog = key;
                console.log('[SnowSurprise Ground]', {
                    boss: bossDef.id,
                    phase: bossPhase,
                    state: bossState,
                    cy: Math.round(cy),
                    footY: activeFootY,
                });
            }
        }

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
            bossContainer.rotation = 0;
            bossContainer.scale.set(1, 1);
            const bob = Math.sin(performance.now() * 0.004) * 4;
            bossContainer.position.set(cx, cy + bob);
        } else if (bossState === 'disguise') {
            stateTimer -= dt;
            const wobble = Math.sin(performance.now() * 0.012) * 4;
            bossContainer.position.set(cx + (stateTimer < 0.35 ? (Math.random() - 0.5) * 14 : 0), cy + wobble);
            bossContainer.scale.set(1.0);
            if (stateTimer <= 0) {
                bossState = 'reveal';
                stateTimer = 0.75;
                sfx.surpriseReveal();
                sfx.bell();
                addTrauma(0.5);
                pixelFx.spawn(frostNovaFx, 0.5, 0.45, 0.9);
                pixelFx.spawn(snowflakeBurstFx, 0.5, 0.45, 0.9);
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
                    pixelFx.spawn(frostNovaFx, 0.5, 0.44, 1.1);
                    pixelFx.spawn(snowflakeBurstFx, 0.5, 0.44, 1.1);
                    pixelFx.spawn(iceShatterFx, 0.5, 0.44, 0.9);
                    pixelFx.spawn(exclamationFx, 0.5, 0.2, 0.9);
                    spawnPopup('TRUE FORM! +15 HP / +25 FROST', '#67e8f9', cx, cy - 260, 28);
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
            const bob = Math.max(0, Math.sin(performance.now() * 0.006) * 2.5);
            const shakeX = bossShake > 0 ? (Math.random() - 0.5) * 12 : 0;
            bossContainer.position.set(cx + shakeX, cy - bob);
            bossContainer.rotation = 0;
            bossContainer.scale.set(1, 1 - bob * 0.008);
            telegraphText.text = '';
            telegraphGfx.clear();

            stateTimer -= dt;
            if (stateTimer <= 0) {
                const list = activeAttacks();
                currentAttack = list[Math.floor(Math.random() * list.length)];
                bossState = 'windup';
                stateTimer = currentAttack.windupSec;
                sfx.telegraph();
                pixelFx.spawn(exclamationFx, 0.5, 0.2, 0.45);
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

            const arrow =
                currentAttack.bestAvoid === 'left'
                    ? '<< DODGE LEFT!'
                    : currentAttack.bestAvoid === 'right'
                      ? 'DODGE RIGHT! >>'
                      : 'vv GUARD / DUCK! vv';
            telegraphText.text = arrow;
            telegraphText.position.set(cx, cy - 335);

            if (stateTimer <= 0) {
                bossState = 'strike';
                stateTimer = 0.16;
                bossContainer.rotation = -lean * 1.4;
                bossContainer.scale.set(1.18, 1.18);

                if (springCounterTimer > 0) {
                    springCounterTimer = 0;
                    sfx.parry();
                    pixelFx.spawn(parryFx, 0.5, 0.45, 0.65);
                    spawnPopup('SPRING COUNTER!!', '#4ade80', cx, cy - 220, 36);
                    bossState = 'open';
                    stateTimer = 1.25;
                    telegraphText.text = 'COUNTERED!';
                    damageBoss(32, true, true);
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
                        spawnPopup('NICE DODGE! +STAMINA', '#38bdf8', cx, cy - 220, 30);
                        bossState = 'open';
                        stateTimer = currentAttack.counterWindowSec;
                        telegraphText.text = 'HIT NOW!';
                        syncHud();
                    } else if (guardTimer > 0) {
                        const chip = Math.round(currentAttack.damage * 0.3);
                        playerHp = Math.max(0, playerHp - chip);
                        sfx.block();
                        addTrauma(0.2);
                        spawnPopup(`BLOCKED (-${chip})`, '#cbd5e1', cx, h * 0.68, 24);
                        syncHud();
                    } else {
                        playerHp = Math.max(0, playerHp - currentAttack.damage);
                        combo = 0;
                        playerHitFlash = 0.22;
                        sfx.playerHit();
                        addTrauma(0.55);
                        triggerHitStop(0.06);
                        pixelFx.spawn(bluntHitFx, 0.5, 0.72, 0.45);
                        spawnPopup(`-${currentAttack.damage}`, '#f87171', cx, h * 0.68, 34);
                        if (playerHp <= 0) {
                            submitLeaderboardSafe(score);
                            syncHud({ runStatus: 'player_ko', bannerText: 'KNOCKED OUT!' });
                        } else {
                            syncHud();
                        }
                    }
                }
            }
        } else if (bossState === 'strike') {
            stateTimer -= dt;
            if (stateTimer <= 0) {
                bossState = 'idle';
                bossContainer.rotation = 0;
                bossContainer.scale.set(1, 1);
                stateTimer = activePhase2()?.idleCooldown ?? Math.max(0.45, idleCooldown - bossIdx * 0.12);
            }
        } else if (bossState === 'open') {
            stateTimer -= dt;
            const sway = Math.sin(performance.now() * 0.03);
            bossContainer.rotation = sway * 0.06;
            bossContainer.position.set(cx + sway * 10, cy + 4);
            bossContainer.scale.set(1.03, 0.96);
            telegraphText.position.set(cx, cy - 335);
            if (stateTimer <= 0) {
                bossState = 'idle';
                bossContainer.rotation = 0;
                bossContainer.scale.set(1, 1);
                stateTimer = bossPhase === 2 ? 0.48 : 0.65;
                telegraphText.text = '';
            }
        } else if (bossState === 'ko') {
            bossContainer.y -= 90 * dt;
            bossContainer.rotation += 2.2 * dt;
            bossContainer.alpha = Math.max(0, stateTimer / 2.0);
            stateTimer = Math.max(0, stateTimer - dt);
        }

        // Player gloves positioning & spring aura
        playerAuraGfx.clear();
        if (springCounterTimer > 0) {
            playerAuraGfx.rect(-180, -80, 360, 160).stroke({ color: 0x4ade80, width: 5, alpha: 0.85 });
        }

        const dodgeOffset = dodgeDir * 145;
        const guardOffsetY = guardTimer > 0 ? 48 : 0;
        const jabOffsetLY = jabSide === 'L' ? -160 : 0;
        const jabOffsetRY = jabSide === 'R' ? -160 : 0;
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
            ACTION_LISTENERS.delete(handleAction);
            offResize();
            pixelFx.destroy();
            world.destroy({ children: true });
        },
    };
}
