# Q05 — Conception charge × séries × répétitions (pas d’implémentation)

## Données et comparabilité

| Signal | Source | Limite |
|---|---|---|
| Charges | `exerciseWeights`, set log `weight` | Modes `total` / `perHand` / `bodyweight` / `assisted` |
| Comparateur | `loadsAreComparable` | Refuse per_arm vs total, reconstructed, variant change |
| Normalisation | `normalizeLoadContext` (APE) | Fingerprint de charge |
| Séries manuelles | `exerciseSetLogs` trusted | OK |
| Séries reconstruites | reconcile from total | Ne pas vendre comme manuel |
| Isométriques / durée | unit time | Hors volume reps |
| Variantes | bank key / variantId | Coupe la comparabilité |
| Totaux / moyennes | trajectory volume + setMechanism | Déjà séparés (Mission 29–31) |

## Relations pertinentes (à investiguer plus tard)

1. ↑ reps + ↓ charge (même mode) → volume ≠ force  
2. ↑ reps + ↑ charge → candidat progression **si** modes comparables  
3. 3→4 séries même charge → structure, pas preuve de force  
4. Charge absente / bodyweight flou → **abstention**  
5. perHand vs total → **non comparable** (déjà testé semantic)

## Interdit

Score global de progression arbitraire.

## Réutilisable maintenant

- `sessionDemandComparison.js` (`loadsAreComparable`)  
- `exerciseSetLogUtils.js` / `normalizeWeightMode`  
- `apeFormatSignature.normalizeLoadContext`  
- Checks `incompatible_weight_modes`, `reconstructed_presented_as_manual`  
- Trajectoires `setMechanism` (more_sets_same_reps, etc.)

## Statut conception

**Partielle** — briques de comparabilité présentes ; pas de moteur relationnel charge×séries×reps unifié ni publication dédiée.
