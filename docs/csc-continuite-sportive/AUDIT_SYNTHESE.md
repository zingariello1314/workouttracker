# AUDIT_SYNTHESE — CSC-0

**Date :** 2026-12-23  
**Autorisation :** lecture seule. Arrêt après cette restitution.  
**Dossier :** `docs/csc-continuite-sportive/`  
**Verdict premier lot :** **GO conditionnel** — n’autorise pas l’implémentation.

---

## 1. État réel du système de justification

Un système manuel existe et fonctionne pour saisir, afficher et persister cinq motifs sur une date.  
Il n’est pas un système de continuité sportive.  
Quatre couches coexistent : justification, repos planifié + swap, snapshots de plan, feedback de séance.  
Les séances historiques ont un store journalier dédié. Les justifications restent un champ de l’agrégat `workouts`, plus fragile.

## 2. Liste exhaustive des motifs existants

Dans l’UI de justification :

1. `maladie` — Maladie  
2. `flemme` — Flemme  
3. `pas_le_temps` — Pas le temps  
4. `repos` — Repos  
5. `autre` — Autre  

Hors UI justification, mais pertinents : `douleur` / `motivation` déduits du feedback P7 ; états P35 `planned_rest` / `planned_missed` / `no_activity_unknown`.

## 3. Causes confirmées ou potentielles de disparition

**Confirmées dans le code (mécanismes) :**

- `cleanJustifications` à chaque load IDB (`createdAt` obligatoire, raison hors liste, date future).  
- `saveToDB` écrit `{}` si `dayJustifications` est absent.  
- `hasWorkoutContent` ignore les justifications.  
- Swap qui supprime une justif `repos`.  
- Justifications hors du chemin incrémental `workoutSessions`.  
- Backup localStorage plus relu au chargement actuel.  
- Overlay Today : preuve qu’un écrasement par brouillon a déjà existé.

**Non observé :** la disparition sur les données réelles (IDB non lu).

## 4. Capacités réelles de reconnaissance des repos

- Affichage du repos effectif (programme courant + swap) : oui.  
- Snapshot `plannedRest` : oui, si capture P3.3.  
- Écriture automatique de justification `repos` à la clôture de semaine : **non**.  
- Rattrapage des justifications si l’app est fermée : **non**.  
- Alignement ABC / repos déplacé comme résolution de cycle : **non**.

## 5. Analyses qui exploitent effectivement les justifications

- Streak : `repos` uniquement.  
- Enrichment / Snapshot : comptes.  
- Vision Coach : surtout `maladie`.  
- StatsTab, SmartBalancing, calendrier.

## 6. Analyses qui les ignorent

Charge musculaire, assessment, P35/P36, Q03, P7 produit (sauf feedback), coach programme (sauf streak), userTrainingState décisionnel, XP sport, défis, APE.  
Le catalogue moteur ne déclare que `enrichment.justifications`.

## 7. Fonctionnalités connexes découvertes

Voir `DISCOVERY_REPORT.md` : `pas_le_temps`, `restDaySwaps`, P3.3/P3.4, store séances, overlay, clean `createdAt`, `hasWorkoutContent`, P7 feedback, reports `dailyVariations`, jour entraîné Garmin/GTG, cache Récap, SmartBalancing causal, strip non branché, backup LS débranché, mobile séparé, RETURNING 18 j.

## 8. Risques pour le patrimoine sportif

Le chantier **peut** rester hors des séances (P01).  
Le risque principal actuel porte sur les **justifications**, pas sur les séances.  
Un lot trop large (toucher `workoutSessions`, backfill, save agrégat maladroit) créerait un risque séances. CSC-1 doit l’interdire explicitement.

## 9. Écarts avec la vision cible

Pas d’épisodes, pas d’adhérence contextualisée, pas de reprise structurée, pas de déduplication, pas de résolution d’ambiguïté, programme actuel encore utilisé par certains calculs, cache Récap sourd aux justifications, maladie calendrier invisible pour P7.

## 10. Décisions nécessitant une validation

A1–A10 dans `DECISION_REGISTER.md`, en particulier : streak et repos planifié ; auto = dérivé ou justification ; dump IDB ; maladie et dénominateur ; coexistence justif + séance.

## 11. Premier lot recommandé

**CSC-1 — Intégrité et persistance** (+ invalidation cache Récap).  
Détail : `NEXT_LOT_PROPOSAL.md`.

## 12. Preuves manquantes

- Contenu réel IndexedDB / localStorage utilisateur.  
- Parcours UI live calendrier / Récap après justification.  
- Flags cloud / API Today dans l’environnement d’exécution.  
- Parité `apps/mobile-web`.  
- Mesure runtime du cache Récap périmé.  
- Usage réel des flags `dailyVariations.postponed*` dans l’UI.  
- Baseline chiffrée du patrimoine (comptes / empreintes) — non calculée, données utilisateur non lues.

## 13. Verdict

**GO conditionnel** pour CSC-1, sous réserve de validation explicite de cet audit et de l’arbitrage dump (A8).  

**NO-GO** pour CSC-2+ (résolution auto, épisodes, formules) tant que la conservation et la propagation ne sont pas fiabilisées.

L’audit s’arrête ici.
