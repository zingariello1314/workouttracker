# CSC-1 → CSC-2 — Transmission

CSC-2 n’est pas démarré. Objet prévu : résolution historique des repos.

## Sources historiques réellement disponibles

- 138 séances, cartes reps/checked, 17 snapshots journaliers décembre 2026
- 0 `programRevisionLog`
- 0 justification réelle accessible
- snapshots mensuels : 12 sur copie CSC-0.1 ; 0 sur patrimoine actuel
- journal P8 : 3 `new_session` en CSC-0.1 ; 400 `delete_or_cancel` à la clôture, cartes pourtant intactes

## Limites connues

Ne pas déduire un taux de couverture historique du rapport 17/138.  
Le programme actuel ne doit pas réécrire le passé.  
`isPlannedRestDay` reste lié au programme courant + swap.

## Vérifications encore nécessaires

- Scénario isolé jeudi → dimanche P3.4
- Fiabilité des 17 snapshots vs jours sans snapshot
- État des snapshots mensuels et autorisation éventuelle de restauration depuis copie CSC-0.1
- Qualité du journal P8 après les 400 entrées

## Mécanismes réutilisables

- P3.3 `calendarDayPlanSnapshots`
- P3.4 `resolveHistoricalDayPlanFromJournal`
- `restDaySwaps` / `applyWeeklyRestDaySwap` désormais non destructif
- store justifications + provenance, une fois activé

## Abstention

En cas d’incertitude : ne pas écrire de `repos` inféré, ne pas fabriquer de snapshot rétroactif, distinguer déclaration manuelle et inférence (A2), conserver les conflits `rest-swap` (A6).
