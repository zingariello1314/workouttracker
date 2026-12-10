# Annexe v1.1 — Pipeline UI exact + scores P6 + traces + validateurs

**Révision :** `3e8cf38f`  
**Sources d’enrichissement :** exploration code-backed post-v1.0 ([Map analysis pipeline entry](83b0208a-8697-400d-8f6c-82af68ee85ce), [Claims selection reasoning traces](15594c32-f85b-40d0-aed7-9eee5a310a9a)).  
**Statut :** CODE CONFIRMÉ sauf mention contraire.

---

## 1. Point d’entrée UI réel (corrige NON VÉRIFIÉ v1.0)

```
RecapTab.jsx
  → resolveRecapPeriodWindow (recapMuscleLoadEngine.js:L236-L242)
  → useRecapTabMetrics (hooks/useRecapTabMetrics.js:L858+)
       runFor (L1226+)
  → requestAdaptiveInsightsViaWorker
  → recapAdaptiveInsights.worker.js
  → computeRecapPeriodWorkerBundle
       → computeRecapMuscleState / assessment / enrichment
       → computeAdaptiveInsightsPayload
            → buildComposedInterpretationPipeline
            → buildPeriodDiscoveryBundle → applyP6
            → buildAdaptiveRecapInsights → insightsFromP6
  → publication UI (insightsPublication.status = 'ready')
```

| Affirmation | Tier |
|---|---|
| Caller unique de `useRecapTabMetrics` = `RecapTab` | CODE CONFIRMÉ |
| **Pas de fallback main-thread** si worker KO (`worker_unavailable`) | CODE CONFIRMÉ |
| `DashboardSportPeriodInsights` = stats ; **hors** pipeline P6 | CODE CONFIRMÉ / INACTIF P6 |
| `windowFor` (incrementalP6Replay) = eval/scripts, pas paint UI | CODE CONFIRMÉ |
| Fenêtres UI = `RECAP_PERIOD_SPANS` + `resolveRecapPeriodWindow` (mêmes spans que rejeu) | CODE CONFIRMÉ |
| `periodVoice` mappe period→voiceKey (`today/week/month/long/year`) | CODE CONFIRMÉ `recapPeriodVoice.js:L104-L175` |

### Snapshot UI

- `getCurrentData()` / WorkoutContext → `snapshotForRecap`  
- Passés à part : `activeProgram`, `programs`, `profileQuestionnaireRaw`  
- Garmin : `useGarminData` + partials cross-coach  
- Payload worker : `snapshotJson` + `sideJson` (garmin slim, program, nameMap, insightHistory, analyticalMemory, …)  
- Cache résultats : IndexedDB `momentum-recap` / store `bundles` (pas la source métier)

---

## 2. Table des poids / seuils de sélection (CODE CONFIRMÉ)

| Constante | Valeur | Fichier |
|---|---|---|
| `PRIORITY_COLUMN_BUDGET` | 11 (plafond souple) | `collectiveSelection.js:L10` |
| Boost `wasPriority` | +4 | L246 |
| Boost `consolidated` | +8 | L248 |
| `MIN_PRIORITY_MARGINAL` | 8 | L262 |
| Pénalité partial redundancy | −8 sur intrinsic | L222 |
| Cap swap margin | +4 | L435 |
| `individualGate` | 48 / **72** (long ≠ quarter) | L267 |
| `individualFamilyCap` | today 2, week 3, long 1, sinon 2 | L264-265 |
| `horizonBoost` plage | ≈ −52 … +40 | L31-86 |
| week composed/collective | **+28** | horizonBoost |
| week émergences | −10 | |
| month structure | +28 ; émergences −28 | |
| long/year structure | +34/+40 ; émergences −36/−52 | |
| `fit.justified===false` | −12 | |
| `semanticGroupRecentPenalty` | 12 / 20 | `insightSemanticThemes.js` (hors selectCollectively) |
| Parent/child `maxEpisodeGapDays` | 45 | `hierarchyLink.js` |
| observedValues epsilon audit | 0.51 | `claimAssertionIdentity.js` |
| mean×n tolérance sémantique | max(2, 8%) | `semanticSportingChecks.js` |
| freq vs content lead | ×1.2 | `phenomenonComposition.js` |

Formule score :
`intrinsic + (wasPriority?4:0) + (consolidated?8:0) + horizonBoost`

`intrinsic` = `informativeValue ?? score ?? weights.importance ?? 0`

---

## 3. Claims / identités — nuance v1.1

- `claimFromDiscovery` : layer CONCLUSION si titre+corps ; status supported/conditional ; confidence = `weights.reliability` (**poids producteur, pas vérité**).  
- `isAutonomousConclusion` : layer conclusion + supported + `allowedStatements.length>0`.  
- **Deux helpers d’identité phénomène** : runtime `phenomenonIdOf` vs audit `phenomenonClaimId` — alignés seulement si `claim.phenomenonId` déjà posé (**PARTIEL**).  
- `assertionClaimKey` = `{period}|{phen}|win:{start}:{end}|pop:{population}`.

---

## 4. Narration L1 / L2 (CODE CONFIRMÉ)

Deux producteurs distincts :
1. `composeVolumeFrequencyContentReading` — `phenomenonComposition.js:L281-L363` (`L1_immediate`, `L2_mechanism`, `L3_proofs`)  
2. `buildFamilyCompositionReadingLevels` — `p7ExplanatoryPresentation.js:L125-L180`  

`draftFromClaim` : authority `claim` ; peut marquer `text_claim_mismatch`.  
`enrichDiscoveryWithComposedEvidence` peut **reconstruire** une trajectoire depuis metrics si absente (**PARTIEL** / reconstruction).

---

## 5. Traces — exécution vs assemblage

| Mode | Sens |
|---|---|
| `executionMode: instrumented_recompute` | recompute avec instrumentation |
| `executionMode: reuse_existing_packs` | assemblage de dossiers existants |
| `applyP6.pipelineSteps` + `instrumented:true` | **exécution live P6** |
| Module map sans steps | `unknown_not_instrumented` ≠ « non exécuté » |
| Provenance dossier `computed_not_rendered` / `published_cache` | origine pack, pas stack CPU |
| « reconstructed » séries/charges | **autre sens** : provenance sportive des set logs |

Télémétrie Garmin Observability = **INACTIF** pour le raisonnement P6.

---

## 6. Validateurs sémantiques — ce que PASS garantit

`semanticSportingChecks.js` : PASS = règle **applicable et exécutée OK**.  
N’inclut pas `not_applicable`.  
Ne garantit **pas** : vérité sportive globale, qualité éditoriale, exécution pipeline, causalité sommeil, présence de tous les champs.

Règles locales notables : return sans event fenêtre ; « chacune » effectifs ; reconstruit présenté comme manuel ; format stable vs more_sets ; mean×n ; format sans sets admissibles ; modes de charge ; progression sans comparateur ; exceptions≠tendance durable ; confusion occurrence/mouvement.

---

## 7. Ordre des règles selectCollectively (rappel structuré)

1. overlap exact → suppressed  
2. partial → réserve demoted_partial_redundancy  
3. « suivi hors de… » week/today → historical_followup_context  
4. deepening / secondary* → réserve  
5. mémoire `newPriorityCard===false` → demoted_memory_familiarity  
6. individuel sous structure + valeur < gate → secondary_to_structure  
7. cap famille → family_cap_reserve  
8. marginal ≥ 8 et sous softCap → priorité  
9. au-delà softCap : swap possible  
10. sinon réserve / secondary_autonomous  
