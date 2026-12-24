# CSC-1 — Fichiers modifiés

Hors chantier atmosphère, non inclus.

## Produit

| Fichier | Responsabilité | Raison | Impact |
|---|---|---|---|
| `src/services/sport/dayJustificationActivation.js` | flag | activation contrôlée | défaut off |
| `src/services/sport/dayJustificationContract.js` | contrat / projection / empreinte | schéma v1 | consommateurs cache |
| `src/services/sport/dayJustificationDb.js` | IDB dédiée | option C | nouvelle base |
| `src/services/sport/dayJustificationService.js` | CRUD / migrate / export | propriétaire | UI via hook |
| `src/utils/dayJustificationUtils.js` | clean / heritage | non destructif | load |
| `src/hooks/useWorkoutData.js` | load/save/flush | projection, persist justifs seules, champ absent | ciblé justifs |
| `src/context/WorkoutContext/hooks/useWorkoutJustifications.js` | mutations UI | service + strict | calendrier |
| `src/context/WorkoutContext.jsx` | swap + storageKey | A6 | swaps |
| `src/hooks/useRecapTabMetrics.js` | clé cache | invalidation justifs | Récap |
| `src/components/tabs/SettingsTab/hooks/useSettingsExport.js` | export | store dédié si flag | sauvegarde |
| `src/components/tabs/SettingsTab/hooks/useAllDataExportImport.js` | import | store / migrate si flag | restauration isolée |

## Tests / diagnostics

- `src/services/sport/__tests__/dayJustificationStore.test.js`
- `diagnostics/csc-01/isolated_runtime.test.js`
- `src/hooks/__tests__/checkedVolumeFingerprint.test.js` (timeout)
- `diagnostics/csc-1/*`

`hasWorkoutContent` et `workoutSessions` : non modifiés.
