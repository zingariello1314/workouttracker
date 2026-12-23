# DISCOVERY_REPORT — Fonctionnalités connexes non nommées dans le cadrage

**Date :** 2026-12-23

---

## D01 — Motif `pas_le_temps`

**Fonctionnement :** cinquième raison UI.  
**Pourquoi CSC :** le cadrage citait repos, flemme, maladie, autre.  
**Risque :** politique oubliée.  
**Traitement :** inventorier dans toute matrice.  
**Preuve :** `dayJustificationUtils.js:29-35`.

## D02 — `restDaySwaps`

**Fonctionnement :** déplacement de repos pour une semaine, déclenché depuis Today.  
**Pourquoi :** c’est déjà une amorce de R02, distincte des justifications.  
**Risque :** le swap efface une justif `repos` ; P3.4 ne rejoue pas le swap.  
**Traitement :** conserver ; brancher résolution et historique.  
**Preuve :** `WorkoutContext.jsx:753-786`, `TodayTab.jsx:502-537`.

## D03 — Snapshots P3.3 et journal P3.4

**Fonctionnement :** plan historique, `plannedRest`, abstention si non reconstructible.  
**Pourquoi :** base déjà là pour P09 / prévu-réalisé.  
**Risque :** analyses live 28 j / worker encore sur programme actuel.  
**Traitement :** réutiliser, ne pas dupliquer.  
**Preuve :** `calendarPlanCaptureP33.js`, `programRevisionJournalP34.js`.

## D04 — Store `workoutSessions` vs agrégat

**Fonctionnement :** séances journalières séparées.  
**Pourquoi :** explique la survie différentielle séances / justifications.  
**Risque :** P01 — ne pas « réparer » les justifications en touchant ce store.  
**Traitement :** CSC-1 hors `workoutSessions`.  
**Preuve :** `workoutSessionPersistence.js`.

## D05 — `overlayPersistedDayJustifications`

**Fonctionnement :** le brouillon Today réapplique les justifications persistées.  
**Pourquoi :** bug historique d’écrasement déjà rencontré.  
**Preuve :** commentaire `dayJustificationUtils.js:256-259`.

## D06 — `cleanJustifications` exige `createdAt`

**Fonctionnement :** validation stricte au load.  
**Risque :** perte d’anciennes entrées.  
**Traitement :** migration douce en CSC-1, après dump.  
**Preuve :** `validateJustification` `:521-522`.

## D07 — `hasWorkoutContent` ignore le contexte

**Risque :** état vide mémoire puis save.  
**Preuve :** `workoutPersistence.js:208-227`.

## D08 — Second canal P7 via `sessionFeedbacks`

**Fonctionnement :** maladie/douleur/motivation déduites des notes de séance.  
**Risque :** deux vérités ; calendrier ignoré.  
**Traitement :** brancher `dayJustifications` sans supprimer le feedback.  
**Preuve :** `p7BehavioralContextFromProduct.js:108-116`.

## D09 — Reports dans `dailyVariations`

**Preuve :** `readPostponementFlags` `:65-79`.  
**Traitement :** inventorier l’usage réel de ces flags en UI (non exhaustif ici).

## D10 — Définition Récap du jour entraîné inclut Garmin et GTG 100 %

**Preuve :** `recapTrainingDayTruth.js:116-159`, `gtgAloneCountsAsTrainingDay`.  
**Risque :** incohérence avec streak et avec justification (Garmin n’empêche pas toujours la même chose selon l’écran).  
**Note :** `shouldOfferDayJustification` refuse si activité Garmin enregistrée ; `isDayWithoutActivity` ignore Garmin.

## D11 — Cache Récap aveugle aux justifications

**Preuve :** `checkedVolumeFingerprint`.  
**Traitement :** CSC-1 ou lot propagation précoce.

## D12 — SmartBalancing : recommandations causales

Maladie → « système immunitaire » ; flemme → motivation.  
**Risque P10 / §35.**  
**Preuve :** `SmartBalancingTab.jsx:1231-1285`.

## D13 — `stripJustificationsSupersededByActivity` non branché

Le texte UI dit qu’on peut catégoriser repos malgré reps/GTG. Le strip de test ferait l’inverse.  
**Traitement :** décider coexistence vs remplacement (R06).

## D14 — Catalogue moteur sous-déclare les usages

`usedBy: ['enrichment.justifications']` alors que streak et Vision lisent aussi les justifs.  
**Preuve :** `analysisEngineDataCatalog.js:231-240`.

## D15 — Backup localStorage débranché

Le doc de juin 2026 décrivait un backup actif. Le code actuel ne le relit plus.  
**Risque :** faux sentiment de filet.

## D16 — API Today justification distante non câblée

`todayRepository.saveDayJustification` sans appelant prod indexé.

## D17 — `useBalancingAnalysis` non monté en UI

Orchestrateur trouvé, 0 import UI.

## D18 — Mobile web séparé

`apps/mobile-web` : règles d’isolation CSS/SDK. Tout contrat CSC doit passer par les données, pas seulement l’UI desktop.

## D19 — P8 journal d’événements sport

`sportEventJournal` / mutations. Les justifications ne semblent pas émettre d’événement P8 dédié (hypothèse). Utile pour la traçabilité P05.

## D20 — Détection RETURNING à 18 jours

`userTrainingState.detectLifePhase` : trou ≥ 18 j. Indépendant de la fréquence habituelle (cadrage §42).
