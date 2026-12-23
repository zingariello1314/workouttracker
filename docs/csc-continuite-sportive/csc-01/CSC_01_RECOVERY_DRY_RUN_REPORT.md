# CSC-0.1 — Simulation de récupération

**Support :** fixture isolée uniquement.  
**Artefact local :** `.local/csc-01/dumps/RECOVERY_DRY_RUN.json`

## Copie réelle

Avant : 0 justification.  
Après simulation : 0 justification.  
Rien à restaurer.

## Fixture isolée

| Date | Avant | `cleanJustifications` actuel | Récupération proposée |
|---|---|---|---|
| 2026-12-01 | `repos` + `createdAt` | conservée | conserver telle quelle |
| 2026-12-02 | `maladie` sans `createdAt` | retirée | récupérable, `createdAt=null`, `createdAtUnknown=true` |
| 2026-12-03 | `sick` | retirée | non récupérable sans arbitrage de mapping |
| 2026-12-04 | `flemme` + `createdAt` invalide | retirée | récupérable, incertitude conservée, note préservée |

Aucune `createdAt` historique n’a été fabriquée.  
Aucune écriture n’a été faite dans IndexedDB réelle.
