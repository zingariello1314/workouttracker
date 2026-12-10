# Annexe v1.1 — Sources snapshot, sideJson et provenance A/B/C/D

**Révision :** `3e8cf38f`
**Statut :** CODE CONFIRMÉ sauf mention contraire.
**Portée :** chemin produit RecapTab → worker → `buildPeriodDiscoveryBundle`.

---

# Cartographie documentaire — sources du snapshot d’analyse

Révision ciblée : `3e8cf38f` · **aucune modification de code**.

## Chaîne active (vue d’ensemble)

```
IndexedDB workouts (useWorkoutData.loadFromDB)
  + brouillon session (useWorkoutExercises)
    → getCurrentData() [= getWorkoutDataForSession]
      → RecapTab.snapshotForRecap
        → useRecapTabMetrics.runFor
          → snapshotJson + sideJson
            → postMessage COMPUTE
              → recapAdaptiveInsights.worker parse
                → computeRecapPeriodWorkerBundle
                  → computeAdaptiveInsightsPayload
                    → buildComposedInterpretationPipeline
                      → buildPeriodDiscoveryBundle({ snapshot, garminData, activeProgram, analyticalMemory, … })
```

**CODE CONFIRMÉ**
- Snapshot produit : `RecapTab` `getCurrentData()` → `snapshotForRecap` — `src/components/tabs/RecapTab.jsx:220`, passé à `useRecapTabMetrics` `:303-320`.
- Payload worker : `snapshotJson` + `sideJson` — `src/hooks/useRecapTabMetrics.js:1326-1472`.
- Parse worker : `src/workers/recapAdaptiveInsights.worker.js:77-98`.
- Bundle période : `buildPeriodDiscoveryBundle` reçoit `opts.snapshot`, `opts.garminData`, `opts.activeProgram`, `opts.analyticalMemory` — `src/utils/sport/recapInterpretationPipeline.js:103-119` et extras `:167-208`.

---

## 1. Champs force / séance (dans le snapshot workout)

| Champ | Stockage | Loader | Atteint moteurs récap ? |
|--------|----------|--------|-------------------------|
| **reps** | IndexedDB store `workouts` (schéma `INITIAL_WORKOUT_DATA`) | `useWorkoutData.loadFromDB` → état React → `getCurrentData()` | **OUI** — `measureRecapWindow` agrège `snapshot.reps` + `checkedExercises` (`recapPeriodMeasure.js:197`) ; catalog / baselines / discoveries |
| **checkedExercises** | idem | idem | **OUI** — même agrégat ; jours d’entraînement, fingerprints |
| **exerciseWeights** | idem (`exerciseWeights`, pas `weights`) | idem | **OUI** — milestones, muscle ledger, nameMap ids, habit/set inference |
| **exerciseSetLogs** | idem | idem | **OUI** — `resolveExerciseSetsForAnalysis` / `readTrustedSessionSets` / trajectoires |
| **sessionDurations** | **ABSENT** du schéma initial `useWorkoutData` | n/a dans le loader workout | **ABSENT / UNUSED** des moteurs récap actifs |

### Détail `sessionDurations`

Occurrences indexées : fingerprint/audit (`analysisEnvironmentDossier.js:141-142`), pack replay (`buildLiveReplayInputPack.js:259`), contexte feedback UI (`sessionFeedbackSportContext.js:197`).  
Les minutes du measure viennent du cache calendrier sport / défis / Garmin — **pas** de `snapshot.sessionDurations` (`recapPeriodMeasure.js:287+`).

**Verdict : ABSENT du chemin moteurs récap (measure / discoveries).**

---

## 2. `enduranceData` (gtg, challenges, running)

| Aspect | Détail |
|--------|--------|
| Stockage | Champ du document workout IndexedDB (`enduranceData` fusionné au save — `useWorkoutData.js:649+`) |
| Sous-arbres | `gtg`, `sessions` (running…), `challenges` / `activeChallenges`, `manualDailyWalkByDate`, sync reps |
| Loader | Même snapshot que ci-dessus |
| Moteurs | **OUI** — digest endurance (`buildRecapEnduranceDigest(snapshot, …)` — `recapPeriodWorkerCompute.js:88-90`) ; fingerprint sources (`analysisEnvironmentDossier.js:156-160`) ; sync pushups → reps (`enduranceRepsWorkoutSync.js`) |

`manualDailyWalkByDate` est aussi injecté dans le partial Garmin côté UI (`useRecapTabMetrics` / `garminPartialFromBundle` avec `snapshot?.enduranceData?.manualDailyWalkByDate` — `:1310-1314`).

---

## 3. `garminData` (sleep, activities, dailyMetrics)

| Aspect | Détail |
|--------|--------|
| Stockage | **Hors** snapshot workout : IndexedDB Garmin (+ fallback localStorage) |
| Loader | `useGarminData` → `loadAllDataFromStorage` — `garminDataLoad.js:522-563` (`activities` + `dailyMetrics`) |
| Chemin UI | `RecapTab` : `garminBundle` / `garminPartialForRecap` → `useRecapTabMetrics` |
| Worker | **sideJson** : `garminData` (slim), `garminPartial`, `garminDailyMetrics` — `useRecapTabMetrics.js:1366-1378` ; parse worker `:87-89` |
| Moteurs | **OUI** — `mergeGarminDataForRecap` → pipeline → `buildPeriodDiscoveryBundle({ garminData })` ; sleep nights, run days (`recapPeriodDiscoveries.js:148-159`) |

**Note :** `snapshot.garminData` peut apparaître dans fingerprints/audits, mais le chemin produit live sépare Garmin dans `sideJson`, pas dans le blob workout.

---

## 4. `activeProgram` / `schedule`

