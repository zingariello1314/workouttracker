# IAE — Matrice d’exigences (Immersive Artistic Engine)

Légende : **GO** · **PARTIAL** · **OPEN** · **HOLD** · **INHERIT** · **N/A** · **NOT_TESTED**

Qualité artistique subjective = **NOT_TESTED** jusqu’à évaluation utilisateur globale.  
Pas de campagne Playwright IAE-02/03/FINAL. Cette matrice ne remplace pas `R032_REQUIREMENTS_MATRIX.md`.

---

## IAE-01 fondations

| ID | Statut |
|---|---|
| IAE-EDGE-WEBGL / FALLBACK / DESELECT / DATE-TYPO | GO (code) |
| IAE-AUD-WASAPI-LIVE | PARTIAL |
| IAE-VIS-USER-JUDGE | NOT_TESTED → évalué vidéo IAE-FINAL (défauts corrigés en code) |

## IAE-02 enrichissement

| ID | Statut |
|---|---|
| Familles / audio profiles / lecteurs constructions / catalogues | GO code / PARTIAL polish |
| Bloom FBO | → IAE-03 puis IAE-FINAL (contrat alpha) |
| Motion bus | Amorcé → IAE-03 consommation |

## IAE-03 finition

| ID | Niveau | Statut | Note |
|---|---|---|---|
| IAE3-EDGE-FBO-BLOOM | MUST | GO code | economy=analytique ; quality=FBO |
| IAE3-EDGE-LIQUID-SIM | MUST | GO code → IAE-FINAL borné | dye ping-pong + rim |
| IAE3-EDGE-VOLUME | MUST | PARTIAL | Pipeline + specular ; jugement user OPEN |
| IAE3-EDGE-ZONES-CUSTOM | SHOULD | GO | Poids 4 côtés |
| IAE3-EDGE-ZONE-PAINTER | SHOULD | OPEN | Pas peintre libre |
| IAE3-AUD-SHAPE | MUST | PARTIAL | Profils + presence ; live WASAPI OPEN |
| IAE3-PLY-ADAPTIVE | MUST | GO code → IAE-FINAL CSS | `playerComposition` consommé |
| IAE3-PLY-REC-SIZE | SHOULD | GO | Action explicite Studio |
| IAE3-PLY-EMPTY-SPACE | MUST | PARTIAL | Editorial/cover améliorés ; user confirm |
| IAE3-LYR-SECONDARY | MUST | GO code | prev/next/scale + opacity |
| IAE3-DATE-WRAP-3 | MUST | GO | single/wrap/fixed |
| IAE3-MOTION-FULL | MUST | PARTIAL | Edge/Player/Cover/Root ; horloge/matériaux OPEN |
| IAE3-COLOR-HARMONY | MUST | GO code | 7 harmonies |
| IAE3-COLOR-LOCAL-BG | SHOULD | PARTIAL → IAE-FINAL | cache borné, pas GPU readback |
| IAE3-COMPOSE-7 | MUST | GO | Compositions duplicables |
| IAE3-CF-MOTION | SHOULD | GO | Presence pause |
| IAE3-STU-SVG-MINIS | MUST | GO → IAE-FINAL phénomènes | Edge minis réels |
| IAE3-STU-UNDO-ART | SHOULD | OPEN | Undo Studio existant seulement |
| IAE3-MIG-V6 | MUST | GO | migrateIae03Defaults |
| IAE3-ART-VALIDATED | MUST | NOT_TESTED | User global |

---

## IAE-FINAL — correction globale post-vidéo

| ID | Niveau | Statut | Note |
|---|---|---|---|
| IAEF-EDGE-ALPHA-CONTRACT | MUST | GO code | Premultiplied cohérent ; intensité 0 neutre |
| IAEF-EDGE-NO-WHITEWASH | MUST | GO code | Bloom ≠ écran opaque |
| IAEF-LIQUID-BOUNDED | MUST | GO code | Rim + dissipate + clamp |
| IAEF-CTRL-SEPARATION | MUST | GO code | Intensité ≠ diffusion ≠ profondeur |
| IAEF-GEOM-MODES | MUST | GO code | scene-perimeter / local-frame |
| IAEF-LAYER-PLACE | MUST | GO code | behind / front |
| IAEF-NAN-SLIDERS | MUST | GO code | SliderRow + migrateIaeFinalDefaults |
| IAEF-LAB-LABEL | SHOULD | GO | IAE-FINAL |
| IAEF-PLAYER-CSS-CONSUME | MUST | GO code | Editorial/grid/vars |
| IAEF-LYRICS-SEC | MUST | GO code | prev/next/scale |
| IAEF-COLLISION-IGNORE | SHOULD | GO | Ignore par paire |
| IAEF-MATERIALS-OPTICS | SHOULD | GO code | Identités renforcées |
| IAEF-LOCAL-CONTRAST | SHOULD | PARTIAL | estimateLocalBg cache |
| IAEF-USER-REVALIDATE | MUST | OPEN | Relecture visuelle → R033 |
| IAEF-ACTIVATION | MUST | HOLD | Pas d’activation |

---

## Héritage R032 ouvert (non effacé)

| ID | Statut |
|---|---|
| PERF_SOAK_IMMERSIVE | OPEN |
| ART_SPOTIFY_SEEK_LIVE | PARTIAL |
| METIER_QQ_LIVE | PARTIAL |
| A4_ACTIVATION | HOLD |

---

## Backlog cumulatif R033 (technique)

Voir aussi `R033_BACKLOG.md` si présent. Cumul :

1. Réserves R032 : soak immersif, seek Spotify live, QQ live métier.
2. Garanties WebGL/IAE : re-validation visuelle Edge (intensité 0, Liquid court, familles familles).
3. Playback Clock v3 : validation native complète (hold observé en vidéo).
4. Cover Flow polish + adaptation dimensionnelle exhaustive.
5. Undo artistique granulaire (commit sur pointerup, pas par pixel).
6. Contraste local : option échantillonnage basse rés. si fond image statique.
7. Campagne Playwright ciblée post-corrections (pas soak massif sans GO).
8. Activation Welcome / App Lock reste **HOLD** jusqu’à décision produit.
