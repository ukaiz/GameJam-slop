"""Generate original Baki-style dark winter boss intro audio (14.35s, 44.1kHz stereo).

Synced precisely to introScene.ts / output/intro_baki_empress.mp4:
  0.00 -  5.23s : Shot 1 — Group lineup pan (frost wind + menacing 128 BPM dark phonk groove + riser)
  5.23          : Hard cut — Coal-Crusher Yeti (massive sub drop + metallic impact after micro-breath)
  5.23 -  6.93s : Shot 2 — Yeti hold (heavy 808 F# Phrygian chug + gritty low brass)
  6.93 -  7.60s : Fade 2->3 — Ice whoosh + eerie music-box spring glint into Jack
  7.60 -  8.63s : Shot 3 — Jack-in-the-Gift hold (darker metallic cowbell + celesta harmonic)
  8.63 -  9.10s : Fade 3->4 — Razor cane/blade whoosh + metallic zing into Baron
  9.10 - 10.47s : Shot 4 — Baron Peppermint hold (low-pass shadow tension + ticking pulse)
 10.47 - 10.93s : Fade 4->5 — Boxing ring bell clang + heavy swoosh into Chilly Champ
 10.93 - 12.30s : Shot 5 — Chilly Champ hold (driving kick/snare build + frost riser)
 12.30 - 12.77s : Fade 5->6 — Glacial wind swell + brief dramatic breath
 12.77 - 14.35s : Shot 6 — Empress Glacier reveal (royal frost chord + sub sustain + crystal chimes)

Outputs:
  output/intro_baki_music_stem.wav
  output/intro_baki_sfx_stem.wav
  output/intro_baki_theme.wav
  public/audio/intro_baki_theme.mp3
"""
import math
import os
import subprocess
import wave

import imageio_ffmpeg
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_DIR = os.path.join(ROOT, "output")
PUB_AUDIO_DIR = os.path.join(ROOT, "public", "audio")

SR = 44100
DURATION = 14.35
N = int(round(DURATION * SR))
RNG = np.random.default_rng(20261226)


def midi_hz(m: float) -> float:
    return 440.0 * (2.0 ** ((m - 69.0) / 12.0))


def add_stereo(buf: np.ndarray, sig: np.ndarray, start_s: float, pan: float = 0.0, gain: float = 1.0) -> None:
    """Mix mono or stereo signal into (N, 2) buffer at start_s with equal-power panning."""
    i0 = int(round(start_s * SR))
    if i0 >= buf.shape[0] or sig.shape[0] == 0:
        return
    if i0 < 0:
        sig = sig[-i0:]
        i0 = 0
    n = min(sig.shape[0], buf.shape[0] - i0)
    if n <= 0:
        return
    if sig.ndim == 1:
        p = max(-1.0, min(1.0, pan))
        ang = (p + 1.0) * (math.pi * 0.25)
        gl = math.cos(ang) * gain
        gr = math.sin(ang) * gain
        buf[i0:i0 + n, 0] += sig[:n] * gl
        buf[i0:i0 + n, 1] += sig[:n] * gr
    else:
        buf[i0:i0 + n, 0] += sig[:n, 0] * gain
        buf[i0:i0 + n, 1] += sig[:n, 1] * gain


def fft_filter(sig: np.ndarray, low_hz: float | None = None, high_hz: float | None = None, slope_oct: float = 0.45) -> np.ndarray:
    """Smooth zero-phase FFT bandpass/lowpass/highpass filter (works on 1D or 2D)."""
    n = sig.shape[0]
    nfft = 1 << int(math.ceil(math.log2(max(2, n))))
    freqs = np.fft.rfftfreq(nfft, 1.0 / SR)
    mask = np.ones_like(freqs)
    if low_hz is not None and low_hz > 0:
        ratio = np.maximum(freqs, 1e-6) / low_hz
        mask *= 1.0 / (1.0 + np.power(ratio, -2.0 / max(0.08, slope_oct)))
        mask[0] = 0.0
    if high_hz is not None and high_hz > 0:
        ratio = np.maximum(freqs, 1e-6) / high_hz
        mask *= 1.0 / (1.0 + np.power(ratio, 2.0 / max(0.08, slope_oct)))
    if sig.ndim == 1:
        spec = np.fft.rfft(sig, n=nfft) * mask
        return np.fft.irfft(spec, n=nfft)[:n].astype(np.float64)
    out = np.zeros_like(sig, dtype=np.float64)
    for c in range(sig.shape[1]):
        spec = np.fft.rfft(sig[:, c], n=nfft) * mask
        out[:, c] = np.fft.irfft(spec, n=nfft)[:n]
    return out


def soft_clip(x: np.ndarray, drive: float = 1.6) -> np.ndarray:
    return np.tanh(x * drive) / math.tanh(drive)


