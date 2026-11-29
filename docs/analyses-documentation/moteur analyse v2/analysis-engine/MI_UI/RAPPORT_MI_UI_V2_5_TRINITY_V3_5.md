# RAPPORT MI_UI v2.5 — TRINITY v3.5

Perfectionnement audiovisuel ciblé : distinction paroles / textes non prononcés / bruitages / portes utilisateur. Aucune régénération aveugle des timelines. Aucun commit de clôture.

Export diagnostic : `artifacts/mi-trinity-diag/timeline_v35.json`

---

## 1. Contrats d’événements (minimal)

| Kind | Rôle | Pilotage Typewriter |
|------|------|---------------------|
| `spoken` | Paroles | timestamps mots / horloge `audio.currentTime` |
| `unspoken` | Instruction UI | `atMs` + `charsPerSecond` (défaut 22) — **ignore ASR** |
| `soundEffect` | Bruitages | repères narratifs, `triggersText: false` |
| `visual` / `userGate` | Graphisme / interaction | hors cadence lexicale |

Implémenté dans `wordTimeline.js`, propagé par `syncedLine`, protégé dans `mergeLineWithOverride`.

---

## 2. Première phrase — `welcome.mp3`

**Cause :** Typewriter INITIALIZATION en mode legacy (délais) dès le mount, sans attendre la parole ; ASR plein fichier mettait aussi « Initialisation » à 0 ms.

**Méthode :** Whisper fenêtre 0,9–3,5 s + énergie.

| | Ancien | Nouveau |
|--|--------|---------|
| Mode | delay immédiat | horloge audio |
| Initialisation | ~0 wall | **900–1220** |
| TRINITY… | n/a | **1880–3400** |

---

## 3. Bienvenue — `init.mp3`

**Cause :** Bienvenue@140 pendant silence/ambiance.

| Mot | Ancien | Nouveau (VAD) |
|-----|--------|---------------|
| Bienvenue | 140–871 | **1100–1500** |
| TRINITY | 2089–2660 | **2160–2740** |

La 2ᵉ ligne init reste **spoken** (ASR confirme).

---

## 4. S.Pri — `hillz-end.mp3`

**Talkie :** 14720–14940 (SFX, `triggersText: false`).  
**Voix :** Ah dès **15420** (plus @14840).  
**TRINITY protégé :** **18680–19120** inchangé (`protectedMarkers` + merge override).

Dernière réplique : répartition naturelle jusqu’à peu,@17880 — plus de compression artificielle vers TRINITY.

---

## 5. « Que diriez-vous… » — `simulation.mp3`

**Mesure :** énergie vocale forte ~8200 ; Whisper VAD ~7470 ; timeline était à 7440 → avance perçue ~0,7–1,0 s.

**Correction locale :** +740 ms → Que **8180–8660** (reste de la sim intact).

---

## 6. 2ᵉ code — `trinity-face.mp3`

### Chronologie retenue

1. **0–1400** — SFX intro (pas de texte)  
2. **1400–3080** — « Reconnexion au programme TRINITY… » (**spoken**)  
3. **3400–7309** — « Veuillez composer… » (**unspoken**, 22 cps)  
4. **8360–9980** — SFX connexion (conserve sa fonction, ≠ parole)  
5. Fin unspoken → **cases** (`onTypingDone` / phase ≥ 1)  
6. **10000** — pause audio (poll) avant « Me touche pas »  
7. Code saisi → seek+resume @10000 → apparition

### Cause

Veuillez était `energy-proportional` dans le SFX 8350–9980 ; Reconnexion démarrait à 0 sur le SFX.

---

## 7. « Je suis » — `manuel.mp3`

**Cause :** Je@39860 après bruitages 37–38,5 s.  
**Voix :** Je **38500–38700**, suis **38700–39020**.  
**Conservé :** TRINITY 41160–41720, Logiciel…, SFX final, bouton.

`revealAtMs` / `matrixAtMs` → 38500 / 38300.

---

## 8. SyncLab

- Events SFX / userGate / TRINITY protégé sur hillz s2 et face intro  
- Libellé `[unspoken]` ; anomalies cadence ignorées pour méthode unspoken  
- Overrides : unspoken sans réinjection ASR ; mots `protected` figés

---

## 9. Tests

`trinityTimelines.test.js` — **28 passed** (dont 6 assertions v3.5).

---

## 10. Verdicts

| Point | Impl. | Tech | Browser | Écoute | User |
|-------|-------|------|---------|--------|------|
| Première phrase | oui | oui | non | non | à confirmer |
| S.Pri conversation | oui | oui | non | non | à confirmer |
| Avant-dernière + talkie | oui | oui | non | non | à confirmer |
| Dernière réplique | oui | oui | non | non | à confirmer |
| TRINITY préservé | oui | oui | non | non | à confirmer |
| Que diriez-vous | oui | oui | non | non | à confirmer |
| 2ᵉ reconnexion | oui | oui | non | non | à confirmer |
| Instruction écrite | oui | oui | non | non | à confirmer |
| Trois cases | oui | oui | non | non | à confirmer |
| Reprise après saisie | oui | oui | non | non | à confirmer |
| Je suis | oui | oui | non | non | à confirmer |

---

## 11. Limites / conflits

- Si `localStorage` contient d’anciennes corrections SyncLab sur Que / Je / Reconnexion spoken, elles peuvent encore primer : vérifier clé `momentum.intelligence.trinity.timelines.v1` ou « Restaurer l’origine » sur la séquence concernée.  
- Unspoken et TRINITY protected sont désormais protégés côté merge.  
- Pas de commit sans validation artistique.
