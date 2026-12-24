# R034-ACT — Cartographie d’intégration

**Aucun commit.** Welcome Gate / Loading expérimental / boot A4 restent distincts et **HOLD**.

## Pourquoi Atmosphere était expérimental

| Mécanisme | État avant ACT |
|---|---|
| Montage Lab | `main.jsx` : uniquement `?atmosphereLab=1` |
| Unlock | `resolveAtmosphereUnlockMode()` → `off` hors flags |
| AppLockGate | Toujours `LockScreen` historique |
| SportHost | `productionLockScreenSwap: false` |
| Paramètres | Section « Atmosphere expérimental » sans choix d’écran produit |
| Overlay transversal | z sous App Lock, pas un verrouillage |

## Parcours réel

```
Momentum (localhost:3001)
  → Paramètres / Verrouillage
    → code App Lock (inchangé)
    → Écran historique  |  Momentum Atmosphere
    → scène active (Scene Store)
    → Scene Studio (overlay, sans URL Lab)
  → cadenas Header / Accueil / inactivité / arrière-plan
  → AppLockGate
       ├ historique → LockScreen
       └ Atmosphere → AtmosphereProductionLock (z=10000)
            → scène active + PIN App Lock (U10 / panneau historique)
  → unlockWithCode
  → overlay démonté, onglet précédent conservé
```

Un seul système de verrouillage : `AppLockProvider` / `lockNow` / `unlockWithCode`.

## Points d’intégration

| Surface | Fichier |
|---|---|
| Gate | `src/components/appLock/LockScreen.jsx` `AppLockGate` |
| Lock produit | `boot/AtmosphereProductionLock.jsx` |
| Studio produit | `boot/AtmosphereStudioHost.jsx` |
| Claim scènes | `boot/AtmosphereSceneClaim.jsx` |
| Préférence | `src/services/atmosphere/atmosphereLockPrefs.js` |
| Paramètres | `AtmosphereLockSettings.jsx` dans `#settings-verrou` |
| Frontière | `inert` sur le shell App pendant `isLocked` |

## Non activé

- Welcome Gate Atmosphere
- Loading Studio au démarrage
- Redirect boot `atmosphereBoot=1`
- Remplacement irréversible de l’écran historique
