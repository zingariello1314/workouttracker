# -*- coding: utf-8 -*-
import re
from pathlib import Path
js = Path('laylowcomplet/extracted/main-Cwz6pePw.js').read_text(encoding='utf-8', errors='ignore')
css = Path('laylowcomplet/extracted/main-CnoUo8YL.css').read_text(encoding='utf-8', errors='ignore')

# Find emotional labels array
m = re.search(r'R=\[\{className:`emotional-desc`.{0,400}\]', js)
print('EMOTIONS', m.group(0) if m else None)

# Find discussion component around Utilisateur : Eh
idx = js.find("Utilisateur : Eh, S.Pri")
print('\nDISCUSSION CHUNK')
print(js[idx-800:idx+2200])

idx2 = js.find("Utilisateur : Pourquoi tu m'fais ça")
print('\nFINAL DISCUSSION CHUNK')
print(js[idx2-400:idx2+2800])

# CSS for discussion / body / float
for sel in ['.discussion','.avatar','.body','.float','.trinity-face','.matrix','.emotional','.interaction']:
    i = css.find(sel)
    print('\nCSS', sel, 'at', i)
    if i>=0:
        print(css[i:i+350])
