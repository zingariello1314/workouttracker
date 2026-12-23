# PERSISTENCE_AUDIT — Cycle de vie des justifications

**Date :** 2026-12-23  
**Interdiction respectée :** aucune lecture / écriture des données utilisateur.

---

## 1. Source de vérité

**Preuve :** les justifications sont un champ de l’agrégat sport, pas un store dédié.

| Couche | Rôle | Preuve |
|---|---|---|
| IndexedDB | `WorkoutTrackerDB` / store `workouts`, clé `storageKey` | `workoutDbGateway.js`, `LocalWorkoutRepository.js` |
| Store séances | `workoutSessions` : maps du jour, variations, circuits — **sans** justifications | `workoutSessionDbGateway.js`, `workoutSessionPersistence.js` |
| React | `useWorkoutData` → `WorkoutContext` | `useWorkoutData.js:281` |
| Défauts | `dayJustifications: {}`, version `1.0` | `useWorkoutData.js:194-195`, `workoutAggregateDefaults.js:34-35` |
| Clé | `main` / `user-{id}` / `anonymous` | `workoutPersistence.js:8-12` |

`storageKey` anonyme : mode éphémère possible. Un changement d’origine locale / port / utilisateur change la clé, donc le patrimoine visible.

---

## 2. Cycle de vie

```text
Saisie UI (JustificationModal / Today)
  → setDayJustification
  → updateData (sans sessionDay)
  → saveToDB agrégat complet
  → put ligne workouts

Chargement
  → loadFromDB
  → materializeValidatedFromIdbRow
  → migrateDayJustifications
  → cleanJustifications   ← peut retirer des entrées en mémoire
  → enrichWorkoutStateWithSessions  ← ne touche pas dayJustifications
  → si hasWorkoutContent : commit ; sinon INITIAL_WORKOUT_DATA
```

Écriture : `saveToDB` copie l’objet ou `{}` (`useWorkoutData.js:1059-1063`). Pas d’appel à `cleanJustifications` à l’écriture.

`setDayJustification` n’utilise pas le chemin incrémental `sessionDay`.

---

## 3. Nettoyage au chargement — cause confirmée de disparition mémoire

`migrateDayJustifications` (`useWorkoutData.js:367-390`) s’exécute à **chaque** matérialisation IDB.

`cleanJustifications` retire une entrée si :

- date invalide ou **future** (`isValidJustificationDate`)
- objet invalide
- `reason` hors liste actuelle
- note > 200
- **`createdAt` manquant ou non parsable**

Le résultat nettoyé reste d’abord **en mémoire**. Une sauvegarde complète ultérieure peut persister les suppressions.

**Hypothèse forte, non mesurée :** d’anciennes justifications sans `createdAt` disparaîtraient au premier chargement après l’introduction de cette validation.

---

## 4. Comparaison avec la persistance des séances (§7.1)

| | Séances | Justifications |
|---|---|---|
| Store | `workoutSessions` + fusion au load | ligne `workouts` seulement |
| Écriture jour | `persistWorkoutSessionDay` | aucune |
| Écriture | incrémentale possible | agrégat complet seulement |
| Nettoyage au load | pas d’équivalent `cleanJustifications` | oui |
| `hasWorkoutContent` | coches / reps / étirements comptent | **ignoré** (`workoutPersistence.js:208-227`) |
| Évolution récente | extraction vers store dédié | restées dans l’agrégat, exposées aux réécritures complètes |

**Pourquoi les séances survivent mieux (déduction étayée) :** elles ont une source de vérité journalière rechargée indépendamment. Les justifications dépendent de la dernière écriture complète de `workouts`. Un brouillon Aujourd’hui incomplet, un save sans le champ, ou un état mémoire vidé puis resauvegardé peut les perdre sans toucher `workoutSessions`.

Correctif déjà présent : `overlayPersistedDayJustifications` (`dayJustificationUtils.js:256-269`, `useWorkoutExercises.js:314`, `:343-346`) — le commentaire indique que le brouillon Aujourd’hui **écrasait ou ressuscitait** les justifications du calendrier.

