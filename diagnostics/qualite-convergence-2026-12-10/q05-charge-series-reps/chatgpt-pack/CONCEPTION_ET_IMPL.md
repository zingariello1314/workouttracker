# Q05 — Conception et implémentation

## Choix
- Enrichir `buildExerciseTrajectory` — **pas** de second producteur.
- Pas de score universel de progression.
- Réutiliser `loadsAreComparable`, `compareResistanceAtFormat`, `readRecordedLoad`, `setMechanism`, attribution volume.

## Fichiers
| Fichier | Rôle |
|---------|------|
| `src/utils/sport/q05LoadSeriesRepsInteraction.js` | Classifieur + enrichissement |
| `src/utils/sport/recordedLoad.js` | Lecture charge (absent ≠ 0) |
| `src/utils/sport/sessionWorkProfile.js` | Import/reexport `readRecordedLoad` |
| `src/utils/sport/exerciseTrajectoryAnalysis.js` | Branche `loadSeriesReps` → findings + copy + metrics |
| `src/utils/sport/__tests__/q05LoadSeriesRepsInteraction.test.js` | Positifs / négatifs / holdouts |

## Flux
1. Détecter changement (trajectoire existante).
2. Croiser reps / sets / perSet / load / durée.
3. `loadsAreComparable` → abstention si non admissible.
4. Lecture Q05 + `proseHint` proportionné.
5. Position `q05_load_series_reps` (pas de bonus priorité).
6. Narration via scope de `renderExerciseTrajectoryCopy`.

## Non-objectifs
- 1RM / tonnage comme preuve de progression générale.
- Conseils RPE / surcharge génériques.
- Flood de cartes charge.
