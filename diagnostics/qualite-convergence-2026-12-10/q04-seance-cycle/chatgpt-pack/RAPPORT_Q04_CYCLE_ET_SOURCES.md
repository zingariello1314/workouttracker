# Q04 — Séance × cycle + activation prospective Q03

**Édition** : `a58e35de` · **Commit** : aucun · **M3** : non rouverte · **IDB** : non mutée

---

## Q03 — Activation prospective

| Critère | Statut |
|---|---|
| Logique algorithmique | **GO** |
| Branchement de production | **vérifié** (hook `detectDiscoveries` → `classifyPrescribedRealizedDay`) |
| Capture datée P33/P34 | **active** (`freezeDayPlan` / `prepareProgramMutationBundle`) |
| Historique live | **insuffisant** (0 snapshots, pas de journal sur l’export) |
| Publication conformité live | abstention **G** uniquement — normal |

**Décision** : ne pas inventer d’historique ; ne pas modifier la capture déjà branchée. Le contrat A–H est désormais invoqué en production dès qu’il existe des assessments de plans.

Détail : `Q03_PRODUCTION_WIRING.json`, `P33_P34_CAPTURE_AUDIT.json`.

---

## Q04 — Séance × cycle

| Critère | Statut |
|---|---|
| Sources | **GO** (parallèle, graphe de séances, weekdays, Q03) |
| Raisonnement | **GO** (stabilité / exception / transformation / totaux vs moyens) |
| Généralisation | **GO** (tests Hyper, Dips, Tractions, holdouts) |
| Publication | **PARTIAL** (enrichit les parallèles existants ; pas de flood de cartes cycle) |
| Narration | **PARTIAL** (proseHint quand totaux proches / moyens divergents) |
| Non-régression | **GO** sur P0 (`qualiteConvergence` 17/17) ; échecs mission26/30 préexistants documentés |

### Implémentation minimale
- `src/utils/sport/q04CycleRelationEngine.js`
- Enrichissement `metrics.cycleRelation` + hint narratif dans `parallelTrajectoryComposition.js`
- Branchement Q03 dans `recapPeriodDetectDiscoveries.js`
- Tests : `q04CycleRelationEngine.test.js` **9/9**

### Ce que Q04 n’est pas
Un second moteur de trajectoire, ni une carte « le programme se répète » pour chaque mouvement.

### Cycle observé vs prescrit
Le schedule live (lundi Hyperextension + Dips:103 / vendredi Hyperextension + Dips:503) est un **sketch prescrit live**, pas une preuve que ces créneaux étaient applicables sur tout l’historique.

---

## Q05 — Préparation
Voir `Q05_DEPENDENCIES.md`. Conception seulement.

---

## Rejeu 8 horizons
**Non exécuté** — pas de nouveau producteur ; tests ciblés d’abord (mandat §8).

## Fichiers modifiés
- `src/utils/sport/q04CycleRelationEngine.js` *(nouveau)*
- `src/utils/sport/__tests__/q04CycleRelationEngine.test.js` *(nouveau)*
- `src/utils/sport/parallelTrajectoryComposition.js`
- `src/utils/sport/recapPeriodDetectDiscoveries.js`
- `src/utils/sport/plannedVsPerformedAssessment.js` *(retourne `assessments` pour le hook)*
