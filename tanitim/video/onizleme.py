# Sahne önizlemeleri (1080x1920): onay için. Son video Remotion ile aynı düzende çizilir.
import json, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter
K = '/home/claude/savran-arazi-takip/tanitim'
F = '/usr/share/fonts/opentype/inter/Inter-'
f = lambda w, s: ImageFont.truetype(F + w + '.otf', s)
S = json.load(open(f'{K}/video/sahneler.json'))
logo = Image.open(f'{K}/../apps/mobile/assets/icon.png').convert('RGBA').resize((84, 84))
W, H = 1080, 1920

def zemin():
    im = Image.new('RGB', (W, H))
    d = ImageDraw.Draw(im)
    for y in range(H):
        t = y / H
        d.line([(0, y), (W, y)], fill=(int(234 - 30 * t), int(242 - 22 * t), 255))
    return im

def sar(d, txt, font, maxw):
    sat, cur = [], ''
    for w in txt.split():
        t = (cur + ' ' + w).strip()
        if d.textlength(t, font=font) > maxw and cur:
            sat.append(cur); cur = w
        else:
            cur = t
    return sat + [cur]

def telefon(ekran, h):
    sc = Image.open(f'{K}/cikti/{ekran}.png').convert('RGB')
    w = int(h * sc.width / sc.height)
    sc = sc.resize((w, h), Image.LANCZOS)
    b = 18
    ph = Image.new('RGBA', (w + 2 * b, h + 2 * b), (0, 0, 0, 0))
    m = Image.new('L', ph.size, 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, ph.width - 1, ph.height - 1], 70, fill=255)
    ImageDraw.Draw(ph).rounded_rectangle([0, 0, ph.width - 1, ph.height - 1], 70, fill=(16, 24, 40))
    sm = Image.new('L', sc.size, 0)
    ImageDraw.Draw(sm).rounded_rectangle([0, 0, w - 1, h - 1], 54, fill=255)
    ph.paste(sc, (b, b), sm)
    return ph, m

for i, s in enumerate(S['sahneler'], 1):
    im = zemin()
    d = ImageDraw.Draw(im)
    im.paste(logo, (80, 150), logo)
    d.text((182, 160), 'Savran Arazi Takip', font=f('ExtraBold', 34), fill=(11, 42, 91))
    d.text((182, 204), 'Gübreleme Planlaması', font=f('Medium', 24), fill=(70, 90, 120))
    y = 270
    for sat in sar(d, s['baslik'], f('ExtraBold', 62), 920):
        d.text((80, y), sat, font=f('ExtraBold', 62), fill=(11, 42, 91)); y += 72
    ph, m = telefon(s['ekran'], 1300)
    gol = Image.new('RGBA', ph.size, (0, 0, 0, 0))
    ImageDraw.Draw(gol).rounded_rectangle([0, 0, ph.width - 1, ph.height - 1], 70, fill=(11, 42, 91, 90))
    gol = gol.filter(ImageFilter.GaussianBlur(24))
    x = (W - ph.width) // 2
    im.paste(gol, (x, y + 40), gol)
    im.paste(ph, (x, y + 20), m)
    # altyazı örneği (ilk 4 kelime)
    al = ' '.join(s['metin'].split()[:4])
    fn = f('ExtraBold', 50)
    tw = d.textlength(al, font=fn)
    d.rounded_rectangle([(W - tw) / 2 - 28, 1228, (W + tw) / 2 + 28, 1316], 26, fill=(11, 26, 52))
    d.text(((W - tw) / 2, 1244), al, font=fn, fill=(255, 255, 255))
    im.save(f'{K}/video/onizleme/{i:02d}.jpg', quality=88)
print('ok')
