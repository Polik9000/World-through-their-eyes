#!/usr/bin/env python3
"""Compose the vertical Reel (1080x1920, 30 fps) from captured real-app frames + typography, encode with ffmpeg.
Usage: compose.py [out.mp4] [--only-frames a,b,c] [--stills dir]"""
import json, os, sys, subprocess, math
from PIL import Image, ImageDraw, ImageFont
WORK = os.environ.get('WORK', '/tmp/w'); HERE = os.path.dirname(os.path.abspath(__file__))
TL = json.load(open(HERE + '/timeline.json')); FPS = TL['fps']; N = round(TL['total'] * FPS); HALF = TL['half']
LANG = os.environ.get('LANG_ID', 'cs'); W, H = 1080, 1920
IN = '/usr/share/fonts/opentype/inter/'; SERIF = '/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf'
F = lambda n, s: ImageFont.truetype(IN + n, s)
BG = (10, 18, 32); GOLD = (240, 189, 110); TXT = (238, 242, 250); MUT = (176, 190, 212)
URL = 'polik9000.github.io/World-through-their-eyes'
SW = {'visited': ((229, 177, 107), None), 'misc': ((255, 138, 80), 'hatch'), 'indirect': ((127, 174, 216), None),
      'A': ((246, 196, 83), None), 'B': ((106, 168, 255), None), 'both': ((76, 201, 164), None), 'grey': ((56, 80, 90), 'outline')}
# (t0, t1, kicker, title, sub, chips)
T = {'cs': [
 (0.2, 3.2, 'ŘÍM A ČÍNA · ROK 100 N. L.', 'Viděli Řím a Čína stejný svět?', 'Atlas ukazuje, co dochované prameny dokládají.', []),
 (3.7, 6.7, 'ŘÍM, 100 N. L.', 'Středomoří zná z vlastní zkušenosti', '', [('visited', 'Navštíveno nebo přímo zmapováno')]),
 (6.9, 9.9, 'ŘÍM O ČÍNĚ', 'Hedvábí se prý česá z listů stromů', 'Vergilius, Plinius', [('misc', 'Doložený omyl')]),
 (10.2, 13.2, 'ČÍNA, 100 N. L.', 'Gan Ying došel k „Západnímu moři“ a otočil se', 'Hou Chan-šu, rok 97', [('visited', 'Navštíveno nebo přímo zmapováno')]),
 (13.6, 16.2, 'ČÍNA O ŘÍMĚ', 'Velký stát za mořem. Jen z doslechu.', 'Hou Chan-šu: nejspíš římský Orient', [('indirect', 'Nepřímé zprávy')]),
 (16.6, 20.4, 'STEJNÝ ROK, DVA OBRAZY', 'Obě perspektivy v jedné mapě', '', [('A', 'Jen Čína'), ('B', 'Jen Řím'), ('both', 'Obě')]),
 (21.4, 25.0, 'ŠEDÁ', 'Žádné dochované doklady', 'To neznamená, že to neznali.', [('grey', 'Žádné dochované doklady')]),
]}
CTA = {'cs': ('INTERAKTIVNÍ ATLAS', ['World Through', 'Their Eyes'], 'Co lidé v různých dobách věděli o světě. A co se nedochovalo.', 'Posuňte rok. Porovnejte perspektivy.', 'Otevřete atlas', 'Pracovní verze dat · tvrzení před citací ověřte')}
CTA0 = 25.4

def wrap(d, t, f, w):
    o, l = [], ''
    for x in t.split():
        y = (l + ' ' + x).strip()
        if d.textlength(y, font=f) <= w: l = y
        else: o.append(l); l = x
    if l: o.append(l)
    return o
def shadow_text(img, xy, s, f, fill, r=3):
    d = ImageDraw.Draw(img)
    for dx in range(-r, r + 1):
        for dy in range(-r, r + 1):
            if dx * dx + dy * dy <= r * r: d.text((xy[0] + dx, xy[1] + dy), s, font=f, fill=(6, 12, 22, 255))
    d.text(xy, s, font=f, fill=fill)
def chip(img, x, y, kind, label):
    d = ImageDraw.Draw(img); f = F('Inter-SemiBold.otf', 36); w = int(d.textlength(label, font=f)) + 118; h = 70
    d.rounded_rectangle((x, y, x + w, y + h), 18, fill=(10, 18, 32, 235), outline=(255, 255, 255, 60), width=2)
    col, pat = SW[kind]; sx, sy = x + 22, y + 15
    d.rounded_rectangle((sx, sy, sx + 40, sy + 40), 8, fill=col + (255,) if pat != 'outline' else col + (255,), outline=(190, 205, 225, 255) if pat == 'outline' else col + (255,), width=3)
    if pat == 'hatch':
        h = Image.new('RGBA', (40, 40), (0, 0, 0, 0)); hd = ImageDraw.Draw(h)
        for k in range(-40, 40, 8): hd.line((k, 40, k + 40, 0), fill=(255, 255, 255, 150), width=2)
        m = Image.new('L', (40, 40), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, 39, 39), 8, fill=255); img.paste(h, (sx, sy), Image.composite(h.getchannel('A'), Image.new('L', (40, 40), 0), m))
    d.text((x + 80, y + 14), label, font=f, fill=TXT)
    return w
