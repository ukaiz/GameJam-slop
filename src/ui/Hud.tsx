/**
 * In-game HUD & Touch/Click Arcade Controls — crisp pixel-framed battle boxes
 * with reactive player portrait, segmented HP/Frost bars, and skill cards.
 */
import { useEffect, useRef, useState } from 'react';
import { dispatchBoxingAction } from '../game/boxingScene.ts';
import { PRE_FINAL_BOSS_IDS, store, useStore } from '../state/store.ts';

export default function Hud() {
    const bossIndex = useStore((s) => s.bossIndex);
    const bossName = useStore((s) => s.bossName);
    const bossSubtitle = useStore((s) => s.bossSubtitle);
    const bossHp = useStore((s) => s.bossHp);
    const bossMaxHp = useStore((s) => s.bossMaxHp);
    const bossEnergy = useStore((s) => s.bossEnergy);
    const bossEnergySkill = useStore((s) => s.bossEnergySkill);
    const bossArmor = useStore((s) => s.bossArmor);
    const bossPhase = useStore((s) => s.bossPhase);

    const playerHp = useStore((s) => s.playerHp);
    const playerMaxHp = useStore((s) => s.playerMaxHp);
    const stamina = useStore((s) => s.stamina);
    const maxStamina = useStore((s) => s.maxStamina);
    const exhausted = useStore((s) => s.exhausted);
    const dodgeReady = useStore((s) => s.dodgeReady);
    const guardReady = useStore((s) => s.guardReady);
    const jabReady = useStore((s) => s.jabReady);
    const springActive = useStore((s) => s.springActive);
    const mintSlowActive = useStore((s) => s.mintSlowActive);
    const playerChillActive = useStore((s) => s.playerChillActive);
    const bossCoilGuardActive = useStore((s) => s.bossCoilGuardActive);
    const runTimeSec = useStore((s) => s.runTimeSec);
    const frostMeter = useStore((s) => s.frostMeter);
    const combo = useStore((s) => s.combo);
    const score = useStore((s) => s.score);
    const bestScore = useStore((s) => s.bestScore);
    const domainName = useStore((s) => s.domainName);
    const unlockedSkills = useStore((s) => s.unlockedSkills);
    const bossDecisions = useStore((s) => s.bossDecisions);
    const runStatus = useStore((s) => s.runStatus);
    const bannerText = useStore((s) => s.bannerText);
    const newlyStolenSkill = useStore((s) => s.newlyStolenSkill);
    const paused = useStore((s) => s.paused);
    const muted = useStore((s) => s.muted);

    const handleRetry = () => {
        if (runStatus === 'victory') {
            // GameCanvas holds the final outro frame until runStatus leaves 'victory',
            // then mounts a fresh boxingScene cleanly.
            store.patch({ runStatus: 'intro' });
        } else {
            dispatchBoxingAction('restart');
        }
    };

    useEffect(() => {
        if (runStatus !== 'victory') return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.code === 'Space' || e.code === 'Enter') {
                e.preventDefault();
                store.patch({ runStatus: 'intro' });
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [runStatus]);

    const mins = Math.floor(runTimeSec / 60);
    const secs = Math.floor(runTimeSec % 60);
    const timeStr = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

    const bossPct = bossMaxHp > 0 ? Math.max(0, (bossHp / bossMaxHp) * 100) : 0;
    const playerPct = playerMaxHp > 0 ? Math.max(0, (playerHp / playerMaxHp) * 100) : 0;

    // Delayed white damage trail + micro-shake when player takes a hit
    const prevPlayerPctRef = useRef(playerPct);
    const hpBarRef = useRef<HTMLDivElement | null>(null);
    const [hpTrailPct, setHpTrailPct] = useState(playerPct);
    const [hpTrailInstant, setHpTrailInstant] = useState(false);

    useEffect(() => {
        const prev = prevPlayerPctRef.current;
        prevPlayerPctRef.current = playerPct;

        if (playerPct < prev) {
            const el = hpBarRef.current;
            if (el) {
                el.classList.remove('px-hp-shake');
                void el.offsetWidth;
                el.classList.add('px-hp-shake');
            }
            setHpTrailInstant(false);
            const timer = window.setTimeout(() => setHpTrailPct(playerPct), 420);
            return () => window.clearTimeout(timer);
        }

        // Heal, respawn, or reset: snap white bar immediately
        setHpTrailInstant(true);
        setHpTrailPct(playerPct);
    }, [playerPct]);

    const SKILL_SLOTS = [
        { id: 'icicle_uppercut', bossId: 'chilly_champ', action: 'skill_uppercut', cost: 40, label: '[1] ICICLE · 40', activeClass: 'bg-sky-400' },
        { id: 'spring_counter', bossId: 'jack_gift', action: 'skill_spring', cost: 45, label: '[2] PARRY · 45', activeClass: 'bg-emerald-400' },
        { id: 'thermal_dash', bossId: 'coal_yeti', action: 'skill_thermal', cost: 35, label: '[3] THERMAL · 35', activeClass: 'bg-orange-400' },
        { id: 'peppermint_slow', bossId: 'baron_peppermint', action: 'skill_mint', cost: 40, label: '[4] MINT · 40', activeClass: 'bg-teal-300' },
    ] as const;
    const activeSkills = SKILL_SLOTS.filter((s) => unlockedSkills.includes(s.id));
    const currentBossId = PRE_FINAL_BOSS_IDS[bossIndex];
    const currentDecision = currentBossId ? bossDecisions[currentBossId] : undefined;
    const isEliminated = currentDecision === 'eliminate';
    const [rawRewardTitle, rewardDesc] = newlyStolenSkill ? newlyStolenSkill.split(' — ') : [null, null];
    const rewardTitle = rawRewardTitle ? rawRewardTitle.replace(/\s*\[\d+\]\s*$/, '') : null;

    return (
        <div className="pointer-events-none absolute inset-0 flex flex-col justify-between pt-safe-top pb-safe-bottom font-mono">
            {/* Top Bar: Score Box + Boss HP Battle Box + Menu */}
            <div className="flex flex-wrap md:flex-nowrap items-start justify-between gap-1 sm:gap-3 px-1.5 sm:px-4 pt-1 sm:pt-3">
                <div className="px-panel-ice px-2 sm:px-3 py-0.5 sm:py-1.5 min-w-0">
                    <div className="text-[10px] sm:text-sm font-black tracking-wider text-sky-300 tabular-nums leading-tight px-shadow">
                        SCORE {score.toLocaleString()} {combo > 1 ? `· ${combo}x` : ''}
                    </div>
                    <div className="text-[8px] sm:text-[11px] font-bold text-slate-300 leading-tight">
                        RND {bossIndex + 1}/5 · {timeStr} · BEST {bestScore.toLocaleString()}
                    </div>
                    {(springActive || mintSlowActive || playerChillActive || bossCoilGuardActive) && (
                        <div className="mt-0.5 flex flex-wrap gap-1">
                            {springActive && <span className="border border-emerald-300 bg-emerald-500/30 px-1 text-[8px] font-black text-emerald-200">PARRY READY</span>}
                            {mintSlowActive && <span className="border border-teal-300 bg-teal-500/30 px-1 text-[8px] font-black text-teal-200">MINT SLOW</span>}
                            {playerChillActive && <span className="border border-cyan-300 bg-cyan-500/30 px-1 text-[8px] font-black text-cyan-200">CHILLED</span>}
                            {bossCoilGuardActive && <span className="border border-amber-300 bg-amber-500/30 px-1 text-[8px] font-black text-amber-200">COIL GUARD</span>}
                        </div>
                    )}
                    <div
                        className={`hidden sm:block text-[10px] font-bold tracking-wider uppercase ${
                            bossPhase === 2 ? 'text-fuchsia-300' : 'text-cyan-300/90'
                        }`}
                    >
                        {domainName}
                    </div>
                </div>

                {/* Boss Health Battle Box */}
                <div className="px-panel order-3 md:order-none basis-full md:basis-auto w-full md:w-auto md:flex-1 min-w-0 max-w-md mx-auto px-2 sm:px-3 py-1 sm:py-2">
                    <div className="flex flex-wrap items-center justify-between gap-1 text-[9px] sm:text-xs font-black tracking-wider uppercase mb-0.5 sm:mb-1 leading-tight px-shadow">
                        <span className={bossPhase === 2 ? 'text-cyan-200' : 'text-white'}>{bossName}</span>
                        <div className="flex items-center gap-1">
                            {bossPhase === 2 && (
                                <span className="border border-cyan-300 bg-cyan-500/30 px-1 py-0.5 text-[8px] sm:text-[10px] text-cyan-200">
                                    PHASE 2
                                </span>
                            )}
                            {bossArmor ? (
                                <span className="border border-sky-300 bg-sky-500/30 px-1 py-0.5 text-[8px] sm:text-[10px] text-sky-200">
                                    ICE ARMOR
                                </span>
                            ) : (
                                <span className="hidden sm:inline text-amber-300 text-[10px]">{bossSubtitle}</span>
                            )}
                        </div>
                    </div>
                    <div className="px-bar h-3 sm:h-4 w-full">
                        <div
                            className={`px-bar-fill transition-all duration-75 ${
                                bossPhase === 2
                                    ? 'bg-gradient-to-r from-cyan-400 via-sky-500 to-fuchsia-400'
                                    : 'bg-gradient-to-r from-rose-500 to-amber-400'
                            }`}
                            style={{ width: `${bossPct}%` }}
                        />
                    </div>
                    {/* Boss Energy Bar for Signature Skill */}
                    <div className="mt-1 sm:mt-1.5 flex items-center justify-between text-[8px] sm:text-[9px] font-black tracking-wider uppercase leading-tight">
                        <span className={bossEnergy >= 95 ? 'text-amber-200 animate-pulse' : 'text-violet-300'}>
                            {bossEnergy >= 95 ? `★ ${bossEnergySkill} READY!` : `⚡ ${bossEnergySkill}`}
                        </span>
                        <span className="text-slate-300 tabular-nums">{Math.round(bossEnergy)}%</span>
                    </div>
                    <div className="px-bar mt-0.5 h-2 w-full">
                        <div
                            className={`px-bar-fill transition-all duration-75 ${
                                bossEnergy >= 95
                                    ? 'bg-gradient-to-r from-amber-300 via-yellow-200 to-rose-400'
                                    : 'bg-gradient-to-r from-violet-500 to-fuchsia-400'
                            }`}
                            style={{ width: `${Math.min(100, Math.max(0, bossEnergy))}%` }}
                        />
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        className="px-btn pointer-events-auto bg-[#050814]/95 px-3 py-1.5 text-xs font-black text-slate-100"
                        onClick={() => store.patch({ muted: !muted })}
                    >
                        {muted ? 'SFX:OFF' : 'SFX:ON'}
                    </button>
                    <button
                        type="button"
                        className="px-btn pointer-events-auto bg-[#050814]/95 px-3 py-1.5 text-xs font-black text-slate-100"
                        onClick={() => store.patch({ phase: 'menu', paused: true, hasActiveRun: true })}
                    >
                        MENU
                    </button>
                </div>
            </div>

            {/* Center Intro / Boss KO / Victory / Player KO Overlays */}
            <div
                className={`flex flex-1 flex-col items-center px-3 sm:px-4 text-center ${
                    runStatus === 'boss_choice' || runStatus === 'boss_ko' || runStatus === 'intro'
                        ? 'justify-end pb-2 sm:pb-4'
                        : 'justify-center'
                }`}
            >
                {runStatus === 'fighting' && bossIndex === 0 && runTimeSec < 3.5 && (
                    <div className="md:hidden mb-auto mt-2 border border-sky-300/70 bg-[#050814]/75 px-3 py-1 text-[10px] font-black tracking-wider text-sky-200 uppercase">
                        ← → ↓ NÉ &nbsp;·&nbsp; ↖ ↑ ↗ ĐÁNH
                    </div>
                )}

                {runStatus === 'intro' && bannerText && (
                    <div className="px-panel-gold px-4 py-2 sm:px-6 sm:py-3">
                        <p className="text-sm sm:text-2xl font-black tracking-wider text-amber-300 uppercase px-shadow">
                            * {bannerText}
                        </p>
                    </div>
                )}

                {runStatus === 'boss_choice' && (
                    <div className="px-panel pointer-events-auto max-w-md p-4">
                        <p className="text-xl sm:text-2xl font-black text-amber-300 px-shadow">* {bannerText}</p>
                        <div className="mt-4 grid grid-cols-2 gap-3">
                            <button
                                type="button"
                                className="px-btn bg-emerald-400 px-4 py-3 text-sm sm:text-base font-black text-slate-950"
                                onClick={() => dispatchBoxingAction('spare_boss')}
                            >
                                SPARE<span className="hidden md:inline"> [Z]</span>
                            </button>
                            <button
                                type="button"
                                className="px-btn bg-rose-500 px-4 py-3 text-sm sm:text-base font-black text-white"
                                onClick={() => dispatchBoxingAction('eliminate_boss')}
                            >
                                ELIMINATE<span className="hidden md:inline"> [X]</span>
                            </button>
                        </div>
                    </div>
                )}

                {runStatus === 'boss_ko' && (
                    <div className={`pointer-events-auto max-w-md p-4 ${isEliminated ? 'px-panel-pink' : 'px-panel-ice'}`}>
                        <p className="text-xl sm:text-2xl font-black text-amber-300 px-shadow">* {bannerText}</p>
                        {currentBossId && (
                            <div
                                className={`mt-3 flex items-center gap-3 px-4 py-3 border-2 ${
                                    isEliminated
                                        ? 'border-fuchsia-300/80 bg-rose-950/45'
                                        : 'border-sky-300/80 bg-sky-950/45'
                                }`}
                            >
                                <img
                                    src={`images/icon_${isEliminated ? 'soul' : 'present'}_${currentBossId}.png`}
                                    alt={isEliminated ? 'Soul' : 'Present'}
                                    className="px-art h-14 w-14 shrink-0"
                                />
                                <div className="text-left">
                                    <p
                                        className={`text-[10px] font-black uppercase tracking-[0.22em] px-shadow ${
                                            isEliminated ? 'text-fuchsia-300' : 'text-sky-300'
                                        }`}
                                    >
                                        {isEliminated ? 'SOUL CLAIMED' : 'PRESENT RECEIVED'}
                                    </p>
                                    {rewardTitle && (
                                        <p className="mt-0.5 text-sm sm:text-base font-black text-white px-shadow">
                                            {rewardTitle}
                                        </p>
                                    )}
                                    {rewardDesc && (
                                        <p
                                            className={`mt-1 text-[11px] sm:text-xs font-bold leading-snug ${
                                                isEliminated ? 'text-rose-100/90' : 'text-cyan-100/90'
                                            }`}
                                        >
                                            {rewardDesc}
                                        </p>
                                    )}
                                </div>
                            </div>
                        )}
                        <button
                            type="button"
                            className="px-btn mt-4 w-full bg-sky-400 px-6 py-3 text-base font-black text-slate-950"
                            onClick={() => dispatchBoxingAction('next_boss')}
                        >
                            NEXT BOSS<span className="hidden md:inline"> [SPACE]</span> →
                        </button>
                    </div>
                )}

                {(runStatus === 'player_ko' || runStatus === 'victory') && (
                    <div className="px-panel-gold pointer-events-auto w-full max-w-md px-6 py-5">
                        <p className="text-xl sm:text-2xl font-black tracking-wider text-amber-300 uppercase px-shadow">
                            {runStatus === 'victory' ? '* VICTORY!' : '* KNOCKED OUT!'}
                        </p>
                        {runStatus === 'victory' ? (
                            <>
                                <div className="px-panel-ice mt-3 px-4 py-3">
                                    <p className="text-lg font-black text-white tabular-nums px-shadow">
                                        FINAL SCORE: {score.toLocaleString()}
                                    </p>
                                    <p className="mt-1 text-sm font-black text-sky-300 tabular-nums px-shadow">
                                        BEST SCORE: {bestScore.toLocaleString()}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    className="px-btn mt-5 w-full bg-emerald-400 px-6 py-3 text-base font-black text-slate-950"
                                    onClick={handleRetry}
                                >
                                    PLAY AGAIN<span className="hidden md:inline"> [SPACE]</span>
                                </button>
                            </>
                        ) : (
                            <p className="mt-3 text-sm font-black tracking-wide text-sky-300 animate-pulse px-shadow">
                                RESPAWNING AT {bossPhase === 2 ? 'PHASE 1' : 'THIS BOSS'}...
                            </p>
                        )}
                    </div>
                )}
            </div>

            {/* Bottom Controls + Wide Player Status Console */}
            <div className="flex items-stretch justify-between gap-1.5 px-2 sm:px-3 pb-2 sm:pb-3 max-w-full">
                {/* Left: Dodge & Guard Arcade Buttons (Desktop / wide screens; mobile uses swipe gestures) */}
                <div className="pointer-events-auto hidden md:flex items-stretch gap-1 shrink-0">
                    <button
                        type="button"
                        disabled={!dodgeReady}
                        className={`px-btn px-2 py-1.5 xl:px-3 xl:py-2 text-[10px] xl:text-xs font-black whitespace-nowrap ${dodgeReady ? "bg-[#050814]/95 text-white" : "border-slate-700 bg-slate-950/70 text-slate-500 opacity-60"}`}
                        onPointerDown={() => dispatchBoxingAction('dodge_left')}
                    >
                        ← DODGE [A]
                    </button>
                    <button
                        type="button"
                        disabled={!guardReady}
                        className={`px-btn px-2 py-1.5 xl:px-3 xl:py-2 text-[10px] xl:text-xs font-black whitespace-nowrap ${guardReady ? "bg-[#050814]/95 text-white" : "border-slate-700 bg-slate-950/70 text-slate-500 opacity-60"}`}
                        onPointerDown={() => dispatchBoxingAction('guard')}
                    >
                        ↓ GUARD [S]
                    </button>
                    <button
                        type="button"
                        disabled={!dodgeReady}
                        className={`px-btn px-2 py-1.5 xl:px-3 xl:py-2 text-[10px] xl:text-xs font-black whitespace-nowrap ${dodgeReady ? "bg-[#050814]/95 text-white" : "border-slate-700 bg-slate-950/70 text-slate-500 opacity-60"}`}
                        onPointerDown={() => dispatchBoxingAction('dodge_right')}
                    >
                        DODGE [D] →
                    </button>
                </div>

                {/* Center: Full-width Player Portrait + HP/Frost/Stamina + Skills */}
                <div className="px-panel flex flex-1 min-w-0 max-w-full md:max-w-3xl xl:max-w-4xl flex-col-reverse md:flex-row items-stretch gap-1.5 md:gap-2 px-2 sm:px-2.5 py-1.5 sm:py-2 overflow-hidden">
                    <div className="flex flex-1 min-w-0 items-stretch gap-2 sm:gap-2.5">
                        {/* Portrait */}
                        <img
                            src="images/player_portrait.png"
                            alt="Challenger"
                            className={`px-art h-11 w-11 lg:h-16 lg:w-16 self-center shrink-0 border-2 bg-[#090d16] shadow-[2px_2px_0_#020617] ${
                                playerPct <= 25
                                    ? 'border-rose-400 animate-pulse'
                                    : playerPct <= 50
                                      ? 'border-amber-300'
                                      : 'border-emerald-300'
                            }`}
                        />

                        {/* Vital Bars */}
                        <div className="flex flex-1 min-w-0 lg:min-w-[190px] flex-col justify-between gap-1">
                            {/* HP Bar */}
                            <div>
                                <div className="flex items-baseline justify-between text-xs font-black tracking-wide leading-none mb-1 px-shadow">
                                    <span
                                        className={
                                            playerPct <= 25
                                                ? 'text-rose-400'
                                                : playerPct <= 50
                                                  ? 'text-amber-300'
                                                  : 'text-emerald-300'
                                        }
                                    >
                                        HP {playerHp}/{playerMaxHp}
                                    </span>
                                    <span className="text-[11px] text-sky-300 tabular-nums">
                                        FROST {frostMeter}%
                                    </span>
                                </div>
                                <div ref={hpBarRef} className="px-bar h-3.5 w-full">
                                    <div
                                        className="absolute inset-y-0 left-0 bg-white"
                                        style={{
                                            width: `${Math.max(playerPct, hpTrailPct)}%`,
                                            transition: hpTrailInstant
                                                ? 'none'
                                                : 'width 1200ms cubic-bezier(0.22, 1, 0.36, 1)',
                                        }}
                                    />
                                    <div
                                        className={`px-bar-fill relative z-10 transition-[width] duration-75 ${
                                            playerPct <= 25
                                                ? 'bg-gradient-to-r from-rose-600 to-rose-400'
                                                : playerPct <= 50
                                                  ? 'bg-gradient-to-r from-amber-500 to-yellow-300'
                                                  : 'bg-gradient-to-r from-emerald-500 to-lime-300'
                                        }`}
                                        style={{ width: `${playerPct}%` }}
                                    />
                                </div>
                            </div>

                            {/* Frost Bar */}
                            <div className="px-bar h-2.5 w-full">
                                <div
                                    className="px-bar-fill bg-gradient-to-r from-sky-500 to-cyan-300 transition-all duration-100"
                                    style={{ width: `${frostMeter}%` }}
                                />
                            </div>

                            {/* Stamina Pips */}
                            <div className="flex items-center gap-1.5">
                                <span
                                    className={`text-[10px] font-black tracking-wider shrink-0 w-10 ${
                                        exhausted ? 'text-rose-400 animate-pulse' : 'text-amber-300'
                                    }`}
                                >
                                    {exhausted ? 'TIRED!' : 'STM'}
                                </span>
                                <div className="flex flex-1 items-center gap-1">
                                    {Array.from({ length: maxStamina }).map((_, i) => (
                                        <div
                                            key={i}
                                            className={`h-2.5 flex-1 border ${
                                                i < stamina
                                                    ? 'border-amber-200 bg-amber-400'
                                                    : exhausted
                                                      ? 'border-rose-500/80 bg-rose-950'
                                                      : 'border-slate-700 bg-slate-900'
                                            }`}
                                        />
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Stolen Skills Grid (full-width row above vitals on mobile portrait; right side on PC) */}
                    {activeSkills.length > 0 && (
                        <div className="grid grid-cols-2 gap-1.5 pb-1.5 border-b-2 border-slate-700/80 md:pb-0 md:border-b-0 md:pl-2 md:border-l-2 md:shrink-0 md:min-w-[160px] lg:min-w-[250px] w-full md:w-auto">
                            {activeSkills.map((skill) => {
                                const ready = frostMeter >= skill.cost;
                                const iconKind = bossDecisions[skill.bossId] === 'eliminate' ? 'soul' : 'present';
                                return (
                                    <button
                                        key={skill.id}
                                        type="button"
                                        disabled={!ready}
                                        className={`px-btn pointer-events-auto flex items-center gap-1.5 px-2 py-1.5 md:px-2.5 md:py-1 text-[10px] md:text-[11px] font-black leading-tight whitespace-nowrap truncate ${
                                            ready
                                                ? `${skill.activeClass} text-slate-950`
                                                : 'border-slate-700 bg-slate-950/90 text-slate-500'
                                        }`}
                                        onPointerDown={() => dispatchBoxingAction(skill.action)}
                                    >
                                        <img
                                            src={`images/icon_${iconKind}_${skill.bossId}.png`}
                                            alt=""
                                            className="px-art h-5 w-5 shrink-0"
                                        />
                                        <span>{skill.label}</span>
                                    </button>
                                );
                            })}
                        </div>
                    )}
                </div>

                {/* Right: Punch Arcade Buttons (Desktop / wide screens; mobile uses swipe gestures) */}
                <div className="pointer-events-auto hidden md:flex items-stretch gap-1 shrink-0">
                    <button
                        type="button"
                        disabled={!jabReady}
                        className={`px-btn px-2 py-1.5 xl:px-3 xl:py-2 text-[10px] xl:text-xs font-black whitespace-nowrap ${jabReady ? "bg-sky-500 text-slate-950" : "border-slate-700 bg-slate-900 text-slate-500 opacity-60"}`}
                        onPointerDown={() => dispatchBoxingAction('jab_left')}
                    >
                        ← L [←+J]
                    </button>
                    <button
                        type="button"
                        disabled={!jabReady}
                        className={`px-btn px-2 py-1.5 xl:px-3 xl:py-2 text-[10px] xl:text-xs font-black whitespace-nowrap ${jabReady ? "bg-cyan-400 text-slate-950" : "border-slate-700 bg-slate-900 text-slate-500 opacity-60"}`}
                        onPointerDown={() => dispatchBoxingAction('jab_up')}
                    >
                        ↑ UP [↑+J]
                    </button>
                    <button
                        type="button"
                        disabled={!jabReady}
                        className={`px-btn px-2 py-1.5 xl:px-3 xl:py-2 text-[10px] xl:text-xs font-black whitespace-nowrap ${jabReady ? "bg-sky-500 text-slate-950" : "border-slate-700 bg-slate-900 text-slate-500 opacity-60"}`}
                        onPointerDown={() => dispatchBoxingAction('jab_right')}
                    >
                        R → [→+J]
                    </button>
                </div>
            </div>

            {paused && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/75">
                    <div className="px-panel-ice px-8 py-4">
                        <p className="text-3xl font-black tracking-widest text-sky-300 px-title-shadow">PAUSED</p>
                    </div>
                </div>
            )}
        </div>
    );
}
