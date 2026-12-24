# R035 — Matrice d’exigences (cumulative)

Légende : **C** code · **T** test · **B** navigateur · **N** natif · **U** utilisateur  
Statuts : GO / PARTIAL / OPEN / HOLD / NOT_TESTED  
Cette matrice **n’efface pas** R034 / R032 / SPEC / IAE / R018.

Un GO exige qu’un échec de la fonctionnalité fasse échouer le critère.

---

## Matrice minimale R035

| ID | C | T | B | N | U | Statut |
|---|---|---|---|---|---|---|
| SSE-ART-01 | ✓ | — | PARTIAL | — | OPEN | tokens + densités ; Studio encore aside formulaire |
| SSE-NAV-01 | ✓ | — | ✓ | — | OPEN | sélection → Inspecteur |
| SSE-NAV-02 | ✓ | — | PARTIAL | — | OPEN | friction un peu réduite ; pas 3 colonnes |
| SSE-CANVAS-01 | ✓ | — | ✓ | — | OPEN | Esc / sélection |
| SSE-CANVAS-02 | ✓ | — | ✓ | — | OPEN | drag + undo héritage |
| SSE-CANVAS-03 | ✓ | — | ✓ | — | OPEN | resize géométrie réelle |
| SSE-CANVAS-04 | ✓ | ✓ | ✓ | — | OPEN | guides visibles pendant drag |
| SSE-CANVAS-05 | ✓ | — | ✓ | — | OPEN | zoom ≠ géométrie |
| SSE-LAYER-01 | ✓ | — | ✓ | — | OPEN | visibilité / verrou / ordre |
| SSE-INSPECT-01 | ✓ | — | PARTIAL | — | OPEN | contrôles branchés ; inspecteur horloge encore mixte |
| SSE-INSPECT-02 | ✓ | ✓ | PARTIAL | — | OPEN | date/horloge indépendants R034 ; campagne complète OPEN |
| SSE-INSPECT-03 | ✓ | — | PARTIAL | — | OPEN | resets ciblés présents ; pas tous rejoués UI |
| SSE-WALL-01 | ✓ | — | ✓ | — | — | diff catalogues |
| SSE-WALL-02 | ✓ | ✓ | ✓ | — | — | `wallpaperCatalog.js` source commune |
| SSE-WALL-03 | ✓ | — | ✓ | ✓ | — | 10 vidéos + ghibli |
| SSE-WALL-04 | ✓ | — | ✓ | — | — | sélection scène ≠ accueil |
| SSE-WALL-05 | ✓ | — | PARTIAL | — | — | uploads perso IndexedDB non copiés ; origine 127.0.0.1 |
| SSE-PRESET-01 | ✓ | ✓ | ✓ | — | OPEN | audit individuel |
| SSE-PRESET-02 | ✓ | ✓ | PARTIAL | — | OPEN | reconstruction géométrique ; art OPEN |
| SSE-PRESET-03 | ✓ | — | PARTIAL | — | OPEN | miniatures moteur ; chrome Lab encore dans PNG |
| SSE-PRESET-04 | ✓ | — | ✓ | — | — | copie sans retirer les scènes |
| SSE-COLLISION-01 | ✓ | ✓ | ✓ | — | OPEN | détection + bannière |
| SSE-COLLISION-02 | ✓ | — | PARTIAL | — | OPEN | import n’auto-déplace pas |
| SSE-COLLISION-03 | ✓ | — | ✓ | — | — | ignore persisté |
| SSE-PLAYER-01 | ✓ | — | PARTIAL | — | OPEN | 35/35 fixture étiquetée titre long ; live séparé |
| SSE-PLAYER-02 | ✓ | — | ✓ | — | — | `data-composition` DOM |
| SSE-HISTORY-01 | ✓ | ✓ | PARTIAL | — | OPEN | begin/end R034 ; campagne R035 non exhaustive |
| SSE-IMPORT-01 | ✓ | ✓ | ✓ | — | — | fichier v3 via UI |
| SSE-IMPORT-02 | ✓ | ✓ | ✓ | — | — | date split, offset 0, fond défaut |
| SSE-PERSIST-01 | ✓ | — | ✓ | — | — | import + reload |
| SSE-PERF-01 | — | — | PARTIAL | — | — | pas de campagne perf Studio chiffrée vs baseline |
| SSE-A11Y-01 | ✓ | — | PARTIAL | — | OPEN | Tab focus ; audit clavier complet OPEN |
| EDGE-R034-REG | ✓ | — | ✓ | — | — | rejeu 18/18 `r035_edge_verify.json` |
| EDGE-DT-01 | ✓ | ✓ | — | — | — | formule dual-dt tolérance 0.02 ; pas soak GPU |
| EDGE-ZONE-01 | ✓ | — | PARTIAL | — | OPEN | 4 côtés / zoneMask ; **pas** peintre libre |
| CLOCK-LIVE-01 | ✓ | ✓ | — | PARTIAL | OPEN | avance observée en lecture ; play/pause/seek cycle incomplet |
| SEEK-LIVE-01 | ✓ | — | — | OPEN | OPEN | GSMTC seek true ; Cmd OFF ; barre absente ; E2E non tenté |
| WASAPI-LIVE-01 | ✓ | — | — | OPEN | OPEN | process Spotify frais, **signal silence, energy 0** |
| WASAPI-SHAPE-01 | ✓ | — | — | OPEN | OPEN | dépend énergie live |
| LYRICS-LIVE-01 | ✓ | PARTIAL | PARTIAL | OPEN | OPEN | paroles DOM absentes en observe ; LRC seed ≠ auto |
| COVERFLOW-01 | ✓ | — | PARTIAL | PARTIAL | OPEN | historique local ; galerie presets faible |
| PERF-SOAK-01 | ✓ | — | — | OPEN | — | `immersiveReady=false` ; soak **non lancé** |
| PERF-AUTO-01 | ✓ | ✓ | PARTIAL | — | — | hystérésis unitaire R034 ; charge réelle OPEN |
| QQ-REG-01 | ✓ | — | héritage | — | OPEN | non réimplémenté ; R034 isolé conservé ; pas de rejeu R035 |
| CAL-SIZE-09 | ✓ | — | PARTIAL | — | OPEN | widget présent 4 tailles ; données sport bloquées 127.0.0.1 |
| MUT-06 | ✓ | — | OPEN | — | — | runtime annexes non rejoué R035 |
| A4-BOOT-01 | ✓ | — | ✓ | — | OPEN | `data-boot` observé ; overlay très bref |
| A4-LOCK-01 | ✓ | — | PARTIAL | — | OPEN | HOLD ; frontière App Lock non rejouée complète |
| SEC-401-01 | ✓ | — | PARTIAL | — | — | 401 stale GO ; campagne longue OPEN |
| SEC-429-01 | ✓ | — | ✓ | — | — | 429 observé, plafond conservé |
| SEC-IMPORT-01 | ✓ | ✓ | ✓ | — | — | JSON invalide n’écrase pas |
| USER-DATA-01 | ✓ | — | ✓ | — | — | aucune mutation personnelle |
| ACT-HOLD-01 | ✓ | — | — | — | — | **HOLD** |

---

## Héritage R034 encore porté

Voir `R034_REQUIREMENTS_MATRIX.md`. Non-régression Edge R035 : GO 18/18. QQ / calendrier R030 : héritage, pas rejoués compte isolé dans cette passe R035.

Qualité artistique : **NOT_TESTED** utilisateur.
