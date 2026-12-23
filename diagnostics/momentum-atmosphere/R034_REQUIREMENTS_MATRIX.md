# R034 — Matrice d’exigences (consolidation)

Légende des colonnes de preuve :  
**C** = code · **T** = test déterministe · **B** = navigateur · **N** = natif · **U** = utilisateur · **HOLD** / **OPEN** / **PARTIAL** / **N/A**

Cette matrice **n’efface pas** R032 / R018 / SPEC V1 / IAE-01/02/03/FINAL / R033.  
Un verdict ne passe que si la fonctionnalité absente ferait échouer le critère.

---

## LOT 1 — Preuves graphiques

| ID | C | T | B | N | U | Statut |
|---|---|---|---|---|---|---|
| EDGE-R033-PREDICATE-ALPHA-ONLY | ✓ | — | ✓ | — | — | **invalide R033** ; corrigé R034 |
| EDGE-RGB-EMISSION-GRID | ✓ | — | ✓ | — | OPEN | GO navigateur (`r034_edge_verify` 18/18) |
| EDGE-INTENSITY-ZERO-REGION | ✓ | — | ✓ | — | OPEN | GO |
| EDGE-NO-BLACK-VEIL | ✓ | — | ✓ | — | OPEN | GO après shader |
| EDGE-CENTER-PROTECTED | ✓ | — | ✓ | — | OPEN | GO |
| EDGE-CORE-HALO-ALPHA | ✓ | — | ✓ | — | OPEN | GO |
| EDGE-COMPOSED-NO-DARKEN | ✓ | — | ✓ | — | OPEN | GO fond `#f2efe6` |
| EDGE-PRESERVE-DB-OFF | ✓ | — | ✓ | — | — | GO production |
| EDGE-DIAG-IN-FRAME | ✓ | — | ✓ | — | — | GO `diagRead` |
| EDGE-FLOAT-RGBA8-FORCED | ✓ | — | ✓ | — | — | GO |
| EDGE-CONTEXT-RESTORE | ✓ | — | ✓ | — | — | GO |
| EDGE-FRONT-Z40 | ✓ | — | ✓ | — | — | GO |
| EDGE-RESOURCE-RELEASE | ✓ | — | ✓ | — | — | GO |
| EDGE-LIQUID-MATTER-MOTION-DISSIPATE | ✓ | — | ✓ | — | OPEN | GO sous `simAudio` étiqueté |
| EDGE-LIQUID-DT-INDEPENDENCE | ✓ | PARTIAL | PARTIAL | — | — | OPEN campagne dual-dt |
| RUNTIME-ERROR-CLASSIFY | ✓ | — | ✓ | — | — | GO classé 429 ; R033 28 non rejoués un à un |

## LOT 2 — Musique

| ID | C | T | B | N | U | Statut |
|---|---|---|---|---|---|---|
| CLOCK-V3-DETERMINISTIC | ✓ | ✓ | — | — | OPEN | GO test |
| CLOCK-V3-NATIVE-LIVE | ✓ | ✓ | — | OPEN | OPEN | pause GSMTC ; HOLD live OPEN |
| SEEK-UI-TO-GSMTC | ✓ | — | — | OPEN | OPEN | barre absente / Cmd / pause |
| WASAPI-ENERGY-TO-EDGE | ✓ | — | PARTIAL | PARTIAL | OPEN | loopback silence énergie 0 |
| WASAPI-MOTION-SHAPE | ✓ | — | — | OPEN | OPEN | dépend énergie live |
| LYRICS-LRCLIB-AUTO-LIVE | ✓ | PARTIAL | PARTIAL | PARTIAL | OPEN | GET 200 titre réel ; DOM LRC local |
| COVERFLOW-HISTORY-NOT-QUEUE | ✓ | — | ✓ | ✓ | OPEN | GO observation DOM |

## LOT 3 — Perf / immersif