`persistFullDraft` sauvegarde en incrémental `sessionDay` : ce chemin **n’écrit pas** `dayJustifications` dans IDB. L’overlay protège le payload mémoire.

---

## 5. Causes de disparition — confirmées dans le code

| Cause | Statut | Preuve |
|---|---|---|
| `cleanJustifications` au load | Confirmée (mécanisme) | `useWorkoutData.js:535`, `dayJustificationUtils.js:545-577` |
| `saveToDB` : champ absent → `{}` | Confirmée | `useWorkoutData.js:1060-1062` |
| `hasWorkoutContent` ignore les justifications | Confirmée | `workoutPersistence.js:208-227` ; `loadData` `:1437-1452` |
| `flushPendingSaveNow` refuse si `!hasWorkoutContent` | Confirmée | `useWorkoutData.js:1667-1668` |
| Swap qui supprime `repos` | Confirmée | `WorkoutContext.jsx:763-766` |
| Overlay / brouillon Today | Risque historique, overlay actuel | `dayJustificationUtils.js:256-269` |
| `resetDay` + brouillon dirty sans overlay | Possible | `useWorkoutExercises.js:800-866` (spread) |
| Cloud merge : même date, le cloud gagne | Conditionnelle au flag | `workoutAggregateCloudSync.js:197` |
| Cloud `restDaySwaps` fusion peu profonde | Conditionnelle | `:205` |
| `applyRemoteTodayToWorkoutData` écrase le jour | Code présent, **0 appelant prod indexé** | `todayRepository.js:255-257` |
| Backup LS non relu au load actuel | Confirmée | `loadWorkoutFromLocalStorage` 0 appelant ; `loadData` ne lit pas le backup |
| Changement `storageKey` | Confirmée | reset mémoire puis reload `useWorkoutData.js:1631-1636` |
| `loadData` catch → état vide mémoire | Confirmée | `:1454-1457` ; IDB non réécrite dans le catch |
| Strip activité | **Non prod** | appelants = tests seulement |
| Migration schéma IDB dédiée justifications | Absente | version runtime non imposée (`workoutDbGateway.js:13-14`) |
| Recalcul auto des justifications | Absent | pas d’auto-write |
| Fuseau / clé de date | Hypothèse | clés `YYYY-MM-DD` via `getDateStr` ; StatsTab filtre `new Date(dateStr)` sans `T00:00:00` |

Liste du cadrage §7 : changement de version, migration, initialisation, programme, semaine, recalcul, fuseau, cache, restauration, sync, origine locale, port, identifiants, nettoyage « obsolète » — les mécanismes ci-dessus couvrent les causes **trouvées**. Aucune autre suppression volontaire hors `removeDayJustification`, swap `repos`, et `cleanJustifications`.

---

## 6. localStorage

Aucune clé dédiée aux justifications.

| Clé | État actuel |
|---|---|
| `workoutData_backup_*` | fonctions prévues, **0 appelant** indexé dans le chemin load/save actuel |
| `workoutData_preImport_backup` | backup avant import |
| `workoutData_backup` legacy | encore effaçable par nettoyage images d’accueil |

Le document `docs/sport/ANALYSE_PERSISTANCE_AUJOURDHUI_CALENDRIER.md` (2026-06-05) décrivait encore un backup LS actif. **Le code actuel a divergé** : le filet LS n’est plus branché au chargement.

---

## 7. Export / import / restauration

- Export sport inclut `dayJustifications` après `loadFromDB` donc **après** nettoyage mémoire.  
- Import fusionne les maps ; l’import gagne sur conflit de date.  
- Restauration pré-import : `updateData(parsedBackup.data)`.

---

## 8. Workers / caches

Pas de worker dédié aux justifications.  
Caches : voir `DATA_PROPAGATION_AUDIT.md`.

---

## 9. Garanties manquantes vs séances

- Identifiant stable autre que la date  
- Écriture atomique jour  
- Journal de suppression volontaire vs perte  
- Conservation si `createdAt` absent (migration douce)  
- `hasWorkoutContent` incluant le contexte historique  
- Filet de relecture des backups  

P01 : toute correction future doit rester **hors** du store `workoutSessions`.
