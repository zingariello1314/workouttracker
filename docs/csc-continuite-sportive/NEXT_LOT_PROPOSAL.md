# NEXT_LOT_PROPOSAL — Premier lot recommandé (CSC-1)

**Date :** 2026-12-23  
**Verdict CSC-0 pour ce lot :** **GO conditionnel**  
**Ce verdict n’autorise pas l’implémentation.**

---

## Objectif

Rendre les justifications **aussi durables et visibles** que le reste de l’agrégat, sans toucher au patrimoine des séances, et sans encore résoudre automatiquement les cycles.

## Périmètre

1. Dump / procédure de lecture brute (après autorisation A8) — hors code produit si besoin, copie isolée.  
2. Migration non destructive de `dayJustifications` (ne plus supprimer pour `createdAt` manquant ; journaliser).  
3. `saveToDB` : ne pas remplacer un champ absent par `{}` si l’état précédent en avait.  
4. `hasWorkoutContent` : compter justifications, swaps, snapshots.  
5. Fingerprint / cache Récap : inclure `dayJustifications` et `restDaySwaps`.  
6. Tests T47–T52, T56, T61–T66, T73.  
7. Baseline patrimoine séances.

## Hors périmètre

- Auto-repos, alignement ABC, épisodes, nouvelles catégories.  
- Modification des formules d’adhérence / coach.  
- Refonte UI.  
- Store `workoutSessions`.  
- Backfill historique des repos.  
- Mobile UI (contrat données seulement si touché).

## Dépendances

- Validation utilisateur de CSC-0.  
- Arbitrage A8 (dump).  
- Aucune dépendance LLM.

## Fichiers potentiellement concernés

- `src/hooks/useWorkoutData.js`  
- `src/utils/dayJustificationUtils.js`  
- `src/utils/workoutPersistence.js`  
- `src/hooks/useRecapTabMetrics.js`  
- `src/utils/sport/recapComputeScope.js`  
- `src/services/sport/workoutAnalyticsRevision.js` (déjà correct, à réutiliser)  
- tests associés  

**Interdit :** `workoutSessionPersistence.js` sauf lecture de non-régression.

## Risques

R1, R2, R3, R4, R16.

## Contrat de clôture CSC-1

- Justifications valides survivent reload, changement de code compatible, save séance incrémental.  
- Entrées anciennes sans `createdAt` conservées ou migrées, jamais silencieusement perdues.  
- Une justification seule invalide le Récap.  
- Empreinte séances inchangée.  
- Aucune justification inventée.

## GO / NO-GO

**GO conditionnel** si :

- l’utilisateur valide l’audit ;  
- A8 est tranché ;  
- P01 est inscrit au contrat de lot.

**NO-GO** si l’on exige d’abord l’auto-repos ou les épisodes : les fondations de conservation et de cache ne sont pas saines.

## Retour arrière

Revert git du lot. Restauration depuis export / copie IDB isolée. Pas de migration inverse destructive.
