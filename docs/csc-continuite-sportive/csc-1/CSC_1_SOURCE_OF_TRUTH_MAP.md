# CSC-1.1 — Carte de source de vérité

## Après activation du flag v2

| Rôle | Acteur |
|---|---|
| Possède les données | `MomentumDayJustificationDB` / store `records` |
| Peut modifier | `dayJustificationService` uniquement pour create/update/delete/import |
| Peut lire | service, hydrate load, export |
| Produit la projection | `projectDayJustifications` / `projectRecordsToDayMap` |
| Consomme la projection | Calendrier, streak, Récap, stats, export agrégat, analyses existantes |
| Reconstruction | relecture du store → `dayJustifications` |
| Neutralisation anciennes écritures | `saveToDB` reprojette depuis le store ; import refuse tombstone et n’écrase pas un enregistrement plus récent sans stratégie |

## Avant activation

L’agrégat `workouts.dayJustifications` reste l’autorité. Les correctifs non destructifs s’appliquent déjà.

## Flux d’écriture UI (flag on)

JustificationModal → `setDayJustification` / `removeDayJustification` → service → confirmation transaction → projection → `updateData(..., { strict: true })`.

## Consommateurs de projection

- `CalendarHeatmap` / détail jour
- `useJustificationAnalysis`, balancing, streak
- `useRecapTabMetrics` (clé de cache)
- export sport
- `todayRepository.applyRemoteTodayToWorkoutData` (écrit encore la projection ; raccord service incomplet, risque résiduel)

## Interdit

Deux autorités concurrentes. Un agrégat vide ne vide pas le store. Un tombstone n’est pas ressuscité par un import legacy.
