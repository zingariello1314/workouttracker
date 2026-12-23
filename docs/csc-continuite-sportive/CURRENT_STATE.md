# CURRENT_STATE — État réel du système de justification et de continuité

**Chantier :** CSC-0  
**Date :** 2026-12-23  
**Méthode :** inspection du code (`src/`), graphe graft, tests existants cités. Aucune lecture des données utilisateur. Aucun parcours UI live.

Légende d’état (cadrage §5) :

1. Présente et opérationnelle  
2. Présente mais partiellement opérationnelle  
3. Présente mais non connectée  
4. Présente mais inactive ou inaccessible  
5. Défectueuse  
6. Absente  
7. État indéterminable avec les preuves disponibles  

---

## 1. Synthèse

Momentum possède déjà un **système de justification de journée** : cinq motifs, saisie manuelle, persistance dans l’agrégat sport, affichage calendrier, quelques consommateurs analytiques.

Ce système **ne constitue pas** encore une compréhension de la continuité sportive. Les repos planifiés, les swaps hebdomadaires, les snapshots de plan, les feedbacks de séance et les justifications sont **quatre couches distinctes**, souvent non reliées.

L’hypothèse utilisateur selon laquelle les repos historiques seraient automatiquement renseignés **n’est pas confirmée**. Aucune écriture automatique de `dayJustifications.reason = repos` n’a été trouvée.

L’hypothèse selon laquelle la maladie n’aurait que peu d’effet analytique est **partiellement confirmée** : la Vision Coach lit `maladie` ; la majorité des moteurs Récap, P35/P36, Q03, l’assessment, la charge musculaire, l’XP sport et les défis **ignorent** `dayJustifications`.

---

## 2. Fonctionnalités confirmées

### 2.1 Justification manuelle d’une journée — état 1 (opérationnelle, périmètre étroit)

| Élément | Preuve |
|---|---|
| Motifs | `src/utils/dayJustificationUtils.js:29-35` — `maladie`, `flemme`, `pas_le_temps`, `repos`, `autre` |
| Création | `createJustification` `:440-458` — `reason`, `note?`, `createdAt`, `updatedAt` |
| Écriture | `useWorkoutJustifications.setDayJustification` `src/context/WorkoutContext/hooks/useWorkoutJustifications.js:27-61` |
| Suppression | `removeDayJustification` `:63-82` |
| UI Calendrier | `JustificationModal.jsx`, `CalendarDayQuickActions.jsx`, `CalendarHeatmap.jsx` |
| UI Aujourd’hui | `DayJustificationButton.jsx` si `isDayWithoutActivity` |
| Dates futures | refusées `isValidJustificationDate` `:169-184` |
| Note | max 200 caractères `:151`, `:191-193` |

**Limites démontrées :** un seul motif par date ; pas d’épisode multi-jours ; pas d’origine automatique ; pas d’identifiant stable autre que la date.

### 2.2 Affichage calendrier des justifications — état 1

Couleurs, icônes, stats mensuelles par raison : `CalendarHeatmap.jsx:2767-2788`, `:4179-4233`.  
Repos planifié visuel distinct : `isPlannedRestDay` `:1518-1522`, style seulement si pas de justification et pas d’activité `:3256-3274`.

### 2.3 Repos programmé et swap hebdomadaire — état 2

| Mécanisme | État | Preuve |
|---|---|---|
| Jour de repos du programme | 1 | `restDayUtils.js:20-33` — `restConfig.restDay`, sinon premier jour vide, sinon `jeudi` |
| Swap de repos pour une semaine | 2 | `applyWeeklyRestDaySwap` `WorkoutContext.jsx:753-786` persiste `restDaySwaps` |
| Reconnaissance visuelle du repos effectif | 1 | `getEffectiveRestDayForDate` `restDayUtils.js:54-62` |
| Écriture automatique d’une justification `repos` | **6 absente** | aucun writer hors saisie manuelle |
| Alignement de cycle ABC–repos–ABC | **6 absente** | pas d’appariement séance prévue / réalisée |

Le swap **peut supprimer** une justification `repos` du jour où l’utilisateur s’entraîne (`WorkoutContext.jsx:763-766`). Il n’en crée pas sur le nouveau jour de repos.

### 2.4 Historique de plan (P3.3 / P3.4) — état 2

Snapshots de jour `calendarDayPlanSnapshots` et journal de révisions `programRevisionJournalP34.js`.  
P35 distingue `planned_rest`, `planned_missed`, `no_activity_unknown`, `non_reconstructible_plan` (`recapP35DayModel.js`).  
Ces couches **ne lisent pas** `dayJustifications`.

Lookback de capture à l’ouverture : 14 jours (`calendarPlanCaptureP33.js`). Au-delà, le passé lointain peut rester `indeterminate` / `unknown_historical`.

### 2.5 Consommation analytique des justifications — état 2

Consommateurs réels de `dayJustifications` :

