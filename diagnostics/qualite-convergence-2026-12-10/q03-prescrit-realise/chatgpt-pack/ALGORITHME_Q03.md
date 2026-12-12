# Algorithme Q03 effectivement mis en œuvre

## Décision

**Pas de nouveau producteur de cartes.** Les moteurs P3.3 / P3.4 / adhérence / `plannedVsPerformed` existent déjà.

Q03 ajoute :

1. **Contrat de classification** `src/utils/sport/q03PrescribedRealizedContract.js`  
   - `classifyPrescribedRealizedDay` → situations A–H  
   - `evaluateDayPrescribedRealized` → wrapper de `assessPlannedVsPerformed`

2. **Correctif partagé** (réserve Q02 fingerprints) dans `recapMetricContract.js`  
   - effectif explicite prime sur liste de dates tronquée

## Pourquoi pas de couverture live A/B/E/F

Sur `a58e35de` : **0** `calendarDayPlanSnapshots`, **pas** de `programRevisionLog`.  
Le programme courant a un `schedule`, mais l’appliquer rétroactivement violerait `CURRENT_ONLY` / situation **G**.

Capacités fiables aujourd’hui sur ce snapshot :

- **C** pending (`disc_pending_session`)
- **D** repos programmé (si le jour est repos dans le programme effectif)
- **G** abstention méthodologique (`disc_plan_data_insufficient`, journal limit)

Dès que des snapshots figés ou un journal existent, A/B/E/F/H s’activent **sans nouveau chantier producteur** via les moteurs déjà branchés dans `detectDiscoveries` / `buildProgramAdherenceDiscoveries`.

## Contrat de conclusion (quand les sources l’autorisent)

Une conclusion Q03 doit pouvoir porter :

| Champ | Source |
|---|---|
| Prévu | snapshot / révision P34 |
| Enregistré | reps + setLogs |
| Différence | matchPrescription / matrix buckets |
| Date | `dateStr` |
| Exercice / créneau | storage id |
| Version programme | `programId` + revision id |
| Certitude | `Q03_CERTAINTY` |

Interdits : écart → erreur d’entraînement ; partiel → abandon ; non-enregistrement → absence réelle ; current schedule → passé.