def adsr_env(n: int, att_s: float = 0.005, dec_s: float = 0.08, sus: float = 0.5, rel_s: float = 0.05) -> np.ndarray:
    env = np.full(n, sus, dtype=np.float64)
    na = min(n, max(1, int(round(att_s * SR))))
    nd = min(max(0, n - na), max(0, int(round(dec_s * SR))))
    nr = min(n, max(0, int(round(rel_s * SR))))
    if na > 0:
        env[:na] = np.linspace(0.0, 1.0, na, endpoint=False)
    if nd > 0:
        env[na:na + nd] = np.linspace(1.0, sus, nd, endpoint=False)
    if nr > 0:
        env[n - nr:] *= np.linspace(1.0, 0.0, nr, endpoint=True)
    return env


def polyblep_saw(phase: np.ndarray) -> np.ndarray:
    return 2.0 * (phase % 1.0) - 1.0


def apply_stereo_reverb(sig: np.ndarray, rt60: float = 1.6, predelay_s: float = 0.018, wet: float = 0.28, high_cut: float = 5500.0) -> np.ndarray:
    """Lush algorithmic stereo reverb via FFT convolution with decorrelated filtered IR."""
    ir_len = int(round((predelay_s + rt60) * SR))
    pd = int(round(predelay_s * SR))
    t = np.arange(max(1, ir_len - pd), dtype=np.float64) / SR
    decay = np.exp(-6.907 * t / max(0.15, rt60))
    ir = np.zeros((ir_len, 2), dtype=np.float64)
    ir[pd:, 0] = RNG.standard_normal(len(t)) * decay
    ir[pd:, 1] = RNG.standard_normal(len(t)) * decay
    ir = fft_filter(ir, low_hz=120.0, high_hz=high_cut, slope_oct=0.55)
    # Normalize IR energy
    rms = np.sqrt(np.mean(ir ** 2)) + 1e-9
    ir *= 0.14 / rms

    out_len = sig.shape[0]
    nfft = 1 << int(math.ceil(math.log2(max(2, out_len + ir_len))))
    rev = np.zeros_like(sig, dtype=np.float64)
    for c in range(2):
        s_f = np.fft.rfft(sig[:, c], n=nfft)
        h_f = np.fft.rfft(ir[:, c], n=nfft)
        rev[:, c] = np.fft.irfft(s_f * h_f, n=nfft)[:out_len]
    return sig + rev * wet


def make_kick(dur_s: float = 0.34, start_hz: float = 175.0, end_hz: float = 43.0, punch: float = 1.0) -> np.ndarray:
    n = int(round(dur_s * SR))
    t = np.arange(n, dtype=np.float64) / SR
    f = end_hz + (start_hz - end_hz) * np.exp(-t * 28.0)
    phase = 2.0 * math.pi * np.cumsum(f) / SR
    body = np.sin(phase) * np.exp(-t * 8.5)
    click_len = min(n, int(0.012 * SR))
    click = np.zeros(n, dtype=np.float64)
    click[:click_len] = RNG.standard_normal(click_len) * np.linspace(1.0, 0.0, click_len) ** 2
    click = fft_filter(click, low_hz=900.0, high_hz=6500.0)
    sig = soft_clip(body * 1.15 + click * 0.45 * punch, drive=1.9)
    return sig * adsr_env(n, 0.001, 0.02, 1.0, 0.03)


def make_snare(dur_s: float = 0.24, tone_hz: float = 185.0) -> np.ndarray:
    n = int(round(dur_s * SR))
    t = np.arange(n, dtype=np.float64) / SR
    body = np.sin(2.0 * math.pi * np.cumsum(tone_hz * (1.0 + 0.5 * np.exp(-t * 45.0))) / SR) * np.exp(-t * 22.0)
    noise = fft_filter(RNG.standard_normal(n), low_hz=1200.0, high_hz=9500.0) * np.exp(-t * 16.0)
    clap_n = np.zeros(n, dtype=np.float64)
    for d_ms in (0.0, 0.011, 0.023):
        i0 = int(round(d_ms * SR))
        if i0 < n:
            m = n - i0
            clap_n[i0:] += fft_filter(RNG.standard_normal(m), low_hz=900.0, high_hz=5500.0) * np.exp(-np.arange(m) / SR * 24.0) * 0.32
    return soft_clip(body * 0.55 + noise * 0.65 + clap_n * 0.5, drive=1.7) * adsr_env(n, 0.001, 0.02, 1.0, 0.02)


