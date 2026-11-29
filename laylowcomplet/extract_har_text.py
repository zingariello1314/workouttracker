# -*- coding: utf-8 -*-
import json, re
from pathlib import Path

har = json.load(open(r'laylowcomplet/laylow.netlify.app completenentier.har', encoding='utf-8'))
blob = []
for e in har['log']['entries']:
    c = e.get('response', {}).get('content', {}) or {}
    t = c.get('text')
    if not t: continue
    if c.get('encoding') == 'base64':
        continue  # skip binary
    blob.append(t)
text = '\n'.join(blob)
Path('laylowcomplet/extracted/har_text_blob.txt').write_text(text, encoding='utf-8', errors='ignore')
print('chars', len(text))

# Search interesting French fragments
patterns = [
    r'Utilisateur\s*:',
    r'Trinity\s*:',
    r'S\.?\s*Pri',
    r'Interaction niveau',
    r'AUGMENTER',
    r'mélancolie|Melancolie',
    r'compatibilité|compatibilite',
    r'Reconnexion',
    r'manuel',
    r'software|logiciel',
    r'Hillz|HILLZ',
    r'DISCUTER|DISCUTER',
    r'pression',
]
for p in patterns:
    ms = list(re.finditer(p, text, re.I))
    print(p, '→', len(ms))
    for m in ms[:3]:
        print(' ', text[max(0,m.start()-40):m.start()+120].replace('\n',' ')[:160])

# Also unescape unicode in main js
js = Path('laylowcomplet/extracted/main-Cwz6pePw.js').read_text(encoding='utf-8', errors='ignore')
# decode \u00xx
decoded = js.encode('utf-8').decode('unicode_escape', errors='ignore')
Path('laylowcomplet/extracted/main_decoded_snip.txt').write_text(decoded[:200000], encoding='utf-8', errors='ignore')
fr = re.findall(r'["\`]([^"\`]{8,200})["\`]', decoded)
interesting = [s for s in fr if re.search(r'[éèêàùôîçÉ]|vous|Votre|Trinity|pression|Utilisateur|compatib|Déconn|Simulation|Interaction|mélancolie|Violence|tristesse|Adrénaline|logiciel|Reconn', s, re.I)]
seen=set(); out=[]
for s in interesting:
    if s not in seen:
        seen.add(s); out.append(s)
print('\nDECODED interesting', len(out))
for s in out[:150]:
    print('-', s.replace('\n',' ')[:170])
