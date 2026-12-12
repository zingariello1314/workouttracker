# RAPPORT — Recette intégrée finale Q04

## 1. Cadre

| Élément | Valeur |
|---------|--------|
| Snapshot / digest | `a58e35de` |
| Fin de fenêtre | `2026-12-11` · `Europe/Paris` (`windowFor`) |
| Sources | `diagnostics/m3-qual-audit-2026-12-09/replay/LIVE_INPUTS.json` + `diagnostics/l1e-backup-2026-12-09-ro/momentum-sport-backup-2026-12-09.json` |
| Mode | `instrumented_recompute` **read-only** |
| Comparaison Q02 | Observationnelle (mêmes sources / digest) — pas de rebuild de l’ancienne binaire |
| Code Q04 | `q04CycleRelationEngine.js`, `parallelTrajectoryComposition.js`, hooks Q03 dans `recapPeriodDetectDiscoveries.js` / `plannedVsPerformedAssessment.js` |

Aucun commit. Aucune mutation IndexedDB personnelle. M3 inchangée.

## 2. Rejeu huit horizons

Exécuté. Artefacts : `REPLAY_EIGHT_HORIZONS_SUMMARY.json`, `ANALYTICAL_AUDIT.json`.

- `integrityOk: true` · `schemaOk: true`
- 788 cartes / 788 claims · ~98 s compute
- 53 cartes `disc_composed_parallel_trajectories`

## 3. Effet réel de Q04

Voir `EFFET_REEL_CYCLE_RELATION.json` et `CARTES_AVANT_APRES.md`.

**Calculé** : `enrichParallelWithCycleRelation` → `metrics.cycleRelation` (lecture, couches OBSERVED / PRESCRIBED_*, proseHint, invariants).

**Utilisé** : si `publishAsPrimaryThesis` (lecture `totals_near_means_diverge` + base narrative `window_total`), le `proseHint` est concaténé au bit de proximité → **corps publié**.

**Non utilisé pour** : bonus de priorité, nouveau kind, flood de cartes, changement de titre.

Sur `a58e35de`, **2 cartes** portent l’effet narration (Dips 3m et 6m). Les OV moyens/totaux préexistaient ; Q04 les rend **lisibles** contre une thèse de simple proximité.

**Écart audit** : `slimCard` retire `cycleRelation` de l’export → le compteur rejeu `withCycleRelation: 0` est un artefact d’export, pas une preuve d’absence runtime.

## 4. Cas discriminants

Voir `CAS_DISCRIMINANTS.md` (Hyper, Dips, Tractions, Curl, contre-exemples positifs/négatifs).

## 5. Sécurisation Q03 (sans réouvrir le chantier)

Fixtures isolées PASS — `P33_P34_FIXTURE_VERIFICATION.json` :
freeze première perf, idempotence, refus d’écrasement historique, journal de révision, `sealPastDays: 0`.

Absence de snapshots historiques sur `a58e35de` : limite de données, pas un échec de capture prospective.

## 6. Non-régression

Voir `NON_REGRESSION.md` · tests `TESTS_EXECUTES.json` (37 unitaires + fixtures + rejeu).

Navigateur `localhost:3001` : overlay Vite erreur **préexistante** hors périmètre Q04 (`CalendarHeatmap.jsx` import dupliqué) — inspection UI non concluante.

## 7. Limites de généralisation

1. Correction narrative sur thèse de proximité ; le titre peut encore évoquer une « fourchette proche » avant la phrase correctrice.
2. `cycleRelation` non présent dans l’audit slim (observabilité).
3. Pas de preuve historique de prescription sur ce snapshot → couche prescrite live seulement.
4. `proseHint` actuellement émis surtout pour `TOTALS_NEAR_MEANS_DIVERGE` (autres lectures = enrichissement silencieux / tests).

## 8. Problèmes encore ouverts (hors blocage Q04)

- Exporter `cycleRelation` (ou un résumé) hors `slimCard` pour l’audit.
- Erreur Vite `CALENDAR_PHYSICAL_ACTIVITY_COLOR` (bloquant UI locale, hors Q04).
- Style / reformulation de titres de proximité → relève de Q07, pas de cette porte.

## 9. Transition Q05

Préparation uniquement — `Q05_TRANSITION.md` + `../q04-seance-cycle/Q05_DEPENDENCIES.md`. **Pas d’implémentation** dans cette recette.
