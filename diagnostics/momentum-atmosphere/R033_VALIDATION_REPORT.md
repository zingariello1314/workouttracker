# R033 — Rapport de validation (reprise technique post-IAE)

**Commits :** aucun · **Activation Atmosphere :** HOLD · **Compte personnel :** aucune mutation  
**Export :** `proof/r033_diagnostic_export.json`  
**Matrice :** `R033_REQUIREMENTS_MATRIX.md` · **Backlog :** `R033_BACKLOG.md`

---

## Synthèse

| Lot | Avancée | Statut |
|---|---|---|
| 1 Edge / runtime / lecteurs | Preuves Chromium 16/16 ; migrations FINAL ; composition lecteurs | **GO partiel** (Edge démontré navigateur) |
| 2 Musique | Clock HOLD clarifié ; seek live UI encore ouvert ; audio idle sans Spotify | **PARTIAL** |
| 3 Métier / A4 | QQ math + iso bridge préservés ; activation HOLD | **PARTIAL / HOLD** |
| 4 PERF | LFS restauré ; préflight vidéo+Edge+widgets **GO** ; soak 30 min différé (énergie audio) | **PARTIAL** |
| 5 Conformité | Matrices consolidées ; tests unitaires rejoués | **GO docs** |

Pas d’activation. Pas de faux GO immersif total.

---

## LOT 1 — Corrections IAE-FINAL démontrées

### Edge (Chromium + Chrome channel)

Preuve : `proof/r033_edge_verify.json` — **16/16 PASS**

| Check | Résultat |
|---|---|
| Intensité 0 → centre alpha 0, pipeline `clear` | PASS |
| Edge désactivé → pas de canvas | PASS |
| Ambient centre non opaque + pipeline `fbo-bloom` | PASS |
| Émission périphérique détectée (bande profonde) | PASS |
| Profils economy=`analytic` / balanced+quality=`fbo-bloom` | PASS |
| Géométrie `local-frame` (layer < fenêtre) | PASS |
| Placement `behind` | PASS |
| Liquid 75 s : centre alpha 0, aucun remplissage | PASS |
| Pas d’erreurs density / COLOR_HARMONIES / migrate / NaN | PASS |

Cause technique confirmée pour lectures pixels : `preserveDrawingBuffer:true` requis pour `readPixels` fiable hors frame.

### Vidéos welcome (blocage R032)

- Fichiers `public/welcome-videos/*.mp4` étaient des **pointeurs Git LFS** (~132 B).
- Objets LFS présents localement → `git lfs checkout -- public/welcome-videos/` → médias réels (epic ≈ 21 Mo).
- Chromium Playwright bundlé : **pas de H264** → `DEMUXER_ERROR_NO_SUPPORTED_STREAMS`.
- Chrome système (`channel: 'chrome'`) : décodage OK (1280×720, `readyState` 4, lecture).

### Runtime / migrations

- `Number('') === 0` ; NaN historiques venaient surtout de `Math.round(undefined)` / props invalides, pas de `Number('')`.
- `migrateIaeFinalDefaults` s’exécute sur scènes déjà v6 via flag `_iaeFinalMigrated` (chaîne normalizePack).
- Vitest : `r033.migration.player.test.js` + edge + layout — **54 cas**.
- Undo artistique : coalesce par clé (`inspect:itemId`, 450 ms) — une transaction par geste.

### Lecteurs

- Toutes les familles principales consomment `commonData` + CSS vars (`--atm-art-weight`) : vinyl, hifi, editorial, showcase/cover, floating, défaut.
- Plans `playerComposition` couverts par tests multi-aspects.

---

## LOT 2 — Musique

### Playback Clock v3

- Vitest clock **PASS**.
- **HOLD** = protection légitime quand le natif GSMTC est en retard sur l’estimée (évite snap-back). Visible en vidéo IAE-FINAL ≠ bug d’horloge collée.
- Seek live UI → GSMTC : **OPEN** (dépendance session Spotify réelle).

### Audio → Edge

- Préflight : consent API OK ; features exposées ; `source=idle`, `silence=1`, `level=0`.
- **Dépendance :** lecture Spotify + loopback pour démontrer énergie → uniforms → rendu réactif.

---

## LOT 3 — Métier / A4

- QuietQuest : `quietQuestXpMath` tests PASS ; bridge iso `atm-iso-*` préservé ; équivalence live compte serveur **OPEN**.
- A4 : App Lock / boot expérimental hérités R032 ; **activation HOLD**.

---

## LOT 4 — PERF

### Préflight (`r033_perf_preflight.json`) — **ok: true, soakReady: true**

Simultané démontré : Lab · vidéo décodée en lecture · Edge `webgl2`/`fbo-bloom` · paroles · widgets calendar/session/player · consent audio API.

Non démontré : énergie audio fraîche (idle).

### Soak

- Court 3 min instrumenté (`r033_soak_short.json`) : completed, audio idle.
- **Soak 30 min immersif avec énergie audio : non lancé** — attendre `DEP_SPOTIFY_PLAYING_FOR_AUDIO_ENERGY`.
- Frame samples headless élevés : ne pas interpréter comme GO perf GPU sans session GPU/desktop représentative.

---

## LOT 5 — Conformité

Exigences distinguées dans `R033_REQUIREMENTS_MATRIX.md` : code / test / navigateur / natif / user / HOLD.

Héritage R031–R032–IAE non effacé.

---

## Conditions pour suite

1. Session Spotify en lecture pour soak 30 min + preuve réactivité Edge.
2. Seek UI → position Spotify effectivement modifiée.
3. QQ live sur compte iso authentifié (hors perso).
4. Décision produit pour lever HOLD activation.
