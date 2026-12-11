# Extraits IndexedDB synthétiques — post-correctif AF3

Profil : `figv_16440` / `user-0e7a14c7441c59128dde30b514f8b364`  
Révision : `AF3.1-post-forcePersist-persistOnly` (+ fix `activeProgramRef` dupliqué)

## A. persistOnly (préférence sans brouillon)

Fichier : `idb-02-after-persistOnly-close.json` (passe isolée antérieure)

```json
{
  "id": "user-0e7a14c7441c59128dde30b514f8b364",
  "feedbackDates": [],
  "feedbackCompletions": {},
  "memory": {
    "preferenceKeys": ["effort_demand_reason"],
    "preferences": {
      "effort_demand_reason": {
        "kind": "auto_disable",
        "enabled": true,
        "reason": "user_explicit",
        "scope": "global"
      }
    },
    "eventCount": 1,
    "effort": { "votesUseless": 0, "adaptiveState": "new" }
  }
}
```

Constat : préférence persistée ; **aucun** `sessionFeedbacks[date]` ; note brouillon (expérience=7) **absente**.

## B. S1 — après Enregistrer (forcePersist)

Fichier : `idb-04-s1-after-save.json`

```json
{
  "id": "user-0e7a14c7441c59128dde30b514f8b364",
  "feedbackDates": ["2026-12-10"],
  "feedbackCompletions": {
    "2026-12-10": {
      "completionState": "recorded",
      "effort": 9,
      "answeredKeys": ["difficulte", "effort"]
    }
  },
  "memory": {
    "eventCount": 6,
    "events": [
      { "type": "exposed", "logicalKey": "2026-12-10:effort_demand_reason:exposed" },
      { "type": "utility_vote", "vote": "useless_in_context",
        "logicalKey": "utility:effort_demand_reason:2026-12-10" },
      { "type": "utility_vote", "vote": "useful",
        "logicalKey": "utility:effort_demand_reason:2026-12-10" },
      { "type": "utility_vote", "vote": "useless_in_context",
        "logicalKey": "utility:effort_demand_reason:2026-12-10" }
    ],
    "effort": {
      "exposures": 1,
      "votesUseless": 1,
      "votesUseful": 0,
      "adaptiveState": "active"
    }
  }
}
```

Constat : écriture `user-*` (pas `main`) ; idempotence logicalKey → **1** appréciation inutile.

## C. S1 — après reload (+ reauth seed)

Fichier : `idb-05-s1-after-reload.json`

```json
{
  "id": "user-0e7a14c7441c59128dde30b514f8b364",
  "feedbackDates": [],
  "feedbackCompletions": {},
  "memory": null
}
```

Constat : **mémoire et feedbacks absents** après reload/reauth. Non-persistance au reload démontrée dans ce protocole.

## D. S2 — après save (jour précédent)

Fichier : `idb-06-s2-after-save.json`

```json
{
  "id": "user-0e7a14c7441c59128dde30b514f8b364",
  "feedbackDates": ["2026-12-09"],
  "memory": {
    "effort": {
      "votesUseless": 1,
      "adaptiveState": "active",
      "adaptiveStateByContext": { "effort_need": "active" }
    },
    "events": [
      { "vote": "useless_in_context",
        "logicalKey": "utility:effort_demand_reason:2026-12-09",
        "sessionDate": "2026-12-09" }
    ]
  }
}
```

Constat : 2ᵉ vote indépendant écrit sur `user-*`, mais **sans** conservation de S1 (état remis à zéro après wipe reload) → `votesUseless` global = 1 (pas ≥2) → dormant non atteint.

## E. Isolation

| Clé | Observation |
|---|---|
| `main` | Non touchée par les saves feedback synth |
| `user-0e7a…` | Cible des saves authentifiées |
| `anonymous` | Apparue seulement quand auth a basculé guest (passe CORS/tokens) ; absente une fois auth stable |