- série d’entraînement : **uniquement** `repos` (`trainingStreakUtils.js:9-35`)
- enrichment Récap : comptage par raison (`recapEnrichmentMetrics.js:185-201`)
- Vision Coach : surtout `maladie` et notes de blessure
- StatsTab / SmartBalancing
- calendrier (affichage)

Ignorent les justifications : charge musculaire, assessment, P35/P36, Q03, P7 produit (sauf feedback), XP sport, défis, APE (0 hit `dayJustifications` dans `ape/`).

Le catalogue moteur déclare `usedBy: ['enrichment.justifications']` seulement (`analysisEngineDataCatalog.js:231-240`).

### 2.6 Feedback de séance comme second canal de contexte — état 2 / 3

P7 déduit `maladie` / `douleur` / `motivation` depuis `sessionFeedbacks` (`p7BehavioralContextFromProduct.js:108-116`), **pas** depuis `dayJustifications`. Un jour maladie justifié au calendrier peut rester une séance manquée côté P7.

### 2.7 Report de séance — état 2 / 3

`readPostponementFlags` lit `dailyVariations[date].postponed|postponedTo|deferredTo|status` (`p7BehavioralContextFromProduct.js:65-79`).  
Aucun statut `postponed` dans P3.3/P3.4/Q03. Le report n’est pas un état de justification.

---

## 3. Fonctionnalités partielles, défectueuses, absentes

| Sujet | État | Commentaire |
|---|---|---|
| Conservation des justifications au même niveau que les séances | 2 / 5 | Justifications sur la ligne `workouts` uniquement ; séances dans `workoutSessions`. Nettoyage au load. Voir `PERSISTENCE_AUDIT.md`. |
| Auto-identification des repos à la clôture de semaine | 6 | Aucun traitement de clôture trouvé |
| Distinction repos déplacé vs séance manquée dans toutes les analyses | 2 | P35/Q03 voient le repos **planifié** si snapshot ; le swap n’est pas rejoué par P3.4 seul |
| Épisodes maladie multi-jours | 6 | Un motif par date |
| Adhérence contextualisée | 6 | Adhérence brute / planning sans exclusion maladie |
| Analyses de reprise après interruption | 2 | `userTrainingState` détecte un trou ≥ 18 j (`RETURNING`) sans lire les justifications |
| Déduplication des conséquences d’un même événement | 6 | |
| Cache Récap invalidé par une justification | 5 | `checkedVolumeFingerprint` ignore `dayJustifications` (`useRecapTabMetrics.js:312-417`, `:531`) |
| Tests UI justification / swap | 6 | Aucun e2e ciblé |
| Mobile web justifications | 7 | App mobile séparée (`apps/mobile-web`) ; parité non vérifiée dans cet audit |

---

## 4. Écart avec les problèmes utilisateur (§2)

| Problème | Verdict d’audit |
|---|---|
| 2.1 Justifications historiques qui disparaissent | **Plausible et techniquement étayé.** Causes confirmées dans le code : `cleanJustifications` au load, écriture agrégat fragile, overlay de brouillon Aujourd’hui, swap qui efface `repos`, `saveToDB` qui écrit `{}` si le champ manque. La disparition **réelle** sur les données utilisateur n’a pas été observée (IDB non lu). |
| 2.2 Auto-repos à la clôture de semaine | **Non existant** comme persistance. Le calendrier **affiche** un repos planifié à partir du programme courant + swaps. |
| 2.3 Repos déplacé ≠ séance manquée | **Partiel.** Swap persisté ; P35 peut voir `planned_rest` si snapshot ; plusieurs métriques 28 j relisent le programme actuel. |
| 2.4 Faible exploitation des justifications | **Confirmé** pour la majorité des moteurs. |
| 2.5 Interruptions / reprises | **Confirmé insuffisant.** Pas d’épisode ; maladie non branchée sur P7 produit. |

---

## 5. Ce qui doit être conservé

- Patrimoine des séances (`workoutSessions` + maps).  
- Snapshots P3.3 / journal P3.4 / abstention P35 lorsque le plan n’est pas reconstructible.  
- Séparation GTG / séance classique (`calendarGtgDay.js`, `recapTrainingDayTruth.js`).  
- Garmin passif ≠ activité volontaire pour l’éligibilité à justifier (`dayJustificationUtils.js:289-303`).  
- Principe P35 : jour vide ≠ repos (`recapP35.test.js`).  
- Saisie manuelle existante et priorité utilisateur déjà partielle (pas d’écrasement auto, car pas d’auto).

---

## 6. Limites de cet état des lieux

- IndexedDB / localStorage utilisateur non inspectés.  
- Flags `VITE_WORKOUT_AGGREGATE_CLOUD_SYNC` et API Today distante non lus dans l’environnement d’exécution.  
- Comportement UI non rejoué dans le navigateur.  
- `apps/mobile-web` non audité en profondeur.
