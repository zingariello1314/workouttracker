# CSC-1.7 — Non-régression

## Suites exécutées

| Suite | Résultat |
|---|---|
| `dayJustificationStore.test.js` | 7/7 |
| `isolated_runtime.test.js` | 32/32 |
| `dayJustificationUtils.test.js` | 10/10 |
| `checkedVolumeFingerprint.test.js` | 4/4 |
| `trainingStreakUtils.test.js` | 2/2 |
| `workoutPersistence.test.js` | 3/3 |
| `recapCoachVision.test.js` | 3/3 |
| **Total** | **61/61** |

## Suites pertinentes non exécutées

Sport Aujourd’hui, Programme, P3.3, P3.4, Feedbacks, ledger, GTG, XP/défis, persistance générale hors fichiers ci-dessus : non rejouées dans cette clôture. Aucune validation n’est revendiquée pour ces domaines.

## Notes

`hasWorkoutContent` : tests HW inchangés, justifications seules restent hors contenu séance.  
`stripJustificationsSupersededByActivity` : tests unitaires conservent l’ancien comportement de la fonction ; elle n’est pas branchée en production.  
CJ-14 / SW-01 du runtime isolé décrivent encore des simulateurs historiques pour strip/swapLike ; le produit swap réel a été vérifié par `POST_FIX_LEGACY`.
