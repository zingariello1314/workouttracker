# 02 — Audit de Momentum

Lecture du code au 28 novembre 2026. HEAD git `8e6207ba`, avec un arbre de travail déjà modifié (moteur d’analyse P7, rapports, `backend/auth_server.db`). Ces fichiers n’ont pas été édités pour MA0.

Momentum est une application Vite/React (`package.json`, nom `workout-tracker`) servie avec un backend FastAPI lancé à part (`npm run dev` = Vite port 3001 + `scripts/start-backend.js`). Le backend observé utilise un virtualenv Python 3.13.9 (`backend/.venv`). Ce virtualenv ne doit pas recevoir les dépendances Jarvis.

## 1. Où vivent les données

Le backend **ne voit pas** IndexedDB. `backend/zlib_server.py` sert la santé, l’authentification SQLite, un miroir d’intentions, un contrôle XP partiel (`backend/api_v1_xp.py`), la base de connaissances, des proxys. `register_phase2_routes` décrit l’intention comme un stub d’idempotence, pas comme l’enregistrement d’une séance.

Les vérités sportives sont dans le navigateur :

| Base | Magasin | Rôle | Accès actuel |
|---|---|---|---|
| `WorkoutTrackerDB` | `workouts`, `workoutSessions` | Historique et journée de séance | `src/services/workout/workoutDbGateway.js` |
| `WorkoutTrackerContextDB` | `contextData` | Programmes, programme actif, historique de programme | `src/services/workout/workoutContextGateway.js` |
| `GarminDataDB` | `activities`, `dailyMetrics`, `deviceMeta`, historiques de sync | Garmin | `src/services/garmin/garminDbGateway.js` |
| `QuietQuestDB` | `xpSystem` (+ magasins hooks) | XP | `src/services/xp/xpDbGateway.js` |

D’autres bases (nutrition, livres, finances, photos, savoirs) existent. Elles sont hors du premier périmètre, et une passerelle future devra les nommer une par une. Il n’y a pas un IndexedDB unique.

Écriture séance : `persistWorkoutSessionDay` ouvre la base, écrit, **relit** pour vérifier. `classifySaveOutcome` (`src/services/workout/saveOutcome.js`) distingue succès, échec et inconnu (timeout, relecture ratée, opération supplantée). Une écriture d’assistant qui ignorerait ce classement pourrait annoncer « c’est enregistré » alors que le statut est `UNKNOWN`.

Le contexte d’entraînement (`src/context/WorkoutContext.jsx`, `useWorkout`) concentre programmes, séance du jour, exceptions, séries. C’est un composant React de plus de deux mille lignes, pas une API stable. S’y brancher depuis Python est impossible. S’y brancher depuis un outil en important le contexte créerait un couplage avec le rendu.

Secours `localStorage` : `backupWorkoutToLocalStorage` dans `src/utils/workoutPersistence.js`. Ce n’est pas la source de vérité. L’assistant ne doit ni la lire comme preuve, ni l’écrire.

## 2. Moteurs analytiques

Les calculs sportifs sont des fonctions pures ou quasi pures sous `src/utils/sport/`, appelées par l’UI de récap. Exemples vus :

- `buildUserTrainingStateUncached` (`userTrainingState.js`) agrège charge, régularité, tendances, avec des champs de confiance et d’évidence ;
- `buildRecapProgramCoachAnalysis` (`recapProgramCoachAnalysis.js`) croise programme, snapshot, fenêtre, Garmin, questionnaire ;
- `recapMuscleLoadEngine.js` porte la fenêtre temporelle (`isDateInRecapWindow`) ;
- `recapGtgUnplannedReading.js` traite le GTG à part ;
- `sportingKnowledgeRules.js` expose `getSportingKnowledgeRule`, `isRuleCurrentlyValid`, `listValidSportingRules` ;
- la couche P7 (`p7SportingLayer.js`, et les fichiers d’arbitrage / scénarios / récupération présents dans l’arbre de travail) formule des implications **bornées par les règles**.

Ces fonctions attendent des snapshots déjà chargés en mémoire JS. Elles ne sont pas des endpoints. Une passerelle MA4 devra :

1. lire via les gateways IndexedDB **dans le navigateur** ;
2. appeler ces fonctions, ou des façades minces écrites plus tard au-dessus d’elles ;
3. renvoyer un document daté (période, couverture, fraîcheur, champs manquants).

Créer ces façades est du travail MA4+, pas une découverte déjà prête. Beaucoup de signatures prennent `snapshot`, `window`, `getExerciseNameById`. L’assistant ne doit pas réimplémenter le snapshot.

Workers déjà en concurrence avec le fil principal :

