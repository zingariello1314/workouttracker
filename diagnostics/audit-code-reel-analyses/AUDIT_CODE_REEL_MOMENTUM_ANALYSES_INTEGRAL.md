# Autopsie technique et fonctionnelle — Momentum Analyses

**Nature :** documentation rétro-ingénierie fondée sur le **code exécutable** (pas sur les rapports de mission).  
**Révision inspectée :** `3e8cf38f` (2026-12-09)  
**Périmètre :** analyses sportives / Récapitulatif musculaire / huit horizons.  
**Contrainte :** aucun développement, aucune correction, aucune mutation de données.

---

## Comment lire ce document

- **CODE CONFIRMÉ** — comportement lu dans le code et ses appels.  
- **EXÉCUTION CONFIRMÉE** — observé dans un rejeu/test nommé.  
- **TESTÉ** — contrat couvert par des tests identifiés.  
- **PARTIEL** — implémenté sous conditions.  
- **INACTIF** — code présent, hors chemin actif étudié.  
- **NON VÉRIFIÉ** — lecture insuffisante.  
- **INFÉRENCE** — plausible, non démontré.  
- **HISTORIQUE SEULEMENT** — archives / anciens chemins.

Les références `fichier:Ldébut-Lfin` correspondent à la révision ci-dessus.

**Version documentaire :** 1.1 (pipeline UI + scores + traces + sources + producteurs par domaine)  
**Annexes :**
- `ANNEXE_V1_1_PIPELINE_UI_ET_SCORES.md` ← chemin produit exact + poids sélection
- `ANNEXE_V1_1_SOURCES_SNAPSHOT_ET_PROVENANCE.md` ← snapshotJson / sideJson / A·B·C·D
- `ANNEXE_V1_1_PRODUCTEURS_PAR_DOMAINE.md` ← catalogue ~160 kinds × producteur × fichier:ligne
- `INVENTAIRE_MOTEURS_ET_PRODUCTEURS.json`
- `INVENTAIRE_KINDS_BRUT.json`
- `CARTE_ARCHITECTURE_ET_DEPENDANCES.md`
- `DICTIONNAIRE_TRACES_CLAIMS_ET_EXPORTS.md`
- `MATRICE_CAPACITES_ET_COUVERTURE.md`
- `REGISTRE_LIMITES_CODE_REEL.md`

---

# 1. Périmètre et méthode

### Méthode

1. Cartographie graft (`graft_repo_map`, `graft_find_code`, `graft_trace_calls`, `graft_file_api`, `graft_find_all`).  
2. Extraction exhaustive des littéraux `kind: 'disc_…'` hors `__tests__` (279 fichiers production sous `src/utils/sport`, **117 kinds** distincts).  
3. Lecture des pivots : `buildPeriodDiscoveryBundle`, `detectDiscoveries`, `applyP6`, `selectCollectively`, `insightsFromP6`, `claimFromDiscovery`, worker adaptatif.  
4. Croisement avec artefacts de rejeu locaux (`diagnostics/m3-final-acceptance/`) **sans les traiter comme spécification**.

### Ce qui n’est pas une source de vérité

Rapports M3, matrices de complétude, prompts historiques, noms de fichiers marketing. Ils peuvent seulement orienter une recherche, jamais fonder une affirmation.

### Exhaustivité honnête

Ce livrable documente le **cœur actif** du pipeline et un inventaire machine des kinds. Certains producteurs secondaires (sous-branches de `detectDiscoveries` ~4000 lignes, couches P7/P8 périphériques) sont décrits à granularité famille avec sites de code ; une lecture ligne-à-ligne de chaque branche n’est pas prétendue complète dans la première livraison — voir §28 et `REGISTRE_LIMITES`.

---

# 2. Révision du dépôt et état du code

| Élément | Valeur |
|---|---|
| HEAD inspecté | `3e8cf38f` |
| Hub graphe | `src/utils/sport` (~865 fichiers utils, hub `buildPeriodDiscoveryBundle` ~60 callers) |
| Worker analyses | `src/workers/recapAdaptiveInsights.worker.js` — **ACTIF** (CODE CONFIRMÉ) |
| Export lourd | `**/eight-period-export.json` via Git LFS |

---

# 3. Synthèse de l’architecture réelle

## Chaîne observée (CODE CONFIRMÉ)

```
RecapTab
  → resolveRecapPeriodWindow
  → useRecapTabMetrics.runFor
  → requestAdaptiveInsightsViaWorker   ※ PAS de fallback main-thread si worker KO
    → recapAdaptiveInsights.worker
      → computeRecapPeriodWorkerBundle
        → muscle/assessment/enrichment
        → computeAdaptiveInsightsPayload
          → buildComposedInterpretationPipeline
          → buildPeriodDiscoveryBundle → applyP6
          → buildAdaptiveRecapInsights → insightsFromP6
  → publication UI (insightsPublication.status = 'ready')
```

