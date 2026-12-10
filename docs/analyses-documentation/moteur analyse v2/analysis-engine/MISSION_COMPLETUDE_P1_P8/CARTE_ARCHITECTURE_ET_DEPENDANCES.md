# Carte architecture et dépendances — Momentum Analyses

**Révision :** `3e8cf38f`  
**Statut des affirmations :** CODE CONFIRMÉ sauf mention contraire.

---

## 1. Vue d’ensemble

```mermaid
flowchart TD
  RT[RecapTab] --> Win[resolveRecapPeriodWindow]
  RT --> Hook[useRecapTabMetrics.runFor]
  Hook --> Client[requestAdaptiveInsightsViaWorker]
  Client --> W[recapAdaptiveInsights.worker]
  W --> Bundle[computeRecapPeriodWorkerBundle]
  Bundle --> AdaptivePayload[computeAdaptiveInsightsPayload]
  AdaptivePayload --> Compose[buildComposedInterpretationPipeline]
  Compose --> BPD[buildPeriodDiscoveryBundle]
  BPD --> P6[applyP6]
  AdaptivePayload --> Adaptive[buildAdaptiveRecapInsights]
  Adaptive --> Pub[insightsFromP6]
  Pub --> UI2[Colonnes + réserve UI]
  Hook --> Cache[IndexedDB momentum-recap bundles]
```

**Hors pipeline P6 :** `DashboardSportPeriodInsights` (stats seulement).  
**Pas de fallback sync UI** si worker indisponible.

Voir aussi `ANNEXE_V1_1_PIPELINE_UI_ET_SCORES.md`.

---

## 2. Points d’entrée

| Entrée | Fichier | Lignes | Type |
|---|---|---|---|
| RecapTab | `src/components/tabs/RecapTab.jsx` | — | Produit |
| useRecapTabMetrics | `src/hooks/useRecapTabMetrics.js` | L858+ / runFor L1226+ | Produit |
| Worker client | `src/utils/sport/recapAdaptiveInsightsWorkerClient.js` | L192-L250 | Produit |
| Worker shell | `src/workers/recapAdaptiveInsights.worker.js` | L36+ | Produit |
| Period worker compute | `src/utils/sport/recapPeriodWorkerCompute.js` | L19+ | Produit |
| Adaptive insights | `src/utils/sport/recapAdaptiveInsights.js` | L1431+ | Produit |
| Bundle période | `src/utils/sport/recapPeriodDiscoveries.js` | L109 / L1020 | Cœur |
| Fenêtres UI | `recapMuscleLoadEngine.js` | L151-L242 | Produit |
| voiceKey | `recapPeriodVoice.js` | L104-L175 | Produit |
| Rejeu diagnostic | `evaluation/incrementalP6Replay.js` | L71+ | Diagnostic |
| Script M3 | `scripts/m3-final-acceptance-replay.mjs` | — | Diagnostic |

---

## 3. Dépendances principales du bundle

`buildPeriodDiscoveryBundle` consomme notamment :

- `buildPeriodComparisons` / async
- `buildSessionCatalog`, `buildExerciseBaselines` (`recapPersonalBaselines.js`)
- Sleep : `extractSleepNightsInWindow`, `computeSleepPerformanceAssociation`, `publishSleepCandidates`
- Run : `collectRunDays`, `filterRunDaysToWindow`
- `detectDiscoveries` + milestones
- Pipeline P6 en aval (via interpretation / adaptive)

---

## 4. Graphes d’appels notables

### `buildPeriodDiscoveryBundle` ← (extrait graft_trace)

Scripts `m3-*`, `f*`, tests `recapPeriodDiscoveries.test.js`, `replayOnePeriod`, `buildComposedInterpretationPipeline*`, `p8ProductBridge.recomputePeriodDiscoveries`, …

### `applyP6` étapes

validation → composition → hierarchy → parallel_trajectories → selectCollectively → (publication insights)

---

## 5. Branches parallèles

| Branche | Rôle | État |
|---|---|---|
| Muscle P32b / load engine | Concentrations musculaires | ACTIF conditionnel |
| Horizon essays | Candidats essais longs | ACTIF conditionnel |
| P7 sporting layer | Explications / scénarios | MIXTE |
| P8 revision / hypothesis planner | Révision produit / planner | MIXTE / PARTIEL |
| Visual insight | Insights visuels | À qualifier (NON VÉRIFIÉ profondeur) |

---

## 6. Données → moteur

Voir rapport principal §6. Rappel : **chargement ≠ usage**.
