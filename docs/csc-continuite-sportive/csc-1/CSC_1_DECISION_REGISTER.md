# CSC-1 — Registre des décisions

## Décisions d’implémentation

- Option C retenue et implémentée derrière flag.
- Base `MomentumDayJustificationDB` indépendante ; WorkoutTrackerDB non versionnée.
- `hasWorkoutContent` inchangé ; `hasJustificationHeritage` ajouté pour persist/load.
- `cleanJustifications` non destructif.
- Swap conserve `repos` et marque un conflit.
- Coexistence séance + justification : strip non branché.
- Activation réelle interdite par défaut.
- Aucune migration réelle.
- Aucun commit.

## Arbitrages archivés pour la suite

### A1 — Continuité
Distinguer continuité du programme et activité réelle. Un repos légitime peut préserver la continuité sans compter comme séance. Implémentation : CSC-2+.

### A2 — Repos automatiques
Un repos inféré reste distinct d’une déclaration manuelle. Provenance et correction préservées. Implémentation : CSC-2.

### A5 — Coexistence
Une séance et une justification peuvent coexister. Protection contre suppression : CSC-1. Interprétation analytique : phases suivantes.

### A6 — Swaps
Un déplacement de repos ne supprime pas une déclaration. Protection donnée : CSC-1. Résolution des contradictions : CSC-2.

Ces arbitrages n’autorisent pas les moteurs CSC-2+.