| ID | C | T | B | N | U | Statut |
|---|---|---|---|---|---|---|
| VIDEO-LFS-REAL | ✓ | — | ✓ | ✓ | — | GO 21388192 o |
| VIDEO-LFS-FALLBACK | ✓ | — | PARTIAL | — | — | code HEAD + fallback ; pointeur non rejoué |
| PREFLIGHT-INFRA | ✓ | — | ✓ | ✓ | — | `infrastructureReady` |
| PREFLIGHT-IMMERSIVE | ✓ | — | — | OPEN | — | `immersiveReady=false` |
| SOAK-30-IMMERSIVE | ✓ | — | — | OPEN | — | non lancé |
| GPU-RTX4060-NOT-SWIFTSHADER | ✓ | — | ✓ | — | — | GO |
| AUTO-HYSTERESIS | ✓ | ✓ | PARTIAL | — | — | unit + Auto repos quality ; charge OPEN |
| REDUCED-MOTION-DISTINCT | ✓ | ✓ | ✓ | — | OPEN | GO `r034_motion_profile` |

## LOT 4 — Métier

| ID | C | T | B | N | U | Statut |
|---|---|---|---|---|---|---|
| QQ-CANONICAL-ISOLATED-ACCOUNT | ✓ | — | ✓ | — | OPEN | GO widget + moteur live |
| QQ-NO-DOUBLE-AWARD | ✓ | — | ✓ | — | — | GO |
| QQ-SPORT-TODAY-EQUIV | ✓ | — | ✓ | — | OPEN | GO `Dips R034` |
| CONTEXTDB-NO-F5-UI | ✓ | — | ✓ | — | OPEN | GO |
| CAL-LAYOUT-MARKERS-STATS | ✓ | — | ✓ | — | OPEN | GO rejeu R030 ; compact kinds PARTIAL |
| ANNEX-STORES-AUDIT | ✓ | — | PARTIAL | — | — | inventaire code ; wipe non exécuté |

## LOT 5 — Studio / A4

| ID | C | T | B | N | U | Statut |
|---|---|---|---|---|---|---|
| PLAYER-FAMILIES-SIZES-RENDERED | ✓ | ✓ | ✓ | — | OPEN | 35/35 layout |
| STUDIO-ESC-DESELECT | ✓ | — | ✓ | — | OPEN | GO |
| STUDIO-DRAG-UNDO-GESTURE | ✓ | ✓ | ✓ | — | OPEN | GO transaction |
| STUDIO-SMART-GUIDES | ✓ | — | PARTIAL | — | OPEN | guides DOM non vus |
| STUDIO-LYRICS-FONT-APPLIED | ✓ | — | ✓ | — | OPEN | GO Oswald |
| STUDIO-DATE-TYPO-INDEPENDENT | ✓ | — | ✓ | — | OPEN | GO |
| STUDIO-IMPORT-EXPORT-MIGRATE | ✓ | ✓ | PARTIAL | — | OPEN | UI visible ; fichier ancien PARTIAL |
| STUDIO-COLLISION-IGNORE-PERSIST | ✓ | — | — | — | OPEN | héritage code |
| A4-BOOT-U10-L07 | ✓ | — | ✓ | — | OPEN | GO rejeu R032 Chrome |
| A4-LOADING-SIGNALS | ✓ | — | PARTIAL | — | OPEN | `data-boot` incomplet R034 court |
| A4-ACTIVATION | ✓ | — | — | — | — | **HOLD** |

## LOT 6 — Sécurité

| ID | C | T | B | N | U | Statut |
|---|---|---|---|---|---|---|
| ORIGIN-ALLOWLIST | ✓ | — | ✓ | — | — | GO 403 |
| CONSENT-DISTINCT | ✓ | — | ✓ | — | — | GO |
| OFF-STOPS-CAPTURE | ✓ | — | ✓ | — | — | GO |
| TOKEN-401 | ✓ | — | ✓ | — | — | GO `/audio/features` |
| MEDIA-401-SINGLE-FLIGHT | ✓ | ✓ | PARTIAL | — | — | héritage R032 |
| NO-PERSONAL-MUTATION | ✓ | — | ✓ | — | — | GO process |
| ACTIVATION-HOLD | ✓ | — | — | — | — | **HOLD** |

---

## Héritage encore ouvert (non réduit à Spotify/QQ/HOLD)

Voir `R034_BACKLOG.md`. Qualité artistique subjective reste **NOT_TESTED** jusqu’à jugement utilisateur.
