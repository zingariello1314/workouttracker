# R035-ACT.1 — Cartographie d’intégration

Un seul moteur de rendu Atmosphere. Responsabilités séparées.

```
Entrée Momentum localhost:3001
  → AuthPersistenceGate
       ├ loading historique
       └ loading Atmosphere (sans WorkoutProvider, sans PIN)
  → providers + App Lock
  → HomePage Welcome
       ├ Welcome historique
       └ Welcome Atmosphere (n’authentifie pas, ne déverrouille pas)
  → AppLockGate
       ├ historique
       └ Atmosphere
            ├ sans code → immersif, « Entrer dans Momentum »
            └ avec code → App Lock réel
```

| Surface | Fichier | Autorité |
|---|---|---|
| Préférences | `atmosphereLockPrefs.js` | compte, défaut historique |
| Mode runtime | `atmosphereRuntimeMode.js` | diagnostic seulement |
| Chargement | `AuthPersistenceGate.jsx` + `AtmosphereProductionLoading.jsx` | session / hydratation |
| Welcome | `HomePage.jsx` + `AtmosphereProductionWelcome.jsx` | intro, puis `lockNow` si `canLock` |
| Verrouillage | `AppLockGate` + `AtmosphereProductionLock.jsx` | `AppLockProvider` |
| Paramètres | `AtmosphereLockSettings.jsx` | choix persistés |
| Scènes | `sceneStore.js` | pack compte, pas de duplication |

Le redirect Lab `?atmosphereBoot=1` reste expérimental. Le parcours quotidien n’en dépend pas.
