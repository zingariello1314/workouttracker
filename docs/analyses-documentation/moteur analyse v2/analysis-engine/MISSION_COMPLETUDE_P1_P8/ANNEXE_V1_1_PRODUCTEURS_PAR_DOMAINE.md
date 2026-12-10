# Annexe v1.1 — Producteurs et kinds par domaine

**Révision :** `3e8cf38f`
**Statut :** CODE CONFIRMÉ (sites d'émission kind / producteurs câblés) sauf mention contraire.
**Méthode :** lecture des producteurs + sites kind (exploration code), croisée avec l'inventaire littéral 117 kinds.

**Note de comptage :** extraction regex initiale (`INVENTAIRE_KINDS_BRUT.json`) = **117** littéraux `disc_*` hors tests. Catalogue ci-dessous = **~160** kinds émis ou construits (threads, milestones, P32b–P36, P7), y compris constructions dynamiques (`threadKind`, helpers jalons). Croiser les deux listes ; ne pas confondre « littéral dans le dépôt » et « kind produit à l'exécution ».

---

Révision **3e8cf38f** — inventaire documentaire (producteurs dans `src/utils/sport`, hors `__tests__` / `.bak`).

## Notes

- Hub principal : `detectDiscoveries` (`recapPeriodDetectDiscoveries.js:147`) + orchestration `recapPeriodDiscoveries.js` (P32b/P34/P35/P36, sleep rhythm, GTG, threads, structural, adherence).
- Jalons : `appendMilestoneDiscoveries` → `detectRecapMilestones` (`recapPeriodDetectDiscoveries.js:4008`, `recapMilestoneEngine.js:407`).
- Composition parallèle : `applyParallelTrajectoryComposition` via `p6Pipeline.js:177` → `disc_composed_parallel_trajectories`.
- `exerciseTrajectoryAnalysis` **n’émet pas** de `kind` `disc_*` : il alimente les métriques/prose de `disc_emergence` / `disc_exercise_progress` / consolidation.
- Statuts : **ACTIF** = câblé pipeline ; **CONDITIONNEL** = seuils / voix / opt-out ; **INACTIF** = alias/référence sans émission, ou drop éditorial systématique.

---

## Modules d’exploration (relations)

| Module | Fonction | Relations explorées |
|--------|----------|---------------------|
| `analyticalExploration.js:18` | `exploreVolumeChange` | Δ volume ↔ séances / reps/séance / répertoire / format |
| `analyticalExploration.js:108` | `exploreNearEqualSessions` | jours volume proche ↔ challenge share / muscles / sets / minutes / push-pull |
| `analyticalExploration.js:371–777` | `exploreCollectiveReturn(Flat)` | reprises co-occurrentes ↔ familles / muscles / cadence / episode cluster |
| `analyticalExploration.js:779` | `exploreDiscovery` | routeur : near_equal, collective_return, volume_shape |
| `phenomenonComposition.js:47` | `composeCollectiveReturnReading` | reprise vs confirmation, span, familles |
| `phenomenonComposition.js:281` | `composeVolumeFrequencyContentReading` | volume ↔ fréquence ↔ contenu (décomp symétrique) |
| `phenomenonComposition.js:376` | `composeRelativeConcentrationReading` | part locale mouvement vs part globale fenêtre |
| `phenomenonComposition.js:479` | `composeLoadProgressionPhase` | jalons charge → phase progression |
| `recapAnalyticalFindings.js:95+` | `buildVolumeDecompFinding`, adherence DOW, BW parallel, GTG coevo | findings profondeur (pas toujours `kind` carte) |
| `challengeFormatTimeAnalysis.js:47` | `exploreSameFormatTimeChange` | même format reps ↔ temps (early/late) |
| `programVariantContext.js:144` | `decomposeVariantMixChange` | mix variantes prescrites ↔ volume |
| `collectiveReview.js:100` | `reviewCollectively` | ré-exploration ciblée couverture/structure |

Aliases **INACTIF** dans `exploreDiscovery` : `disc_session_compare`, `disc_family_return` (jamais émis comme `kind`).

---

## Catalogue par domaine (JSON-ready)

### 1. Volume / fréquence

```json
[
  {"kind":"disc_volume_shape","producer":"detectDiscoveries","file":"src/utils/sport/recapPeriodDetectDiscoveries.js","line":556,"family":"volume_shape","trigger":"Forme du volume (sparité, rythme vs habitude, densification). Plusieurs branches voix/mois.","status":"CONDITIONNEL"},
  {"kind":"disc_density","producer":"detectDiscoveries","file":"src/utils/sport/recapPeriodDetectDiscoveries.js","line":464,"family":"density","trigger":"Densité reps/temps ou concentration temporelle du volume.","status":"CONDITIONNEL"},
  {"kind":"disc_peak_day","producer":"detectDiscoveries","file":"src/utils/sport/recapPeriodDetectDiscoveries.js","line":900,"family":"peak_day","trigger":"Journée pic de volume dans la fenêtre.","status":"CONDITIONNEL"},
  {"kind":"disc_composition_not_volume","producer":"detectDiscoveries","file":"src/utils/sport/recapPeriodDetectDiscoveries.js","line":1366,"family":"composition","trigger":"Aujourd’hui : volume/séance stable vs 7j → signal composition.","status":"CONDITIONNEL"},
  {"kind":"disc_anchor","producer":"detectDiscoveries","file":"src/utils/sport/recapPeriodDetectDiscoveries.js","line":1390,"family":"period_weight","trigger":"Poids de la fenêtre courte dans le mois (hors tautologie 30j).","status":"CONDITIONNEL"},
  {"kind":"disc_freq_continuity","producer":"detectDiscoveries","file":"src/utils/sport/recapPeriodDetectDiscoveries.js","line":1478,"family":"freq_span","trigger":"Continuité / régularité de fréquence sur span.","status":"CONDITIONNEL"},
  {"kind":"disc_vs_habit","producer":"detectDiscoveries","file":"src/utils/sport/recapPeriodDetectDiscoveries.js","line":1586,"family":"vs_habit","trigger":"Comparaison période vs habitude de rythme.","status":"CONDITIONNEL"},
  {"kind":"disc_comparable","producer":"detectDiscoveries","file":"src/utils/sport/recapPeriodDetectDiscoveries.js","line":1666,"family":"comparable","trigger":"Périodes comparables (baseline) pour lecture relative.","status":"CONDITIONNEL"},
  {"kind":"disc_calendar_rhythm","producer":"detectDiscoveries","file":"src/utils/sport/recapPeriodDetectDiscoveries.js","line":356,"family":"calendar_rhythm","trigger":"Répartition calendaire des jours actifs.","status":"CONDITIONNEL"},
  {"kind":"disc_rest_day","producer":"detectDiscoveries","file":"src/utils/sport/recapPeriodDetectDiscoveries.js","line":181,"family":"rest_day","trigger":"Jour de repos / absence d’activité dans contexte programme.","status":"CONDITIONNEL"},
  {"kind":"disc_best_month","producer":"detectDiscoveries","file":"src/utils/sport/recapPeriodDetectDiscoveries.js","line":2952,"family":"best_month","trigger":"Meilleur mois de volume sur historique long.","status":"CONDITIONNEL"},
  {"kind":"disc_monthly_volume_arc","producer":"buildMonthlyVolumeArcDiscoveries","file":"src/utils/sport/monthlyVolumeArcDiscoveries.js","line":473,"family":null,"trigger":"Arc mensuel peak→trough→rebound ; décomp fréquence/contenu. Appelé ~L2990 detectDiscoveries.","status":"CONDITIONNEL"},
  {"kind":"disc_running_gap","producer":"buildMonthlyVolumeArcDiscoveries","file":"src/utils/sport/monthlyVolumeArcDiscoveries.js","line":632,"family":null,"trigger":"Trous / absences de course dans l’arc volume.","status":"CONDITIONNEL"},
  {"kind":"disc_no_running","producer":"detectDiscoveries","file":"src/utils/sport/recapPeriodDetectDiscoveries.js","line":935,"family":"no_running","trigger":"Absence de course sur la fenêtre.","status":"CONDITIONNEL"},
  {"kind":"disc_quarter_profile","producer":"detectDiscoveries","file":"src/utils/sport/recapPeriodDetectDiscoveries.js","line":1519,"family":"quarter_profile","trigger":"Profil de volume/composition sur trimestre.","status":"CONDITIONNEL"},
  {"kind":"disc_quarter_arc","producer":"detectDiscoveries","file":"src/utils/sport/recapPeriodDetectDiscoveries.js","line":2552,"family":"quarter_profile","trigger":"Trajectoire/arc trimestriel.","status":"CONDITIONNEL"},
  {"kind":"disc_rhythm_streak","producer":"buildTrainingRhythmDiscoveries","file":"src/utils/sport/trainingRhythmDiscoveries.js","line":101,"family":null,"trigger":"Plus longue série de jours actifs.","status":"CONDITIONNEL"},
  {"kind":"disc_rhythm_gap","producer":"buildTrainingRhythmDiscoveries","file":"src/utils/sport/trainingRhythmDiscoveries.js","line":124,"family":null,"trigger":"Plus longue interruption entre jours actifs.","status":"CONDITIONNEL"},
  {"kind":"disc_rhythm_weekday","producer":"buildTrainingRhythmDiscoveries","file":"src/utils/sport/trainingRhythmDiscoveries.js","line":143,"family":null,"trigger":"Jour de semaine dominant parmi jours actifs.","status":"CONDITIONNEL"},
  {"kind":"disc_composed_volume_decomp","producer":"composeVolumeFrequencyContentReading + detectDiscoveries","file":"src/utils/sport/phenomenonComposition.js","line":361,"family":"volume_shape","trigger":"Carte composée : Δ volume = fréquence vs contenu. Également p7EightPeriodDossier:888.","status":"CONDITIONNEL"},
  {"kind":"disc_stimulus_mix","producer":"detectDiscoveries","file":"src/utils/sport/recapPeriodDetectDiscoveries.js","line":2795,"family":"stimulus_mix","trigger":"Mix de stimuli (renfo/cardio/etc.).","status":"CONDITIONNEL"},
  {"kind":"disc_cardio_strength","producer":"detectDiscoveries","file":"src/utils/sport/recapPeriodDetectDiscoveries.js","line":2835,"family":"cardio_strength","trigger":"Équilibre cardio vs force.","status":"CONDITIONNEL"},
  {"kind":"disc_steps_split","producer":"detectDiscoveries","file":"src/utils/sport/recapPeriodDetectDiscoveries.js","line":381,"family":"steps","trigger":"Garmin steps — nature now → split.","status":"CONDITIONNEL"},
  {"kind":"disc_steps_level","producer":"detectDiscoveries","file":"src/utils/sport/recapPeriodDetectDiscoveries.js","line":381,"family":"steps","trigger":"Garmin steps — nature trajectoire → level.","status":"CONDITIONNEL"},
  {"kind":"disc_kcal_profile","producer":"detectDiscoveries","file":"src/utils/sport/recapPeriodDetectDiscoveries.js","line":1499,"family":"kcal_profile","trigger":"Profil kcal Garmin ; souvent écarté methodology_limit en sélection.","status":"CONDITIONNEL"},
  {"kind":"disc_th_concentration_now","producer":"buildThreadDiscoveries→threadKind","file":"src/utils/sport/recapAnalysisThreads.js","line":27,"family":"th_concentration","trigger":"Fil concentration : fait (now).","status":"CONDITIONNEL"},
  {"kind":"disc_th_concentration_trajectory","producer":"buildThreadDiscoveries→threadKind","file":"src/utils/sport/recapAnalysisThreads.js","line":27,"family":"th_concentration","trigger":"Fil concentration : relation.","status":"CONDITIONNEL"},
  {"kind":"disc_th_concentration_journey","producer":"buildThreadDiscoveries→threadKind","file":"src/utils/sport/recapAnalysisThreads.js","line":27,"family":"th_concentration","trigger":"Fil concentration : transformation.","status":"CONDITIONNEL"},
  {"kind":"disc_th_rhythm_now","producer":"buildThreadDiscoveries→threadKind","file":"src/utils/sport/recapAnalysisThreads.js","line":27,"family":"th_rhythm","trigger":"Fil rythme volume.","status":"CONDITIONNEL"},
  {"kind":"disc_th_rhythm_trajectory","producer":"buildThreadDiscoveries→threadKind","file":"src/utils/sport/recapAnalysisThreads.js","line":27,"family":"th_rhythm","trigger":"Fil rythme relation.","status":"CONDITIONNEL"},
  {"kind":"disc_th_rhythm_journey","producer":"buildThreadDiscoveries→threadKind","file":"src/utils/sport/recapAnalysisThreads.js","line":27,"family":"th_rhythm","trigger":"Fil rythme transformation (6m/1y gated).","status":"CONDITIONNEL"},
  {"kind":"disc_th_continuity_now","producer":"buildThreadDiscoveries→threadKind","file":"src/utils/sport/recapAnalysisThreads.js","line":27,"family":"th_continuity","trigger":"Fil continuité fenêtre.","status":"CONDITIONNEL"},
  {"kind":"disc_th_continuity_trajectory","producer":"buildThreadDiscoveries→threadKind","file":"src/utils/sport/recapAnalysisThreads.js","line":27,"family":"th_continuity","trigger":"Fil continuité relation.","status":"CONDITIONNEL"},
  {"kind":"disc_th_continuity_journey","producer":"buildThreadDiscoveries→threadKind","file":"src/utils/sport/recapAnalysisThreads.js","line":27,"family":"th_continuity","trigger":"Fil continuité transformation.","status":"CONDITIONNEL"}
]
```

### 2. Trajectoire exercice

```json
[
  {"kind":"disc_emergence","producer":"detectDiscoveries (+buildExerciseTrajectory)","file":"src/utils/sport/recapPeriodDetectDiscoveries.js","line":1326,"family":"emergence","trigger":"Nouveaux / retours d’exercices ; prose via trajectoire mode emergence.","status":"CONDITIONNEL"},
  {"kind":"disc_exercise_progress","producer":"detectDiscoveries (+buildExerciseTrajectory)","file":"src/utils/sport/recapPeriodDetectDiscoveries.js","line":1748,"family":"exercise_progress","trigger":"Progression volume/perf d’un exercice sur fenêtre.","status":"CONDITIONNEL"},
  {"kind":"disc_exercise_base","producer":"detectDiscoveries","file":"src/utils/sport/recapPeriodDetectDiscoveries.js","line":1207,"family":"exercise_structure","trigger":"Exercices de base / structure du répertoire.","status":"CONDITIONNEL"},
  {"kind":"disc_exercise_share","producer":"detectDiscoveries","file":"src/utils/sport/recapPeriodDetectDiscoveries.js","line":1172,"family":"exercise_share","trigger":"Part d’un exercice ; fallback si composition relative absente.","status":"CONDITIONNEL"},
  {"kind":"disc_composed_relative_concentration","producer":"composeRelativeConcentrationReading / detectDiscoveries","file":"src/utils/sport/phenomenonComposition.js","line":432,"family":"exercise_share","trigger":"Concentration relative move vs global (ternaire L1171).","status":"CONDITIONNEL"},
  {"kind":"disc_format_consolidation","producer":"consolidationDiscoveryFromTrajectory / detectDiscoveries","file":"src/utils/sport/exerciseFormatConsolidation.js","line":714,"family":"format_consolidation","trigger":"Format de séance répété (consolidation/resume/load/decline, solidity≥0.55).","status":"CONDITIONNEL"},
  {"kind":"disc_composed_load_phase","producer":"composeLoadProgressionPhase / detectDiscoveries","file":"src/utils/sport/phenomenonComposition.js","line":553,"family":"progression","trigger":"Phase de progression de charge agrégée.","status":"CONDITIONNEL"},
  {"kind":"disc_composed_parallel_trajectories","producer":"applyParallelTrajectoryComposition","file":"src/utils/sport/parallelTrajectoryComposition.js","line":863,"family":null,"trigger":"Cluster ≥2 sujets storage distincts, même titre trajectoire → carte parallèle.","status":"CONDITIONNEL"},
  {"kind":"disc_near_equal_sessions","producer":"detectDiscoveries (+exploreNearEqualSessions)","file":"src/utils/sport/recapPeriodDetectDiscoveries.js","line":818,"family":"session_compare","trigger":"Jours volume proche ; exploration des différences.","status":"CONDITIONNEL"},
  {"kind":"disc_repertoire","producer":"detectDiscoveries","file":"src/utils/sport/recapPeriodDetectDiscoveries.js","line":1436,"family":"repertoire","trigger":"Taille / stabilité du répertoire de mouvements.","status":"CONDITIONNEL"},
  {"kind":"disc_repertoire_stability","producer":"narrativeCoherenceEngine.consolidateConclusions","file":"src/utils/sport/narrativeCoherenceEngine.js","line":198,"family":null,"trigger":"Fusion P6 : clé stable: → kind stabilité répertoire.","status":"CONDITIONNEL"},
  {"kind":"disc_family_fade","producer":"detectDiscoveries","file":"src/utils/sport/recapPeriodDetectDiscoveries.js","line":2893,"family":"family_fade","trigger":"Famille musculaire / mouvement en recul.","status":"CONDITIONNEL"},
  {"kind":"disc_structural_memory","producer":"detectDiscoveries","file":"src/utils/sport/recapPeriodDetectDiscoveries.js","line":2688,"family":"structural_memory","trigger":"Mémoire structurelle (retours / patterns long terme).","status":"CONDITIONNEL"},
  {"kind":"disc_freq_progress_high","producer":"composeProgramAdherenceDiscoveries","file":"src/utils/sport/recapProgramAdherenceDiscoveries.js","line":625,"family":"program_freq_progress","trigger":"Exposition élevée + progression trajectoire.","status":"CONDITIONNEL"},
  {"kind":"disc_freq_progress_low","producer":"composeProgramAdherenceDiscoveries","file":"src/utils/sport/recapProgramAdherenceDiscoveries.js","line":629,"family":"program_freq_progress","trigger":"Progression malgré exposition faible.","status":"CONDITIONNEL"},
  {"kind":"disc_freq_high_no_progress","producer":"composeProgramAdherenceDiscoveries","file":"src/utils/sport/recapProgramAdherenceDiscoveries.js","line":634,"family":"program_freq_progress","trigger":"Exposition haute sans progression.","status":"CONDITIONNEL"},
  {"kind":"disc_freq_decline_low_exposure","producer":"composeProgramAdherenceDiscoveries","file":"src/utils/sport/recapProgramAdherenceDiscoveries.js","line":639,"family":"program_freq_progress","trigger":"Recul + exposition faible coïncidents.","status":"CONDITIONNEL"},
  {"kind":"disc_th_series_now","producer":"buildThreadDiscoveries","file":"src/utils/sport/recapAnalysisThreads.js","line":27,"family":"th_series","trigger":"Fil série ; gate editorial souvent thread-stat.","status":"CONDITIONNEL"},
  {"kind":"disc_th_series_trajectory","producer":"buildThreadDiscoveries","file":"src/utils/sport/recapAnalysisThreads.js","line":27,"family":"th_series","trigger":"Fil série relation.","status":"CONDITIONNEL"},
  {"kind":"disc_th_series_journey","producer":"buildThreadDiscoveries","file":"src/utils/sport/recapAnalysisThreads.js","line":27,"family":"th_series","trigger":"Fil série journey ; drop fréquent editorialGate.","status":"CONDITIONNEL"},
  {"kind":"disc_th_repertoire_now","producer":"buildThreadDiscoveries","file":"src/utils/sport/recapAnalysisThreads.js","line":27,"family":"th_repertoire","trigger":"Fil répertoire fait.","status":"CONDITIONNEL"},
  {"kind":"disc_th_repertoire_trajectory","producer":"buildThreadDiscoveries","file":"src/utils/sport/recapAnalysisThreads.js","line":27,"family":"th_repertoire","trigger":"Fil répertoire relation.","status":"CONDITIONNEL"},
  {"kind":"disc_th_repertoire_journey","producer":"buildThreadDiscoveries","file":"src/utils/sport/recapAnalysisThreads.js","line":27,"family":"th_repertoire","trigger":"Fil répertoire transformation.","status":"CONDITIONNEL"},
  {"kind":"disc_variant_mix_shift","producer":"annotateTrajectoryWithProgramContext / programVariantContext","file":"src/utils/sport/programVariantContext.js","line":519,"family":null,"trigger":"Réétiquette si mix variantes prescrites change la thèse.","status":"CONDITIONNEL"}
]
```

### 3. Muscle

```json
[
  {"kind":"disc_muscle_now","producer":"detectDiscoveries","file":"src/utils/sport/recapPeriodDetectDiscoveries.js","line":762,"family":"muscle_now","trigger":"Répartition musculaire actuelle de la fenêtre.","status":"CONDITIONNEL"},
  {"kind":"disc_muscle_reorient","producer":"detectDiscoveries","file":"src/utils/sport/recapPeriodDetectDiscoveries.js","line":1000,"family":"muscle_shift","trigger":"Réorientation d’exposition musculaire.","status":"CONDITIONNEL"},
  {"kind":"disc_muscle_share_shift","producer":"detectDiscoveries","file":"src/utils/sport/recapPeriodDetectDiscoveries.js","line":2446,"family":"muscle_shift","trigger":"Décalage de parts musculaires période vs période.","status":"CONDITIONNEL"},
  {"kind":"disc_push_pull","producer":"detectDiscoveries","file":"src/utils/sport/recapPeriodDetectDiscoveries.js","line":1080,"family":"push_pull","trigger":"Ratio push/pull.","status":"CONDITIONNEL"},
  {"kind":"disc_pull_coverage","producer":"detectDiscoveries","file":"src/utils/sport/recapPeriodDetectDiscoveries.js","line":1039,"family":"push_pull","trigger":"Couverture pull insuffisante / asymétrie.","status":"CONDITIONNEL"},
  {"kind":"disc_ratio_structure","producer":"detectDiscoveries","file":"src/utils/sport/recapPeriodDetectDiscoveries.js","line":2501,"family":"ratios","trigger":"Structure de ratios musculaires.","status":"CONDITIONNEL"},
  {"kind":"disc_muscle_exposure_contrast","producer":"buildP32bMuscleDiscoveries","file":"src/utils/sport/recapMuscleP32bDiscoveries.js","line":25,"family":null,"trigger":"Contraste d’exposition (jours) dans W. Opt-out includeP32b.","status":"CONDITIONNEL"},
  {"kind":"disc_muscle_exposure_shift","producer":"buildP32bMuscleDiscoveries","file":"src/utils/sport/recapMuscleP32bDiscoveries.js","line":26,"family":null,"trigger":"Évolution W vs C si comparabilité solide.","status":"CONDITIONNEL"},
  {"kind":"disc_muscle_movement_structure","producer":"buildP32bMuscleDiscoveries","file":"src/utils/sport/recapMuscleP32bDiscoveries.js","line":27,"family":null,"trigger":"Structure push/pull explicite.","status":"CONDITIONNEL"},
  {"kind":"disc_muscle_plan_vs_actual","producer":"buildP32bMuscleDiscoveries","file":"src/utils/sport/recapMuscleP32bDiscoveries.js","line":28,"family":null,"trigger":"Écart plan vs réalisé récurrent (≥3).","status":"CONDITIONNEL"},
  {"kind":"disc_muscle_ledger_limits","producer":"buildP32bMuscleDiscoveries","file":"src/utils/sport/recapMuscleP32bDiscoveries.js","line":29,"family":null,"trigger":"methodology_limit ledger ; jamais pack principal.","status":"CONDITIONNEL"},
  {"kind":"disc_th_composition_now","producer":"buildThreadDiscoveries","file":"src/utils/sport/recapAnalysisThreads.js","line":27,"family":"th_composition","trigger":"Fil composition musculaire.","status":"CONDITIONNEL"},
  {"kind":"disc_th_composition_trajectory","producer":"buildThreadDiscoveries","file":"src/utils/sport/recapAnalysisThreads.js","line":27,"family":"th_composition","trigger":"Fil composition relation.","status":"CONDITIONNEL"},
  {"kind":"disc_th_composition_journey","producer":"buildThreadDiscoveries","file":"src/utils/sport/recapAnalysisThreads.js","line":27,"family":"th_composition","trigger":"Fil composition journey.","status":"CONDITIONNEL"},
  {"kind":"disc_th_pushPull_now","producer":"buildThreadDiscoveries","file":"src/utils/sport/recapAnalysisThreads.js","line":27,"family":"th_push_pull","trigger":"Fil push/pull fait.","status":"CONDITIONNEL"},
  {"kind":"disc_th_pushPull_trajectory","producer":"buildThreadDiscoveries","file":"src/utils/sport/recapAnalysisThreads.js","line":27,"family":"th_push_pull","trigger":"Fil push/pull relation.","status":"CONDITIONNEL"},
  {"kind":"disc_th_pushPull_journey","producer":"buildThreadDiscoveries","file":"src/utils/sport/recapAnalysisThreads.js","line":27,"family":"th_push_pull","trigger":"Fil push/pull journey.","status":"CONDITIONNEL"}
]
```

### 4. Programme

```json
[
  {"kind":"disc_program_practice","producer":"programPracticeCard","file":"src/utils/sport/plannedVsPerformedAssessment.js","line":367,"family":"program_practice","trigger":"Pratique historique vs plan (assessHistoricalPlans).","status":"CONDITIONNEL"},
  {"kind":"disc_plan_data_insufficient","producer":"composeProgramAdherenceDiscoveries","file":"src/utils/sport/recapProgramAdherenceDiscoveries.js","line":516,"family":"program_adherence","trigger":"Pas assez de snapshots plan figé.","status":"CONDITIONNEL"},
  {"kind":"disc_plan_follow_rate","producer":"composeProgramAdherenceDiscoveries","file":"src/utils/sport/recapProgramAdherenceDiscoveries.js","line":554,"family":"program_adherence","trigger":"Taux suivi plan ; skip si rate≥0.85.","status":"CONDITIONNEL"},
  {"kind":"disc_plan_recurring_skip","producer":"composeProgramAdherenceDiscoveries","file":"src/utils/sport/recapProgramAdherenceDiscoveries.js","line":572,"family":"program_adherence","trigger":"Exercice souvent prévu, rarement exécuté.","status":"CONDITIONNEL"},
  {"kind":"disc_offplan_pattern","producer":"composeProgramAdherenceDiscoveries","file":"src/utils/sport/recapProgramAdherenceDiscoveries.js","line":591,"family":"program_adherence","trigger":"Hors-plan répété sur jours figés.","status":"CONDITIONNEL"},
  {"kind":"disc_program_family_volume_decomposition","producer":"monthlyProgramComposition","file":"src/utils/sport/monthlyProgramComposition.js","line":549,"family":null,"trigger":"Décomp volume par familles de programme.","status":"CONDITIONNEL"},
  {"kind":"disc_session_day_realized_comparison","producer":"buildRecordedDaysComparisonCard","file":"src/utils/sport/structuralProgramDiscoveries.js","line":164,"family":null,"trigger":"Jours prévus vs réalisés.","status":"CONDITIONNEL"},
  {"kind":"disc_session_family_structure","producer":"composeStructuralProgramDiscoveries","file":"src/utils/sport/structuralProgramDiscoveries.js","line":363,"family":null,"trigger":"Structure familles de séance.","status":"CONDITIONNEL"},
  {"kind":"disc_session_family_variant","producer":"composeStructuralProgramDiscoveries","file":"src/utils/sport/structuralProgramDiscoveries.js","line":436,"family":null,"trigger":"Si familyCount≥2 → variante structure.","status":"CONDITIONNEL"},
  {"kind":"disc_adherence_targeted_omission","producer":"composeStructuralProgramDiscoveries","file":"src/utils/sport/structuralProgramDiscoveries.js","line":504,"family":null,"trigger":"Omission ciblée d’exercices prescrits.","status":"CONDITIONNEL"},
  {"kind":"disc_adherence_recurring_omission","producer":"composeStructuralProgramDiscoveries","file":"src/utils/sport/structuralProgramDiscoveries.js","line":552,"family":null,"trigger":"Omissions récurrentes.","status":"CONDITIONNEL"},
  {"kind":"disc_program_revision_structural","producer":"buildP34RevisionDiscoveries","file":"src/utils/sport/recapProgramRevisionP34.js","line":24,"family":null,"trigger":"Révision structurelle du plan. Opt-out includeP34.","status":"CONDITIONNEL"},
  {"kind":"disc_program_revision_frequency","producer":"buildP34RevisionDiscoveries","file":"src/utils/sport/recapProgramRevisionP34.js","line":25,"family":null,"trigger":"Shift fréquence planifiée.","status":"CONDITIONNEL"},
  {"kind":"disc_program_revision_exercise_churn","producer":"buildP34RevisionDiscoveries","file":"src/utils/sport/recapProgramRevisionP34.js","line":26,"family":null,"trigger":"Churn d’exercices au moment révision.","status":"CONDITIONNEL"},
  {"kind":"disc_program_revision_before_after_obs","producer":"buildP34RevisionDiscoveries","file":"src/utils/sport/recapProgramRevisionP34.js","line":27,"family":null,"trigger":"Observation avant/après révision.","status":"CONDITIONNEL"},
  {"kind":"disc_program_revision_insufficient","producer":"buildP34RevisionDiscoveries","file":"src/utils/sport/recapProgramRevisionP34.js","line":28,"family":null,"trigger":"Données insuffisantes pour lire la révision.","status":"CONDITIONNEL"},
  {"kind":"disc_program_revision_journal_limit","producer":"buildP34RevisionDiscoveries","file":"src/utils/sport/recapProgramRevisionP34.js","line":29,"family":null,"trigger":"Limite journal / couverture.","status":"CONDITIONNEL"},
  {"kind":"disc_p36_weekday_regularity","producer":"buildP36Discoveries","file":"src/utils/sport/recapP36Kinds.js","line":7,"family":null,"trigger":"Régularité weekday. Opt-out includeP36.","status":"CONDITIONNEL"},
  {"kind":"disc_p36_weekday_volume","producer":"buildP36Discoveries","file":"src/utils/sport/recapP36Kinds.js","line":8,"family":null,"trigger":"Volume par weekday.","status":"CONDITIONNEL"},
  {"kind":"disc_p36_freq_vs_volume_weekday","producer":"buildP36Discoveries","file":"src/utils/sport/recapP36Kinds.js","line":9,"family":null,"trigger":"Fréquence ≠ volume weekday.","status":"CONDITIONNEL"},
  {"kind":"disc_p36_exercise_dominant_freq","producer":"buildP36Discoveries","file":"src/utils/sport/recapP36Kinds.js","line":10,"family":null,"trigger":"Exercice dominant en fréquence.","status":"CONDITIONNEL"},
  {"kind":"disc_p36_exercise_dominant_volume","producer":"buildP36Discoveries","file":"src/utils/sport/recapP36Kinds.js","line":11,"family":null,"trigger":"Exercice dominant en volume.","status":"CONDITIONNEL"},
  {"kind":"disc_p36_habit_stability_weeks","producer":"buildP36Discoveries","file":"src/utils/sport/recapP36Kinds.js","line":12,"family":null,"trigger":"Stabilité d’habitude multi-semaines.","status":"CONDITIONNEL"},
  {"kind":"disc_p36_proven_adherence_weekday","producer":"buildP36Discoveries","file":"src/utils/sport/recapP36Kinds.js","line":13,"family":null,"trigger":"Adhérence prouvée par weekday.","status":"CONDITIONNEL"}
]
```

### 5. Collectif

```json
[
  {"kind":"disc_collective_return","producer":"detectDiscoveries (+exploreCollectiveReturn+composeCollectiveReturnReading)","file":"src/utils/sport/recapPeriodDetectDiscoveries.js","line":3548,"family":"repertoire","trigger":"Reprises collectives co-occurrentes (episode ledger).","status":"CONDITIONNEL"}
]
```

### 6. Sommeil / Garmin / GTG / challenge (+ P7 couche)

```json
[
  {"kind":"disc_sleep_night","producer":"detectDiscoveries","file":"src/utils/sport/recapPeriodDetectDiscoveries.js","line":1827,"family":"sleep_night","trigger":"Nuit individuelle liée à la fenêtre.","status":"CONDITIONNEL"},
  {"kind":"disc_sleep_volume_abstain","producer":"detectDiscoveries","file":"src/utils/sport/recapPeriodDetectDiscoveries.js","line":1904,"family":"sleep_volume","trigger":"Abstention explicite association sommeil×volume.","status":"CONDITIONNEL"},
  {"kind":"disc_sleep_volume","producer":"detectDiscoveries","file":"src/utils/sport/recapPeriodDetectDiscoveries.js","line":1949,"family":"sleep_volume","trigger":"Association sommeil × volume.","status":"CONDITIONNEL"},
  {"kind":"disc_sleep_month","producer":"detectDiscoveries","file":"src/utils/sport/recapPeriodDetectDiscoveries.js","line":2001,"family":"sleep_month","trigger":"Agrégat sommeil mensuel.","status":"CONDITIONNEL"},
  {"kind":"disc_sleep_week","producer":"detectDiscoveries","file":"src/utils/sport/recapPeriodDetectDiscoveries.js","line":2024,"family":"sleep_week","trigger":"Agrégat sommeil hebdo.","status":"CONDITIONNEL"},
  {"kind":"disc_sleep_deep","producer":"detectDiscoveries","file":"src/utils/sport/recapPeriodDetectDiscoveries.js","line":2047,"family":"sleep_deep","trigger":"Sommeil profond.","status":"CONDITIONNEL"},
  {"kind":"disc_sleep_assoc","producer":"detectDiscoveries","file":"src/utils/sport/recapPeriodDetectDiscoveries.js","line":2062,"family":"sleep_assoc","trigger":"Association générique (2 sites L2062/L2400).","status":"CONDITIONNEL"},
  {"kind":"disc_sleep_architecture","producer":"detectDiscoveries","file":"src/utils/sport/recapPeriodDetectDiscoveries.js","line":2115,"family":"sleep_architecture","trigger":"Architecture des phases.","status":"CONDITIONNEL"},
  {"kind":"disc_sleep_efficiency","producer":"detectDiscoveries","file":"src/utils/sport/recapPeriodDetectDiscoveries.js","line":2131,"family":"sleep_efficiency","trigger":"Efficacité sommeil.","status":"CONDITIONNEL"},
  {"kind":"disc_sleep_combo","producer":"detectDiscoveries","file":"src/utils/sport/recapPeriodDetectDiscoveries.js","line":2146,"family":"sleep_combo","trigger":"Combo multi-axes sommeil.","status":"CONDITIONNEL"},
  {"kind":"disc_sleep_family","producer":"detectDiscoveries","file":"src/utils/sport/recapPeriodDetectDiscoveries.js","line":2168,"family":"sleep_family","trigger":"Famille de corrélations sommeil.","status":"CONDITIONNEL"},
  {"kind":"disc_sleep_zones","producer":"detectDiscoveries","file":"src/utils/sport/recapPeriodDetectDiscoveries.js","line":2188,"family":"sleep_zones","trigger":"Zones horaires / bandes.","status":"CONDITIONNEL"},
  {"kind":"disc_sleep_delayed","producer":"detectDiscoveries","file":"src/utils/sport/recapPeriodDetectDiscoveries.js","line":2217,"family":"sleep_delayed","trigger":"Retard de phase.","status":"CONDITIONNEL"},
  {"kind":"disc_sleep_load","producer":"detectDiscoveries","file":"src/utils/sport/recapPeriodDetectDiscoveries.js","line":2236,"family":"sleep_load","trigger":"Charge × sommeil.","status":"CONDITIONNEL"},
  {"kind":"disc_sleep_intensity","producer":"detectDiscoveries","file":"src/utils/sport/recapPeriodDetectDiscoveries.js","line":2251,"family":"sleep_intensity","trigger":"Intensité × sommeil.","status":"CONDITIONNEL"},
  {"kind":"disc_sleep_cardio","producer":"detectDiscoveries","file":"src/utils/sport/recapPeriodDetectDiscoveries.js","line":2266,"family":"sleep_cardio","trigger":"Cardio × sommeil.","status":"CONDITIONNEL"},
  {"kind":"disc_sleep_perf","producer":"detectDiscoveries","file":"src/utils/sport/recapPeriodDetectDiscoveries.js","line":2285,"family":"sleep_perf","trigger":"Perf × sommeil.","status":"CONDITIONNEL"},
  {"kind":"disc_sleep_rpe","producer":"detectDiscoveries","file":"src/utils/sport/recapPeriodDetectDiscoveries.js","line":2304,"family":"sleep_rpe","trigger":"RPE × sommeil.","status":"CONDITIONNEL"},
  {"kind":"disc_sleep_freq","producer":"detectDiscoveries","file":"src/utils/sport/recapPeriodDetectDiscoveries.js","line":2333,"family":"sleep_freq","trigger":"Semaines bien dormies ↔ jours actifs.","status":"CONDITIONNEL"},
  {"kind":"disc_sleep_quarter","producer":"detectDiscoveries","file":"src/utils/sport/recapPeriodDetectDiscoveries.js","line":2365,"family":"sleep_quarter","trigger":"Sommeil sur trimestre.","status":"CONDITIONNEL"},
  {"kind":"disc_sleep_j2","producer":"detectDiscoveries","file":"src/utils/sport/recapPeriodDetectDiscoveries.js","line":2380,"family":"sleep_j2","trigger":"Effet J+2.","status":"CONDITIONNEL"},
  {"kind":"disc_rest_assoc","producer":"detectDiscoveries","file":"src/utils/sport/recapPeriodDetectDiscoveries.js","line":2415,"family":"rest_assoc","trigger":"Association jours repos.","status":"CONDITIONNEL"},
  {"kind":"disc_sleep_rhythm_habit","producer":"rhythmFact","file":"src/utils/sport/sleepRhythmAnalysis.js","line":287,"family":"sleep_rhythm","trigger":"Profil rythme level≥3.","status":"CONDITIONNEL"},
  {"kind":"disc_sleep_rhythm_obs","producer":"rhythmFact","file":"src/utils/sport/sleepRhythmAnalysis.js","line":302,"family":"sleep_rhythm","trigger":"Observation rythme level≤2.","status":"CONDITIONNEL"},
  {"kind":"disc_sleep_regularity","producer":"regularityCard","file":"src/utils/sport/sleepRhythmAnalysis.js","line":330,"family":"sleep_regularity","trigger":"IQR coucher stable ou irrégulier.","status":"CONDITIONNEL"},
  {"kind":"disc_sleep_reference","producer":"referenceCard","file":"src/utils/sport/sleepRhythmAnalysis.js","line":357,"family":"sleep_reference","trigger":"Repère tardif vs plage classique.","status":"CONDITIONNEL"},
  {"kind":"disc_sleep_weekend","producer":"weekendCard","file":"src/utils/sport/sleepRhythmAnalysis.js","line":382,"family":"sleep_weekend","trigger":"Décalage week-end.","status":"CONDITIONNEL"},
  {"kind":"disc_sleep_drift","producer":"driftCard","file":"src/utils/sport/sleepRhythmAnalysis.js","line":434,"family":"sleep_drift","trigger":"Dérive coucher/lever sur période.","status":"CONDITIONNEL"},
  {"kind":"disc_sleep_tolerance","producer":"toleranceCard","file":"src/utils/sport/sleepRhythmAnalysis.js","line":466,"family":"sleep_tolerance","trigger":"Volume séances après coucher tardif vs bande.","status":"CONDITIONNEL"},
  {"kind":"disc_gtg_unplanned_now","producer":"buildGtgUnplannedDiscoveries","file":"src/utils/sport/recapGtgUnplannedReading.js","line":237,"family":"gtg","trigger":"GTG hors plan — maintenant.","status":"CONDITIONNEL"},
  {"kind":"disc_gtg_unplanned_role","producer":"buildGtgUnplannedDiscoveries","file":"src/utils/sport/recapGtgUnplannedReading.js","line":309,"family":"gtg","trigger":"Rôle du GTG unplanned.","status":"CONDITIONNEL"},
  {"kind":"disc_gtg_unplanned_progress","producer":"buildGtgUnplannedDiscoveries","file":"src/utils/sport/recapGtgUnplannedReading.js","line":468,"family":"gtg","trigger":"Progression volume GTG early→late.","status":"CONDITIONNEL"},
  {"kind":"disc_p35_gtg_coexistence","producer":"buildP35Discoveries","file":"src/utils/sport/recapP35Kinds.js","line":7,"family":null,"trigger":"GTG + classique le même jour. Opt-out includeP35.","status":"CONDITIONNEL"},
  {"kind":"disc_p35_gtg_movement_share","producer":"buildP35Discoveries","file":"src/utils/sport/recapP35Kinds.js","line":8,"family":null,"trigger":"Part mouvements GTG.","status":"CONDITIONNEL"},
  {"kind":"disc_p35_gtg_outside_classic","producer":"buildP35Discoveries","file":"src/utils/sport/recapP35Kinds.js","line":9,"family":null,"trigger":"GTG hors journée classique.","status":"CONDITIONNEL"},
  {"kind":"disc_p35_gap_nature","producer":"buildP35Discoveries","file":"src/utils/sport/recapP35Kinds.js","line":10,"family":null,"trigger":"Nature des écarts plan.","status":"CONDITIONNEL"},
  {"kind":"disc_p35_feedback_difficulte","producer":"buildP35Discoveries","file":"src/utils/sport/recapP35Kinds.js","line":11,"family":null,"trigger":"Feedback difficulté (conditionnel data).","status":"CONDITIONNEL"},
  {"kind":"disc_p35_cross_gtg_difficulte","producer":"buildP35Discoveries","file":"src/utils/sport/recapP35Kinds.js","line":12,"family":null,"trigger":"Croisement GTG × difficulté.","status":"CONDITIONNEL"},
  {"kind":"disc_challenge_format_time","producer":"exploreSameFormatTimeChange","file":"src/utils/sport/challengeFormatTimeAnalysis.js","line":109,"family":"challenge_format_time","trigger":"Même format reps : temps early vs late.","status":"CONDITIONNEL"},
  {"kind":"disc_p7_adaptive_regularity","producer":"p7SportingLayer","file":"src/utils/sport/p7SportingLayer.js","line":667,"family":null,"trigger":"Implication régularité adaptive P7.","status":"CONDITIONNEL"},
  {"kind":"disc_p7_practice_projection","producer":"p7SportingLayer","file":"src/utils/sport/p7SportingLayer.js","line":716,"family":null,"trigger":"Projection conditionnelle continuité.","status":"CONDITIONNEL"},
  {"kind":"disc_p7_recovery_context","producer":"p7SportingLayer","file":"src/utils/sport/p7SportingLayer.js","line":762,"family":null,"trigger":"Contexte récupération P7.","status":"CONDITIONNEL"},
  {"kind":"disc_p7_program_frequency_scenario","producer":"p7SportingLayer","file":"src/utils/sport/p7SportingLayer.js","line":815,"family":null,"trigger":"Scénario fréquence programme.","status":"CONDITIONNEL"},
  {"kind":"disc_p7_behavioral_intelligence","producer":"p7SportingLayer","file":"src/utils/sport/p7SportingLayer.js","line":895,"family":null,"trigger":"Épisode comportemental P7.","status":"CONDITIONNEL"},
  {"kind":"disc_p7_nutrition_coverage","producer":"recapPeriodDiscoveries","file":"src/utils/sport/recapPeriodDiscoveries.js","line":581,"family":null,"trigger":"Couverture nutrition P7.","status":"CONDITIONNEL"}
]
```

### 7. Jalons (`family: ms_*`)

Producteur : `detectRecapMilestones` + helpers `push*` dans `recapMilestoneEngine.js`.

| kind | line | family | trigger (bref) | status |
|------|------|--------|----------------|--------|
| disc_ms_first_session | 438 | ms_first | 1ʳᵉ séance historique | CONDITIONNEL |
| disc_ms_first_exercise | 472 | ms_first | 1ʳᵉ fois exercice | CONDITIONNEL |
| disc_ms_first_run | 497 | ms_first | 1ʳᵉ course | CONDITIONNEL |
| disc_ms_return_run | 521 | ms_return | Retour course | CONDITIONNEL |
| disc_ms_return | 689 | ms_return | Retour exercice après gap | CONDITIONNEL |
| disc_ms_return_gtg | 746/767 | ms_return | Retour GTG | CONDITIONNEL |
| disc_ms_day_volume | 786 | ms_threshold | Seuil volume journalier | CONDITIONNEL |
| disc_ms_first_hour | 805 | ms_first | 1ʳᵉ heure cumulée | CONDITIONNEL |
| disc_ms_cumul | 836 | ms_threshold | Seuil cumul reps | CONDITIONNEL |
| disc_ms_sessions | 876 | ms_threshold | Seuil séances | CONDITIONNEL |
| disc_ms_km | 912 | ms_threshold | Seuil km | CONDITIONNEL |
| disc_ms_hours | 957 | ms_threshold | Seuil heures | CONDITIONNEL |
| disc_ms_pr_consolidated | 1008 | ms_pr | PR consolidé | CONDITIONNEL |
| disc_ms_pr | 1036 | ms_pr | PR reps | CONDITIONNEL |
| disc_ms_week_freq | 1086 | ms_freq | Fréquence semaine record | CONDITIONNEL |
| disc_ms_weight | 1106+ | ms_weight | Poids corporel (grains) | CONDITIONNEL |
| disc_ms_goal | 1248 | ms_goal | Objectif générique | CONDITIONNEL |
| disc_ms_pr_density | 1313 | ms_pr | PR densité | CONDITIONNEL |
| disc_ms_pr_pace | 1339 | ms_pr | PR allure | CONDITIONNEL |
| disc_ms_sleep_combo | 1414 | ms_combo | Combo jalon × nuit | CONDITIONNEL |
| disc_ms_regime | 1484 | ms_regime | Régime / phase | CONDITIONNEL |
| disc_ms_mix_shift | 1599 | ms_transform | Shift mix | CONDITIONNEL |
| disc_ms_return_durable | 1671 | ms_return | Retour durable | CONDITIONNEL |
| disc_ms_first_load | 1739 | ms_first | 1ʳᵉ charge | CONDITIONNEL |
| disc_ms_pr_load | 1759 | ms_pr | PR charge | CONDITIONNEL |
| disc_ms_goal_run | 1803 | ms_goal | Objectif course | CONDITIONNEL |
| disc_ms_goal_weight | 1849 | ms_goal | Objectif poids | CONDITIONNEL |
| disc_ms_event_combo | 1961 | ms_combo | Combo multi-événements | CONDITIONNEL |

### 8. Structurel / pending / non-`disc_` annexes

```json
[
  {"kind":"disc_pending_session","producer":"detectDiscoveries","file":"src/utils/sport/recapPeriodDetectDiscoveries.js","line":234,"family":"pending","trigger":"Séance du jour non démarrée / pending.","status":"CONDITIONNEL"},
  {"kind":"disc_pending_context","producer":"detectDiscoveries","file":"src/utils/sport/recapPeriodDetectDiscoveries.js","line":290,"family":"pending_context","trigger":"Contexte pending (plan du jour).","status":"CONDITIONNEL"}
]
```

**Annexes même pipeline sans préfixe `disc_`** (hors catalogue `disc_*` strict) : `session_work_comparison` L3182, `unusual_session_decomposition` L3223, `resistance_progression` L3243 — family `session_demand` / `exercise_progress`.

### INACTIF / non-producteurs

| kind | raison |
|------|--------|
| disc_session_compare, disc_family_return | aliases `exploreDiscovery` seulement |
| disc_th_*sleepPlacement*, disc_th_*sleepRegularity*, disc_th_*sleepLink* | THREADS définis ; sleepPlacement souvent rewrite/drop `thread-stat` |
| disc_p7_objective_advice | référencé contrat P8, pas d’émetteur `kind:` trouvé |
| disc_vs_prev, disc_today, disc_x, disc_trajectory (comme kind carte) | tests / sélection / liste P7, pas d’émission `kind:` producteur |
| disc_ms_resistance | regex filtre seulement (`detectDiscoveries` L3703) |

---

## Liste machine (kinds distincts émis)

```json
["disc_adherence_recurring_omission","disc_adherence_targeted_omission","disc_anchor","disc_best_month","disc_calendar_rhythm","disc_cardio_strength","disc_challenge_format_time","disc_collective_return","disc_comparable","disc_composed_load_phase","disc_composed_parallel_trajectories","disc_composed_relative_concentration","disc_composed_volume_decomp","disc_composition_not_volume","disc_density","disc_emergence","disc_exercise_base","disc_exercise_progress","disc_exercise_share","disc_family_fade","disc_format_consolidation","disc_freq_continuity","disc_freq_decline_low_exposure","disc_freq_high_no_progress","disc_freq_progress_high","disc_freq_progress_low","disc_gtg_unplanned_now","disc_gtg_unplanned_progress","disc_gtg_unplanned_role","disc_kcal_profile","disc_monthly_volume_arc","disc_ms_cumul","disc_ms_day_volume","disc_ms_event_combo","disc_ms_first_exercise","disc_ms_first_hour","disc_ms_first_load","disc_ms_first_run","disc_ms_first_session","disc_ms_goal","disc_ms_goal_run","disc_ms_goal_weight","disc_ms_hours","disc_ms_km","disc_ms_mix_shift","disc_ms_pr","disc_ms_pr_consolidated","disc_ms_pr_density","disc_ms_pr_load","disc_ms_pr_pace","disc_ms_regime","disc_ms_return","disc_ms_return_durable","disc_ms_return_gtg","disc_ms_return_run","disc_ms_sessions","disc_ms_sleep_combo","disc_ms_week_freq","disc_ms_weight","disc_muscle_exposure_contrast","disc_muscle_exposure_shift","disc_muscle_ledger_limits","disc_muscle_movement_structure","disc_muscle_now","disc_muscle_plan_vs_actual","disc_muscle_reorient","disc_muscle_share_shift","disc_near_equal_sessions","disc_no_running","disc_offplan_pattern","disc_p35_cross_gtg_difficulte","disc_p35_feedback_difficulte","disc_p35_gap_nature","disc_p35_gtg_coexistence","disc_p35_gtg_movement_share","disc_p35_gtg_outside_classic","disc_p36_exercise_dominant_freq","disc_p36_exercise_dominant_volume","disc_p36_freq_vs_volume_weekday","disc_p36_habit_stability_weeks","disc_p36_proven_adherence_weekday","disc_p36_weekday_regularity","disc_p36_weekday_volume","disc_p7_adaptive_regularity","disc_p7_behavioral_intelligence","disc_p7_nutrition_coverage","disc_p7_practice_projection","disc_p7_program_frequency_scenario","disc_p7_recovery_context","disc_peak_day","disc_pending_context","disc_pending_session","disc_plan_data_insufficient","disc_plan_follow_rate","disc_plan_recurring_skip","disc_program_family_volume_decomposition","disc_program_practice","disc_program_revision_before_after_obs","disc_program_revision_exercise_churn","disc_program_revision_frequency","disc_program_revision_insufficient","disc_program_revision_journal_limit","disc_program_revision_structural","disc_pull_coverage","disc_push_pull","disc_quarter_arc","disc_quarter_profile","disc_ratio_structure","disc_repertoire","disc_repertoire_stability","disc_rest_assoc","disc_rest_day","disc_rhythm_gap","disc_rhythm_streak","disc_rhythm_weekday","disc_running_gap","disc_session_day_realized_comparison","disc_session_family_structure","disc_session_family_variant","disc_sleep_architecture","disc_sleep_assoc","disc_sleep_cardio","disc_sleep_combo","disc_sleep_deep","disc_sleep_delayed","disc_sleep_drift","disc_sleep_efficiency","disc_sleep_family","disc_sleep_freq","disc_sleep_intensity","disc_sleep_j2","disc_sleep_load","disc_sleep_month","disc_sleep_night","disc_sleep_perf","disc_sleep_quarter","disc_sleep_reference","disc_sleep_regularity","disc_sleep_rhythm_habit","disc_sleep_rhythm_obs","disc_sleep_rpe","disc_sleep_tolerance","disc_sleep_volume","disc_sleep_volume_abstain","disc_sleep_week","disc_sleep_weekend","disc_sleep_zones","disc_steps_level","disc_steps_split","disc_stimulus_mix","disc_structural_memory","disc_th_composition_journey","disc_th_composition_now","disc_th_composition_trajectory","disc_th_concentration_journey","disc_th_concentration_now","disc_th_concentration_trajectory","disc_th_continuity_journey","disc_th_continuity_now","disc_th_continuity_trajectory","disc_th_pushPull_journey","disc_th_pushPull_now","disc_th_pushPull_trajectory","disc_th_repertoire_journey","disc_th_repertoire_now","disc_th_repertoire_trajectory","disc_th_rhythm_journey","disc_th_rhythm_now","disc_th_rhythm_trajectory","disc_th_series_journey","disc_th_series_now","disc_th_series_trajectory","disc_variant_mix_shift","disc_volume_shape","disc_vs_habit"]
```

**~160 kinds distincts émis** (+ familles `ms_*` / `th_*` / opt-outs P32b–P36). Presque tous **CONDITIONNEL** (seuils données/voix) ; pipeline d’appel **ACTIF** par défaut sauf flags `includeP3*`.