**CODE CONFIRMÉ (v1.1) :** caller unique du hook = `RecapTab` ; `DashboardSportPeriodInsights` affiche des stats mais **n’appelle pas** ce pipeline P6.  
Détails scores/seuils : `ANNEXE_V1_1_PIPELINE_UI_ET_SCORES.md`.

## Schéma des objets (présents dans le chemin actif)

| Objet | Rôle réel | Module pivot |
|---|---|---|
| Snapshot | Agrégat reps/weights/setLogs/endurance/program/garmin/nameMap | passé en opts worker / `buildPeriodDiscoveryBundle` |
| Catalog / baselines | Séances normalisées + références exercice | `recapPersonalBaselines.js` |
| Discovery | Candidat typé `kind` + title/body/metrics/weights | `detectDiscoveries`, milestones, … |
| Claim | Assertion structurée + proof | `analyticalClaim.js` `claimFromDiscovery` |
| Row P6 | Discovery wrappée + dispositions | `p6Pipeline.js` `wrap` / `applyP6` |
| Insights | Colonnes publiables + réserve | `p6Publication.js` `insightsFromP6` |
| Memory | Décisions de familiarité / priorité | `analyticalMemory.js` (lu dans `selectCollectively`) |

---

# 4. Inventaire des modules (cœur)

> Tableau non exhaustif de **tous** les 489 fichiers sous `src/utils/sport` ; focus sur les hubs du chemin actif.

| Fichier | Fonctions clés | Responsabilité | État |
|---|---|---|---|
| `recapPeriodDiscoveries.js:L109-L1013` | `buildPeriodDiscoveryBundle` | Orchestration période | ACTIF |
| `recapPeriodDiscoveries.js:L1020-L1206` | `buildPeriodDiscoveryBundleAsync` | Variante coopérative | ACTIF |
| `recapPeriodDetectDiscoveries.js:L147-L4006` | `detectDiscoveries` | Mega-producteur de kinds | ACTIF |
| `recapPeriodDetectDiscoveries.js:L4008-L4097` | `appendMilestoneDiscoveries` | Jalons | ACTIF |
| `recapMilestoneEngine.js` | `detectRecapMilestones`, `collectRunTimeline` | Jalons km/sessions/PR/… | ACTIF |
| `p6Pipeline.js:L64-L421` | `applyP6` | Pipeline post-détection | ACTIF |
| `p6Publication.js:L266+` | `insightsFromP6` | Projection UI | ACTIF |
| `collectiveSelection.js:L236-L469` | `selectCollectively` | Priorité / réserve | ACTIF |
| `collectiveReview.js:L100+` | `reviewCollectively` | Revue collective | ACTIF |
| `narrativeCoherenceEngine.js:L131+` | `consolidateConclusions` | Consolidation | ACTIF |
| `analyticalClaim.js` | `claimFromDiscovery`, `assertionFrom` | Claims | ACTIF |
| `recapAdaptiveInsights.js:L1431+` | `buildAdaptiveRecapInsights` | Assemblage insights | ACTIF |
| `recapAdaptiveInsightsWorkerClient.js:L192+` | `requestAdaptiveInsightsViaWorker` | Pont UI→worker | ACTIF |
| `recapInterpretationPipeline.js` | `buildComposedInterpretationPipeline*` | Composition amont | ACTIF |
| `exerciseTrajectoryAnalysis.js` | trajectoires exercice | Progression/format | ACTIF |
| `phenomenonComposition.js` | lectures composées | Narration mécanisme | ACTIF |
| `analyticalExploration.js` | explorations ciblées | Hypothèses / near-equal | ACTIF |
| `sportingKnowledgeRules.js` | règles sportives | Modération / contexte | ACTIF (rôle à nuancer §7.4) |
| `structuralProgramDiscoveries.js` | programme | Prévu/réalisé structure | ACTIF conditionnel |
| `recapSleepCorrelation.js` | sommeil | Associations | ACTIF conditionnel |
| `recapMuscleLoadEngine.js` / `recapMuscleP32bDiscoveries.js` | musculaire | Ledger / concentrations | ACTIF conditionnel |
| `p7*.js` / `p8*.js` | couches post-P6 | Explications, révision, hypothèses | MIXTE (certains ACTIFS, certains PARTIELS) |
| `evaluation/*` | audit, games, replay | Diagnostics hors UI | ACTIF diagnostics |

Appelants de `buildPeriodDiscoveryBundle` : scripts de rejeu, tests, `incrementalP6Replay.replayOnePeriod`, `recapInterpretationPipeline`, `p8ProductBridge`, etc. (**CODE CONFIRMÉ** via `graft_trace_calls`, ~60 edges).

