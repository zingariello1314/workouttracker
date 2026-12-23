# CSC-0.1 — Changements de version

## Historique dépôt

- `8bc75611` (2025-11-27) : introduction des justifications (`maladie`, `flemme`, `pas_le_temps`, `autre`) **et** de `createdAt manquant` / `cleanJustifications`.
- `d324660e` : ajout du motif `repos`.
- HEAD actuel : `796b5595`. Fichiers CSC de persistance non modifiés depuis CSC-0. Les changements non commités concernent atmosphere-lab.

## Schéma observé sur copies

| Origine | WorkoutTrackerDB |
|---|---|
| localhost:3001 | v15, stores `workouts` + `workoutSessions` + `workoutSavepoints` |
| 127.0.0.1:3001 | v13 |
| 127.0.0.1:4173 / 5173 | v12, parfois sans store `workouts` |
| ports 3010–3027 | v11–v12, 0 ligne workout |

## Reproductions

- Ancien format sans `createdAt` → `cleanJustifications` : **reproduit unitairement**.
- Ancienne version de base réelle → version actuelle : **non rejouée** ; les anciennes origines accessibles n’ont pas de justifications.
- Rechargement après changement de code sur profil réel : **interdit / non fait**.

## Limite

On ne dispose pas d’un binaire exact de chaque ancienne version applicative. Les fixtures représentent le contrat actuel de validation, pas une exécution de l’ancien bundle.