def make_hihat(dur_s: float = 0.065, open_hat: bool = False) -> np.ndarray:
    n = int(round((0.20 if open_hat else dur_s) * SR))
    t = np.arange(n, dtype=np.float64) / SR
    noise = RNG.standard_normal(n)
    # Metallic partial shimmer layered on noise
    metal = np.zeros(n, dtype=np.float64)
    for f in (3250.0, 4180.0, 5620.0, 7490.0):
        metal += np.sign(np.sin(2.0 * math.pi * f * t))
    sig = fft_filter(noise * 0.8 + metal * 0.08, low_hz=6200.0, high_hz=14500.0, slope_oct=0.4)
    decay = 14.0 if open_hat else 58.0
    return sig * np.exp(-t * decay) * adsr_env(n, 0.001, 0.01, 1.0, 0.012)


def make_808(freq_hz: float, dur_s: float, glide_from_hz: float | None = None, grit: float = 2.4) -> np.ndarray:
    n = int(round(dur_s * SR))
    t = np.arange(n, dtype=np.float64) / SR
    if glide_from_hz is not None:
        f = freq_hz + (glide_from_hz - freq_hz) * np.exp(-t * 16.0)
    else:
        f = freq_hz * (1.0 + 0.55 * np.exp(-t * 36.0))
    phase = 2.0 * math.pi * np.cumsum(f) / SR
    # Sub fundamental + subtle 2nd/3rd harmonics so laptop/phone speakers hear the menace clearly
    raw = np.sin(phase) * 0.95 + np.sin(phase * 2.0) * 0.24 + np.sin(phase * 3.0) * 0.08
    sat = soft_clip(raw, drive=grit)
    sat = fft_filter(sat, low_hz=28.0, high_hz=360.0, slope_oct=0.6)
    env = adsr_env(n, 0.004, 0.06, 0.9, min(0.09, dur_s * 0.35))
    return sat * env


def make_cowbell(freq_hz: float, dur_s: float = 0.20) -> np.ndarray:
    """Iconic gritty dark-phonk cowbell stab (detuned square pair + bandpass + saturation)."""
    n = int(round(dur_s * SR))
    t = np.arange(n, dtype=np.float64) / SR
    sq1 = np.sign(np.sin(2.0 * math.pi * freq_hz * t))
    sq2 = np.sign(np.sin(2.0 * math.pi * freq_hz * 1.498 * t))
    sig = fft_filter(sq1 * 0.55 + sq2 * 0.45, low_hz=freq_hz * 0.85, high_hz=freq_hz * 3.6, slope_oct=0.35)
    sig = soft_clip(sig, drive=2.2)
    env = np.exp(-t * 13.5) * adsr_env(n, 0.001, 0.01, 1.0, 0.03)
    return sig * env


def make_dark_brass(freqs: list[float], dur_s: float, bright_hz: float = 1350.0, attack_s: float = 0.04) -> np.ndarray:
    """Thick stereo detuned sawtooth brass/pad chord."""
    n = int(round(dur_s * SR))
    t = np.arange(n, dtype=np.float64) / SR
    out = np.zeros((n, 2), dtype=np.float64)
    detunes = (-0.009, -0.003, 0.003, 0.009)
    for f0 in freqs:
        for idx, d in enumerate(detunes):
            ph = (f0 * (1.0 + d)) * t + (idx * 0.27)
            s = polyblep_saw(ph)
            pan = -0.65 + idx * 0.43
            ang = (pan + 1.0) * math.pi * 0.25
            out[:, 0] += s * math.cos(ang)
            out[:, 1] += s * math.sin(ang)
    out /= max(1.0, len(freqs) * 2.5)
    out = fft_filter(out, low_hz=85.0, high_hz=bright_hz, slope_oct=0.55)
    env = adsr_env(n, attack_s, min(0.18, dur_s * 0.3), 0.72, min(0.35, dur_s * 0.4))
    out[:, 0] *= env
    out[:, 1] *= env
    return soft_clip(out, drive=1.35)


def make_ice_bell(freq_hz: float, dur_s: float = 0.9, shimmer: float = 1.0) -> np.ndarray:
    """Crystalline FM/additive celesta/ice bell."""
    n = int(round(dur_s * SR))
    t = np.arange(n, dtype=np.float64) / SR
    mod = np.sin(2.0 * math.pi * freq_hz * 2.756 * t) * np.exp(-t * 9.0) * 1.15 * shimmer
    s = (
        np.sin(2.0 * math.pi * freq_hz * t + mod) * np.exp(-t * 3.8)
        + np.sin(2.0 * math.pi * freq_hz * 2.0 * t) * 0.28 * np.exp(-t * 6.5)
        + np.sin(2.0 * math.pi * freq_hz * 3.01 * t) * 0.14 * np.exp(-t * 10.0)
    )
    return s * adsr_env(n, 0.002, 0.04, 0.9, min(0.18, dur_s * 0.25))


