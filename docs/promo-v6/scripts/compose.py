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
# (t0, t1, kicker, title, sub, chips, perspective pills: R=Rome, H=Han China, N=neutral grey)
T = {'cs': [
 (0.2, 3.2, '', 'Znaly Řím a Čína stejný svět?', 'Atlas ukazuje, co dochované prameny dokládají.', [], 'RH'),
 (3.7, 6.7, 'ŘÍMANÉ · ROK 100', 'Středomoří znali z vlastní zkušenosti', 'Doloženo pro Římany, ne pro každého obyvatele.', [('visited', 'Navštíveno nebo přímo zmapováno')], 'R'),
 (6.9, 9.9, 'ŘÍMANÉ O ČÍNĚ', 'Hedvábí se prý česá z listů stromů', 'Vergilius, Plinius', [('misc', 'Doložený omyl')], 'R'),
 (10.2, 13.2, 'ČÍNA (CHAN) · ROK 100', 'Čínský vyslanec došel až k „Západnímu moři“', 'Gan Ying, rok 97. Které moře to bylo, je sporné.', [('visited', 'Navštíveno nebo přímo zmapováno')], 'H'),
 (13.6, 16.2, 'ČÍNA O ŘÍMĚ', 'Velký stát za mořem. Jen z doslechu.', 'Hou Chan-šu: nejspíš římský Orient (výklad)', [('indirect', 'Nepřímé zprávy')], 'H'),
 (16.6, 20.4, 'STEJNÝ ROK, DVA OBRAZY', 'Obě perspektivy v jedné mapě', 'Barvy znalostí nejsou hranice říší.', [('A', 'Jen Čína'), ('B', 'Jen Řím'), ('both', 'Obě')], 'RH'),
 (21.4, 25.0, 'ŠEDÁ', 'V atlasu chybí doklady', 'To neznamená, že to neznali.', [('grey', 'V atlasu chybí doklady')], 'N'),
], 'en': [
 (0.2, 3.2, '', 'Did Rome and Han China know the same world?', 'The atlas shows what surviving sources document.', [], 'RH'),
 (3.7, 6.7, 'THE ROMANS · AD 100', 'The Romans knew the Mediterranean first-hand', 'Documented for Romans, not for every inhabitant.', [('visited', 'Visited or directly mapped')], 'R'),
 (6.9, 9.9, 'THE ROMANS ON CHINA', 'Silk was said to be combed from tree leaves', 'Virgil, Pliny', [('misc', 'Documented misconception')], 'R'),
 (10.2, 13.2, 'HAN CHINA · AD 100', 'A Chinese envoy reached the “Western Sea”', 'Gan Ying, AD 97. Which sea this was is disputed.', [('visited', 'Visited or directly mapped')], 'H'),
 (13.6, 16.2, 'HAN CHINA ON ROME', 'A great state beyond the sea. Hearsay only.', 'Hou Hanshu: probably the Roman Orient (interpretation)', [('indirect', 'Indirect reports')], 'H'),
 (16.6, 20.4, 'SAME YEAR, TWO VIEWS', 'Both perspectives on one map', 'Knowledge colours are not empire borders.', [('A', 'China only'), ('B', 'Rome only'), ('both', 'Both')], 'RH'),
 (21.4, 25.0, 'GREY', 'The atlas lacks evidence here', 'That does not mean they did not know.', [('grey', 'No evidence in the atlas')], 'N'),
]}
PERS = {'cs': {'R': 'ŘÍM', 'H': 'ČÍNA · CHAN', 'N': 'ŠEDÁ'}, 'en': {'R': 'ROME', 'H': 'HAN CHINA', 'N': 'GREY'}}
NEUT = (226, 232, 244)  # single-perspective scenes: neutral pill, so identity colour never competes with the knowledge colours
PCOL = {'R': (106, 168, 255), 'H': (246, 196, 83), 'N': (170, 186, 200)}
CENTRE = {'cs': 'střed perspektivy', 'en': 'perspective centre'}
# Reference points of the two perspectives. Rome = data/features.json (Pleiades 423025). Luoyang (Eastern Han capital) is NOT in the
# app data: it is a video-only reference point, 112.45 E 34.68 N. Both are single points, never borders.
MARK = {'R': (12.4917, 41.8899), 'H': (112.45, 34.68)}
MSHOW = {'R': [(0.2, 3.4), (3.7, 7.2), (16.6, 20.8)], 'H': [(0.2, 3.4), (10.2, 16.2), (16.6, 20.8)]}
CTA = {'cs': ('INTERAKTIVNÍ ATLAS', ['World Through', 'Their Eyes'], 'Co lidé v různých dobách věděli o světě. A co se nedochovalo.', 'Posuňte rok. Porovnejte perspektivy.', 'Otevřete atlas', 'Pracovní verze dat · tvrzení před citací ověřte'),
       'en': ('INTERACTIVE ATLAS', ['World Through', 'Their Eyes'], 'What people knew about the world at different times. And what did not survive.', 'Move the year. Compare perspectives.', 'Open the atlas', 'Working data version · verify claims before citing')}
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
def pill(img, x, y, text, col, size=36):
    d = ImageDraw.Draw(img); f = F('Inter-Bold.otf', size); w = int(d.textlength(text, font=f)) + 44
    d.rounded_rectangle((x, y, x + w, y + 62), 31, fill=col + (255,), outline=(6, 12, 22, 255), width=3); d.text((x + 22, y + 11), text, font=f, fill=BG); return w