---

# 5. Points d’entrée et graphes d’appels

## 5.1 Entrée produit (UI)

**CODE CONFIRMÉ (v1.1) :**
1. **RecapTab** — `src/components/tabs/RecapTab.jsx` — période UI, `snapshotForRecap = getCurrentData()`, `resolveRecapPeriodWindow`.  
2. **useRecapTabMetrics** — `src/hooks/useRecapTabMetrics.js:L858+` / `runFor` L1226+ — cache, invalidation P8, appel worker.  
3. Client : `requestAdaptiveInsightsViaWorker` — `recapAdaptiveInsightsWorkerClient.js:L192-L250` (`snapshotJson` + `sideJson`).  
4. Worker : `recapAdaptiveInsights.worker.js:L36+` → `computeRecapPeriodWorkerBundle`.  
5. Insights : `buildAdaptiveRecapInsights` — `recapAdaptiveInsights.js:L1431+` → `insightsFromP6`.

**Important :** si le worker est indisponible → erreur `worker_unavailable` ; **pas** de recalcul sync sur le thread UI pour les insights.  
**INACTIF P6 :** `DashboardSportPeriodInsights` (stats muscu/cardio seulement).

## 5.2 Entrée diagnostic / rejeu

`scripts/m3-final-acceptance-replay.mjs` et `evaluation/incrementalP6Replay.js` appellent directement `buildPeriodDiscoveryBundle` + `insightsFromP6` **sans** worker UI — même cœur métier, autre enveloppe.

## 5.3 Étapes `applyP6` (instrumentées)

`pipelineSteps` marquées dans `applyP6` (`p6Pipeline.js:L74-L81`, L116–L188+) :

| Step id | Action |
|---|---|
| `validation` | wrap + filtre conclusions autonomes |
| `composition` | `consolidateConclusions` |
| `hierarchy` | `reviewCollectively` |
| `parallel_trajectories` | `applyParallelTrajectoryComposition` |
| (+ sélection) | `selectCollectively` |

Ces steps sont des **traces d’exécution réelles** du pipeline P6 (pas une reconstruction narrative post-hoc), **CODE CONFIRMÉ**.

---

# 6. Sources de données et provenance

Détail complet : `ANNEXE_V1_1_SOURCES_SNAPSHOT_ET_PROVENANCE.md`.

### Canaux effectifs (CODE CONFIRMÉ — chemin RecapTab)

| Canal | Contenu | Atteint moteurs |
|---|---|---|
| `snapshotJson` | reps, checkedExercises, exerciseWeights, exerciseSetLogs, enduranceData | **OUI** |
| `sideJson` | garmin*, activeProgram, programs, nameMap, analyticalMemory, insightHistory | **OUI** |
| `sessionDurations` | hors schéma workout initial | **ABSENT** des moteurs récap measure/discoveries |
| `exerciseDatabase` | import bundlé module | noms via **nameMap** sérialisé, pas la banque entière |

Minutes / densités : cache calendrier sport / défis / Garmin — **pas** `snapshot.sessionDurations` (`recapPeriodMeasure.js`).

### Règle critique

**Une source IndexedDB n’implique pas son usage analytique.** Exemple **EXÉCUTION CONFIRMÉE** (rejeu M3) : pack LIVE Garmin sans `activities` → jalons 50/250 km **indéterminés** malgré `dailyMetrics` présents.

### Séries A/B/C/D (chemin actif — CODE CONFIRMÉ)

Pivot : `exerciseSessionSetsResolver` → `readTrustedSessionSets` / `classifySetMechanism` (`exerciseTrajectoryAnalysis.js`).

| Classe | Sens | Preuve |
|---|---|---|
| **B** | Manuel (`authority: 'manual'`, trusted) | `exerciseTrajectoryAnalysis.js` ~L181 |
| **C** | Reconstruction (prescription / habit / fatigue / equal) → `documented_reconstructed` | idem ~L565 |
| **D** | Contradiction total ↔ sommes → structure non exploitable | tests `m3QualitativeMechanismFidelity` |
| **A** | Totaux seuls (`granularity: 'totals_only'`, `authority: 'absent'`) | modèle + branche absent ~L220 ; littéral « A = » **absent** du code produit |

Ne pas confondre A/B/C/D provenance avec `claim.status` (`supported` / `conditional`).

---

# 7. Snapshots et normalisation

1. **Fenêtre** : `window.start` / `window.end` (YMD).  
2. **Voice** : `today|week|month|long|year|…` via comparaisons (`buildPeriodComparisons`).  
3. **Catalog** : `buildSessionCatalog` (`recapPersonalBaselines.js:L186+`) — séances avec exercices, reps, minutes.  
4. **Baselines** : `buildExerciseBaselines`.  
5. **Extras** : sleep assoc, rest assoc, runDays filtrés à la fenêtre, sleepCandidates.  
6. **Abort** : `shouldAbort` / `makeRecapComputeAbort` pour annulation worker.