def make_wind_whoosh(dur_s: float, f_start: float, f_end: float, peak_pos: float = 0.65) -> np.ndarray:
    """Stereo swept cold winter wind swoosh via dual crossfaded bandpass noise."""
    n = int(round(dur_s * SR))
    t = np.linspace(0.0, 1.0, n, endpoint=False)
    noise_l = RNG.standard_normal(n)
    noise_r = RNG.standard_normal(n)
    low_band_l = fft_filter(noise_l, low_hz=max(80.0, min(f_start, f_end) * 0.7), high_hz=max(260.0, min(f_start, f_end) * 1.8))
    hi_band_l = fft_filter(noise_l, low_hz=max(300.0, max(f_start, f_end) * 0.65), high_hz=min(12000.0, max(f_start, f_end) * 1.6))
    low_band_r = fft_filter(noise_r, low_hz=max(80.0, min(f_start, f_end) * 0.7), high_hz=max(260.0, min(f_start, f_end) * 1.8))
    hi_band_r = fft_filter(noise_r, low_hz=max(300.0, max(f_start, f_end) * 0.65), high_hz=min(12000.0, max(f_start, f_end) * 1.6))
    mix = t if f_end >= f_start else (1.0 - t)
    env = np.where(t < peak_pos, (t / max(1e-4, peak_pos)) ** 1.6, ((1.0 - t) / max(1e-4, 1.0 - peak_pos)) ** 1.8)
    out = np.zeros((n, 2), dtype=np.float64)
    out[:, 0] = (low_band_l * (1.0 - mix) + hi_band_l * mix) * env
    out[:, 1] = (low_band_r * (1.0 - mix) + hi_band_r * mix) * env
    return out


def make_riser(dur_s: float, f0: float = 140.0, f1: float = 1650.0) -> np.ndarray:
    """Tension riser combining rising noise filter + subtle upward pitch sweep."""
    n = int(round(dur_s * SR))
    t = np.linspace(0.0, 1.0, n, endpoint=False)
    f_curve = f0 * ((f1 / f0) ** t)
    phase = 2.0 * math.pi * np.cumsum(f_curve) / SR
    tone = (np.sin(phase) * 0.35 + polyblep_saw(phase / (2.0 * math.pi)) * 0.2) * (t ** 2.1)
    whoosh = make_wind_whoosh(dur_s, 320.0, 4600.0, peak_pos=0.95)
    out = np.zeros((n, 2), dtype=np.float64)
    out[:, 0] = whoosh[:, 0] * 0.75 + tone * 0.35
    out[:, 1] = whoosh[:, 1] * 0.75 + tone * 0.35
    return out * adsr_env(n, 0.02, 0.0, 1.0, 0.012)[:, None]


def make_sub_impact(dur_s: float = 0.85, f_start: float = 128.0, f_end: float = 34.0, clang: bool = True) -> np.ndarray:
    """Heavy cinema impact hit (sub drop + filtered noise crack + optional anvil clang)."""
    n = int(round(dur_s * SR))
    t = np.arange(n, dtype=np.float64) / SR
    f = f_end + (f_start - f_end) * np.exp(-t * 14.0)
    sub = np.sin(2.0 * math.pi * np.cumsum(f) / SR) * np.exp(-t * 3.4)
    crack = fft_filter(RNG.standard_normal(n), low_hz=180.0, high_hz=6800.0) * np.exp(-t * 12.0)
    sig = soft_clip(sub * 1.25 + crack * 0.42, drive=1.9)
    if clang:
        ring = np.zeros(n, dtype=np.float64)
        for p_hz, amp, dec in ((296.0, 0.22, 6.0), (542.0, 0.16, 8.5), (918.0, 0.11, 11.0), (1490.0, 0.08, 15.0)):
            ring += np.sin(2.0 * math.pi * p_hz * t) * amp * np.exp(-t * dec)
        sig += ring
    return sig * adsr_env(n, 0.002, 0.03, 1.0, 0.12)


def make_blade_zing(dur_s: float = 0.42) -> np.ndarray:
    """Sharp metallic duelist cane/blade glint for Baron Peppermint."""
    n = int(round(dur_s * SR))
    t = np.arange(n, dtype=np.float64) / SR
    sig = np.zeros(n, dtype=np.float64)
    for f0, f1, amp in ((2200.0, 3150.0, 0.24), (3680.0, 4420.0, 0.18), (5410.0, 6100.0, 0.11)):
        f = f0 + (f1 - f0) * np.exp(-t * 20.0)
        sig += np.sin(2.0 * math.pi * np.cumsum(f) / SR) * amp * np.exp(-t * 9.5)
    scrape = fft_filter(RNG.standard_normal(n), low_hz=3200.0, high_hz=11000.0) * np.exp(-t * 20.0) * 0.25
    return (sig + scrape) * adsr_env(n, 0.002, 0.02, 1.0, 0.08)


