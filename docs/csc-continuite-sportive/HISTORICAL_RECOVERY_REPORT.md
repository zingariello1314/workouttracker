# HISTORICAL_RECOVERY_REPORT — Récupération des justifications anciennes

**Date :** 2026-12-23  
**Contrainte :** aucune suppression, migration, restauration, ni recréation artificielle.

---

## 1. Ce qui a été recherché

| Source | Contient des justifications ? | Relue au chargement actuel ? | Preuve |
|---|---|---|---|
| IDB `workouts` | Oui, champ d’agrégat | Oui | `loadFromDB` |
| IDB `workoutSessions` | Non | Fusion maps seulement | payload séance |
| Ligne legacy `result.data` | Possible | Oui, flatten puis materialize | `useWorkoutData.js:534` |
| Backup LS agrégat | Oui **si** une ancienne version l’a écrit | **Non** | 0 appelant load |
| Backup LS séance | Non | 0 appelant | slice sans justifications |
| `workoutData_preImport_backup` | Oui si le backup en contenait | Restauration manuelle seulement | `useAllDataExportImport.js` |
| Cloud aggregate | Oui si sync et snapshot | Si cloud plus récent | flag env |
| Export JSON utilisateur | Oui si exporté après load | Import manuel | sportExportBundle |

**Non vérifiable ici :** contenu réel de l’IDB / LS de la machine utilisateur. Cet audit n’a ouvert aucun stockage navigateur.

---

## 2. Classification

### 2.1 Données manuelles potentiellement encore présentes

Les justifications encore dans `workouts.dayJustifications` **et** valides selon `cleanJustifications` sont récupérées au load.  
C’est le seul chemin de récupération automatique actuel.

### 2.2 Données manuelles potentiellement encore en IDB mais filtrées au load

Entrées sans `createdAt`, raison obsolète, date future, note trop longue : encore en IDB jusqu’à la prochaine sauvegarde complète, **invisibles** après materialize.  
**Récupération possible** uniquement par lecture brute IDB **avant** toute nouvelle sauvegarde. Non faite dans cet audit.

### 2.3 Données automatiques

Aucune justification automatique n’est produite. Il n’y a donc **rien à « retrouver »** comme repos auto historique. Les snapshots `plannedRest` P3.3 / mensuels sont une autre donnée, pas un motif utilisateur.

### 2.4 Données dans d’anciens backups LS

Potentiellement récupérables **hors application**, si les clés existent encore. Le chargement actuel ne s’en sert pas. `HomePageImageSettings` peut encore effacer `workoutData_backup`.

### 2.5 Données reconstruites

On peut **recalculer** un repos planifié à partir du programme **actuel** + swaps. Ce n’est **pas** une récupération de justification manuelle. P09 interdit de réécrire les obligations anciennes à partir du programme actuel. P3.4 refuse la reconstruction avant `journalIntroducedAt` sans snapshot.

### 2.6 Données ambiguës

Repos planifié affiché ≠ justification `repos` saisie. Un historique visuel de repos ne prouve pas qu’une justification a existé.

### 2.7 Données irrécupérables

Si une sauvegarde complète a déjà persisté un `dayJustifications` nettoyé ou vide, et qu’aucun backup / export / cloud ne contient l’ancienne map, les motifs manuels sont **irrécupérables**.  
Les séances peuvent rester intactes dans `workoutSessions` pendant ce temps — ce qui correspond au constat utilisateur.

---

## 3. Plan de récupération proposé (non exécuté)

1. Autorisation explicite utilisateur.  
2. Copie isolée en lecture seule de `WorkoutTrackerDB` / `workouts` pour chaque `storageKey`.  
3. Extraire `dayJustifications` **brut**, avant `cleanJustifications`.  
4. Classer : valides / sans `createdAt` / raison inconnue / dates invalides.  
5. Inventorier LS `workoutData_backup*` et `workoutData_preImport_backup` sans les réinjecter.  
6. Inventorier exports JSON disponibles.  
7. Ne réinjecter que les entrées manuelles **prouvées**, avec journal de récupération.  
8. Ne jamais inventer un `repos` pour un jour simplement vide ou planifié.

---

## 4. Limites des preuves

Sans dump, on ne peut pas affirmer que des justifications **ont** disparu chez l’utilisateur, ni combien. On peut affirmer que **plusieurs mécanismes du code peuvent les faire disparaître** alors que les séances suivent un autre cycle de vie.