`windowFor` (rejeu) — `incrementalP6Replay.js:L41-L45` :

```
spans = { today:1, 7d:7, 30d:30, 3m:92, 6m:183, 1y:365, 2y:730 }
all → { start: firstDate, end }
```

**CODE CONFIRMÉ.** Le produit UI peut calculer les bornes ailleurs ; les spans rejeu sont la référence des diagnostics huit périodes.

---

# 8. Registres de faits

Modules associés : `analyticalFacts.js`, `atomicFactRegistry.js`, `ahpStructuralFacts.js`, `sessionEpisodeLedger.js`, `canonicalAnalyticalPopulations.js`.

Rôle : stabiliser populations, épisodes de retour, faits atomiques pour cohérence inter-horizons — **ACTIF** sur chemins composition / collective return. Lecture exhaustive de chaque schéma : **PARTIEL** dans cette livraison (voir sites dans inventaire + tests mission 17–29).

---

# 9. Détection des phénomènes

Cœur : `detectDiscoveries(cmp, extras)` — `recapPeriodDetectDiscoveries.js:L147-L4006`.

### Caractéristiques (CODE CONFIRMÉ)

- Entrée : objet comparaisons `cmp` (period, d7, d30, d90, prev30, voice…).  
- Sortie : tableau de `discovery({ kind, nature, family, title, body, evidence, weights, metrics })`.  
- Branche `emptyPeriod` → `disc_rest_day` documentaire possible.  
- Trajectoires via `buildExerciseTrajectory` (mesuré perf).  
- Jalons via `appendMilestoneDiscoveries` → `detectRecapMilestones`.

Ce n’est **pas** un réseau de neurones : c’est un **producteur déterministe à règles/heuristiques** massif, branché sur voiceKey et seuils.

---

# 10. Inventaire exhaustif des producteurs (kinds)

Deux comptages complémentaires (ne pas les fusionner) :

| Méthode | N | Fichier |
|---|---|---|
| Littéraux `kind: 'disc_…'` hors tests | **117** | `INVENTAIRE_KINDS_BRUT.json` / `INVENTAIRE_MOTEURS_ET_PRODUCTEURS.json` |
| Catalogue producteurs (émission + dynamique threads/jalons/P3x) | **~160** | `ANNEXE_V1_1_PRODUCTEURS_PAR_DOMAINE.md` |

Hub : `detectDiscoveries` (`recapPeriodDetectDiscoveries.js:L147`) + orchestration `recapPeriodDiscoveries.js` (P32b/P34/P35/P36, sleep rhythm, GTG, threads, structural, adherence). Jalons : `appendMilestoneDiscoveries` → `detectRecapMilestones`. Parallèles : `applyParallelTrajectoryComposition` → `disc_composed_parallel_trajectories`.  
`exerciseTrajectoryAnalysis` **n’émet pas** de `kind` : il alimente métriques/prose de `disc_emergence` / `disc_exercise_progress`.

### Modules d’exploration (CODE CONFIRMÉ)

`exploreVolumeChange`, `exploreNearEqualSessions`, `exploreCollectiveReturn(Flat)`, routeur `exploreDiscovery` ; compositions `composeVolumeFrequencyContentReading`, `composeCollectiveReturnReading`, `composeRelativeConcentrationReading`, `composeLoadProgressionPhase` — détail lignes : annexe producteurs.

Aliases **INACTIF** : `disc_session_compare`, `disc_family_return` (exploreDiscovery seulement).

### Distinction obligatoire

| Notion | Sens |
|---|---|
| Kind défini / littéral | Capacité **potentielle** |
| Kind produit sur un snapshot | Déclenché (seuils / voix) |
| Kind retenu P6 | Survivant consolidation/revue |
| Kind accessible | Priorité **ou** réserve |
| Kind prioritaire | Colonne short/medium/long selon `insightsFromP6` |

Presque tous les kinds sont **CONDITIONNELS** (données/voix) ; le pipeline d’appel est **ACTIF** sauf flags `includeP3*`. Les 758 cartes d’une édition **ne sont pas** le répertoire du moteur.

---

# 11–15. Moteurs par domaine (synthèse code)

## 11. Progression / trajectoire

- `exerciseTrajectoryAnalysis.js` — séries, formats, mécanismes (`more_sets_same_reps`, `same_sets_more_reps`, etc.).  
- Kinds : `disc_exercise_progress`, `disc_freq_*`, `disc_format_consolidation`, `disc_emergence`, `disc_structural_memory`.  
- Composition : `phenomenonComposition.js`, `recapComposedEvidence.js`, `recapComposedNarration.js`.  
- **Nature :** calcul déterministe + classification de mécanisme + templates narratifs.  
- **TESTÉ :** nombreux tests `m3*`, `exerciseTrajectoryAnalysis.test.js`, missions 25–29.

