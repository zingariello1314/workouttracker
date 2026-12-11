# APE — Carte d’audit §2 (Lot 1 → consolidation)

**Date :** 10 décembre 2026 (révisée soir)  
**Statut :** UI + mutation durable + P3.4 reload OK ; Analyse §13.3 renforcée ; **preuve navigateur verticale OK** ; **NO-GO global** (8 horizons DOM + perf + E complète). Compteurs exacts : **96/96** unit APE + **1/1** Playwright vertical — voir `APE_RESTITUTION_22_2.md`.  
**Politique :** `ape-policy-v1.0`  
**Aucun commit** sans autorisation.

## Besoin → contrat existant → extension → test

| Besoin APE | Contrat existant | Extension | Test |
|---|---|---|---|
| Mutation durable Programme | `useWorkoutPrograms.updateProgram` + `prepareAndPersistBeforeMutation` + `appendProgramRevision` (P3.4) | Wrapper APE qui appelle uniquement ce chemin après confirmation ; patch via `applyPrescriptionPatchToProgram` | Patch pur (fait) ; E08/E09 E2E (Lot 3) |
| Journal révisions / snapshots | `programRevisionJournalP34.js`, `calendarDayPlanSnapshots`, `resolveHistoricalDayPlanFromJournal` | Consommer `DAY_PLAN_PROOF` ; ne pas muter le passé | Fixtures plan démontré vs non reconstructible (Lot 2) |
| Réalisation confirmée + séries | `exerciseSetLogs` / `applyExerciseSetLog`, `resolveExerciseSetsForAnalysis`, `isConfirmedSave` / `publishConfirmedSave` | Index d’évidences APE post-save (pas pendant la frappe) | R11–R17 (partiel Lot 1) |
| Prescription `series` | `parsePrescriptionFromSeries`, `buildSeriesFromEditorPrescription`, `plannedVsPerformedAssessment` | `apeFormatSignature` (uniform / vecteur / total-only / contradiction) | Signatures + R11–R14 |
| Identité mouvement / occurrence | `exercise.id` programme, storage keys date_id, `movementIdentity`, ledger `occ:date\|ex:id` | Clés APE `programId\|variant\|slotId\|exerciseOccurrenceId` ; index seul interdit | Patch ciblé + clés |
| Séance empruntée / multi | `workoutDayOverride` dans `WorkoutContext` | Provenance `sourceSlotId` sur évidence ; mutation sur slot source | E11/E12 (Lot 3) |
| Analyse / trajectoires | `sessionWorkProfile`, `exerciseTrajectoryAnalysis`, `comparisonPolicy`, `volumeChangeDecomposition`, P6 publication | Faits partagés + nouvelles familles §13 (Lot 4) | Non démarré |
| Autofill / liberté saisie | Parcours Aujourd’hui existant | APE n’écrit pas dans autofill ; suggestions post-save | Non-régression Lot 3/5 |
| Trinity / mobile | Contrats lecture existants | Adaptateur lecture seule (Lot 4) ; pas de dépendance LLM | Contrat unitaire Lot 4 |

## Chemins canoniques (dépôt actuel)

- **Écriture programme :** `src/context/WorkoutContext/hooks/useWorkoutPrograms.js` → `updateProgram`
- **Journal P3.4 :** `src/utils/programRevisionJournalP34.js` → `appendProgramRevision`, `resolveHistoricalDayPlanFromJournal`
- **Snapshots jour :** `src/utils/calendarDayPlanSnapshot.js`
- **Sauvegarde séance :** `src/hooks/useWorkoutData.js` → `publishConfirmedSave` ; `src/services/workout/saveOutcome.js`
- **Séries structurées :** `src/utils/exerciseSetLogUtils.js` ; analyse via `src/utils/sport/exerciseSessionSetsResolver.js`
- **Override jour :** `workoutDayOverride` dans `src/context/WorkoutContext.jsx`

## Livré dans ce Lot 1 (socle + pont données)

```
src/utils/sport/ape/
  apeConstants.js
  apePolicy.js
  apeFormatSignature.js
  apeComparability.js
  apeOccurrenceKeys.js
  apeReactiveDecide.js
  apeAnticipativeDecide.js
  apePrescriptionPatch.js
  apeEvidenceFromWorkout.js
  apeFixtures.js
  index.js
  __tests__/apeReactiveDecide.test.js
  __tests__/apeEvidenceFromWorkout.test.js
```

Invariants respectés : moteur pur (aucun écrivain), variations ponctuelles sans proposition, portée par slot, anticipatif ≠ révision, patch immuable ciblé.

**Tests :** `npx vitest run src/utils/sport/ape/__tests__` → 24 passés (R01–R14 partiel, A01/A02/A07/A08, patch lundi seul, parcours synthétique 4×5→5×5 multi-slot).

## Prochaines intégrations (Lots 2–3)

1. Store décisions / idempotence / préférences.
2. Branchement post-`publishConfirmedSave` → candidats (sans bloquer la saisie).
3. Panneau confirmation → `updateProgram` uniquement + journal P3.4.
4. Propagation reload + Analyse.

## Avancement (10 déc. 2026, soir)

| Lot | Statut | Notes |
|---|---|---|
| 1 Socle | GO conditionnel | Preuves P3.4, provenance save, protocole baseline |
| 2 Intelligence | GO conditionnel | Matrice R/A + structures unitaires |
| 3 Aujourd’hui/Programme | Code prêt / NO-GO preuve | Idle post-save + `ApeProposalsPanel` + `commitApeAcceptedRevision` → `updateProgramAsync` |
| 4 Analyse | GO conditionnel | `apeAnalyseEnrichment` branché dans `recapInterpretationPipeline` |
| 5 Recette | NO-GO | Voir `APE_RESTITUTION_22_2.md` |

Complément hors APE : navigation hebdo corrigée (`todayWeekNav` + centrage).

## Limites actuelles

- E2E navigateur mutation + reload non démontré.
- Captures Flight Recorder absentes du dépôt.
- Anciennes séances sans `apeSessionProvenance` : pas de mutation ciblée d’emprunt (correct).
