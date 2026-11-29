# 07 — Intégrité des données

L’assistant ne crée pas de vérité sportive. Il interroge celles qui existent et, plus tard, leur soumet des écritures déjà prévues par Momentum.

## Sources de vérité

| Domaine | Source | Écriture légitime | Interdit à l’assistant |
|---|---|---|---|
| Séances | `WorkoutTrackerDB` / `workouts` et `workoutSessions` | `persistWorkoutSessionDay`, `putWorkoutRow`, via le pont UI | Ouvrir IndexedDB depuis Python, écrire `localStorage`, dupliquer la ligne |
| Programmes | `WorkoutTrackerContextDB` / `contextData` | Chemin du `WorkoutProvider` (`useWorkoutContextStorage`) | Remplacer le document de contexte |
| Garmin | `GarminDataDB` | Sync existante uniquement | Inventer une activité ou un sommeil manquant |
| XP | `QuietQuestDB` / `xpSystem` | Mécanismes XP et worker `sportXp` | Ajouter des points « pour aider » |
| Règles | `sportingKnowledgeRules.js` et moteurs `src/utils/sport/` | Aucune écriture. Lecture des résultats | Recalculer un volume ou une adhérence dans le prompt |
| Brouillons | État React / overrides de séance (`suppressExerciseForToday`, séries exceptionnelles, etc.) | API du contexte, plus tard, niveau N2 puis N3 | Écraser un brouillon non lu |
| Réglages UI | Snapshot de langue et swipe | Hors sujet | Y mêler les interrupteurs d’assistant et les synchroniser vers le cloud sans décision |

`classifySaveOutcome` peut retourner `UNKNOWN` (timeout, relecture impossible, opération supplantée). L’assistant doit alors dire qu’il ne sait pas si l’écriture a eu lieu, et relire. Il ne réessaie pas en aveugle : un second `put` peut dupliquer ou remplacer.

## Fraîcheur

Tout document d’outil porte `asOf`, la fenêtre demandée, la fenêtre réellement couverte, et `missing`. « Toujours » signifie la couverture réelle renvoyée par le moteur, pas l’invention d’un zéro avant la première séance. Une absence de clé n’est pas une séance à zéro. Un homonyme d’exercice n’est pas fusionné par le modèle : l’identifiant vient du moteur.

Le GTG reste dans son canal (`normalizeGtgData`, `recapGtgUnplannedReading.js`) tant que la façade de volume ne l’inclut pas elle-même.

Les comparaisons n’acceptent que des fenêtres produites par les mêmes fonctions (`isDateInRecapWindow` et les fenêtres déjà utilisées par `buildUserTrainingStateUncached`). Le modèle ne bricole pas deux périodes incompatibles.

## Concurrence

Le pont navigateur réutilise les gateways, qui connaissent déjà les verrous d’upgrade (`releaseWorkoutTrackerConnectionsForUpgrade`, timeouts). L’assistant ne lance pas une seconde connexion IndexedDB « plus directe ». Un appel d’outil pendant une sauvegarde utilisateur attend ou échoue clairement. Il n’écrit pas en parallèle de `persistWorkoutSessionDay`.

Plusieurs onglets : un seul pont d’écriture. Les lectures peuvent se faire dans l’onglet qui détient les données déjà hydratées, pour éviter un second scan.

## Ce qui ne sera pas migré

MA0 à MA11, dans l’état de cette conception :

- pas de nouvelle version d’IndexedDB pour l’assistant ;
- pas de copie de `workouts` vers SQLite ;
- pas de modification de `backend/auth_server.db` ;
- pas de changement des moteurs pour les rendre « plus simples pour le LLM ». Si une façade est nécessaire, elle appelle le moteur et projette un sous-ensemble. Elle ne change pas le calcul.

## Effacement

Supprimer la mémoire de l’assistant efface ses fichiers (préférences déclarées, fils de discussion). Cela ne touche pas `WorkoutTrackerDB`. Désinstaller le processus ne doit pas proposer de « nettoyer » les bases Momentum.

## Preuve avant toute écriture (MA7)

Avant d’autoriser N3 : test qui écrit une séance de fixture, relit, compare, puis restaure. Test qui simule un timeout et vérifie que l’assistant n’annonce pas un succès. Test que le XP et les agrégats ne bougent pas pendant une séance de questions en lecture seule.