| Aspect | Détail |
|--------|--------|
| Stockage | IndexedDB **WorkoutTrackerContextDB** / store `contextData` (programmes) — `useWorkoutContextStorage` |
| Loader | Contexte React `activeProgram` (+ éventuellement copie dans snapshot) |
| Worker | **sideJson.activeProgram** + `programs` — `useRecapTabMetrics.js:1380-1381` |
| Moteurs | **OUI** — assessment, coach, adherence, `buildPeriodDiscoveryBundle` extras (`activeProgram: opts.activeProgram` — `recapPeriodDiscoveries.js:186`) ; resolvers workout date (`createWorkerProgramWorkoutResolver`) |

`schedule` est lu **depuis** l’objet programme (pas un champ snapshot séparé).

---

## 5. nameMap / `exerciseDatabase`

| Aspect | Détail |
|--------|--------|
| **nameMap** | Construit UI : `buildExerciseNameMapAsync(snapshot, getExerciseNameById)` — `useRecapTabMetrics.js:1349-1353` ; IDs depuis reps/checked/weights/programme — `recapAdaptiveWorkerContract.js:172-207` |
| Transport | `sideJson.nameMap` → worker `getExerciseNameById` local — `recapPeriodWorkerCompute.js:30-35` |
| **exerciseDatabase** | Import module côté moteurs (ex. `recapMuscleLoadEngine.js:22`) — **pas** sérialisé dans le message worker |
| `getExerciseNameById` live | `WorkoutContext.jsx:495+` (banque + display names + programme) |

**Verdict :** les noms atteignent les moteurs via **nameMap** (CODE CONFIRMÉ). La banque complète reste un **import bundlé**, pas un champ snapshot.

---

## 6. `analyticalMemory` / mémoire de publication

| Couche | Stockage | Loader | Atteint moteurs ? |
|--------|----------|--------|-------------------|
| **analyticalMemory** | `localStorage` clé `MEMORY_KEY:profile` | `loadAnalyticalMemory` — `analyticalMemory.js:46-65` | **OUI** — `sideJson` `:1385-1387` → worker `:96` → `buildComposedInterpretationPipeline` → `buildPeriodDiscoveryBundle` extras `:207` |
| **insightHistory** (publication / nouveauté) | `localStorage` (`insightNoveltyStore`) | `loadInsightHistory` / `loadLastInsightSignature` | **OUI** — `sideJson` `:1383-1384` → adaptive (`computeAdaptiveInsightsPayload` `:65-66`) ; **pas** le même objet que analyticalMemory |
| Écriture post-worker | `saveAnalyticalMemory` / `saveInsightHistory` si gate P8 — `useRecapTabMetrics.js:1503-1516` | | |

Deux mémoires distinctes : phénomènes/publications/exposures vs historique éditorial de signatures.

---

## Message worker — contrat effectif

**COMPUTE** (`useRecapTabMetrics.js:1459-1472` + worker `:84-98`) :

| Canal | Contenu |
|-------|---------|
| Top-level | `period`, `windowStart/End`, `dataRevision`, `contractVersion`, `isGymMode/Admin/Authenticated`, `accountScope`, `requestId` |
| `snapshotJson` | Document workout entier (reps, checked, weights, setLogs, enduranceData, …) |
| `sideJson` | garmin*, nutritionPartial, activeProgram, programs, profileQuestionnaireRaw, insightHistory, lastInsightSignature, analyticalMemory, nameMap |

Ensuite `computeRecapPeriodWorkerBundle` enchaîne : muscle state → endurance digest → assessment → enrichment → adaptive (pipeline + discoveries) → program coach (`recapPeriodWorkerCompute.js:78-160`).

---

## Provenance séries A / B / C / D (chemin actif)

Fichier pivot : `exerciseSessionSetsResolver.js` → `readTrustedSessionSets` / `classifySetMechanism` dans `exerciseTrajectoryAnalysis.js`.

| Classe | Sens (chemin actif) | Preuve |
|--------|---------------------|--------|
| **B** | Exécution manuelle (`SET_INFERENCE_METHOD.MANUAL`) → `authority: 'manual'`, `trusted: true` | Commentaire `exerciseTrajectoryAnalysis.js:181` |
| **C** | Reconstruction (`PRESCRIPTION` / `HABIT` / `FATIGUE_FALLBACK` / `EQUAL`) → `documented_reconstructed` | `:181`, `:565` « Niveau C » |
| **D** | Contradiction total ↔ sommes de séries → structure non exploitable, total conservé | Test explicite `m3QualitativeMechanismFidelity.test.js:70-72`, `:168` |
| **A** | Totaux seuls / structure absente (`authority: 'absent'`, `granularity: 'totals_only'`) | Suite « niveaux A–D » + branche return absent `:220-230` ; **pas** de littéral `A =` dans le code produit — déduit du modèle B/C/D + `totals_only` |

Résolveur bas niveau : `resolveExerciseSetsForAnalysis` marque `source: 'structured' | 'legacy'` (`exerciseSessionSetsResolver.js:215`) — la taxonomie A/B/C/D est appliquée **au-dessus**, dans la trajectoire.

---

## Synthèse reachability

| Source | Dans snapshotJson | Dans sideJson | Moteurs récap |
|--------|-------------------|---------------|---------------|
| reps / checked / weights / setLogs | oui | — | **OUI** |
| enduranceData | oui | (manual walk → garmin partial) | **OUI** |
| sessionDurations | rare / non schéma | — | **ABSENT** moteurs |
| garminData | non (live) | oui | **OUI** |
| activeProgram | parfois | oui | **OUI** |
| nameMap | — | oui | **OUI** |
| exerciseDatabase | non | non | import module |
| analyticalMemory | — | oui | **OUI** |
| insightHistory | — | oui | **OUI** (adaptive / édition) |
