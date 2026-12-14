# R033 — Matrice d’exigences (post-IAE)

Légende des colonnes de preuve :  
**C** = implémenté en code · **T** = test déterministe · **B** = démontré navigateur · **N** = natif (OS/média) · **U** = validé utilisateur · **HOLD** / **OPEN** / **PARTIAL** / **N/A**

Cette matrice **n’efface pas** R031 / R032 / IAE-01/02/03/FINAL ; elle les consolide.

---

## LOT 1 — Garanties graphiques IAE-FINAL

| ID | C | T | B | N | U | Statut |
|---|---|---|---|---|---|---|
| EDGE-INTENSITY-ZERO-NEUTRAL | ✓ | — | ✓ | — | OPEN | GO navigateur |
| EDGE-NO-WHITEWASH-CENTER | ✓ | — | ✓ | — | OPEN | GO navigateur |
| EDGE-PREMULTIPLIED-CONTRACT | ✓ | — | ✓ | — | OPEN | GO code+B |
| EDGE-BLOOM-ANALYTIC-FBO | ✓ | — | ✓ | — | OPEN | GO (economy/balanced/quality) |
| EDGE-LIQUID-BOUNDED-75S | ✓ | — | ✓ | — | OPEN | GO navigateur |
| EDGE-GEOM-LOCAL-FRAME | ✓ | — | ✓ | — | OPEN | GO |
| EDGE-PLACE-BEHIND-FRONT | ✓ | — | ✓ | — | OPEN | behind GO |
| EDGE-FLOAT-FALLBACK | ✓ | — | PARTIAL | — | — | code path ; non forcé |
| MIGRATE-FINAL-ON-V6 | ✓ | ✓ | — | — | — | GO |
| NAN-SLIDER-FINITE | ✓ | ✓ | — | — | — | GO |
| PLAYER-COMPOSITION-ALL-FAMILIES | ✓ | ✓ | PARTIAL | — | OPEN | GO code+T |
| UNDO-COALESCE-ART | ✓ | — | — | — | OPEN | GO code |
| STUDIO-COLLISION-IGNORE | ✓ | — | — | — | OPEN | GO code (IAE-FINAL) |

## LOT 2 — Musique

| ID | C | T | B | N | U | Statut |
|---|---|---|---|---|---|---|
| CLOCK-V3-HOLD-LEGIT | ✓ | ✓ | — | PARTIAL | OPEN | HOLD = protection ; session live OPEN |
| SEEK-UI-TO-GSMTC | ✓ | — | — | OPEN | OPEN | OPEN |
| AUDIO-WASAPI-TO-UNIFORMS | ✓ | — | PARTIAL | OPEN | OPEN | consent OK ; énergie idle |
| LYRICS-LRCLIB-AUTO | ✓ | PARTIAL | — | OPEN | OPEN | héritage R032 |
| COVERFLOW-REAL-HISTORY | ✓ | — | — | OPEN | OPEN | héritage ; pas file Spotify |

## LOT 3 — Métier / A4

| ID | C | T | B | N | U | Statut |
|---|---|---|---|---|---|---|
| QQ-ISO-BRIDGE | ✓ | ✓ | — | — | — | GO iso |
| QQ-LIVE-CANONICAL | ✓ | — | — | OPEN | OPEN | OPEN |
| CONTEXTDB-NO-F5 | ✓ | PARTIAL | — | — | OPEN | héritage R032 |
| A4-EXPERIMENTAL-RECIPE | ✓ | — | PARTIAL | — | OPEN | PARTIAL |
| A4-ACTIVATION | ✓ | — | — | — | — | **HOLD** |

## LOT 4 — PERF

| ID | C | T | B | N | U | Statut |
|---|---|---|---|---|---|---|
| VIDEO-LFS-RESOLVED | ✓ | — | ✓ | ✓ | — | GO |
| PREFLIGHT-VIDEO-EDGE-WIDGETS | ✓ | — | ✓ | PARTIAL | — | GO (audio idle) |
| SOAK-30-AUDIO-ENERGY | ✓ | — | — | OPEN | — | OPEN (dépendance Spotify) |
| SOAK-SHORT-INSTRUMENTED | ✓ | — | ✓ | — | — | 3 min completed |
| REDUCED-MOTION-DISTINCT | ✓ | — | — | — | OPEN | PARTIAL audit |

## LOT 5 — Sécurité / non-régression

| ID | C | T | B | N | U | Statut |
|---|---|---|---|---|---|---|
| MEDIA-401-SINGLE-FLIGHT | ✓ | ✓ | — | — | — | héritage R032 GO |
| CONSENT-DISTINCT | ✓ | — | ✓ | — | — | préflight consent |
| NO-PERSONAL-MUTATION | ✓ | — | — | — | — | GO process |
| ACTIVATION-HOLD | ✓ | — | — | — | — | **HOLD** |

---

## Héritage ouvert (non acquis implicites)

Voir `R032_REQUIREMENTS_MATRIX.md` et `IAE_REQUIREMENTS_MATRIX.md` pour le détail IAE-01→FINAL.
