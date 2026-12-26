"""Export the 14.35s Baki-style pixel boss intro + English story overlay to MP4.

Exact timing & camera behavior matched to assets_raw/ref/video/Baki meme Template.mp4:
  0.00 -  5.23s : Shot 1 — Group lineup (fixed zoom, pure sub-pixel horizontal pan, dy=0)
  5.23          : Hard cut into Shot 2 (no flash, no punch zoom, no shake)
  5.23 -  6.93s : Shot 2 — Coal-Crusher Yeti (100% static still)
  6.93 -  7.60s : Linear crossfade Shot 2 -> Shot 3
  7.60 -  8.63s : Shot 3 — Jack-in-the-Gift (100% static still)
  8.63 -  9.10s : Linear crossfade Shot 3 -> Shot 4
  9.10 - 10.47s : Shot 4 — Baron Peppermint + right shadow (100% static still)
 10.47 - 10.93s : Linear crossfade Shot 4 -> Shot 5
 10.93 - 12.30s : Shot 5 — Chilly Champ (100% static still)
 12.30 - 12.77s : Linear crossfade Shot 5 -> Shot 6
 12.77 - 14.35s : Shot 6 — Empress Glacier (100% static still, no extra FX)
"""
import math
import os
import subprocess
import sys

import imageio_ffmpeg
import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMG_DIR = os.path.join(ROOT, "public", "images")
OUT_PATH = os.path.join(ROOT, "output", "intro_baki_empress.mp4")
AUDIO_WAV = os.path.join(ROOT, "output", "intro_baki_theme.wav")

W, H = 1280, 720
FPS = 30
DURATION = 14.35
TOTAL_FRAMES = int(math.ceil(DURATION * FPS))
BG_RGB = (5, 8, 20)

SHOT1_END = 5.23
SHOT1_ZOOM = 1.14

# Exact Baki portrait holds & linear crossfade windows (seconds)
SHOT_TIMELINE = [
    ("yeti", 5.23, 6.93),
    ("jack", 7.60, 8.63),
    ("baron", 9.10, 10.47),
    ("chilly", 10.93, 12.30),
    ("empress", 12.77, DURATION),
]

STORY_LINES = [
    ("line_1", 0.0, 5.23, "Winter will not let go."),
    ("line_2", 5.23, 12.25, "Four guards and their queen are holding spring hostage."),
    ("line_3", 12.25, 14.35, "Only one way to warm things up: step in the ring and knock them all out."),
]


def load_img(name: str) -> Image.Image:
    return Image.open(os.path.join(IMG_DIR, name)).convert("RGBA")


def load_font(size: int) -> ImageFont.ImageFont:
    candidates = [
        r"C:\Windows\Fonts\consolab.ttf",
        r"C:\Windows\Fonts\courbd.ttf",
        r"C:\Windows\Fonts\lucon.ttf",
        r"C:\Windows\Fonts\arialbd.ttf",
    ]
    for c in candidates:
        if os.path.exists(c):
            return ImageFont.truetype(c, size)
    return ImageFont.load_default()


def apply_tint(img: Image.Image, rgb: tuple[int, int, int]) -> Image.Image:
    if rgb == (255, 255, 255):
        return img
    arr = np.asarray(img, dtype=np.float32)
    arr[..., 0] *= rgb[0] / 255.0
    arr[..., 1] *= rgb[1] / 255.0
    arr[..., 2] *= rgb[2] / 255.0
    return Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), "RGBA")


def bake_static_still(
    img: Image.Image,
    tint: tuple[int, int, int],
    right_shadow: bool = False,
) -> Image.Image:
    """Bake a portrait shot once into an opaque 1280x720 RGB frame (zero jitter)."""
    base = Image.new("RGBA", (W, H), (*BG_RGB, 255))
    tw, th = img.size
    scale = max(W / tw, H / th)
    nw = max(1, int(round(tw * scale)))
    nh = max(1, int(round(th * scale)))
    scaled = apply_tint(img.resize((nw, nh), Image.NEAREST), tint)
    ox = (W - nw) // 2
    oy = (H - nh) // 2
    base.alpha_composite(scaled, (ox, oy))

    if right_shadow:
        overlay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        odraw = ImageDraw.Draw(overlay)
        steps = 16
        start_x = W * 0.48
        band_w = (W - start_x) / steps
        for i in range(steps):
            t = (i + 1) / steps
            a = int(round(255 * t * t * 0.78))
            x0 = int(start_x + i * band_w)
            x1 = int(start_x + (i + 1) * band_w) + 1
            odraw.rectangle((x0, 0, x1, H), fill=(2, 6, 23, a))
        base.alpha_composite(overlay)

    return base.convert("RGB")


def render_shot1_pan(group_rgb: Image.Image, p: float) -> Image.Image:
    """Pure horizontal pan with fixed scale and sub-pixel BICUBIC affine transform."""
    tw, th = group_rgb.size
    scale = max(W / tw, H / th) * SHOT1_ZOOM
    inv_s = 1.0 / scale
    vis_w = W * inv_s
    vis_h = H * inv_s
    max_src_x = max(0.0, tw - vis_w)
    src_x = max(0.0, min(max_src_x, max_src_x * p))
    src_y = (th - vis_h) * 0.5
    return group_rgb.transform(
        (W, H),
        Image.AFFINE,
        (inv_s, 0.0, src_x, 0.0, inv_s, src_y),
        resample=Image.BICUBIC,
    )


