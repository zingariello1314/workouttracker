# CSC-0.1 — Persistance runtime des justifications

## Isolation

- Tests Vitest : jsdom, fixtures, aucune IDB réelle.
- Test IDB isolé : profil Playwright jetable, origine `http://127.0.0.1:4173`, React non chargé.
- Sonde UI isolée : profil vide, `http://localhost:3001`, distinct de Chrome Default.

## `cleanJustifications` — reproduit en test unitaire isolé

| ID | Scénario | Observé |
|---|---|---|
| CJ-01 | valide actuelle | conservée |
| CJ-02 | valide ancienne | conservée |
| CJ-03 | sans `createdAt` | retirée |
| CJ-04 | `createdAt` invalide | retirée |
| CJ-05 | motif `sick` | retirée |
| CJ-06 | motif `blessure` | retirée |
| CJ-07 | note | conservée |
| CJ-08 | champs extra | conservés si valide |
| CJ-09 | mélange | 2 gardées, 1 retirée |
| CJ-10 | jour entraîné | `clean` ne strippe pas |
| CJ-12 | date future | retirée |
| CJ-13 | chaîne brut → mémoire → save simulé | brut intact, mémoire filtrée, save durable vide la date |
| CJ-14 | `stripJustificationsSupersededByActivity` | retire si activité ; **appel production non trouvé** hors tests |

## IndexedDB isolée sans React

7 fixtures écrites, dont une sans `createdAt` et un motif inconnu.  
Après fermeture et réouverture du profil isolé : 7 toujours présentes.  
**Preuve :** IndexedDB brut ne nettoie pas. Le nettoyage appartient au chargement applicatif.

## `saveToDB` / `hasWorkoutContent` — reproduit au niveau fonction / simulation de la ligne d’écriture

- champ absent ou `null` → `{}` (`useWorkoutData.js:1060-1062`)
- justifications seules : `hasWorkoutContent` = false
- swaps seuls / snapshots seuls : false

La chaîne React complète (réhydratation partielle, fermeture rapide, erreur d’écriture, changement d’auth) **n’a pas été rejouée dans le DOM**.

## Parcours UI

Sonde isolée : page d’accueil chargée, bouton « Déverrouillez l’app » visible, stores `workouts` / `workoutSessions` absents après clic Sport.  
Aucun PIN réel n’a été utilisé.  
Les étapes « état affiché / sauvegarde ordinaire / rechargement UI » restent **bloquées**.

## Données réelles

Copie localhost:3001 : 0 justification. La chaîne de disparition n’est **pas observée** sur les données réelles actuelles, faute d’entrée présente.
