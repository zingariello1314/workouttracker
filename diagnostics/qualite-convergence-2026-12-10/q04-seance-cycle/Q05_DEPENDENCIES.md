# Q05 — Préparation (dépendances)

## Sources vérifiées
- `exerciseWeights`, `exerciseSetLogs`, `exerciseWeightPerArm`
- `normalizeWeightMode` / `normalizeLoadContext` / `loadsAreComparable`
- Set mechanism trajectory (`more_sets_same_reps`, reconstructed vs manual)

## Mécanismes existants
- Comparabilité de charge (refuse perHand vs total, reconstructed, variant)
- Checks sémantiques `incompatible_weight_modes`, `reconstructed_presented_as_manual`
- Totaux vs moyennes déjà séparés (M29–31 + Q04 totals_near_means)

## Dépendances Q05 ← Q04 / Q03
1. Occurrences distinctes stables (parallèle + Q04) avant d’attribuer une hausse de reps à une « progression ».
2. Prescription historique (Q03/P33) avant de dire qu’un format 3×12→4×12 est un choix volontaire vs écart au plan.
3. Modes de charge comparables — sinon abstention.

## Cas de test à privilégier
- ↑ reps + ↓ charge (même mode)
- ↑ reps + ↑ charge
- 3→4 séries charge inchangée
- perHand vs total (non comparable)
- isométrique / durée
- variantes tractions (pronation/supination) déjà séparées par storage id

## Difficultés
- Charges absentes sur une partie de l’historique
- Reconstruction de séries depuis le total
- Pas de score global de progression
