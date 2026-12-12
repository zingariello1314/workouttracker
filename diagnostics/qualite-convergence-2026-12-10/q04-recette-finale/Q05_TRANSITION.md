# Transition Q04 → Q05 (préparation seule)

Q04 clos en **GO avec réserves**. Q05 = chantier **charge × séries × répétitions** — **ne pas implémenter ici**.

## Ancrage

- Dépendances : `../q04-seance-cycle/Q05_DEPENDENCIES.md`
- Acquis à préserver :
  - Occurrences / identités de stockage distinctes (parallèle + Q04)
  - Totaux de fenêtre ≠ moyens par séance
  - Prescription historique (P33/P34) vs schedule live
  - Autorité des charges et des séries ; comparabilité des modes (`loadsAreComparable`, refus perHand vs total, reconstructed vs manual)

## Conception future (garde-fous)

1. Pas de score universel arbitraire de « progression ».
2. Distinguer formats (reps, séries, charge, durée / isométrie).
3. Abstention si modes de charge non comparables ou identité d’exercice non démontrée.
4. Cas prioritaires déjà listés dans `Q05_DEPENDENCIES.md` (↑reps±charge, 3→4 séries, variantes tractions, etc.).

## Entrée de chantier recommandée

Partir du code actif de normalisation de charge / set logs + composition d’occurrences Q04, sans second producteur concurrent et sans rouvrir M3.
