# Cartographie des chemins de mutation du brouillon (Sport → Aujourd’hui)

## Writers centraux ([`useWorkoutExercises.js`](../../src/context/WorkoutContext/hooks/useWorkoutExercises.js))

| API | Effet données | Notification (après correction) | Usage légitime de `silent` |
|---|---|---|---|
| `patchSessionExerciseDraft` | Mutation in-place des maps séance | `exerciseId`/`storageKey` → carte + stats ; sans `silent` → bump global | `silent` + sans id : frappe ultra-locale (ex. poids par série) |
| `updateTempExerciseData` | Remplace `tempDataRef` | Idem | `silent` + `exerciseId` : panneau séries (rafraîchit la carte, pas XP global) |
| `writeExerciseDraftCell` | Cellule unitaire | dirty only (`notify: none`) | Oui — frappe caractère par caractère |

## Chemins TodayTab

| Intention | Fonction | Avant | Après |
|---|---|---|---|
| Total reps | `updateLocalReps` | global only | carte + global + `reps_edit` Diag |
| Séries détail | `ExerciseSetDetailPanel` → `onApply` | **`silent` sans id → aucune notif carte** (famille de bugs) | `silent` + `exerciseId` → carte + stats |
| Poids total | `updateLocalExerciseWeight` | global | carte + global |
| Poids par série | `updateExerciseSetWeightAtIndex` | `silent` sans id | **inchangé** (perf frappe) |
| Coche / décoche | `applyExerciseCheck` | carte via `exerciseId` | inchangé (contrat OK) |
| Autofill | à la coche (`weekdayMemory` / prescription) | écrit dans le patch de coche | inchangé — suggestion uniquement à la coche |
| Discard / change profil | `clearDraftState` | epoch + draft | + clear pont `lastConfirmed` |

## Autres surfaces (même writers)

- `useExerciseTracking` / `ExerciseItem` — `updateTempExerciseData` sans `exerciseId` (chemin secondaire)
- Dashboard Garmin / Home widget / Sidebar planning / WorkoutHistory — `updateTempExerciseData` full replace
- Ces surfaces ne passent pas par `ExerciseSetDetailPanel` ; risque principal = oubli d’`exerciseId` si elles affichent un total dérivé des séries

## Contrats L1E / L1F

| Contrat | Garantit | Contourné si | Manque éventuel |
|---|---|---|---|
| L1E | Autofill = proposition ; `applyExerciseSetLog` synchronise `reps` = somme | UI ne rafraîchit pas la carte (`silent` sans id) | Notification UI hors utils |
| L1F | Edit total conflictuel → archive `supersededSetDetails`, pas de redistribution | Edit total sur **autre** storageKey que les séries | Alignement strict readKey/primaryKey à surveiller |

## Pont post-save (`lastConfirmedPersistRef`)

Cause racine démontrée du revert d’affichage : `skipReact: true` + clear draft → `getCurrentData()` retombait sur l’ancien `persistedData` React avant `applyReactAfterPaint`.

Correction : `resolveSessionViewData` sert `lastConfirmed` jusqu’au rattrapage React.

**v2 :** clear du pont uniquement si `sessionRealizationFingerprint` (reps+séries+charges du jour) match — pas les totaux seuls. `lastConfirmedSessionDayRef` évite le cross-date. Après ack IDB + stale : pont posé immédiatement ; brouillon conservé si réalisation diffère.

## Re-entrancy v2 (régression v1)

| Mécanisme | Problème | Fix |
|---|---|---|
| `persist()` dans `setDraftSets` updater | Side-effect sync + bump carte pendant setState | `queueMicrotask(() => persist(next))` |
| `bumpExerciseUi` sync dans notify | Courses avec Enregistrer → boucle `stale` → `SESSION_DRAFT_STILL_DIRTY` | bumps UI en `queueMicrotask` |
| `stale` après `updateData` réussi | Toast échec alors que IDB ok | pont + fingerprint ; erreur `…_AFTER_ACK` si vraiment bloqué |