def make_ring_bell(dur_s: float = 1.05) -> np.ndarray:
    """Metallic boxing ring bell clang for Chilly Champ."""
    n = int(round(dur_s * SR))
    t = np.arange(n, dtype=np.float64) / SR
    sig = np.zeros(n, dtype=np.float64)
    for f, amp, dec in ((1046.5, 0.36, 3.0), (1568.0, 0.24, 3.8), (2217.5, 0.20, 4.6), (3135.9, 0.13, 6.2), (4186.0, 0.08, 8.5)):
        sig += np.sin(2.0 * math.pi * f * t) * amp * np.exp(-t * dec)
    hit = fft_filter(RNG.standard_normal(n), low_hz=1800.0, high_hz=7500.0) * np.exp(-t * 48.0) * 0.35
    return (sig + hit) * adsr_env(n, 0.001, 0.02, 1.0, 0.12)


BEAT = 60.0 / 128.0  # 0.46875s -> 1 bar = 1.875s (matches ref 1.87s/3.75s cadence)


def build_music_stem() -> np.ndarray:
    """Compose original 128 BPM dark winter F# Phrygian boss-intro music stem."""
    music = np.zeros((N, 2), dtype=np.float64)

    # Pre-synthesize core drum/percussion one-shots
    kick = make_kick(0.32, 175.0, 44.0, punch=1.05)
    kick_soft = make_kick(0.24, 145.0, 46.0, punch=0.7)
    snare = make_snare(0.22, 185.0)
    hat_c = make_hihat(0.055, open_hat=False)
    hat_o = make_hihat(0.18, open_hat=True)

    # Dark ambient winter bed under the entire intro (gives glue between shots)
    t_all = np.arange(N, dtype=np.float64) / SR
    drone = (
        np.sin(2.0 * math.pi * midi_hz(30) * t_all) * 0.16
        + np.sin(2.0 * math.pi * midi_hz(42) * t_all) * 0.08
        + np.sin(2.0 * math.pi * midi_hz(49) * t_all) * 0.05
    )
    drone_l = drone * (0.9 + 0.1 * np.sin(2.0 * math.pi * 0.22 * t_all))
    drone_r = drone * (0.9 + 0.1 * np.cos(2.0 * math.pi * 0.22 * t_all))
    drone_st = np.column_stack([drone_l, drone_r])
    # Duck slightly during micro-breaths before Yeti (5.23) and Empress (12.77)
    env_drone = np.ones(N, dtype=np.float64)
    for b0, b1, floor in ((5.13, 5.23, 0.22), (12.69, 12.77, 0.18)):
        i0, i1 = int(b0 * SR), int(b1 * SR)
        env_drone[i0:i1] = np.linspace(1.0, floor, max(1, i1 - i0))
    music += drone_st * env_drone[:, None] * 0.52

    # --- SHOT 1 (0.00 - 5.23s): Lineup pan groove ---
    # 808 bassline in F# Phrygian: F#1(30), G1(31), F#1(30), C#2(37)
    s1_808 = [
        (0.23, 30, 0.85, None),
        (1.17, 31, 0.65, 30),
        (1.88, 30, 0.80, None),
        (2.81, 30, 0.60, None),
        (3.52, 37, 0.55, 31),
        (4.08, 30, 0.68, None),
        (4.62, 31, 0.45, None),
    ]
    for ts, note, dur, gl in s1_808:
        add_stereo(music, make_808(midi_hz(note), dur, midi_hz(gl) if gl else None, grit=2.2), ts, 0.0, 0.44)

    # Kick & snare pattern synced to 128 BPM starting at 0.234s (upbeat pickup)
    kick_s1 = [0.234, 0.938, 1.406, 2.109, 2.813, 3.281, 3.984, 4.453, 4.922]
    for idx, tk in enumerate(kick_s1):
        add_stereo(music, kick if idx % 2 == 0 else kick_soft, tk, 0.0, 0.48 if tk > 0.5 else 0.36)
    for ts in (0.703, 1.641, 2.578, 3.516, 4.453):
        add_stereo(music, snare, ts, 0.0, 0.28)
    for i in range(21):
        th = 0.234 + i * (BEAT * 0.5)
        if th < 5.08:
            is_open = (i % 4 == 3)
            add_stereo(music, hat_o if is_open else hat_c, th, 0.22 if i % 2 == 0 else -0.22, 0.14 if is_open else 0.09)

    # Dark phonk cowbell riff in Shot 1 (F# Phrygian minor)
    cb_riff_1 = [
        (0.703, 66), (0.938, 67), (1.172, 66), (1.406, 64), (1.641, 61),
        (2.578, 66), (2.813, 67), (3.047, 73), (3.281, 67), (3.516, 66),
        (4.219, 64), (4.453, 66), (4.688, 67), (4.922, 73),
    ]
    for tc, note in cb_riff_1:
        add_stereo(music, make_cowbell(midi_hz(note), 0.19), tc, -0.15 if note > 66 else 0.15, 0.19)
    # Low ominous brass swell supporting the lineup pan
    add_stereo(music, make_dark_brass([midi_hz(42), midi_hz(49), midi_hz(55)], 2.6, bright_hz=760.0, attack_s=0.45), 0.35, 0.0, 0.19)
    add_stereo(music, make_dark_brass([midi_hz(42), midi_hz(49), midi_hz(54), midi_hz(61)], 2.1, bright_hz=1150.0, attack_s=0.35), 2.95, 0.0, 0.23)

    # --- SHOT 2 (5.23 - 6.93s): Coal-Crusher Yeti (heavy brutal drop) ---
    for ts, note, dur, gl in ((5.23, 30, 0.85, 42), (6.17, 31, 0.72, 30)):
        add_stereo(music, make_808(midi_hz(note), dur, midi_hz(gl), grit=2.8), ts, 0.0, 0.56)
    for tk in (5.23, 5.70, 6.40):
        add_stereo(music, kick, tk, 0.0, 0.60)
    for ts in (5.70, 6.64):
        add_stereo(music, snare, ts, 0.0, 0.34)
    for i in range(7):
        th = 5.46 + i * (BEAT * 0.5)
        if th < 6.95:
            add_stereo(music, hat_c, th, 0.25 if i % 2 == 0 else -0.25, 0.11)
    add_stereo(music, make_dark_brass([midi_hz(42), midi_hz(49), midi_hz(55)], 1.55, bright_hz=1280.0, attack_s=0.025), 5.23, 0.0, 0.28)
    for tc, note in ((5.46, 66), (5.93, 67), (6.40, 66), (6.64, 61)):
        add_stereo(music, make_cowbell(midi_hz(note), 0.18), tc, 0.12 if note % 2 == 0 else -0.12, 0.21)

    # --- SHOT 3 (7.60 - 8.63s): Jack-in-the-Gift (sinister spring/music-box) ---
    for ts, note, dur, gl in ((7.60, 31, 0.50, 37), (8.07, 30, 0.55, None)):
        add_stereo(music, make_808(midi_hz(note), dur, midi_hz(gl) if gl else None, grit=2.4), ts, 0.0, 0.48)
    for tk in (7.60, 8.07, 8.31):
        add_stereo(music, kick, tk, 0.0, 0.50)
    add_stereo(music, snare, 7.84, 0.0, 0.30)
    add_stereo(music, snare, 8.54, 0.0, 0.32)
    for tc, note in ((7.60, 73), (7.84, 74), (8.07, 73), (8.31, 67), (8.54, 66)):
        add_stereo(music, make_cowbell(midi_hz(note), 0.16), tc, -0.22 if tc < 8.1 else 0.22, 0.22)
    # Eerie celesta notes hinting at Jack's twisted gift-box
    for tb, note, pan in ((7.28, 79, -0.35), (7.45, 78, 0.35), (7.62, 73, 0.0), (8.12, 85, 0.25)):
        add_stereo(music, make_ice_bell(midi_hz(note), 0.65, shimmer=1.35), tb, pan, 0.19)

    # --- SHOT 4 (9.10 - 10.47s): Baron Peppermint (shadowy tension) ---
    for ts, note, dur, gl in ((9.10, 37, 0.58, 30), (9.80, 38, 0.42, 37), (10.22, 31, 0.45, None)):
        add_stereo(music, make_808(midi_hz(note), dur, midi_hz(gl) if gl else None, grit=2.1), ts, 0.0, 0.45)
    for tk in (9.10, 9.57, 10.04):
        add_stereo(music, kick_soft, tk, 0.0, 0.46)
    for i in range(9):
        th = 9.10 + i * (BEAT * 0.375)
        if th < 10.50:
            add_stereo(music, hat_c, th, 0.42 if i % 2 == 0 else -0.42, 0.14 if i % 3 == 0 else 0.08)
    add_stereo(music, make_dark_brass([midi_hz(49), midi_hz(55), midi_hz(61)], 1.35, bright_hz=720.0, attack_s=0.05), 9.10, -0.15, 0.25)

    # --- SHOT 5 (10.93 - 12.30s): Chilly Champ (arena stomp build) ---
    for ts, note, dur, gl in ((10.93, 30, 0.55, 42), (11.55, 33, 0.38, 30), (11.93, 31, 0.50, 30)):
        add_stereo(music, make_808(midi_hz(note), dur, midi_hz(gl), grit=2.7), ts, 0.0, 0.54)
    for tk in (10.93, 11.17, 11.63, 11.87, 12.10):
        add_stereo(music, kick, tk, 0.0, 0.56)
    for ts in (11.40, 12.10):
        add_stereo(music, snare, ts, 0.0, 0.36)
    for tc, note in ((11.17, 66), (11.40, 67), (11.63, 69), (11.87, 71), (12.10, 73)):
        add_stereo(music, make_cowbell(midi_hz(note), 0.18), tc, 0.0, 0.22)
    add_stereo(music, make_dark_brass([midi_hz(42), midi_hz(49), midi_hz(54), midi_hz(61)], 1.4, bright_hz=1450.0, attack_s=0.04), 10.93, 0.0, 0.25)

    # --- SHOT 6 (12.77 - 14.35s): Empress Glacier royal reveal ---
    add_stereo(music, make_808(midi_hz(30), 1.50, midi_hz(42), grit=2.5), 12.77, 0.0, 0.62)
    add_stereo(music, make_dark_brass(
        [midi_hz(42), midi_hz(49), midi_hz(54), midi_hz(57), midi_hz(64), midi_hz(66)],
        1.56, bright_hz=1850.0, attack_s=0.025,
    ), 12.77, 0.0, 0.34)
    # Crystalline descending-ascending royal ice chime arpeggio
    chimes = [(12.79, 78, -0.45), (12.92, 81, 0.40), (13.06, 85, -0.25), (13.22, 88, 0.30), (13.42, 90, 0.0)]
    for tb, note, pan in chimes:
        add_stereo(music, make_ice_bell(midi_hz(note), 1.05, shimmer=1.25), tb, pan, 0.22)

    # Reverb polish on music stem (keep sub clean by filtering reverb send above 140Hz)
    wet_src = fft_filter(music, low_hz=150.0, high_hz=10000.0)
    music = music + (apply_stereo_reverb(wet_src, rt60=1.55, predelay_s=0.02, wet=0.34) - wet_src)
    return music


