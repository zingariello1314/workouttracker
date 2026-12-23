# CSC-0.1 — Baseline du patrimoine sportif

**Origine :** `http://localhost:3001`  
**Namespace :** `main`  
**Base :** `WorkoutTrackerDB` v15  
**Capture :** dump lecture seule de copie, React non chargé  
**`lastSaved` :** `2026-12-23T20:58:00.462Z`

Cette baseline est indépendante de Golden P3.2a.

## Agrégats

| Mesure | Valeur |
|---|---|
| Journées avec activité dans les maps | 131 |
| Séances (`workoutSessions`) | 138 |
| Occurrences d’exercices | 946 |
| Exercices distincts | 121 |
| Séries | 2 449 |
| Répétitions totales | 39 334 |
| Occurrences avec charge | 332 |
| Entrées isométriques détectées | 0 |
| Jours GTG | 8 |
| Feedbacks de séance | 0 |
| Snapshots jour P3.3 | 17 |
| Snapshots mois | 12 |
| Révisions programme | 0 (`programRevisionLog` absent) |
| Swaps de repos | 0 |
| Justifications | 0 |
| Journal d’événements sport | 3 |

Les dates de séances vont de 2026-01-05 à 2026-12-23.  
Les répétitions par exercice et séries par exercice sont dans le dump local `.local/csc-01/dumps/DUMP_ORIGINS_HERITAGE.json` (hors Git).

## Pourquoi les agrégats ne suffisent pas

Deux patrimoines peuvent totaliser 39 334 répétitions avec des jours, charges ou occurrences différents.  
Les empreintes par journée, séance et occurrence sont dans `CSC_01_HERITAGE_FINGERPRINTS.json`.

## Empreinte globale canonique

`d94eb918aa7a3926f0e08bfda80bd815251748322c850477412283e25d6e2f40`

Champs exclus documentés : `lastSaved`, photos, notes personnelles, blobs Garmin.

## Origine secondaire

localhost:3002 contient un autre petit patrimoine (5 séances, 500 répétitions, 0 justification). Il n’est pas fusionné avec `main` de localhost:3001.
