# Q03 — Audit des sources et du code réel (prescrit × réalisé)

**Édition** : `a58e35de` · fin de rejeu Q02 : 2026-12-11 Europe/Paris  
**M3** : non signée · **Commit** : aucun · **IDB** : non mutée  
**Méthode** : graft + lecture des spans cités — pas de validation par anciens Markdown.

---

## 1. Représentation du programme

| Élément | Chemin / symbole |
|---|---|
| Programme actif | `pack.program` / `snapshot.activeProgram` — `schedule[dayKey].exercises[]` (séries, ids, variantes A/B) |
| Édition UI | `ProgramDetailView` → `commitProgram` (`updatedAt`, `uiEpoch`) — `src/components/ProgramDetailView.jsx` |
| Jour de repos | `inferRestDayFromSchedule` / `describeRestDay` — `src/utils/restDayUtils.js`, `recapRestDayReading.js` |
| Structure cycle | `buildProgramSessionGraph` / `extractSessionTemplates` — `structuralProgramDiscoveries.js` |

**Classification** : le `schedule` vivant = **prescription actuelle** (type 2) tant qu’aucun snapshot/journal ne prouve son applicabilité à une date passée.

---

## 2. Prescriptions datées et versions

| Mécanisme | Fichier | Rôle |
|---|---|---|
| Snapshots jour | `calendarDayPlanSnapshot.js` (`ensureDayPlanSnapshot`, `getDayPlanSnapshot`) | Plan figé au jour |
| Provenance P3.3 | `calendarPlanCaptureP33.js` (`describeDayPlanProvenance`) | `compareReliability`, `planCompareEligible`, frozen / provisional / reconstruct |
| Journal P3.4 | `programRevisionJournalP34.js` | `appendProgramRevision`, `appendActivationEvent`, `appendDatedExceptionEvent`, `resolveHistoricalDayPlanFromJournal` |
| Preuves | `DAY_PLAN_PROOF` : DEMONSTRATED / PROBABLE / NON_RECONSTRUCTIBLE | |

**Sur LIVE_INPUTS a58e35de** : `calendarDayPlanSnapshots` = **0**, `programRevisionLog` = **absent**.  
→ Toute conformité historique est **type 5/6 (absente / abstention)** — déjà publié comme `disc_plan_data_insufficient` + `disc_program_revision_journal_limit` (8 horizons).

---

## 3. Créneaux, séries prévues, charges prévues

| Info | Représentation | Autorité |
|---|---|---|
| Créneau / exo | `storageId` / `originalId` dans schedule + snapshots | Identité storage, pas le nom |
| Séries prévues | `exercise.series` (`3x12`, etc.) | Prescription |
| Reps prévues | `plannedReps` ou parse de `series` (`matchPrescription`) | Prescription |
| Charge prévue | rarement figée historiquement ; UI `exerciseWeights` / modes | Souvent type 2 ou 5 |

---

## 4. Réalisations enregistrées

| Champ | Clé | Notes |
|---|---|---|
| Reps | `reps[YYYY-MM-DD_id]` | Total jour×exo |
| Cochage | `checkedExercises[...]` | Conditionne `repsFor` |
| Séries | `exerciseSetLogs[key].sets[]` | Manuelles vs reconstruites |
| Charges | `exerciseWeights`, `exerciseWeightPerArm`, `weightMode` (`total`/`perHand`/`bodyweight`) | `normalizeWeightMode`, `loadsAreComparable` |
| Incomplet | totals > 0 sans tous les créneaux ; `SESSION_STATUS` | Pas = abandon |

**Types** : totaux cochés = **type 3** ; détail séries reconstruit = **type 4** ; absence de clé = **type 5** (≠ repos).

---

## 5. Moteurs d’adhérence déjà présents (réutilisables)

| Moteur | API | Publication |
|---|---|---|
| `plannedVsPerformedAssessment.js` | `assessPlannedVsPerformed`, `assessHistoricalPlans`, `programPracticeCard` | `disc_program_practice` si snapshots historiques |
| `recapProgramAdherenceProgression.js` | `buildDayPlanRealizationRow`, `buildPlanRealizationMatrix` | Base des findings |
| `recapProgramAdherenceDiscoveries.js` | `composeProgramAdherenceDiscoveries` | `disc_plan_follow_rate`, `disc_plan_recurring_skip`, `disc_plan_data_insufficient` |
| `structuralProgramDiscoveries.js` | familles de séances | `disc_session_family_structure`, omissions ciblées |
| `recapProgramRevisionP34.js` | révisions avant/après | Limites journal |
| Pending / repos | `detectDiscoveries` + `describeRestDay` | `disc_pending_session` ≠ `disc_rest_day` |

**Q03 n’introduit pas de producteur concurrent** : couche `q03PrescribedRealizedContract.js` qui classifie A–H sur ces sorties.

---

## 6. Mapping situations A–H → code

| Sit. | Mécanisme | Sur a58e35de |
|---|---|---|
| A conforme | `status: matched` + snapshot eligible | Impossible (0 snap) |
| B partielle | `partial` / buckets matrix | Idem |
| C non enregistrée | `disc_pending_session` / day OPEN | **OK** (11/12) |
| D repos | `planned_rest` / `disc_rest_day` | OK si programme dit repos |
| E supérieur/différent | `overshoot` / `added` | Nécessite snap |
| F changement programme | journal P34 | Journal absent → limite publiée |
| G plan inconnu | abstention `CURRENT_ONLY` / `UNKNOWN` | **Dominant** |
| H séries ambiguës | `setsTrusted` / reconstructed | Trajectoires existantes |

---

## 7. Pipeline réel (adapté)

```
schedule vivant / journal / snapshot
  → describeDayPlanProvenance | resolveHistoricalDayPlanFromJournal
  → buildDayPlanRealizationRow | assessPlannedVsPerformed
  → classifyPrescribedRealizedDay (Q03)
  → composeProgramAdherenceDiscoveries | programPracticeCard
  → sélection éditoriale (priorité/réserve, methodology_limit)
  → claims / inspection
```

Pas de carte automatique par écart créneau.
