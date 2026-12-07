import os, sys
sys.path.insert(0, '/home/claude/build')
from logomap import find, slug
from PIL import Image
OUT = '/home/claude/corap/public/oyun/img'
os.makedirs(OUT + '/c', exist_ok=True); os.makedirs(OUT + '/f', exist_ok=True)
tot = 0
for name, path in find().items():
    im = Image.open(path).convert('RGBA')
    bb = im.getbbox()
    if bb: im = im.crop(bb)
    im.thumbnail((120, 120), Image.LANCZOS)
    can = Image.new('RGBA', (128, 128), (0, 0, 0, 0))
    can.paste(im, ((128 - im.width) // 2, (128 - im.height) // 2), im)
    fn = f"{OUT}/c/{slug(name)}.webp"
    can.save(fn, 'WEBP', quality=88, method=6)
    tot += os.path.getsize(fn)
print('club logos', tot // 1024, 'KB')
# bayraklar
from playwright.sync_api import sync_playwright
src = '/tmp/flags/flags/4x3'
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 160, 'height': 120}, device_scale_factor=1)
    tot = 0
    for f in sorted(os.listdir(src)):
        code = f[:-4]
        pg.set_content(f'<html><body style="margin:0;background:transparent"><img id=i src="file://{src}/{f}" style="width:160px;height:120px;display:block"></body></html>')
        pg.wait_for_timeout(60)
        pg.locator('#i').screenshot(path='/tmp/flag.png', omit_background=True)
        Image.open('/tmp/flag.png').convert('RGB').save(f'{OUT}/f/{code}.webp', 'WEBP', quality=88)
        tot += os.path.getsize(f'{OUT}/f/{code}.webp')
    b.close()
print('flags', tot // 1024, 'KB', len(os.listdir(OUT + '/f')))