## 12. Musculaire

- `recapMuscleLoadEngine.js`, `recapMuscleP32bDiscoveries.js`, concentrations `disc_th_*` / `disc_muscle_*`.  
- **PARTIEL :** dépend catalogue muscles + attribution primaire/secondaire.

## 13. Programme

- `structuralProgramDiscoveries.js`, `plannedVsPerformedAssessment.js`, `recapProgramAdherenceDiscoveries.js`, `sessionStructureGraph.js`.  
- Kinds `disc_program_*`, `disc_plan_*`, `disc_session_family_*`.  
- Sépare prescription et réalisation quand le schedule est fourni — **CONDITIONNEL** à `activeProgram`.

## 14. Collectifs

- `sessionEpisodeLedger.js` + composition return.  
- `applyParallelTrajectoryComposition` dans `applyP6`.  
- `reviewCollectively` / dispositions `deepening_of_collective`.  
- Garantie d’ids de stockage distincts pour parallèles (Mission 24/26 commentée dans `p6Pipeline.js:L175+`).

## 15. Garmin / sommeil / course / GTG / défis

| Domaine | Modules | Limite observée |
|---|---|---|
| Sommeil | `recapSleepCorrelation`, sleep candidates dans extras | Association ≠ causalité (limitations claim) |
| Course | `collectRunTimeline`, jalons km | Absents si pas d’activités |
| GTG | summarizeGtg dans adaptive insights | Fenêtre bornée |
| Défis | `challengeFormatTimeAnalysis` | CONDITIONNEL |

---

# 16–17. Raisonnement et confrontation d’hypothèses

## Ce que le code fait réellement

1. **Détection multi-règles** produit plusieurs discoveries.  
2. **`wrap` + `claimFromDiscovery`** formalise une assertion.  
3. **`analyticalExploration`** / exploration dans wrap peut qualifier coverage (`concluded` / under-explored).  
4. **`reviewCollectively`** réexplore un nombre limité de cas (`maxReexplore`).  
5. **Composition** (`phenomenonComposition`, volume decomp) choisit un **mécanisme** (ex. fréquence vs séries) pour la narration.  
6. **Consolidation** fusionne redondances narratives.  
7. **Sélection** tranche priorité/réserve.

## Ce que ce n’est pas

- Pas d’apprentissage en ligne.  
- Pas de LLM sur le chemin d’analyse sport (assistant Momentum ≠ moteur recap).  
- Pas un solveur d’hypothèses général : plutôt **règles + scores + explorations ciblées**.

### Exemple volume (CODE CONFIRMÉ conceptuellement)

Une hausse de volume peut être narrée via mécanismes trajectoire / `disc_volume_shape` / `disc_composed_volume_decomp`. La confrontation « fréquence vs contenu » est **heuristique de classification**, pas une preuve statistique bayésienne.

## 7.4 Connaissances sportives

`sportingKnowledgeRules.js` — `getSportingKnowledgeRule`, `listValidSportingRules`.  
**INFÉRENCE à confirmer cas par cas :** rôle mixte (garde-fous prose / contexte), pas un oracle décisionnel unique. Voir usages via callers dans une passe suivante.

---

# 18. Incertitudes et contradictions

- Claims : `limitations` (`non_numeric_documentary_proof`, `association_not_causation`, …) — `analyticalClaim.js`.  
- Opérateur `documentary_present` si preuve numérique absente (jalons).  
- `Number(null)→0` corrigé récemment pour claims jalons — **CODE CONFIRMÉ** post-`3e8cf38f` parents.  
- Abstention sommeil : `disc_sleep_volume_abstain`.  
- Données manquantes ≠ zéro : validateurs sémantiques (`semanticSportingChecks`) — **TESTÉ**.

---

# 19–20. Composition et narration

| Couche | Module | Rôle |
|---|---|---|
| Thèse / mécanisme | `phenomenonComposition`, composed evidence | Choisit lecture |
| Draft claim | `draftFromClaim.js` | Titre/corps depuis claim |
| Narration composée | `recapComposedNarration.js` | Phrases volume/direction |
| Gate éditoriale | `recapEditorialGate.js`, `editorialProseGuard.js` | Filtres prose |
| P7 | `p7ExplanatoryPresentation.js` | Approfondissements langage |

**Risque :** narration peut omettre une nuance interne (métriques vs texte). Contrats titre↔mécanisme testés (Face pull / Élévations) — **TESTÉ** `m3FinalGateTitleMechanism`.