def block(b):
    t0, t1, kick, title, sub, chips, pers = b; img = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(img)
    x = 70
    for k in pers:
        if k == 'N': x += pill(img, x, 256, kick, PCOL['N']) + 12
        elif len(pers) == 2: x += pill(img, x, 256, PERS[LANG][k], PCOL[k]) + 12
        else: x += pill(img, x, 256, kick, NEUT) + 12
    if len(pers) == 2 and kick: shadow_text(img, (70, 326), kick, F('Inter-Bold.otf', 34), GOLD + (255,), 2)
    y = 326 + (50 if len(pers) == 2 and kick else 0); f = F('Inter-ExtraBold.otf', 76)
    if len(wrap(d, title, f, 940)) > 2: f = F('Inter-ExtraBold.otf', 64)
    for l in wrap(d, title, f, 940): shadow_text(img, (70, y), l, f, TXT + (255,), 3); y += int(f.size * 1.2)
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
    tlimg = Image.open(WORK + f'/ui/timeline-{LANG}.png').convert('RGBA'); y += 50
    d.text((70, y), act, font=F('Inter-SemiBold.otf', 42), fill=TXT); y += 70
    img.paste(tlimg, (0, y)); y += tlimg.size[1] + 70
    fb = F('Inter-Bold.otf', 44); d.text((70, y), btn, font=fb, fill=GOLD); y += 66
    fu = F('Inter-SemiBold.otf', 37); w = int(d.textlength(URL, font=fu)) + 56
    d.rounded_rectangle((70, y, 70 + w, y + 84), 22, fill=GOLD + (255,)); d.text((98, y + 20), URL, font=fu, fill=BG)
    d.text((70, y + 120), foot, font=F('Inter-Medium.otf', 32), fill=MUT)
    return img
def cam(t):
    cur = 'cmpA'
    for (B, a, b) in TL['xfade']:
        if t >= B: cur = b
    k = TL['scenes'][cur]['kf']; e = lambda x: 4 * x ** 3 if x < .5 else 1 - (-2 * x + 2) ** 3 / 2
    if t <= k[0][0]: return k[0][1:]
    for i in range(len(k) - 1):
        if t <= k[i + 1][0]:
            a, c = k[i], k[i + 1]; u = e((t - a[0]) / (c[0] - a[0])); return [a[j] + (c[j] - a[j]) * u for j in (1, 2, 3)]
    return k[-1][1:]
def mer(lo, la, z):
    S = 512 * 2 ** z; return ((lo + 180) / 360 * S, (0.5 - math.log(math.tan(math.pi / 4 + math.radians(la) / 2)) / (2 * math.pi)) * S)
def project(pt, c):
    x, y = mer(*pt, c[2]); cx, cy = mer(c[0], c[1], c[2]); return (270 + x - cx) * 2, (480 + y - cy) * 2
def markers(t, lang):
    lay = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(lay); c = cam(t)
    for k in 'RH':
        a = max([fade(t, s0, s1, 0.4) for s0, s1 in MSHOW[k]] + [0])
        if a <= 0: continue
        x, y = project(MARK[k], c)
        if not (60 < x < W - 60 and 330 < y < 1400): continue
        col = PCOL[k] if (t < 3.6 or 16.5 < t < 21) else NEUT; A = int(255 * a)
        d.ellipse((x - 34, y - 34, x + 34, y + 34), outline=col + (A,), width=6); d.ellipse((x - 11, y - 11, x + 11, y + 11), fill=col + (A,), outline=(6, 12, 22, A), width=3)
        f1 = F('Inter-ExtraBold.otf', 44); f2 = F('Inter-SemiBold.otf', 28); n = PERS[lang][k]; s2 = CENTRE[lang]
        w = int(max(d.textlength(n, font=f1), d.textlength(s2, font=f2))) + 40; px = min(max(x - w / 2, 30), W - 30 - w); py = y + 50
        d.rounded_rectangle((px, py, px + w, py + 96), 22, fill=col + (A,), outline=(6, 12, 22, A), width=3)
        d.text((px + 20, py + 6), n, font=f1, fill=BG + (A,)); d.text((px + 20, py + 58), s2, font=f2, fill=(10, 18, 32, A))
    return lay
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
    if t < CTA0: im.alpha_composite(markers(t, LANG))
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
    out = sys.argv[1] if len(sys.argv) > 1 and not sys.argv[1].startswith('--') else f'{WORK}/out/reel-{LANG}.mp4'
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