def build_sfx_stem() -> np.ndarray:
    """Compose boss-synced cinematic transitions & signature winter/boxing SFX."""
    sfx = np.zeros((N, 2), dtype=np.float64)

    # Opening cold winter wind sweep over Shot 1 lineup pan
    add_stereo(sfx, make_wind_whoosh(1.20, 260.0, 2200.0, peak_pos=0.45), 0.0, 0.0, 0.28)
    add_stereo(sfx, make_wind_whoosh(1.90, 900.0, 420.0, peak_pos=0.50), 1.65, 0.0, 0.16)

    # Riser building up to the 5.23s hard cut into Coal-Crusher Yeti
    add_stereo(sfx, make_riser(1.92, 130.0, 1520.0), 3.22, 0.0, 0.34)
    # Massive hard-cut sub/anvil impact right on Yeti frame (5.23s)
    add_stereo(sfx, make_sub_impact(0.95, 135.0, 33.0, clang=True), 5.23, 0.0, 0.72)

    # Fade 2 -> 3 (6.93 - 7.60s): icy wind whoosh into Jack-in-the-Gift
    add_stereo(sfx, make_wind_whoosh(0.75, 420.0, 4800.0, peak_pos=0.72), 6.90, 0.0, 0.34)
    add_stereo(sfx, make_sub_impact(0.55, 118.0, 42.0, clang=False), 7.58, 0.0, 0.44)

    # Fade 3 -> 4 (8.63 - 9.10s): sharp razor cane whoosh + metallic zing into Baron
    add_stereo(sfx, make_wind_whoosh(0.56, 600.0, 6200.0, peak_pos=0.78), 8.60, 0.0, 0.30)
    add_stereo(sfx, make_blade_zing(0.48), 9.04, 0.22, 0.42)
    add_stereo(sfx, make_sub_impact(0.48, 108.0, 38.0, clang=False), 9.10, 0.0, 0.40)

    # Fade 4 -> 5 (10.47 - 10.93s): boxing swoosh + ring bell clang into Chilly Champ
    add_stereo(sfx, make_wind_whoosh(0.54, 340.0, 4100.0, peak_pos=0.75), 10.44, 0.0, 0.32)
    add_stereo(sfx, make_ring_bell(1.08), 10.90, -0.10, 0.46)
    add_stereo(sfx, make_sub_impact(0.58, 128.0, 38.0, clang=False), 10.93, 0.0, 0.48)

    # Fade 5 -> 6 (12.30 - 12.77s): glacial swell into Empress Glacier reveal
    add_stereo(sfx, make_riser(1.52, 165.0, 2100.0), 11.18, 0.0, 0.36)
    add_stereo(sfx, make_wind_whoosh(0.65, 380.0, 5600.0, peak_pos=0.80), 12.14, 0.0, 0.28)
    # Grand Empress Glacier frost-shatter & sub impact at 12.77s
    add_stereo(sfx, make_sub_impact(1.35, 145.0, 31.0, clang=True), 12.77, 0.0, 0.78)
    add_stereo(sfx, make_wind_whoosh(1.25, 3800.0, 520.0, peak_pos=0.14), 12.77, 0.0, 0.24)

    # Light wide hall reverb on SFX above 180Hz
    sfx_wet = fft_filter(sfx, low_hz=180.0, high_hz=12000.0)
    sfx = sfx + (apply_stereo_reverb(sfx_wet, rt60=1.25, predelay_s=0.015, wet=0.26) - sfx_wet)
    return sfx