---

# 21. Claims et preuves

`claimFromDiscovery` — `analyticalClaim.js` :

- `assertions[]` : operator, value, referenceValue, unit, observedValues, metricId, channel.  
- `proof` : metricsUsed, observedValues, units, sourceEvents, documentary.  
- Identités : `occurrenceId`, `phenomenonIdOf`, stamp via `discoveryIdentity.js`.  
- Audit : `assertionClaimKey` / `phenomenonClaimId` — `evaluation/claimAssertionIdentity.js`.

**PASS schéma/intégrité audit** = structure + liens ; **≠** vérité sportive absolue.

---

# 22. Consolidation et identités

- `consolidateConclusions` — cohérence narrative.  
- `marginalValue` / overlap exact → `exact_duplicate_suppressed`.  
- Homonymes : `exerciseScopedMetricId`, disambiguation labels.  
- Parent/enfant : `hierarchyLink`, redirect si parent supprimé (`p6Pipeline.js:L200-L244`).

---

# 23. Sélection éditoriale

`selectCollectively` — `collectiveSelection.js:L236+` (**CODE CONFIRMÉ**) :

**Score de tri :**
```
intrinsic(row) + (wasPriority ? 4 : 0) + (consolidated ? 8 : 0) + horizonBoost(row, voiceKey)
```
avec `intrinsic = informativeValue ?? score ?? weights.importance ?? 0`.

**Règles notables :**
- Soft cap colonnes (`PRIORITY_COLUMN_BUDGET = 11`, plafond souple).  
- `MIN_PRIORITY_MARGINAL = 8`.  
- Caps familles individuelles selon voiceKey (today 2, week 3, longs 1…).  
- Gate individuel horizons longs (72 vs 48).  
- `horizonBoost` : ex. week composed/collective **+28**, émergences week **−10**, longs structure **+34/+40**, émergences longs **−36/−52**.  
- Duplicate overlap=1 → suppressed ; partial → `demoted_partial_redundancy` (−8).  
- Titres « suivi hors de… » en week/today → réserve.  
- `deepening_of_collective` / `secondary*` → jamais remplissage prioritaire.  
- Mémoire `publicationDecision.newPriorityCard === false` → `demoted_memory_familiarity` sauf `forcePriority`.  
- Parent/enfant : `justifyParentChildLink` (gap épisode ≤ 45 j.) — deepenings en réserve consultable.

Table complète des poids : `ANNEXE_V1_1_PIPELINE_UI_ET_SCORES.md` §2.

**Conclusion :** le moteur privilégie des familles/scores construits ; « intéressant » = fonction de ces heuristiques, pas d’une utilité informationnelle pure.

---

# 24. Mémoire des publications

`analyticalMemory.js` + décisions lues dans sélection.  
Insight history injectée dans worker (`insightHistoryIn`) pour éviter localStorage dans le worker — `buildAdaptiveRecapInsights`.

---

# 25. Huit horizons

| Period key | Span rejeu | Voice typique |
|---|---|---|
| today | 1 j | today |
| 7d | 7 | week |
| 30d | 30 | month |
| 3m | 92 | long |
| 6m | 183 | year-ish |
| 1y | 365 | year |
| 2y | 730 | year |
| all | first→end | year |

Chaque horizon **recalcule** un bundle (rejeu boucle sur `REPLAY_PERIODS`). Mutualisation possible via caches/precomputed dans pipeline UI — **PARTIEL**.

Nouveauté / éligibilité jalons : `eligible(...)` dans milestone engine selon voiceKey.

---

# 26. Publication et interface

`insightsFromP6` projette vers `shortTerm` / `mediumTerm` / `longTerm` + `accessibleReserve` + dispositions.  
UI consomme insights ; inspection/export via `analysisPeriodExport.js`, `buildAnalyticalAudit.js`.

---

# 27. Traces et inspection

Voir `DICTIONNAIRE_TRACES_CLAIMS_ET_EXPORTS.md` et `ANNEXE_V1_1_PIPELINE_UI_ET_SCORES.md` §5–6.

Points clés :
- `pipelineSteps` dans P6 + `instrumented:true` = **exécution live**.  
- Trace audit : `executionMode` = `instrumented_recompute` **ou** `reuse_existing_packs` (assemblage, pas recompute).  
- Module map sans steps → `unknown_not_instrumented` ≠ preuve d’absence d’exécution.  
- « reconstructed » sur séries/charges = provenance sportive, autre sens que « trace reconstruite ».  
- Validateurs sémantiques : PASS = règle applicable OK, **pas** vérité globale.  
- Ne pas lire toute prose d’inspection comme stack-trace CPU.

---

# 28. Workers, caches, performance

