/**
 * In-game HUD & Touch/Click Arcade Controls — crisp pixel-framed battle boxes
 * with reactive player portrait, segmented HP/Frost bars, and skill cards.
 */
import { dispatchBoxingAction } from '../game/boxingScene.ts';
import { store, useStore } from '../state/store.ts';

export default function Hud() {
    const bossIndex = useStore((s) => s.bossIndex);
    const bossName = useStore((s) => s.bossName);
    const bossSubtitle = useStore((s) => s.bossSubtitle);
    const bossHp = useStore((s) => s.bossHp);
    const bossMaxHp = useStore((s) => s.bossMaxHp);
    const bossArmor = useStore((s) => s.bossArmor);
    const bossPhase = useStore((s) => s.bossPhase);

    const playerHp = useStore((s) => s.playerHp);
    const playerMaxHp = useStore((s) => s.playerMaxHp);
    const stamina = useStore((s) => s.stamina);
    const maxStamina = useStore((s) => s.maxStamina);
    const exhausted = useStore((s) => s.exhausted);
    const frostMeter = useStore((s) => s.frostMeter);
    const combo = useStore((s) => s.combo);
    const score = useStore((s) => s.score);
    const bestScore = useStore((s) => s.bestScore);
    const domainName = useStore((s) => s.domainName);
    const unlockedSkills = useStore((s) => s.unlockedSkills);
    const runStatus = useStore((s) => s.runStatus);
    const bannerText = useStore((s) => s.bannerText);
    const newlyStolenSkill = useStore((s) => s.newlyStolenSkill);
    const paused = useStore((s) => s.paused);
    const muted = useStore((s) => s.muted);

    const bossPct = bossMaxHp > 0 ? Math.max(0, (bossHp / bossMaxHp) * 100) : 0;
    const playerPct = playerMaxHp > 0 ? Math.max(0, (playerHp / playerMaxHp) * 100) : 0;

    const hasUppercut = unlockedSkills.includes('icicle_uppercut');
    const hasSpring = unlockedSkills.includes('spring_counter');
    const hasThermal = unlockedSkills.includes('thermal_dash');
    const hasMint = unlockedSkills.includes('peppermint_slow');

    return (
        <div className="pointer-events-none absolute inset-0 flex flex-col justify-between pt-safe-top pb-safe-bottom font-mono">
            {/* Top Bar: Score Box + Boss HP Battle Box + Menu */}
            <div className="flex items-start justify-between gap-3 px-4 pt-3">
                <div className="border-2 border-sky-300 bg-[#050814]/90 px-3 py-1.5 shadow-[4px_4px_0_#020617]">
                    <div className="text-sm font-black tracking-wider text-sky-300 tabular-nums">
                        SCORE {score.toLocaleString()} {combo > 1 ? `· ${combo}x` : ''}
                    </div>
                    <div className="text-[11px] font-bold text-slate-300">
                        RND {bossIndex + 1}/5 · BEST {bestScore.toLocaleString()}
                    </div>
                    <div
                        className={`text-[10px] font-bold tracking-wider uppercase ${
                            bossPhase === 2 ? 'text-fuchsia-300' : 'text-cyan-300/90'
                        }`}
                    >
                        {domainName}
                    </div>
                </div>

                {/* Boss Health Battle Box */}
                <div className="flex-1 max-w-md mx-auto border-2 border-white bg-[#050814]/90 px-3 py-2 shadow-[4px_4px_0_#020617]">
                    <div className="flex items-center justify-between text-xs font-black tracking-wider uppercase mb-1.5">
                        <span className={bossPhase === 2 ? 'text-cyan-200' : 'text-white'}>{bossName}</span>
                        <div className="flex items-center gap-1.5">
                            {bossPhase === 2 && (
                                <span className="border border-cyan-300 bg-cyan-500/30 px-1.5 py-0.5 text-[10px] text-cyan-200">
                                    PHASE 2
                                </span>
                            )}
                            {bossArmor ? (
                                <span className="border border-sky-300 bg-sky-500/30 px-1.5 py-0.5 text-[10px] text-sky-200">
                                    ICE ARMOR
                                </span>
                            ) : (
                                <span className="text-amber-300 text-[10px]">{bossSubtitle}</span>
                            )}
                        </div>
                    </div>
                    <div className="h-3.5 w-full border-2 border-slate-600 bg-slate-950">
                        <div
                            className={`h-full transition-all duration-75 ${
                                bossPhase === 2
                                    ? 'bg-gradient-to-r from-cyan-400 via-sky-500 to-fuchsia-400'
                                    : 'bg-gradient-to-r from-rose-500 to-amber-400'
                            }`}
                            style={{ width: `${bossPct}%` }}
                        />
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        className="pointer-events-auto border-2 border-slate-400 bg-[#050814]/90 px-3 py-1.5 text-xs font-black text-slate-100 shadow-[3px_3px_0_#020617] active:translate-y-0.5"
                        onClick={() => store.patch({ muted: !muted })}
                    >
                        {muted ? 'SFX:OFF' : 'SFX:ON'}
                    </button>
                    <button
                        type="button"
                        className="pointer-events-auto border-2 border-slate-400 bg-[#050814]/90 px-3 py-1.5 text-xs font-black text-slate-100 shadow-[3px_3px_0_#020617] active:translate-y-0.5"
                        onClick={() => store.patch({ phase: 'menu' })}
                    >
                        MENU
                    </button>
                </div>
            </div>

            {/* Center Intro / Boss KO / Victory / Player KO Overlays */}
            <div className="flex flex-col items-center justify-center px-4 text-center">
                {runStatus === 'intro' && bannerText && (
                    <div className="border-4 border-white bg-[#050814]/95 px-6 py-3 shadow-[6px_6px_0_#020617]">
                        <p className="text-lg sm:text-2xl font-black tracking-wider text-amber-300 uppercase">
                            * {bannerText}
                        </p>
                    </div>
                )}

                {runStatus === 'boss_ko' && (
                    <div className="pointer-events-auto max-w-md border-4 border-white bg-[#050814]/95 p-5 shadow-[8px_8px_0_#020617]">
                        <p className="text-2xl font-black text-amber-300">* {bannerText}</p>
                        {newlyStolenSkill && (
                            <div className="mt-3 border-2 border-sky-400 bg-sky-950/80 p-3">
                                <p className="text-xs font-black uppercase tracking-widest text-sky-300">
                                    SKILL STOLEN!
                                </p>
                                <p className="mt-1 text-sm font-black text-white">{newlyStolenSkill}</p>
                            </div>
                        )}
                        <button
                            type="button"
                            className="mt-4 w-full border-2 border-white bg-sky-400 px-6 py-3 text-base font-black text-slate-950 shadow-[4px_4px_0_#020617] active:translate-y-0.5"
                            onClick={() => dispatchBoxingAction('next_boss')}
                        >
                            NEXT BOSS [SPACE] →
                        </button>
                    </div>
                )}

                {(runStatus === 'player_ko' || runStatus === 'victory') && (
                    <div className="pointer-events-auto max-w-md border-4 border-amber-300 bg-[#050814]/95 p-6 shadow-[8px_8px_0_#020617]">
                        <p className="text-2xl sm:text-3xl font-black text-amber-300">
                            {runStatus === 'victory' ? '* SNOW SURPRISE CHAMPION!' : '* KNOCKED OUT!'}
                        </p>
                        <p className="mt-2 text-lg font-black text-white">
                            FINAL SCORE: {score.toLocaleString()}
                        </p>
                        <p className="text-xs font-bold text-slate-400">BEST: {bestScore.toLocaleString()}</p>
                        <button
                            type="button"
                            className="mt-5 w-full border-2 border-white bg-emerald-400 px-6 py-3 text-base font-black text-slate-950 shadow-[4px_4px_0_#020617] active:translate-y-0.5"
                            onClick={() => dispatchBoxingAction('restart')}
                        >
                            PLAY AGAIN [SPACE]
                        </button>
                    </div>
                )}
            </div>

            {/* Bottom Controls + Player Portrait + HP & Frost Battle Box */}
            <div className="flex items-end justify-between gap-2 px-4 pb-3">
                {/* Left: Dodge & Guard Arcade Buttons */}
                <div className="pointer-events-auto flex items-center gap-1.5">
                    <button
                        type="button"
                        className="border-2 border-white bg-[#050814]/90 px-3.5 py-3 text-xs sm:text-sm font-black text-white shadow-[3px_3px_0_#020617] active:translate-y-0.5 active:bg-sky-900"
                        onPointerDown={() => dispatchBoxingAction('dodge_left')}
                    >
                        ← DODGE [A]
                    </button>
                    <button
                        type="button"
                        className="border-2 border-white bg-[#050814]/90 px-3.5 py-3 text-xs sm:text-sm font-black text-white shadow-[3px_3px_0_#020617] active:translate-y-0.5 active:bg-sky-900"
                        onPointerDown={() => dispatchBoxingAction('guard')}
                    >
                        ↓ GUARD [S]
                    </button>
                    <button
                        type="button"
                        className="border-2 border-white bg-[#050814]/90 px-3.5 py-3 text-xs sm:text-sm font-black text-white shadow-[3px_3px_0_#020617] active:translate-y-0.5 active:bg-sky-900"
                        onPointerDown={() => dispatchBoxingAction('dodge_right')}
                    >
                        DODGE [D] →
                    </button>
                </div>

                {/* Center: Player Portrait + HP / Frost Battle Panel + Stolen Skills */}
                <div className="flex flex-col items-center gap-1.5 min-w-[260px]">
                    <div className="grid w-full grid-cols-2 gap-1">
                        {hasUppercut && (
                            <button
                                type="button"
                                disabled={frostMeter < 40}
                                className={`pointer-events-auto border-2 px-2 py-1 text-[10px] font-black shadow-[2px_2px_0_#020617] active:translate-y-0.5 ${
                                    frostMeter >= 40
                                        ? 'border-white bg-sky-400 text-slate-950'
                                        : 'border-slate-700 bg-[#050814]/80 text-slate-500'
                                }`}
                                onPointerDown={() => dispatchBoxingAction('skill_uppercut')}
                            >
                                [1] ICICLE (40)
                            </button>
                        )}
                        {hasSpring && (
                            <button
                                type="button"
                                disabled={frostMeter < 45}
                                className={`pointer-events-auto border-2 px-2 py-1 text-[10px] font-black shadow-[2px_2px_0_#020617] active:translate-y-0.5 ${
                                    frostMeter >= 45
                                        ? 'border-white bg-emerald-400 text-slate-950'
                                        : 'border-slate-700 bg-[#050814]/80 text-slate-500'
                                }`}
                                onPointerDown={() => dispatchBoxingAction('skill_spring')}
                            >
                                [2] PARRY (45)
                            </button>
                        )}
                        {hasThermal && (
                            <button
                                type="button"
                                disabled={frostMeter < 35}
                                className={`pointer-events-auto border-2 px-2 py-1 text-[10px] font-black shadow-[2px_2px_0_#020617] active:translate-y-0.5 ${
                                    frostMeter >= 35
                                        ? 'border-white bg-orange-400 text-slate-950'
                                        : 'border-slate-700 bg-[#050814]/80 text-slate-500'
                                }`}
                                onPointerDown={() => dispatchBoxingAction('skill_thermal')}
                            >
                                [3] THERMAL (35)
                            </button>
                        )}
                        {hasMint && (
                            <button
                                type="button"
                                disabled={frostMeter < 40}
                                className={`pointer-events-auto border-2 px-2 py-1 text-[10px] font-black shadow-[2px_2px_0_#020617] active:translate-y-0.5 ${
                                    frostMeter >= 40
                                        ? 'border-white bg-teal-300 text-slate-950'
                                        : 'border-slate-700 bg-[#050814]/80 text-slate-500'
                                }`}
                                onPointerDown={() => dispatchBoxingAction('skill_mint')}
                            >
                                [4] MINT SLOW (40)
                            </button>
                        )}
                    </div>

                    <div className="flex w-full items-center gap-2.5 border-2 border-white bg-[#050814]/95 p-2 shadow-[4px_4px_0_#020617]">
                        <img
                            src="images/player_portrait.png"
                            alt="Challenger"
                            className="h-12 w-12 shrink-0 border-2 border-sky-300 bg-[#090d16]"
                            style={{ imageRendering: 'pixelated' }}
                        />
                        <div className="flex-1 space-y-1">
                            <div className="flex justify-between text-[11px] font-black">
                                <span className="text-emerald-300">HP {playerHp}/{playerMaxHp}</span>
                                <span className="text-sky-300">FROST {frostMeter}%</span>
                            </div>
                            <div className="h-2.5 w-full border border-slate-600 bg-slate-950">
                                <div
                                    className="h-full bg-emerald-400 transition-all duration-75"
                                    style={{ width: `${playerPct}%` }}
                                />
                            </div>
                            <div className="h-2 w-full border border-slate-600 bg-slate-950">
                                <div
                                    className="h-full bg-sky-400 transition-all duration-75"
                                    style={{ width: `${frostMeter}%` }}
                                />
                            </div>
                            <div className="flex items-center gap-1 pt-0.5">
                                <span
                                    className={`text-[9px] font-black tracking-wider mr-1 ${
                                        exhausted ? 'text-rose-400 animate-pulse' : 'text-amber-300'
                                    }`}
                                >
                                    {exhausted ? 'TIRED!' : 'STM'}
                                </span>
                                {Array.from({ length: maxStamina }).map((_, i) => (
                                    <div
                                        key={i}
                                        className={`h-2 flex-1 border ${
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

                {/* Right: Punch Arcade Buttons */}
                <div className="pointer-events-auto flex items-center gap-1.5">
                    <button
                        type="button"
                        className="border-2 border-white bg-sky-500 px-4 py-3 text-xs sm:text-sm font-black text-slate-950 shadow-[3px_3px_0_#020617] active:translate-y-0.5"
                        onPointerDown={() => dispatchBoxingAction('jab_left')}
                    >
                        JAB L [J]
                    </button>
                    <button
                        type="button"
                        className="border-2 border-white bg-sky-500 px-4 py-3 text-xs sm:text-sm font-black text-slate-950 shadow-[3px_3px_0_#020617] active:translate-y-0.5"
                        onPointerDown={() => dispatchBoxingAction('jab_right')}
                    >
                        CROSS R [K]
                    </button>
                </div>
            </div>

            {paused && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/75">
                    <div className="border-4 border-white bg-[#050814] px-8 py-4 shadow-[6px_6px_0_#020617]">
                        <p className="text-3xl font-black tracking-widest text-sky-300">PAUSED</p>
                    </div>
                </div>
            )}
        </div>
    );
}
