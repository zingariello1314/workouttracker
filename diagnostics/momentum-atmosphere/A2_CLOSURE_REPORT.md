# Atmosphere — Rapport de clôture A2

**Date :** 2026-12-11  
**Amont :** GO A1 consolidation → Mission A2  
**Lab :** `http://127.0.0.1:3001/?atmosphereLab=1`  
**Export :** `proof/a2_diagnostic_export.json`  
**Commit Git :** aucun

---

## I. Instructions utilisateur

1. Backend : depuis `backend/`, `.venv` → `python -m uvicorn zlib_server:app --host 127.0.0.1 --port 8000`
2. Frontend : Vite `:3001`
3. Lab : `http://127.0.0.1:3001/?atmosphereLab=1`
4. **Scene Studio** : bouton « Scene Studio » ou FAB ✎ / `Ctrl+,`
5. **Lyrics Studio** : calque Paroles → inspecteur (style, offset, LRC, LRCLIB)
6. Offset : curseur −2000…+2000 ms (négatif = paroles plus tôt) ; Reset
7. Diag paroles : panneau Scene Studio (indices/timestamps, pas le texte intégral)
8. Enregistrer : `Ctrl+S` · Immersif : `Ctrl+.` · Retour Momentum : lien Quitter → `/`

---

## A. Correction du problème utilisateur (paroles)

**Vidéo utilisateur :** absente / inaccessible dans cette session. Reproduction à partir de la description + chemin code + fixtures + Spotify réel.

### Défaut

Calage intermittent puis enchaînement qui « saute » de ~2 phrases.

### Causes racines

Détail : `proof/a2_lyrics_root_cause.md`

1. Timeline paroles **sans tick** (`useMemo` sur snapshot seulement) alors que le lecteur tickait → collage puis saut.
2. Extrapolation wall-clock (`Date.now`) au lieu d’horloge monotone partagée.
3. LRCLIB : premier match sans scoring durée/version.
4. Présentation mono-ligne non interruptible ; plain lyrics faussement horodatées (corrigé).

### Après correction

- `playbackClock.js` — ancre unique lecteur + paroles  
- `lyricsEngine.js` — parse, dichotomie, générations, matching  
- `LyricsPanel.jsx` — 4 styles, offset, diag, transitions annulables  

### Tests

- `node src/dev/atmosphereLab/lyricsEngine.test.mjs` → **15 PASS** (L01–L19 partiels + clock)  
- CoverFlow hooks PASS  

### Limites résiduelles

- Sync **acoustique** réelle non mesurée à 100 ms (latence haut-parleur ≠ logique).  
- Qualité dépend encore du LRC / match LRCLIB.  
- Profilage 30 min non exécuté en entier.

---

## B. Lyrics Engine

| Contrat | Détail |
|---|---|
| Position | `PlaybackClock.estimate()` monotone |
| Parse | LRC multi-ts, offset tag, interludes, plain non sync |
| Actif | recherche dichotomique `findActiveIndex` |
| Match | score titre/artiste/durée/album + pénalités live/remix |
| Génération | abort fetch + ignore réponses obsolètes |
| Offset user | ms, s’ajoute au tag `[offset:]` (documenté, pas de double sens) |

Seek musical : **verified** — cible 69249 ms → observé 69259 ms (`proof/a2_seek_lifecycle.json`). Correctif WinRT : ticks `int` 100 ns.

---

## C. Preuves artistiques paroles

- Styles : monumental, scroll, editorial, compact (CSS + modèle)  
- Capture Scene Studio : `proof/a2_scene_studio.png` (phrase active + prev/next)  
- Vidéos de transition : **non produites** ce run (réserve)  
- Import LRC déplacé dans Lyrics Studio (plus de file input immersif)

---

## D. Scene Studio

Architecture :

- `sceneSchema.js` / `sceneStore.js` — scènes v3, migration prefs v1/v2  
- `AtmosphereStage.jsx` — rendu fidèle édition/immersif  
- `SceneStudio.jsx` — bibliothèque, calques, wallpaper, inspecteur, undo, import/export  
- `widgetRegistry.js` — registre A3-ready (placeholders calendrier/séance)

Interactions : déplacement X/Y clavier, z-order, lock, visibility, presets ambient/music/training/analytics/custom, règles auto lecture, aperçu Play/Pause **sans** commander Spotify.

Persistance : `localStorage` `momentum.atmosphere.scenes.v3`, sauvegarde explicite Ctrl+S.

---

## E. Fonds et personnalisation

Wallpaper Studio : multi-sélection, fixed/rotate/shuffle, intervalle en **secondes**, politiques musique/pause. Fonds wallpaper-bank / welcome-videos / AnimatedBackground **préservés**.

---

## F. Sécurité, performances, non-régression

| Point | Résultat |
|---|---|
| Seek | **verified** (ticks) |
| Audio stop/start (sim. hide) | **verified** `running false→true` |
| Page hide → POST `/audio/stop` | **implemented** (frontend) |
| Home `/` | session restore affiché (pas de crash Atmosphere) |
| Welcome Gate / App Lock runtime dédiés | **partial** (home OK ; parcours App Lock non rejoué exhaustivement) |
| Perf 30 min | **not_tested** (rAF A1C ~60 fps conservé comme baseline) |
| WS media auth Bearer | **partial** (Origin+loopback ; token requis pour audio WS + commandes) |

---

## G. Traçabilité (extrait)

| Exigence | Implémentation | Statut |
|---|---|---|
| Paroles sync fiable | playbackClock + lyricsEngine | **verified** (fixtures) / **partial** (acoustique) |
| Styles paroles ×4 | LyricsPanel + CSS | **verified** |
| Scene Studio composition | Stage + Studio + schema | **verified** |
| Collections / rotation fonds | Wallpaper Studio | **verified** |
| Widget registry A3 | widgetRegistry.js | **verified** (fondations) |
| Seek | media_bridge ticks | **verified** |
| Capture audio lifecycle | stop on hide | **verified** |
| Perf 30 min SPEC | — | **not_tested** |
| Widgets sport | — | **not_applicable** A2 |
| iBaila frames exhaustives | — | **partial** |

---

## H. Export

`proof/a2_diagnostic_export.json` + artefacts listés.

---

## Verdicts

| Domaine | Verdict |
|---|---|
| Moteur paroles (logique) | **GO** |
| Présentation paroles | **GO conditionnel** (styles OK ; polish vidéo manquant) |
| Scene Studio | **GO** |
| Fonds / scènes / migration | **GO** |
| Sécurité lifecycle A1 réserves | **GO conditionnel** |
| Performance 30 min | **Réserve** |
| Complétude A2 | **GO conditionnel A3** |

**Blocages non transférables :** aucun.  
**Réserves → A3 :** widgets métier, perf longue durée, App Lock parcours complet, matière Edge, vidéos paroles, auth WS media lecture renforcée optionnelle.

### Proposition A3

**GO conditionnel A3** — fondations widget + Scene Studio prêtes ; ne pas démarrer sans décision explicite.