def master(sig: np.ndarray, target_peak: float = 0.891) -> np.ndarray:
    """DC-remove/HPF 26Hz, gentle glue saturation, micro-fades, and normalize peak to -1 dBFS."""
    out = fft_filter(sig, low_hz=26.0, high_hz=18500.0, slope_oct=0.45)
    # Soft saturation glue scaled by current RMS so loudness feels cohesive without squashing dynamics
    rms = float(np.sqrt(np.mean(out ** 2))) + 1e-9
    out = np.tanh((out / (rms * 4.2))) * (rms * 4.2) / math.tanh(1.0)
    # Normalize peak to target_peak (-1.0 dBFS)
    peak = float(np.max(np.abs(out))) + 1e-9
    out *= target_peak / peak
    # Click-free head/tail fades
    fi = min(out.shape[0], int(0.015 * SR))
    fo = min(out.shape[0], int(0.095 * SR))
    if fi > 0:
        out[:fi] *= np.linspace(0.0, 1.0, fi)[:, None]
    if fo > 0:
        out[-fo:] *= np.linspace(1.0, 0.0, fo)[:, None]
    return np.clip(out, -1.0, 1.0)


def write_wav(path: str, sig: np.ndarray) -> None:
    os.makedirs(os.path.dirname(path), exist_ok=True)
    pcm = np.clip(np.round(sig * 32767.0), -32768, 32767).astype("<i2")
    with wave.open(path, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())