- Worker Vite `recapAdaptiveInsights.worker.js` — calcul hors main thread.  
- Cancel / abort / serialize JSON.  
- Soft cancel requêtes concurrentes côté client.  
- Perf timers optionnels (`perf.measure`).  
- Risque : 8 horizons × détection lourde ; benchmarks scripts `f6-*`, `f70l-*` existent — chiffres UI ≠ Node.

---

# 29. Tests et garanties

Familles : unitaires `__tests__` (missions, p6/p7/p8, m3 gates), rejeux scripts, games A/B/C, semantic sporting, e2e partiels.

**Un PASS ne garantit pas** la pertinence qualitative sur toutes les données live.  
**Exemple :** `milestoneClaimAssertions.test.js` garantit unités/opérateurs claims jalons, pas la présence d’activités Garmin.

---

# 30. Capacités inactives / limitations

Voir `REGISTRE_LIMITES_CODE_REEL.md`.

Trois catégories :
1. **Structurelle** — pas de mécanisme.  
2. **Données** — mécanisme OK, source absente.  
3. **Activation** — mécanisme OK, non déclenché (seuils, voice, mémoire, sélection).

---

# 31. Études de cas (chemins)

> Détails numériques à croiser avec `diagnostics/m3-final-acceptance/` lors de la revue ChatGPT.

### A — Fréquence vs volume (`disc_freq_progress_*` / `disc_volume_shape`)
Source reps → catalog → trajectoire classifie `more_sets` vs frequency → composition titre → claim → P6 select.

### B — Format 3×15→4×15 (`disc_format_consolidation` / progress)
SetLogs → format analysis → mécanisme sets → narration.

### C — Hyperextension exceptions
Trajectoire distingue niveau habituel vs séances basses ; prose ne doit pas inventer séries manuelles — tests fidélité.

### D — Retour collectif
Ledger épisodes → `disc_collective_return` + deepenings individuels en réserve.

### E — Musculaire
Muscle engine → share/concentration → sélection selon structural major.

### F — Sommeil
Appariement nuits/séances → association → limitations non-causales.

### G — Programme
Schedule vs réalisé → `disc_program_*` / planned vs performed.

### H — Absente
Ex. jalon 50 km : kind existe ; LIVE sans activities → pas de crossing → indéterminé (pas forcément bug).

---

# 32. Matrice de couverture

Voir `MATRICE_CAPACITES_ET_COUVERTURE.md` (kinds × famille × état).

---

# 33. État effectif du système (synthèse)

Momentum Analyses est un **moteur déterministe riche** : détection massive, claims structurés, consolidation, sélection éditoriale à scores/règles, worker, exports d’audit.  
Son « intelligence » = **profondeur heuristique + composition + garde-fous**, non un modèle génératif sur le chemin sport.  
Forces : traçabilité claims/P6, diversité de kinds, séparation priorité/réserve, diagnostics.  
Limites : dépendance aux sources chargées, heuristiques de sélection, narration parfois en tension avec métriques internes, couverture tests inégale.

---

# 34. Guide d’utilisation pour ChatGPT

### Ordre de lecture recommandé des fichiers joints par l’humain

1. Ce rapport (+ annexes architecture / dictionnaire traces).  
2. `INVENTAIRE_MOTEURS_ET_PRODUCTEURS.json` pour résoudre un `kind`.  
3. `SUMMARY.json` / `ANALYTICAL_AUDIT.json` de l’édition.  
4. Cartes période (`eight-period-export` ou pack review).  
5. Traces / inspection si fournies.

### Procédure pour une carte

1. Lire `kind`, `period`, `title`, `body`.  
2. Chercher `kind` dans l’inventaire → famille + sites code.  
3. Ouvrir le chapitre domaine (§11–15).  
4. Relier `claim.assertions` / `proof.observedValues` aux définitions §21.  
5. Lire `p6Disposition` / réserve vs priorité via §23.  
6. Si absente : tester hypothèses données / seuil / mémoire / fusion (§30, cas H).

### Table de correspondance minimale

| kind (ex.) | Producteur probable | Chapitre |
|---|---|---|
| `disc_volume_shape` | `detectDiscoveries` | 11, 16 |
| `disc_exercise_progress` | trajectoire + detect | 11, 31A–C |
| `disc_collective_return` | ledger + composition | 14, 31D |
| `disc_ms_*` | `detectRecapMilestones` | 10, 15, 31H |
| `disc_sleep_*` | sleep correlation / detect | 15, 31F |
| `disc_program_*` | structural/adherence | 13, 31G |
| `disc_composed_*` | phenomenonComposition / parallel | 14, 19 |

---

# 35. Annexes et index code