def block(b):
    t0, t1, kick, title, sub, chips = b; img = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(img)
    shadow_text(img, (70, 262), kick, F('Inter-Bold.otf', 36), GOLD + (255,), 2)
    y = 322; f = F('Inter-ExtraBold.otf', 76)
    for l in wrap(d, title, f, 940): shadow_text(img, (70, y), l, f, TXT + (255,), 3); y += 92
    if sub:
        f2 = F('Inter-Medium.otf', 40)
        for l in wrap(d, sub, f2, 940): shadow_text(img, (70, y + 10), l, f2, MUT + (255,), 3); y += 52
    x = 70; cy = 1470
    for k, lab in chips: x += chip(img, x, cy, k, lab) + 16
    return img
def gradients():
    g = Image.new('RGBA', (W, H), (0, 0, 0, 0)); px = g.load(); 
    for y in range(H):
        a = 0
        if y < 760: a = max(a, 0.92 * (1 - max(0, y - 330) / 430) ** 1.5)
        if y > 1400: a = max(a, 0.85 * min(1, (y - 1400) / 200) ** 1.3)
        v = (BG[0], BG[1], BG[2], int(255 * min(a, 1)))
        for x in range(0, W): px[x, y] = v
    return g
def cta_layer(lang):
    kick, title, tag, act, btn, foot = CTA[lang]; img = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(img)
    d.text((70, 330), kick, font=F('Inter-Bold.otf', 38), fill=GOLD)
    y = 392; fs = ImageFont.truetype(SERIF, 112)
    for l in title: d.text((70, y), l, font=fs, fill=TXT); y += 132
    y += 20
    for l in wrap(d, tag, F('Inter-Medium.otf', 44), 940): d.text((70, y), l, font=F('Inter-Medium.otf', 44), fill=MUT); y += 58
    tlimg = Image.open(WORK + '/ui/timeline.png').convert('RGBA'); y += 50
    d.text((70, y), act, font=F('Inter-SemiBold.otf', 42), fill=TXT); y += 70
    img.paste(tlimg, (0, y)); y += tlimg.size[1] + 70
    fb = F('Inter-Bold.otf', 44); d.text((70, y), btn, font=fb, fill=GOLD); y += 66
    fu = F('Inter-SemiBold.otf', 37); w = int(d.textlength(URL, font=fu)) + 56
    d.rounded_rectangle((70, y, 70 + w, y + 84), 22, fill=GOLD + (255,)); d.text((98, y + 20), URL, font=fu, fill=BG)
    d.text((70, y + 120), foot, font=F('Inter-Medium.otf', 32), fill=MUT)
    return img
sm = lambda x: x * x * (3 - 2 * x)
def fade(t, t0, t1, ft=0.3): return max(0, min(1, (t - t0) / ft, (t1 - t) / ft))
cache = {}
def frame(sc, f):
    k = (sc, f)
    if k not in cache:
        if len(cache) > 12: cache.clear()
        cache[k] = Image.open(f'{WORK}/fr/{LANG}/{sc}/{f:05d}.png').convert('RGB')
    return cache[k]
def base(t):
    f = round(t * FPS); xs = TL['xfade']; order = ['cmpA', 'rome', 'han', 'cmpB']
    cur = 'cmpA'
    for (B, a, b) in xs:
        if t >= B + HALF: cur = b
    for (B, a, b) in xs:
        if B - HALF < t < B + HALF:
            u = sm((t - (B - HALF)) / (2 * HALF)); return Image.blend(frame(a, f), frame(b, f), u)
    return frame(cur, f)
def render(t, grad, blocks, cta):
    im = base(t).convert('RGBA'); im.alpha_composite(grad)
    for b, lay in blocks:
        a = fade(t, b[0], b[1])
        if a > 0:
            l = lay if a >= 1 else Image.eval(lay, lambda v: v)  # alpha scaled below
            if a < 1: l = lay.copy(); l.putalpha(lay.getchannel('A').point(lambda v: int(v * a)))
            im.alpha_composite(l)
    ca = fade(t, CTA0, 99, 0.5)
    if ca > 0:
        dim = Image.new('RGBA', (W, H), BG + (int(235 * ca),)); im.alpha_composite(dim)
        l = cta.copy(); l.putalpha(cta.getchannel('A').point(lambda v: int(v * ca))); im.alpha_composite(l)
    return im.convert('RGB')
if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else f'{WORK}/out/reel-{LANG}.mp4'
    os.makedirs(os.path.dirname(out), exist_ok=True)
    grad = gradients(); blocks = [(b, block(b)) for b in T[LANG]]; cta = cta_layer(LANG)
    if '--stills' in sys.argv:
        sd = sys.argv[sys.argv.index('--stills') + 1]; os.makedirs(sd, exist_ok=True)
        for ts in [float(x) for x in os.environ.get('STILLS', '1,3.0,5,8,11,14.5,18,23,28').split(',')]:
            render(ts, grad, blocks, cta).save(f'{sd}/t{ts:05.2f}.png')
        sys.exit()
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
        '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-crf', '19', '-profile:v', 'high', '-level', '4.2',
        '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-movflags', '+faststart', '-an', out], stdin=subprocess.PIPE)
    for i in range(N):
        p.stdin.write(render(i / FPS, grad, blocks, cta).tobytes())
    p.stdin.close(); p.wait(); print('done', out)
