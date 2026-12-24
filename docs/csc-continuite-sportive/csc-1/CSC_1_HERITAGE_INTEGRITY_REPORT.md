# CSC-1.7 / 1.8 — Intégrité du patrimoine

## Cartes séances

Comparaison méthode CSC-1, copies lecture seule :

| Capture | lastSaved | séances | reps | occurrences | séries | empreinte | justifs | snap. jour | snap. mois |
|---|---|---|---|---|---|---|---|---|---|
| CSC-0.1 copie brute | 2026-12-23T20:58:00.462Z | 138 | 39 334 | 946 | 2 449 | `dbc0fccd…` | 0 | 17 | 12 |
| CSC-1 clôture 22:54Z | 2026-12-23T22:37:30.355Z | 138 | 39 334 | 946 | 2 449 | `dbc0fccd…` | 0 | 17 | **0** |

Empreinte complète clôture : `dbc0fccdf916eb0ac790ac0bdb72c1370d7f70a8e23a7cc138bf22a09dd52878`.  
`MomentumDayJustificationDB` : absente du profil réel.

Les cartes `reps` / `checkedExercises` restent 924 / 923. Aucune séance nouvelle. Aucune justification réelle créée.

## Écart snapshots mensuels

Les clés `2026-01` … `2026-12` présentes sur la copie CSC-0.1 sont absentes à la clôture. `calendarMonthPlanSnapshots` est un objet vide. Les 17 snapshots journaliers `2026-12-09` … `2026-12-25` sont intacts.

Cet écart n’est pas une mutation de test CSC-1 isolée. Il est apparu sur le profil réel entre la baseline 21:48 (12 snapshots) et `lastSaved` 22:37. CSC-1 n’a pas modifié le code d’écriture des snapshots mensuels. La causalité exacte (usage réel, HMR, sauvegarde d’état incomplet) n’est pas démontrée. Aucune restauration n’a été faite : restauration réelle interdite sans autorisation. La copie CSC-0.1 conserve les 12 clés.

## Journal P8

CSC-0.1 : 3 entrées `new_session`.  
Clôture : 400 entrées `delete_or_cancel` / champ `reps` / `afterValue` null, même timestamp `2026-12-23T22:36:49.036Z`.  
Les cartes reps actuelles restent pourtant identiques en compteurs et empreinte. Le journal a enregistré des suppressions qui ne correspondent plus à l’état des cartes. À investiguer hors activation CSC-1. Données nominatives hors Git.

## Physique

Copies à chaud, Chrome en cours d’exécution. Hash LevelDB clôture `9f19f9d5833ffe7e30db8adb245a079d36d8cf40363da375ec16188e52127032`. Non atomique. Dump logique cohérent.

## Fixtures isolées

La recette a ajouté une séance fixture (8 reps) après la justification. Seules ces mutations de test sont attendues sur le profil isolé.
