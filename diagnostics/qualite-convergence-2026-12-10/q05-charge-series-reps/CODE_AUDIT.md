# Q05 — Audit du code réel (mécanismes existants)

## Inventaire

| Capacité | Chemin | Rôle | Limite |
|----------|--------|------|--------|
| `loadsAreComparable` | `sessionDemandComparison.js` | Refuse unknown, per_arm↔total, assistance, variant, reconstructed | Actif |
| `compareResistanceAtFormat` | idem | Charge ↑/↓ à format sets×reps identique | Ne joint pas reps≠charge croisés |
| `readRecordedLoad` | `recordedLoad.js` (+ reexport `sessionWorkProfile`) | Lit `exerciseWeights` / perArm ; ≤0 → absent | Pas 0 kg inventé |
| `normalizeLoadContext` | `ape/apeFormatSignature.js` | Modes APE (total, per_arm, assisted, bw, absent, explicitZero) | Domaine APE |
| `normalizeWeightMode` | `exerciseSetLogUtils.js` | bodyweight / perHand / total | UI/logs |
| `classifySetMechanism` | `exerciseTrajectoryAnalysis.js` | more_sets_same_reps, reconstructed vs manual… | Sans croisement charge |
| `classifyVolumeAttribution` | `recapComposedEvidence.js` | fréquence vs densité | Volume fenêtre |
| `resolveExerciseSetsForAnalysis` | `exerciseSessionSetsResolver.js` | Séries + holdSeconds isométriques | |
| `verifyResistanceSameFormatHypothesis` | `p8AnalyticalHypothesisPlanner.js` | Hausse charge même format | Peut être redondant détecteur |
| Semantic checks | `semanticSportingChecks.js` | `reconstructed_presented_as_manual`, weight modes | Gate qualité |

## Appelants clés de la comparabilité charge

- `compareResistanceAtFormat` → `collectResistanceProgressions` → profils de séance / AHP
- Trajectoire : **avant Q05**, pas de `loadSeriesReps` joint

## Décision d’implémentation

**Ne pas** créer de producteur concurrent.  
**Enrichir** `buildExerciseTrajectory` via `q05LoadSeriesRepsInteraction.js` :
- calcule `loadSeriesReps`
- position `q05_load_series_reps` dans findings
- prose injectée dans `renderExerciseTrajectoryCopy` (scope)
- métriques exportées dans `trajectoryToMetrics`

Réutilise `loadsAreComparable` / `compareResistanceAtFormat` / `readRecordedLoad` / `setMechanism` / `volumeAttribution`.
