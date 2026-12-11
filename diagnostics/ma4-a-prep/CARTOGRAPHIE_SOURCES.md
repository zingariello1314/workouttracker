# MA4-A — Cartographie sources de vérité sport / analyse

Statut : **expérimental isolé** · aucun raccordement métier · Python n’accède pas aux IDB métier.  
Source : exploration graft read-only ([cartographie moteurs](b62de48e-35f6-4728-87c1-62fec6198a34)).

## 0. Persistance navigateur

| Domaine | DB | Store | Navigateur-owned |
|---------|-----|-------|------------------|
| Agrégat séance | WorkoutTrackerDB | workouts | oui |
| Programmes | WorkoutTrackerContextDB | contextData | oui |
| Endurance + GTG | dans agrégat | enduranceData / gtg | oui |
| Garmin | GarminDataDB | activities, dailyMetrics… | oui (séparé) |
| Mémoire analytique | localStorage | analyticalMemory:{profile} | oui |

Limites : auth requise pour persister ; guest = pas d’IDB durable ; purge Garmin time-series > 90 j.

## 1–12. Domaines → SoT / fonctions

| Domaine | SoT | Fonctions clés | IDB |
|---------|-----|----------------|-----|
| Programme | activeProgram / programs | useWorkoutPrograms, createWorkerProgramWorkoutResolver | oui (context) |
| Séances | checkedExercises, reps, sets | getWorkoutHistoryFromData, collectCompletedSessionsForExercise | oui |
| Historique | maps + endurance sessions | useWorkoutHistory, enduranceDataService | oui |
| Progression | volumeProgressionEngine | computeProgressionInsights, interpretExerciseProgression | non (dérivé) |
| Fréquence | recapTrainingDayTruth + features | countTrainingDaysInRange, axe frequency | non |
| Volume | reps + exerciseLoadVolume | buildRecapTrainingFeatures.volume, computeVolumeKgReps | raw oui |
| Charges | userTrainingState.load | acuteChronicRepsRatio, computeDayStrengthWeightedLoad | non |
| Performance | performanceRobustness | analyzePerformanceRobustness, detectRepPrs | non |
| Muscle | recapMuscleLoadEngine | computeRecapMuscleState, ledger P32a | non |
| Adhérence | features + quiz | buildRecapTrainingFeatures.adherence, quizAdherenceEngine | non |
| Garmin/endurance | GarminDataDB + enduranceData | TrainingDayTruthService, shouldSkipRunningStatsSession | oui |
| GTG (**distinct**) | enduranceData.gtg | gtgService, syncGtgDayToWorkoutData | oui (embed) |

## 13. Analyses & preuves

Pipeline : buildRecapTrainingFeatures → buildUserTrainingState → phenomena → relations → discoveries.  
Preuves : resolveApePlanProof, buildThreadDossiers, buildAnalyticalAudit, analysisPeriodExport.  
**Ne pas recalculer arbitrairement** — lire artefacts existants via `sport.analysis.existing`.

## 14. Huit fenêtres canoniques

`today`, `7d`, `30d`, `3m`, `6m`, `1y`, `2y`, `all`  
(`analysisPeriodExport` / `recapViewPeriods` / `p8RecapInvalidation`).  
Ne pas confondre avec variante P7 (`90d`, `custom`, `month`).

## 15. Exclusions

historical_orphan · mocks endurance · double-comptage GTG · pas de longTerm sur today/7d · guest sans IDB · overwrite programmes vides.

## 16. Registre

Voir `contracts/tool-registry.v0.json` + validateurs / fixtures associés.
