# ARCHITECTURE_MAP — Flux actuels

**Date :** 2026-12-23

```text
                    ┌─────────────────────────┐
                    │ Programmes (contexte)   │
                    │ restConfig, schedule    │
                    │ journal P3.4            │
                    └───────────┬─────────────┘
                                │
     ┌──────────────────────────┼──────────────────────────┐
     │                          │                          │
     ▼                          ▼                          ▼
restDaySwaps              calendarDayPlanSnapshots    calendarMonthPlanSnapshots
(swap semaine)            (P3.3, plannedRest)         (vue année)
     │                          │
     └────────────┬─────────────┘
                  ▼
         Calendrier visuel
         isPlannedRestDay / snapshots
                  │
                  │  saisie manuelle
                  ▼
         dayJustifications  ──────► streak (repos)
         (workouts IDB)             enrichment comptes
                  │                 Vision (maladie)
                  │                 Stats / SmartBalancing
                  │
                  ✕  non lu par P35/P36/Q03/P7 produit/
                     assessment/muscle/XP/APE

Séances ──► workoutSessions ──► faits volume / ledger / XP
GTG     ──► enduranceData.gtg ──► canal distinct
Garmin  ──► GarminDataDB     ──► jour entraîné Récap (hors marche)
Feedback──► sessionFeedbacks ──► P7 justificationFromFeedback
Report  ──► dailyVariations.postponed*
```

## Écriture justification

`JustificationModal` → `setDayJustification` → `updateData` → `saveToDB` agrégat → IDB `workouts`.

## Lecture

`getDayJustification` / `data.dayJustifications[date]`.

## Workers

- `recapAdaptiveInsights.worker.js` : snapshot + **programme actif actuel**
- caches Récap : `checkedVolumeFingerprint` **sans** justifications
- `fingerprintWorkoutAnalytics` : **avec** justifications et swaps (calendrier / sidebar)

## Cible conceptuelle (non imposée)

Données sources (séances, plan historique, déclarations, swaps)  
→ résolution de contexte (dérivée, versionnée)  
→ moteurs existants  
→ regroupement / restitution  

Réutiliser P3.3/P3.4/P35 plutôt qu’un second ledger.
