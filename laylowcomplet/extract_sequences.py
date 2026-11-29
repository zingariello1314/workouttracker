# -*- coding: utf-8 -*-
import re
from pathlib import Path

js = Path('laylowcomplet/extracted/main-Cwz6pePw.js').read_text(encoding='utf-8', errors='ignore')

# All template/string literals that look like dialogue UI text
parts = re.findall(r'children:`([^`]{3,300})`', js)
# Also Delay ms
delays = re.findall(r'Delay,\{ms:(\d+)\}', js)
print('children count', len(parts))
print('delays sample', delays[:40])

# Dump unique children containing letters
seen=set(); lines=[]
for p in parts:
    if p in seen: continue
    seen.add(p)
    if re.search(r'[A-Za-zÀ-ÿ]', p):
        lines.append(p)

Path('laylowcomplet/extracted/ui_strings.txt').write_text('\n'.join(lines), encoding='utf-8')
print('unique UI strings', len(lines))
for p in lines:
    print(p)

# Extract page components by audio asset markers
markers = [
    'hillz-end', 'interaction-', 'simulation-', 'trinity-face', 'manuel-utilisation',
    'train-', 'crash-', 'hillz-song', 'body-', 'trinitydraw', 'sprinoirdraw', 'laylowdraw'
]
for m in markers:
    idx = js.find(m)
    print('\nMARKER', m, 'at', idx)
    if idx>=0:
        snip = js[max(0,idx-500):idx+2500]
        # pull children near marker
        kids = re.findall(r'children:`([^`]{3,250})`', snip)
        print(' nearby children:', kids[:25])
        dms = re.findall(r'Delay,\{ms:(\d+)\}', snip)
        print(' nearby delays:', dms[:20])
        btns = re.findall(r'children:`([A-ZÉÈÀÙÂÊÎÔÛÇ][^`]{2,60})`', snip)
        print(' nearby CAPS:', btns[:15])
