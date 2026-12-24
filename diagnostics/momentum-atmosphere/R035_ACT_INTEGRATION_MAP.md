# R035-ACT — Cartographie d’intégration

**Baseline :** post-R035. Aucun commit. Welcome Gate / Loading A4 restent **HOLD**.

## Environnement quotidien identifié

| Élément | Valeur observée |
|---|---|
| Entrée | `http://localhost:3001/` |
| Build | Vite HMR (`npm run dev` / port 3001) |
| API | `127.0.0.1:8000` |
| Preview | `4173` actif, **autre stockage**, bundle sans le sélecteur Atmosphere actuel |
| Compte | `zingariello1314` · userId `87d06f9f5405a80352af928b7414a1e6` |
| Protection observée plus tôt | aucun code — le clic Atmosphere était refusé |

`localhost` ≠ `127.0.0.1`. Port `3001` ≠ `4173`. Un profil Cursor Simple Browser ≠ Chrome ≠ l’onglet isolé de recette.

## Parcours produit

```
Momentum localhost:3001
  → Paramètres / Compte & sécurité / Verrouillage
  → code App Lock (inchangé)
  → Écran historique  |  Momentum Atmosphere
  → scène active (pack compte)
  → Scene Studio sans URL Lab
  → cadenas Header / Accueil / inactivité / arrière-plan
  → AppLockGate
       ├ historique → LockScreen
       └ Atmosphere → AtmosphereProductionLock
  → unlockWithCode
```

Un seul verrouillage : `AppLockProvider`.

## Points d’intégration

| Surface | Fichier |
|---|---|
| Gate | `src/components/appLock/LockScreen.jsx` |
| Lock produit | `boot/AtmosphereProductionLock.jsx` |
| Studio | `boot/AtmosphereStudioHost.jsx` |
| Claim scènes | `boot/AtmosphereSceneClaim.jsx` |
| Préférence | `src/services/atmosphere/atmosphereLockPrefs.js` |
| Paramètres | `AtmosphereLockSettings.jsx` |
| Fonds personnels | `personalWallpapers.js` + `wallpaperCatalog.js` |
| Récupération | `sceneStore.js` `listSceneRecoveryCandidates` |

## Non activé

- Welcome Gate Atmosphere
- Loading Studio au démarrage
- Redirect boot `atmosphereBoot=1`
