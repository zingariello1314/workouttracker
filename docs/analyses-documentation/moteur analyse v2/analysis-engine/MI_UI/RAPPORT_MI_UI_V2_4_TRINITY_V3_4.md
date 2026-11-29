# RAPPORT MI UI v2.4 — TRINITY v3.4 (conclusion manuel.mp3)

**Date :** 2026-11-29  
**Périmètre :** uniquement les deux dernières scènes du parcours DISCUTER (`manuel.mp3`).  
**Hors scope :** simulation hélico/sniper, S.Pri, reconnexion face, auth login, shell MI permanent.  
**Commit :** aucun (validation perceptuelle requise).

---

## 1. Causes identifiées

### Accélération du texte (milieu → fin du dialogue)

La timeline `manuel.json` (v3.3) compressait les **12 lignes** (dialogue + révélation) dans **~540–27220 ms** alors que :

| Grandeur | Ancien | Réel (fichier) |
|---|---|---|
| Durée `manuel.mp3` | 56889 ms (meta) | **56921 ms** (ffprobe 56,92 s) |
| Fin dernier mot timeline | **27220 ms** | parole jusqu’à **~45680 ms** |
| Révélation « Je suis » | ~24469–27220 | **39860+** |
| Bruitage final | absent / confondu | **49100–51000** (pic RMS) |

Méthode fautive : `whisper-window-sequential` avec `matchScore: 0.4` — remap proportionnel qui étirait/comprimait les répliques de référence sur de mauvaises fenêtres, y compris des zones de silence/SFX traitées comme parole.

### Changement prématuré de scène

`onDialogueTypingDone` → `go(FINAL_REVEAL)` dès que le Typewriter du dialogue atteignait `snap.done`.

Avec la timeline compressée, `done` tombait vers **~24–27 s** d’audio → révélation + Matrix + bouton trop tôt, **avant** la fin réelle du dialogue oral et **avant** le bruitage conclusif.

La pluie Matrix était aussi active dès `FINAL_DIALOGUE` (`showMatrixSoft`), donc pendant toute la discussion.

---

## 2. Corrections

### Timeline `manuel.json` (référence partagée)

- Alignement **faster-whisper small** par **fenêtres promptées** + remap des dialogues de référence (pas de remplacement ASR brut).
- Mots placés sur la parole réelle (~2,8 s → ~45,7 s).
- **Aucun mot** sur le bruitage **49100–51000**.
- Événements nommés :
  - `matrix-rain` @ **39660**
  - `reveal-scene` @ **39860** (« Je suis »)
  - `reveal-trinity` @ **41160**
  - `final-sfx` @ **49100–51000**
  - `consult-button` @ **51800** (après SFX)

### Orchestration (horloge continue)

- Une seule lecture de `manuel.mp3` pour dialogue → révélation (pas de stop/re-play au changement de scène).
- Passage `FINAL_REVEAL` piloté par **`revealAtMs`** (horloge audio), **plus** par `onTypingDone`.
- Matrix : `matrixActive` à `matrixAtMs`.
- Bouton CONSULTER : visible seulement si `consultReady` (`buttonAtMs` / fin audio).

### SyncLab

- Catalogue « Dialogue + révélation (manuel) » avec étapes `dialogue` / `reveal` / `continuity`.
- Liste des événements scène/SFX/UI cliquables (seek).
- Prévisualisation : indicateur Matrix ON / Bouton ON + fond matrix soft.

---

## 3. Repères principaux (nouveaux)

| Événement | atMs |
|---|---|
| Début parole L1 (approx.) | 2800–4500 |
| « Tu le sais » | 5180–6280 |
| « Tu cherches la réponse » | 7120–8600 |
| « Mais c'est la question… » | 9460–11300 |
| « Tout c'qu'on a vécu… » | 15600–17760 |
| « Les concepts… » | 18500–24300 |
| « Je suis désolée » | 25940–27320 |
| « Mais t'es quoi… » / « T'es qui ? » | 31620–34720 |
| **Je suis** | **39860–40660** |
| **TRINITY** | **41160–41720** |
| **Logiciel de stimulation…** | **43380–45680** |
| Bruitage final | **49100–51000** |
| Bouton CONSULTER | **51800** |

---

## 4. Incertains restants

- Première réplique utilisateur (« Pourquoi tu m'fais ça ? ») : ASR faible → fenêtre énergie 2,8–4,5 s.
- « T'es qui ? » : ASR a ajouté « en fait » — fenêtre 33,4–34,7 s conservée, texte référence préservé.
- Labels « Utilisateur : » / « TRINITY : » : préfixes UI (non oraux), timestamps courts avant la parole.

---

## 5. Fichiers modifiés

- `src/modules/intelligence/trinity/timelines/manuel.json`
- `tools/trinity-align/build_manuel_timeline.py` (nouveau)
- `src/modules/intelligence/trinity/sequences.js`
- `src/modules/intelligence/trinity/useTrinityMachine.js`
- `src/modules/intelligence/trinity/TrinityTutorial.jsx`
- `src/modules/intelligence/trinity/TrinitySyncLab.jsx`
- `src/modules/intelligence/__tests__/trinityTimelines.test.js`
- Export : `artifacts/mi-trinity-diag/timeline_manuel_v34.json`
- Whisper diag : `artifacts/mi-trinity-diag/whisper_manuel_full.json`

**Non modifiés (volontairement) :** simulation, hillz-end, trinity-face, login, shell MI.

---

## 6. Tests

| Test | Statut |
|---|---|
| `trinityTimelines.test.js` (manuel v3.4 + structure) | à exécuter / OK attendu |
| Validation structurelle `manuel.json` | OK (flags vitesse 0) |
| Lecture perceptuelle complète DISCUTER → révélation | **non exécutée ici — validation utilisateur requise** |
| Relecture multiple reproductibilité | non exécutée |

---

## 7. Limites

- Calibration perceptuelle fine des labels speaker et de L1 encore possible via SyncLab.
- Le preview SyncLab Matrix est un fallback CSS (pas le canvas plein écran du didacticiel) — suffisant pour le timing, pas pour le rendu final.
- Whisper reste imparfait sur voix robotisée ; les fenêtres promptées + remap référence sont la source de vérité éditoriale.