def encode_mp3(wav_path: str, mp3_path: str, bitrate: str = "192k") -> None:
    os.makedirs(os.path.dirname(mp3_path), exist_ok=True)
    ff = imageio_ffmpeg.get_ffmpeg_exe()
    cmd = [
        ff, "-y", "-i", wav_path,
        "-vn", "-ar", str(SR), "-ac", "2",
        "-c:a", "libmp3lame", "-b:a", bitrate,
        mp3_path,
    ]
    res = subprocess.run(cmd, capture_output=True, text=True)
    if res.returncode != 0:
        raise RuntimeError(f"MP3 encode failed: {res.stderr}")


def stats(label: str, sig: np.ndarray) -> None:
    peak = float(np.max(np.abs(sig)))
    rms = float(np.sqrt(np.mean(sig ** 2)))
    peak_db = 20.0 * math.log10(max(1e-9, peak))
    rms_db = 20.0 * math.log10(max(1e-9, rms))
    clips = int(np.sum(np.abs(sig) >= 0.999))
    print(f"{label:14s}: dur={sig.shape[0]/SR:.3f}s peak={peak:.3f} ({peak_db:+.2f} dBFS) rms={rms:.3f} ({rms_db:+.2f} dBFS) clips={clips}")


def main() -> None:
    music = build_music_stem()
    sfx = build_sfx_stem()
    raw_mix = music * 0.92 + sfx * 0.90

    # Keep consistent relative gain across stems when writing them out
    mix = master(raw_mix, target_peak=0.891)
    # Apply same linear gain factor to stems for inspection (scaled to raw mix peak)
    scale = (0.891 / (float(np.max(np.abs(raw_mix))) + 1e-9)) * 0.9
    music_out = np.clip(music * scale, -1.0, 1.0)
    sfx_out = np.clip(sfx * scale, -1.0, 1.0)

    music_wav = os.path.join(OUT_DIR, "intro_baki_music_stem.wav")
    sfx_wav = os.path.join(OUT_DIR, "intro_baki_sfx_stem.wav")
    mix_wav = os.path.join(OUT_DIR, "intro_baki_theme.wav")
    mix_mp3 = os.path.join(PUB_AUDIO_DIR, "intro_baki_theme.mp3")

    write_wav(music_wav, music_out)
    write_wav(sfx_wav, sfx_out)
    write_wav(mix_wav, mix)
    encode_mp3(mix_wav, mix_mp3, bitrate="192k")

    stats("music_stem", music_out)
    stats("sfx_stem", sfx_out)
    stats("master_mix", mix)
    print(f"MP3: {mix_mp3} ({os.path.getsize(mix_mp3)} bytes)")


if __name__ == "__main__":
    main()