- `src/workers/sportXp.worker.js` via `sportXpWorkerClient.js` ;
- `src/workers/sportRecapAggregates.worker.js` ;
- `src/workers/recapAdaptiveInsights.worker.js` ;
- `src/workers/recapDiagnostic.worker.js` ;
- worker de sync Garmin ;
- workers nutrition, apprentissage, images ;
- nombreux workers WebGL de fonds (`src/backgrounds/`).

Un LLM local et Whisper sur le GPU du portable s’ajoutent à cette charge. L’isolation de processus ne sépare pas la VRAM. Voir [08-PERFORMANCE-STRATEGY.md](08-PERFORMANCE-STRATEGY.md).

## 3. Navigation et réglages

`src/context/NavigationContext.jsx` expose aujourd’hui `setActiveTab`, `requestOpenEnduranceSubTab`, `requestOpenCalendarDay`. C’est le bon goulot pour un futur `navigate_to`, **dans le processus du navigateur**, pas dans Python. Python peut demander ; l’onglet exécute.

`src/components/tabs/SettingsTab.jsx` est l’emplacement naturel d’une section Assistant. Les réglages UI synchronisés aujourd’hui (`src/hooks/useRemoteSettingsUiSync.js`) portent surtout la langue et la navigation par swipe, vers un snapshot API. Les interrupteurs de l’assistant ne doivent pas être mêlés à ce snapshot distant tant que la confidentialité locale n’est pas spécifiée : un réglage « mode local uniquement » n’a pas à partir sur un serveur.

`src/App.jsx` (`WorkoutTrackerContent`, `renderTabContent`) charge les onglets. Toute entrée Assistant devra être un import dynamique, absent du graphe tant que la section n’est pas ouverte, et absente des effets de démarrage tant que l’assistant est désactivé.

## 4. Ce qui est déjà réutilisable

| Besoin | Existe | Manque pour l’assistant |
|---|---|---|
| Lire une journée de séance | `getWorkoutSessionDay` | Façade stable, schéma de sortie, fraîcheur |
| Écrire une journée | `persistWorkoutSessionDay` + `classifySaveOutcome` | File d’intention, confirmation, journal. Interdit avant MA7 |
| Programme actif | store `contextData` via le contexte React | Lecture hors React, sans tirer `WorkoutProvider` |
| Garmin | gateways + `useGarminData` | Résumé minimal, pas le hook React |
| XP | worker + `QuietQuestDB` + route de contrôle partielle | L’assistant lit le résultat, ne recalcule pas |
| Navigation | `NavigationContext` | Contrat d’intention `navigate_to` |
| Règles métier | `sportingKnowledgeRules` | Les outils doivent refuser une implication `prohibited` |
| Diagnostics perf | `src/dev/todayDiagnostics/todayDiag.js`, scripts `perf:baseline`, `test:perf` | Une campagne de référence **avant** d’activer l’assistant dans l’UI |

## 5. Ce qu’il ne faut pas supposer

- FastAPI n’a pas l’historique des séances.
- Un process Python qui ouvrirait le profil Chrome pour lire IndexedDB serait une deuxième base de fait, fragile et hors des passerelles.
- Dupliquer l’historique dans SQLite « pour que l’assistant puisse raisonner » crée deux vérités.
- `api/v1/intentions/mutation` n’est pas le tuyau d’écriture sportif.
- Le backend d’authentification (`backend/auth_server.db`, déjà modifié dans l’arbre) n’est pas un bus d’assistant.

## 6. Contraintes du navigateur

Une page Momentum peut :

- parler en WebSocket ou HTTP à `127.0.0.1` **si** un service écoute déjà et que l’utilisateur a autorisé le contexte local ;
- tenir le micro **après un geste**, tant que l’onglet est autorisé à le faire ;
- afficher une conversation et interrompre un flux de tokens.

Une page Momentum ne peut pas, de façon fiable et portable :

- démarrer un processus Python si rien n’écoute ;
- rester éveillée après la fermeture du navigateur ;
- garantir un micro permanent pour « Hey Momentum » quand l’onglet est en arrière-plan ou l’écran verrouillé ;
- être le seul propriétaire du micro si plusieurs onglets sont ouverts, sans un verrou (`navigator.locks` ou équivalent).

Donc : le service local est réel ; le navigateur est le client et le **seul** lecteur d’IndexedDB ; le démarrage avec Windows et le maintien après fermeture sont des fonctions du processus, activées par l’utilisateur, jamais des promesses de l’onglet. Le détail d’activation est dans [05-TARGET-ARCHITECTURE.md](05-TARGET-ARCHITECTURE.md).

## 7. Performance actuelle

Ce dossier ne publie aucun chiffre de latence. Les optimisations passées (rendus, agrégats, calendrier, XP, démarrage) sont un contexte, pas une baseline. Les scripts `perf:baseline` et `test:perf` existent et devront servir à **produire** la référence avant qu’un onglet n’importe du code assistant. Aucune mesure n’a été lancée pendant MA0.
