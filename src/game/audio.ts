/**
 * Procedural Web Audio synthesizer for crisp arcade boxing SFX.
 * Zero external audio assets needed; respects store.get().muted.
 */
import { store } from '../state/store.ts';

class SoundEngine {
    private ctx: AudioContext | null = null;
    private unlocked = false;

    private safeResume() {
        if (!this.ctx || this.ctx.state !== 'suspended') return;
        try {
            const p = this.ctx.resume?.();
            if (p && typeof p.catch === 'function') {
                p.catch(() => {});
            }
        } catch {
            // Ignore autoplay/resume errors in restricted environments
        }
    }

    constructor() {
        if (typeof window !== 'undefined') {
            const unlock = () => {
                this.unlocked = true;
                this.safeResume();
            };
            window.addEventListener('pointerdown', unlock, { passive: true });
            window.addEventListener('keydown', unlock, { passive: true });
        }
    }

    private ensureCtx(): AudioContext | null {
        if (store.get().muted || !this.unlocked) return null;
        if (!this.ctx && typeof window !== 'undefined') {
            const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
            if (AC) {
                try {
                    this.ctx = new AC();
                } catch {
                    return null;
                }
            }
        }
        this.safeResume();
        return this.ctx;
    }

    private tone(
        freq: number,
        endFreq: number,
        duration: number,
        type: OscillatorType = 'square',
        gainVal = 0.14,
        delay = 0
    ) {
        const ctx = this.ensureCtx();
        if (!ctx) return;
        const now = ctx.currentTime + delay;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now);
        if (endFreq !== freq) {
            osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
        }
        gain.gain.setValueAtTime(gainVal, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + duration + 0.01);
    }

    private noise(duration: number, gainVal = 0.16) {
        const ctx = this.ensureCtx();
        if (!ctx) return;
        const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * duration));
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
        }
        const src = ctx.createBufferSource();
        src.buffer = buffer;
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(gainVal, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
        src.connect(gain);
        gain.connect(ctx.destination);
        src.start();
    }

    surpriseReveal() {
        this.tone(220, 440, 0.12, 'sawtooth', 0.15, 0);
        this.tone(330, 660, 0.14, 'square', 0.15, 0.1);
        this.tone(523.25, 1046.5, 0.25, 'square', 0.18, 0.2);
    }

    bell() {
        this.tone(1174, 1160, 0.45, 'triangle', 0.22, 0);
        this.tone(2349, 2320, 0.35, 'sine', 0.12, 0);
    }

    telegraph() {
        this.tone(520, 980, 0.11, 'triangle', 0.16, 0);
    }

    jab() {
        this.noise(0.05, 0.12);
        this.tone(280, 120, 0.06, 'square', 0.1, 0);
    }

    hit(crit = false) {
        this.noise(crit ? 0.16 : 0.09, crit ? 0.24 : 0.15);
        this.tone(crit ? 210 : 150, 48, crit ? 0.18 : 0.1, 'sawtooth', crit ? 0.2 : 0.14, 0);
        if (crit) this.tone(660, 880, 0.12, 'square', 0.12, 0.03);
    }

    dodge() {
        this.tone(320, 560, 0.08, 'sine', 0.1, 0);
    }

    block() {
        this.tone(240, 180, 0.08, 'triangle', 0.15, 0);
    }

    parry() {
        this.tone(784, 1568, 0.14, 'square', 0.16, 0);
        this.tone(1046.5, 2093, 0.18, 'sine', 0.14, 0.04);
    }

    armorClang() {
        this.tone(420, 380, 0.12, 'square', 0.14, 0);
        this.tone(630, 590, 0.12, 'triangle', 0.1, 0.02);
    }

    armorBreak() {
        this.noise(0.22, 0.25);
        this.tone(880, 180, 0.24, 'sawtooth', 0.2, 0);
    }

    skillUppercut() {
        this.noise(0.18, 0.22);
        this.tone(180, 740, 0.25, 'sawtooth', 0.2, 0);
    }

    skillSpring() {
        this.tone(300, 900, 0.14, 'square', 0.16, 0);
        this.tone(450, 1200, 0.14, 'triangle', 0.14, 0.06);
    }

    playerHit() {
        this.noise(0.18, 0.22);
        this.tone(140, 45, 0.22, 'sawtooth', 0.22, 0);
    }

    ko() {
        this.noise(0.35, 0.26);
        this.tone(523.25, 523.25, 0.12, 'square', 0.16, 0);
        this.tone(659.25, 659.25, 0.12, 'square', 0.16, 0.12);
        this.tone(783.99, 783.99, 0.12, 'square', 0.16, 0.24);
        this.tone(1046.5, 1046.5, 0.35, 'square', 0.2, 0.36);
    }

    introCut() {
        this.noise(0.08, 0.16);
        this.tone(130, 52, 0.14, 'sawtooth', 0.16, 0);
        this.tone(320, 180, 0.08, 'triangle', 0.1, 0.01);
    }

    empressReveal() {
        this.noise(0.45, 0.24);
        this.tone(110, 36, 0.72, 'sawtooth', 0.24, 0);
        this.tone(220, 214, 0.65, 'triangle', 0.16, 0.02);
        this.tone(554.37, 554.37, 0.55, 'sine', 0.1, 0.08);
        this.tone(659.25, 659.25, 0.55, 'sine', 0.1, 0.12);
        this.tone(1046.5, 1318.5, 0.5, 'triangle', 0.12, 0.18);
        this.tone(1567.98, 2093, 0.45, 'sine', 0.09, 0.28);
    }

    wedding() {
        // Warm celebratory winter wedding chime arpeggio
        const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98];
        notes.forEach((n, idx) => {
            this.tone(n, n, 0.55, 'triangle', 0.13, idx * 0.09);
            this.tone(n * 2, n * 2, 0.38, 'sine', 0.06, idx * 0.09 + 0.02);
        });
        this.tone(1046.5, 1046.5, 0.9, 'sine', 0.11, 0.62);
        this.tone(1318.5, 1318.5, 0.9, 'sine', 0.09, 0.62);
        this.tone(1567.98, 1567.98, 0.9, 'sine', 0.08, 0.62);
    }

    typeTick(voice: 'hero' | 'empress' | 'narrator' = 'narrator') {
        // Slight pitch & gain jitter kills the "machine gun" repeat (audio-design skill)
        const base = voice === 'hero' ? 310 : voice === 'empress' ? 560 : 420;
        const jitter = 0.94 + Math.random() * 0.12;
        const gain = (0.042 + Math.random() * 0.018) * (voice === 'empress' ? 0.9 : 1);
        const type: OscillatorType = voice === 'empress' ? 'sine' : voice === 'hero' ? 'square' : 'triangle';
        this.tone(base * jitter, base * jitter * 0.92, 0.032, type, gain, 0);
    }

    endingImpact() {
        // Heavy cinematic uppercut + ice shatter for static punch panel
        this.noise(0.32, 0.28);
        this.tone(155, 38, 0.38, 'sawtooth', 0.24, 0);
        this.tone(920, 220, 0.22, 'triangle', 0.14, 0.03);
        this.tone(1320, 660, 0.18, 'square', 0.08, 0.06);
    }

    starTwinkle() {
        // Crisp crystalline sky chime when Empress vanishes into a star
        this.tone(1567.98, 2093, 0.28, 'sine', 0.11, 0);
        this.tone(2637.02, 2637.02, 0.42, 'triangle', 0.07, 0.07);
    }

    gloveDrop() {
        // Soft low thud + exhale shimmer when lowering gloves in mercy
        this.tone(180, 95, 0.22, 'sine', 0.11, 0);
        this.tone(392, 523.25, 0.38, 'triangle', 0.06, 0.12);
    }

    confettiPop() {
        // Light festive burst for celebration panels
        this.noise(0.11, 0.14);
        this.tone(420, 840, 0.14, 'triangle', 0.1, 0);
        this.tone(660, 1180, 0.16, 'sine', 0.08, 0.04);
    }

    victoryChime() {
        // Bright dawn chord for the champion final static card
        const chord = [523.25, 659.25, 783.99, 1046.5];
        chord.forEach((n, i) => {
            this.tone(n, n, 0.65, 'triangle', 0.11, i * 0.07);
        });
        this.tone(1567.98, 1567.98, 0.75, 'sine', 0.08, 0.3);
    }
}

export const sfx = new SoundEngine();
