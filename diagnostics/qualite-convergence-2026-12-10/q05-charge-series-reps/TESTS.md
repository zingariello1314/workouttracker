# Q05 — Tests

## Exécutés (vert)
| Suite | Résultat |
|-------|----------|
| `q05LoadSeriesRepsInteraction.test.js` | **18/18** |
| `qualiteConvergenceP0P1.test.js` | **17/17** |
| `p4SessionDemand.test.js` | **16/16** (fixture manuelle alignée autorité) |
| `q04CycleRelationEngine.test.js` | **9/9** (non-régression) |
| Sonde trajectoire `PRODUCT_PROBE.json` | digest `a58e35de` |
| Rejeu 8 horizons | `integrityOk`, 788 cartes |

## Couverture discriminante
- Positifs : reps↑ charge stable ; charge↑ reps stables ; format per-set ; 3→4 manuel
- Négatifs : charge↑ reps↓ ; charge↓ reps↑ ; perHand vs total ; reconstructed ; unknown≠0 ; court historique ; isométrique ; fréquence ; variantId
- Holdouts : hausse <8 % ; BW→lest ; variantes

## Non exécutés ici
- Inspection navigateur UI (Vite calendar hors Q05 — préflight B OK en compilation)
- Batterie mission26/30 complète (hors périmètre)
