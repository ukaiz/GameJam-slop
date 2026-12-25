import os
import numpy as np
from PIL import Image, ImageDraw

base = r'E:\GameProjects\RunPlatform\SnowSurprise\assets_raw\ref\video_frames'

for name in ['winter', 'pokemon', 'ups']:
    d = os.path.join(base, name)
    files = sorted(f for f in os.listdir(d) if f.endswith('.png'))
    imgs = [np.array(Image.open(os.path.join(d, f)).convert('RGB')) for f in files]
    h, w, _ = imgs[0].shape
    print(f'=== {name.upper()} ({len(files)} frames, {w}x{h}) ===')

    arr0 = imgs[0].astype(float)
    diffs = [np.abs(imgs[i+1].astype(float) - imgs[i].astype(float)).mean(axis=2) for i in range(len(imgs)-1)]
    mean_diff = np.mean(diffs, axis=0)
    print(f'  motion: overall_mean={mean_diff.mean():.2f}, >5={100*(mean_diff>5).mean():.1f}%, >15={100*(mean_diff>15).mean():.1f}%')

    bands = [
        ('top 0-25%', 0, h//4),
        ('mid-hi 25-50%', h//4, h//2),
        ('mid-lo 50-75%', h//2, 3*h//4),
        ('bot 75-100%', 3*h//4, h),
    ]
    for bname, y0, y1 in bands:
        sub = imgs[0][y0:y1]
        lum = 0.299*sub[:,:,0] + 0.587*sub[:,:,1] + 0.114*sub[:,:,2]
        q = Image.fromarray(sub).quantize(colors=4, method=Image.Quantize.MEDIANCUT).convert('RGB')
        cols = sorted(q.getcolors(maxcolors=20), reverse=True)
        tot = sum(c for c, _ in cols)
        hexs = ' '.join(f'#{r[0]:02x}{r[1]:02x}{r[2]:02x}({c/tot*100:.0f}%)' for c, r in cols)
        mot = (mean_diff[y0:y1] > 8).mean() * 100
        print(f'  {bname:14s}: lum={lum.mean():.0f} (p10={np.percentile(lum,10):.0f}, p90={np.percentile(lum,90):.0f}) mov>8={mot:4.1f}%  {hexs}')

    qall = Image.fromarray(imgs[0]).quantize(colors=12, method=Image.Quantize.MEDIANCUT).convert('RGB')
    cols = sorted(qall.getcolors(maxcolors=30), reverse=True)
    tot = sum(c for c, _ in cols)
    pal = ' '.join(f'#{r[0]:02x}{r[1]:02x}{r[2]:02x}({c/tot*100:.0f}%)' for c, r in cols)
    print(f'  palette12: {pal}')

    r, g, b = arr0[:,:,0], arr0[:,:,1], arr0[:,:,2]
    sat = (np.max(arr0, axis=2) - np.min(arr0, axis=2)) / (np.max(arr0, axis=2) + 1e-5)
    print(f'  mean_rgb=({r.mean():.0f},{g.mean():.0f},{b.mean():.0f}) mean_sat={sat.mean():.2f} dark%={(arr0.mean(axis=2)<60).mean()*100:.1f}% bright%={(arr0.mean(axis=2)>190).mean()*100:.1f}%')

    col_mot = (mean_diff > 10).mean(axis=0)
    hi_cols = np.where(col_mot > 0.25)[0]
    if len(hi_cols):
        print(f'  high-motion x-span: [{hi_cols.min()},{hi_cols.max()}] ({len(hi_cols)}/{w} cols >25% active)')
    else:
        print('  high-motion x-span: none (>25% cols)')

    row_mot = (mean_diff > 10).mean(axis=1)
    hi_rows = np.where(row_mot > 0.25)[0]
    if len(hi_rows):
        print(f'  high-motion y-span: [{hi_rows.min()},{hi_rows.max()}] ({len(hi_rows)}/{h} rows >25% active)')

    # Row-by-row luminance jump to estimate horizon lines
    row_lum = (0.299*arr0[:,:,0] + 0.587*arr0[:,:,1] + 0.114*arr0[:,:,2]).mean(axis=1)
    grad = np.abs(np.diff(row_lum))
    top_jumps = np.argsort(grad)[-4:][::-1]
    print('  top lum-jump y%:', [f'{int(y/h*100)}%(d={grad[y]:.1f})' for y in sorted(top_jumps)])

    # Check pixel step size via horizontal run lengths of similar pixels
    small_dx = np.abs(arr0[:, 1:, :] - arr0[:, :-1, :]).mean(axis=2)
    step_profile = small_dx.mean(axis=0)
    # Autocorrelation on gradient peaks
    print(f'  col-diff std/mean={step_profile.std()/step_profile.mean():.2f}')
    mid = imgs[len(imgs)//2].astype(float)
    last = imgs[-1].astype(float)
    print(f'  drift f0->mid={np.abs(mid-arr0).mean():.1f}, f0->last={np.abs(last-arr0).mean():.1f}')

    # Unique quantized hue distribution (rough warmth/coolness check)
    cool = ((b > r + 15) & (b > 60)).mean() * 100
    warm = ((r > b + 20) & (r > 80)).mean() * 100
    green_dom = ((g > r + 10) & (g > b + 10)).mean() * 100
    print(f'  color bias: cool={cool:.1f}% warm={warm:.1f}% green={green_dom:.1f}%')

# Also measure current arena_day.png for comparison
cur = np.array(Image.open(r'E:\GameProjects\RunPlatform\SnowSurprise\public\images\arena_day.png').convert('RGB')).astype(float)
print('=== CURRENT arena_day.png (480x270) ===')
for bname, y0, y1 in [('top 0-25%',0,67),('mid-hi 25-50%',67,135),('mid-lo 50-75%',135,202),('bot 75-100%',202,270)]:
    sub = cur[y0:y1].astype(np.uint8)
    lum = 0.299*sub[:,:,0] + 0.587*sub[:,:,1] + 0.114*sub[:,:,2]
    q = Image.fromarray(sub).quantize(colors=4, method=Image.Quantize.MEDIANCUT).convert('RGB')
    cols = sorted(q.getcolors(maxcolors=20), reverse=True)
    tot = sum(c for c, _ in cols)
    hexs = ' '.join(f'#{r[0]:02x}{r[1]:02x}{r[2]:02x}({c/tot*100:.0f}%)' for c, r in cols)
    print(f'  {bname:14s}: lum={lum.mean():.0f} (p10={np.percentile(lum,10):.0f}, p90={np.percentile(lum,90):.0f})  {hexs}')

# Build contact sheet: 3 rows x 3 frames + bottom row with current 4 arenas!
cw, ch = 360, 240
pad = 12
lbl_h = 26
rows = ['winter', 'pokemon', 'ups']
sheet = Image.new('RGB', (pad + 3*(cw+pad), pad + 4*(ch+lbl_h+pad)), (18, 22, 34))
draw = ImageDraw.Draw(sheet)
for ri, name in enumerate(rows):
    d = os.path.join(base, name)
    files = sorted(f for f in os.listdir(d) if f.endswith('.png'))
    picks = [files[0], files[len(files)//2], files[-1]]
    y = pad + ri*(ch+lbl_h+pad)
    for ci, fn in enumerate(picks):
        im = Image.open(os.path.join(d, fn)).convert('RGB')
        im.thumbnail((cw, ch), Image.Resampling.NEAREST)
        x = pad + ci*(cw+pad)
        ox = x + (cw - im.width)//2
        oy = y + lbl_h + (ch - im.height)//2
        draw.text((x+4, y+6), f'{name.upper()} - {fn} ({im.width}x{im.height})', fill=(220, 232, 250))
        sheet.paste(im, (ox, oy))

# Bottom row: current arena_day, arena_sunset, arena_night
y = pad + 3*(ch+lbl_h+pad)
for ci, fn in enumerate(['arena_day.png', 'arena_sunset.png', 'arena_night.png']):
    im = Image.open(os.path.join(r'E:\GameProjects\RunPlatform\SnowSurprise\public\images', fn)).convert('RGB')
    im.thumbnail((cw, ch), Image.Resampling.NEAREST)
    x = pad + ci*(cw+pad)
    ox = x + (cw - im.width)//2
    oy = y + lbl_h + (ch - im.height)//2
    draw.text((x+4, y+6), f'CURRENT - {fn}', fill=(255, 220, 140))
    sheet.paste(im, (ox, oy))

out = r'E:\GameProjects\RunPlatform\SnowSurprise\assets_raw\ref\video_ref_contact_sheet.png'
sheet.save(out)
print('SAVED CONTACT SHEET:', out, sheet.size)
