# Rapport de décisions — Convergence qualité Analyses (10/12/2026)

**Révision code de base :** `3e8cf38f`  
**Édition observée :** fingerprint `52cff6af`, 766 cartes (distincte de M3 `a58e35de` / 758)  
**Statut M3 :** non signé par l’utilisateur ; non rouvert automatiquement  
**Contrainte :** aucun commit dans cette livraison

---

## 1. Réconciliation

| Élément | Valeur |
|---|---|
| HEAD Git | `3e8cf38f` |
| Diffs locaux | nombreux (assistant MA3-BIS-R, AF2, audit doc) — **hors** moteurs analyses jusqu’aux correctifs ci-dessous |
| Export 10/12 | `momentum-ANALYTICAL_AUDIT-p8-open-v3-…090Z.json` + TRACE `reuse_existing_packs` |
| Trace | **assemblage** ≠ `instrumented_recompute` — `not_called` ≠ inactif produit |

---

## 2. Table exigence → code → écart → correction

| Exigence / défaut | Code (avant) | Écart | Correction | Test | Verdict |
|---|---|---|---|---|---|
| F04 séances longues + 6 min défis | `detectDiscoveries` L517–526 : abstention seulement si « aucune durée » | `minutesMostlyChallenge` encore narré comme durée de séance | Abstention aussi si défis partiels | `qualiteConvergenceP0P1` | **P0 corrigé** |
| F05 100 h « séance après séance » | `recapMilestoneEngine` CUMUL_HOURS | Couverture minutes non stampée ; prose trop assurée | `durationCoverageOk`, operator `documentary_present` si couverture &lt; 70 %, prose qualifiée | idem | **P0 corrigé** (preuve ledger encore limitée) |
| F10 accords Hyperextension pèsent | structural_memory + polish | Verbes pluriels sur singulier | `isPluralExerciseLabel` + polish regex | idem | **P0 corrigé** |
| F10 tic « répéter ce volume… » | close structural_memory | Projection générique | Constat factuel + polish | idem | **P0 corrigé** |
| F03 Aujourd’hui / historique | structural_memory today | Titre 30j promu comme découverte du jour | Titre « contexte… hors événement d’aujourd’hui » + démotage `selectCollectively` | idem | **P0 corrigé** |
| F01/F02 Hyper cycle | `findParallelTrajectoryClusters` par titre exact | Cartes même geste / titres différents non reliées ; moyenne de créneaux | Cluster par **nom** ; `sessionTotals` snapshot ; thèse **modal + exceptions** | idem (P1) | **P1 partiel** — démontré unitaire ; rejeu 8 périodes non encore rejoué ici |
| F06 sommeil | — | Non traité dans ce patch | Backlog P0 suite | — | **Ouvert** |
| F07 triceps | — | Vérif densominateur non faite | Backlog | — | **Ouvert** |
| F11 validateurs export | proseAudit=0 / not_evaluated=766 | Branchement export | Backlog P0 | — | **Ouvert** |
| F12 never_tested | reuse packs | Instrumentation | Rejeu `instrumented_recompute` requis | — | **Ouvert** |
| F13 export incomplet | exporteur | Métadonnées | Backlog produit | — | **Ouvert** |

---

## 3. Fichiers modifiés (mécanismes)

- `src/utils/sport/recapPeriodDetectDiscoveries.js` — durée partielle ; accords ; today context ; tic close  
- `src/utils/sport/recapMilestoneEngine.js` — couverture 100 h  
- `src/utils/sport/recapEditorialPolish.js` — accords + tic  
- `src/utils/sport/collectiveSelection.js` — démotage today historique  
- `src/utils/sport/parallelTrajectoryComposition.js` — cluster nom ; habitual level ; sessionTotals snapshot  
- `src/utils/sport/__tests__/qualiteConvergenceP0P1.test.js` — **nouveau**

---

## 4. Compétences C01–C16 (état après ce patch)

| ID | Verdict provisoire | Preuve |
|---|---|---|
| C01 Identités | **PARTIEL** | Pas de fusion ; cluster + comparaison ; holdout nom/chiffres à étendre |
| C02 Autorité réalisé | inchangé (acquis M3) | — |
| C03 Plan daté | inchangé | snapshots day plan déjà utilisés si présents |
| C04 Stabilité vs exception | **AMÉLIORÉ** | `assessHabitualLevelAcrossSlots` 7×48+1×24 |
| C05 Cycle | **AMÉLIORÉ** | thèse habituelle prioritaire sur delta de totaux |
| C06 Attribution | inchangé | — |
| C07–C09 | inchangé | — |
| C10 Sommeil | **OUVERT** | F06 |
| C11 Muscle | **OUVERT** | F07 |
| C12 Temporalité | **AMÉLIORÉ** | today context demote |
| C13 Admissibilité | inchangé | budget 11 présentation |
| C14 Mémoire | **OUVERT** | Mollets 6 horizons |
| C15 Prose/claim | **AMÉLIORÉ** | accords, durée, 100 h |
| C16 Éval indépendante | **EN COURS** | suite holdout + rejeu |

---

## 5. Gates

| Gate | Verdict Cursor | Commentaire |
|---|---|---|
| **P0** | **NO-GO partiel** | F04/F05/F03/F10 traités ; F06/F07/F11/F13 ouverts ; validateurs non rebranchés sur lot 766 |
| **P1** | **EN COURS** | Golden Hyper unitaire OK ; pas encore rejeu 8 horizons instrumenté ni aveugle |
| **P2** | backlog | visuels, perf, feedback |

**Pas de GO global auto-attribué.**

---

## 6. Prochaines actions bornées

1. Rejeu `instrumented_recompute` 8 périodes sur même snapshot → avant/après textes Hyper, volume 7j, 100 h, today.  
2. P0 sommeil (profondeur atypique + prose non causale) et gate validateurs sur lot réel.  
3. Holdout C01/C04/C05 avec curl/dips/tractions (pas Hyperextension).  
4. Mémoire éditoriale : Mollets multi-horizons.  
5. Aucun commit sans autorisation explicite.

---

## 7. Limites honnêtes

- Pas de rejeu live des 766 cartes dans cette passe.  
- `sessionDurations` reste absent du schéma workout ; minutes via calendrier/défis/Garmin.  
- La thèse Hyper dépend de `reps` snapshot + cluster ; prescription historique seulement si day-plan snapshots présents.  
- Tests Mission 37 « édition editorial » échouent déjà hors de ce chantier (p8-open-v3 vs attente v36).
