# -*- coding: utf-8 -*-
import re
from pathlib import Path

out = Path('laylowcomplet/extracted')
js = (out / 'main-Cwz6pePw.js').read_text(encoding='utf-8', errors='ignore')
err = (out / 'Error-BvR0zGtW.js').read_text(encoding='utf-8', errors='ignore')
css = (out / 'main-CnoUo8YL.css').read_text(encoding='utf-8', errors='ignore')

print('=== Error crash markers ===')
for pat in ['TRINITYtrinity', 'setInterval', 'crash', '35', 'fillStyle', 'Arial']:
    print(pat, err.count(pat))
m = re.search(r'.{0,120}TRINITYtrinity.{0,600}', err)
print('CRASH_SNIP:\n', m.group(0) if m else None)

# French dialogue-like strings from main
strings = re.findall(r'["\']([^"\']{12,180})["\']', js)
fr = [s for s in strings if re.search(r'[àâäéèêëïîôùûüçÀÂÉÈÊ]|vous |Votre |TRINITY|pression|compatib|Déconn|Simulation|Interaction|hologram|S\.Pri|Hillz|mélancolie|Violence|Adrénaline', s, re.I)]
# dedupe preserve order
seen=set(); uniq=[]
for s in fr:
    if s not in seen:
        seen.add(s); uniq.append(s)
print('\n=== FR-ish strings main (%d) ===' % len(uniq))
for s in uniq[:120]:
    print('-', s.replace('\n',' ')[:160])

# screen / case numbers
print('\n=== screen-ish ===')
for m in re.finditer(r'(écran|screen|case\s*\d+|Interaction niveau|AUGMENTER|CONSULTER|pilule|Hillz|hillz|manuel|trinity-face|body-)', js, re.I):
    pass
print('hits', len(re.findall(r'Interaction niveau|AUGMENTER LA PRESSION|mélancolie|TRINITY', js, re.I)))

# youtube
yt = set(re.findall(r'(?:embed/|v=|videoId[=:\"\']+)([A-Za-z0-9_-]{8,})', js+err))
print('YT candidates', list(yt)[:20])

# CSS snippets for body / float / matrix opacity
print('\n=== CSS snippets ===')
for key in ['body', 'float', 'matrix', 'trinity', 'avatar', '110px', '130px', '280px', '0.3']:
    if key in css:
        print('has', key)
# extract float animation
for m in re.finditer(r'@keyframes[^{]+\{[^}]+\}', css):
    block=m.group(0)
    if 'translate' in block or 'float' in block.lower():
        print(block[:300])