def draw_story_box(canvas: Image.Image, elapsed: float, font: ImageFont.ImageFont) -> Image.Image:
    active = next((l for l in STORY_LINES if l[1] <= elapsed < l[2]), None)
    if not active:
        return canvas
    lid, start, _, text = active
    progress = min(1.0, (elapsed - start) / 1.25)
    count = max(1, int(math.floor(len(text) * progress)))
    shown = text[:count]

    out = canvas.convert("RGBA")
    draw = ImageDraw.Draw(out, "RGBA")
    bbox = draw.textbbox((0, 0), shown, font=font)
    tw = bbox[2] - bbox[0]
    th = bbox[3] - bbox[1]
    pad_x, pad_y = 24, 12
    box_w = min(W - 80, tw + pad_x * 2)
    box_h = th + pad_y * 2
    x0 = (W - box_w) // 2
    y1 = H - 30
    y0 = y1 - box_h

    is_final = lid == "line_3"
    border = (125, 211, 252, 255) if is_final else (203, 213, 225, 230)
    text_col = (224, 242, 254, 255) if is_final else (241, 245, 249, 255)

    draw.rectangle((x0 + 4, y0 + 4, x0 + box_w + 4, y1 + 4), fill=(2, 6, 23, 220))
    draw.rectangle((x0, y0, x0 + box_w, y1), fill=(5, 8, 20, 210), outline=border, width=3)
    draw.text((x0 + (box_w - tw) // 2, y0 + pad_y - bbox[1]), shown, font=font, fill=text_col)
    return out.convert("RGB")


def compose_portrait(elapsed: float, stills: dict[str, Image.Image]) -> Image.Image:
    for i, (key, start, end) in enumerate(SHOT_TIMELINE):
        if elapsed < end:
            return stills[key]
        if i + 1 < len(SHOT_TIMELINE):
            next_key, next_start, _ = SHOT_TIMELINE[i + 1]
            if elapsed < next_start:
                t = (elapsed - end) / max(1e-6, next_start - end)
                return Image.blend(stills[key], stills[next_key], max(0.0, min(1.0, t)))
    return stills[SHOT_TIMELINE[-1][0]]


def main() -> None:
    os.makedirs(os.path.dirname(OUT_PATH), exist_ok=True)

    group_rgb = load_img("baki_group_lineup.png").convert("RGB")
    stills = {
        "yeti": bake_static_still(load_img("baki_coal_yeti.png"), (226, 232, 240)),
        "jack": bake_static_still(load_img("baki_jack_gift.png"), (241, 245, 249)),
        "baron": bake_static_still(
            load_img("baki_baron_peppermint.png"), (226, 232, 240), right_shadow=True
        ),
        "chilly": bake_static_still(load_img("baki_chilly_champ.png"), (219, 234, 254)),
        "empress": bake_static_still(load_img("baki_empress_glacier.png"), (226, 232, 240)),
    }
    font = load_font(22)

    ffmpeg_exe = imageio_ffmpeg.get_ffmpeg_exe()
    has_audio = os.path.exists(AUDIO_WAV)
    cmd = [
        ffmpeg_exe,
        "-y",
        "-f", "rawvideo",
        "-vcodec", "rawvideo",
        "-s", f"{W}x{H}",
        "-pix_fmt", "rgb24",
        "-r", str(FPS),
        "-i", "-",
    ]
    if has_audio:
        cmd += ["-i", AUDIO_WAV]
    cmd += [
        "-vcodec", "libx264",
        "-pix_fmt", "yuv420p",
        "-preset", "medium",
        "-crf", "20",
    ]
    if has_audio:
        cmd += ["-c:a", "aac", "-b:a", "192k", "-ar", str(44100), "-ac", "2", "-shortest"]
    else:
        cmd += ["-an"]
    cmd += [
        "-movflags", "+faststart",
        OUT_PATH,
    ]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE, stderr=subprocess.PIPE)
    assert proc.stdin is not None

    for frame_idx in range(TOTAL_FRAMES):
        elapsed = frame_idx / FPS
        if elapsed < SHOT1_END:
            p = max(0.0, min(1.0, elapsed / SHOT1_END))
            frame = render_shot1_pan(group_rgb, p)
        else:
            frame = compose_portrait(elapsed, stills)

        frame = draw_story_box(frame, elapsed, font)
        proc.stdin.write(frame.tobytes())

    proc.stdin.close()
    stderr_out = proc.stderr.read().decode("utf-8", errors="replace")
    ret = proc.wait()
    if ret != 0:
        print(stderr_out, file=sys.stderr)
        sys.exit(ret)

    size_mb = os.path.getsize(OUT_PATH) / (1024 * 1024)
    print(f"DONE: {OUT_PATH} ({TOTAL_FRAMES} frames, {DURATION}s, {size_mb:.2f} MB)")


if __name__ == "__main__":
    main()