| Livrable | Chemin |
|---|---|
| Rapport principal | `diagnostics/audit-code-reel-analyses/AUDIT_CODE_REEL_MOMENTUM_ANALYSES_INTEGRAL.md` |
| Pipeline UI + scores | `.../ANNEXE_V1_1_PIPELINE_UI_ET_SCORES.md` |
| Sources + A/B/C/D | `.../ANNEXE_V1_1_SOURCES_SNAPSHOT_ET_PROVENANCE.md` |
| Producteurs par domaine | `.../ANNEXE_V1_1_PRODUCTEURS_PAR_DOMAINE.md` |
| Inventaire kinds brut | `.../INVENTAIRE_KINDS_BRUT.json` |
| Inventaire producteurs | `.../INVENTAIRE_MOTEURS_ET_PRODUCTEURS.json` |
| Architecture | `.../CARTE_ARCHITECTURE_ET_DEPENDANCES.md` |
| Dictionnaire traces | `.../DICTIONNAIRE_TRACES_CLAIMS_ET_EXPORTS.md` |
| Matrice capacités | `.../MATRICE_CAPACITES_ET_COUVERTURE.md` |
| Limites | `.../REGISTRE_LIMITES_CODE_REEL.md` |

### Index des pivots

- `buildPeriodDiscoveryBundle` — `recapPeriodDiscoveries.js:L109`  
- `detectDiscoveries` — `recapPeriodDetectDiscoveries.js:L147`  
- `applyP6` — `p6Pipeline.js:L64`  
- `selectCollectively` — `collectiveSelection.js:L236`  
- `insightsFromP6` — `p6Publication.js:L266`  
- `claimFromDiscovery` — `analyticalClaim.js`  
- `buildAdaptiveRecapInsights` — `recapAdaptiveInsights.js:L1431`  
- Worker — `recapAdaptiveInsights.worker.js:L36`

---

## Restitution A–G (premier jalon documentaire)

### A. Inventaire technique (mesuré)

| Mesure | Valeur | Périmètre |
|---|---|---|
| Fichiers production `src/utils/sport` scannés (kinds) | 279 | hors `__tests__` |
| Fichiers sport totaux (glob) | ~489 | avec tests |
| Kinds littéraux distincts | **117** | regex hors tests |
| Kinds catalogue producteurs | **~160** | annexe domaines (émission + dynamique) |
| Callers `buildPeriodDiscoveryBundle` | ~60 edges | graft_trace |
| Moteurs pivots documentés en profondeur | ~15 | pipeline actif |
| Chemins exécution vérifiés lecture | RecapTab→Worker→Bundle→P6→Select→Claims | CODE CONFIRMÉ |

### B. Couverture

- **Entier (cœur) :** orchestration UI/worker, P6, sélection/scores, claims, inventaire kinds, sources snapshot/sideJson, provenance A/B/C/D, horizons rejeu.  
- **Partiel :** chaque branche interne de `detectDiscoveries` (~4000 L), formules musculaires/sommeil ligne-à-ligne, P7/P8 périphériques.  
- **Non vérifié :** latences UI live, chaque rule sporting isolée.  
- **Hors périmètre :** assistant LLM, nutrition hors P7 coverage, GIFs.

### C–D. Preuves / conclusions

Voir chapitres 3–23 et annexes. Synthèse : moteur heuristique déterministe avancé, traçable, dépendant des sources chargées et de la sélection éditoriale.

### E. Livrables

Chemins §35.

### F. À transmettre à ChatGPT

1. `AUDIT_CODE_REEL_MOMENTUM_ANALYSES_INTEGRAL.md` (ce rapport).  
2. `ANNEXE_V1_1_PIPELINE_UI_ET_SCORES.md` puis `ANNEXE_V1_1_SOURCES_SNAPSHOT_ET_PROVENANCE.md` puis `ANNEXE_V1_1_PRODUCTEURS_PAR_DOMAINE.md`.  
3. `CARTE_ARCHITECTURE…`, `DICTIONNAIRE_TRACES…`, `MATRICE…`, `REGISTRE_LIMITES…`, JSON inventaires.  
4. Édition : `diagnostics/m3-final-acceptance/SUMMARY.json`, `ANALYTICAL_AUDIT.json`, pack review / exports période.  
5. Traces (`pipelineSteps`, inspection) si disponibles.  
6. **Ne pas** traiter les anciens `RAPPORT_M3*` comme vérité du code.

### G. Limites de cet audit

- `detectDiscoveries` non déroulé branche par branche à 100 %.  
- Formules musculaires/sommeil non toutes reproduites ligne-à-ligne.  
- Études de cas A–H : chemins structurels ; chiffres live à coller depuis artefacts utilisateur.  
- Inventaire : 117 littéraux + ~160 catalogue producteurs ; variants hors regex encore possibles (L14).

---

*Fin du rapport principal — révision documentaire **1.1** sur code `3e8cf38f`.*
