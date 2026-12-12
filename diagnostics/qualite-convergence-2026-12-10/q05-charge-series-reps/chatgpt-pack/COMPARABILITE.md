# Q05 — Contrat de comparabilité

## Répétitions
| Notion | Usage |
|--------|--------|
| Total séance | `totalReps` |
| Reps / série | `perSet` (séries documentées) |
| Nombre de séries | `setCount` |
| Cumul période | volume fenêtre (existant) — distinct du contenu séance |

## Charges
| Notion | Règle |
|--------|--------|
| Totale / perHand | Modes distincts ; pas de conversion implicite |
| Additionnelle / BW | BW connu ≠ charge 0 inventée |
| Inconnue | `recorded: false` — **jamais** assimilée à 0 kg |
| Reconstruite / répliquée | Non comparable (`reconstructed_load`) |

## Provenance
| Source | Traitement |
|--------|------------|
| Séries manuelles | Autorité `manual` / `recorded` — peut fonder MORE_SETS |
| Reconstruites | Descriptive only — pas « séries effectuées » |
| Prescription | Q03/P33 — hors invention historique |
| Totaux seuls | Pas de structure sets×reps affirmée |

## Lectures Q05 (`Q05_READING`)
- `reps_up_load_stable`, `load_up_reps_stable` → progression **dimensionnelle** possible (`mayClaimGlobalProgress`)
- `load_up_reps_down`, `load_down_reps_up` → **indéterminé** global
- `more_sets_documented` / reconstructed → distinction manuelle vs reconstruite
- `format_per_set_change`, `frequency_not_content`, `isometric_duration`
- `not_comparable`, `short_history`, `durable_decline`, `descriptive_only`

GTG reste hors de ce contrat (séparé).
