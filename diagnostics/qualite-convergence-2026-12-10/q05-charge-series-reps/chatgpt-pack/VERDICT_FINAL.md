# Q05 — DÉCISION

| Axe | Décision |
|-----|----------|
| Sources et provenance | **GO** |
| Comparabilité | **GO** |
| Raisonnement | **GO** |
| Généralisation | **PARTIAL** |
| Publication | **PARTIAL** |
| Narration | **GO** |
| Non-régression | **GO** |
| Huit horizons | **exécutés** |
| Verdict global | **GO avec réserves** |

## Justifications
- **Sources GO** — `a58e35de`, LIVE_INPUTS + challenges, integrityOk.
- **Comparabilité GO** — `loadsAreComparable` + lectures Q05 ; unknown≠0 ; perHand≠total ; reconstructed refusé.
- **Raisonnement GO** — dimensions croisées ; indéterminé charge↑reps↓ ; pas de score unique ; tests + sonde cohérents.
- **Généralisation PARTIAL** — beaucoup de charges répliquées sur ce snapshot ; peu de cas manuels charge↑ publiés.
- **Publication PARTIAL** — enrichissement trajectoire actif ; surface éditoriale encore mince (voulu : pas de flood) ; métriques slim absentes.
- **Narration GO** — prose proportionnée (abstention Curl Zottman ; sonde Oiseaux charge↑).
- **Non-régression GO** — 788 cartes, Q04/P0 verts, pas de nouveau producteur.
- **8 horizons exécutés** — ~90 s.

## Réserves
1. Observabilité audit (`loadSeriesReps` / `cycleRelation`) → Q08.
2. Couverture publication des hausses de charge encore limitée sur ce jeu de données.
3. Style / titres → Q07.

## Fichiers modifiés
- `src/utils/sport/q05LoadSeriesRepsInteraction.js` (nouveau)
- `src/utils/sport/recordedLoad.js` (nouveau)
- `src/utils/sport/exerciseTrajectoryAnalysis.js`
- `src/utils/sport/sessionWorkProfile.js`
- `src/utils/sport/__tests__/q05LoadSeriesRepsInteraction.test.js` (nouveau)
- `src/utils/sport/__tests__/p4SessionDemand.test.js` (fixture manuelle)

Pas de commit. Pas de mutation IDB. M3 non rouverte.
