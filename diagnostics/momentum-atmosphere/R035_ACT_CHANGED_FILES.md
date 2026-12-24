# R035-ACT — Fichiers modifiés

| Fichier | Raison |
|---|---|
| `AtmosphereLockSettings.jsx` | État réel, refus PIN visible, récupération, procédure d’origine |
| `AppLockSettingsPanel.jsx` | Ancre `#app-lock-settings` |
| `sceneStore.js` | Détection scène personnalisée, candidats de récupération, restore non destructif |
| `personalWallpapers.js` | Lecture seule des fonds IndexedDB / lock-only |
| `wallpaperCatalog.js` | Fusion fonds perso, filtre Mes fonds, pas de fallback silencieux |
| `WallpaperStudioPanel.jsx` | Catalogue scopé compte |
| `AtmosphereLabRoot.jsx` | Catalogue scopé compte pour le rendu |
| `sceneStore.userScope.test.js` | Récupération défaut → perso |
| `personalWallpapers.test.js` | Ids perso et résolution |
| `scripts/atmosphere/r035_act_recipe.mjs` | Recette isolée |
| `scripts/atmosphere/r035_act1_access_probe.mjs` | Sonde d’accès PIN |
| `diagnostics/momentum-atmosphere/R035_ACT_*.md` | Livrables |
| `diagnostics/momentum-atmosphere/proof/r035_act_edge_verify.json` | Rejeu Edge 18/18 sur localhost:3001 |
| `diagnostics/momentum-atmosphere/proof/r035_act_edge_4173.json` | Rejeu Edge 18/18 sur 4173 |
