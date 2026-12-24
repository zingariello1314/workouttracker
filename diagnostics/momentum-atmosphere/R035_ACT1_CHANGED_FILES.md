# R035-ACT.1 — Fichiers modifiés

| Fichier | Raison |
|---|---|
| `src/services/atmosphere/atmosphereLockPrefs.js` | Surfaces, scènes, boot user, défaut historique |
| `src/services/atmosphere/atmosphereRuntimeMode.js` | Modes immersif / sécurisé / loading / welcome |
| `src/services/atmosphere/*.test.js` | Persistance et modes |
| `src/dev/atmosphereLab/boot/AtmosphereProductionSurface.jsx` | Hôte commun des surfaces produit |
| `src/dev/atmosphereLab/boot/AtmosphereProductionLock.jsx` | Verrou produit + scène de surface |
| `src/dev/atmosphereLab/boot/AtmosphereProductionLoading.jsx` | Chargement sans WorkoutProvider |
| `src/dev/atmosphereLab/boot/AtmosphereProductionWelcome.jsx` | Welcome produit |
| `src/dev/atmosphereLab/AtmosphereLabRoot.jsx` | Contextes lock / welcome / loading |
| `src/dev/atmosphereLab/AtmosphereStage.jsx` | Fin de Welcome sans App Lock |
| `src/dev/atmosphereLab/styles/production-lock.css` | Chrome masqué, badge non sécurisé |
| `src/components/AuthPersistenceGate.jsx` | Chargement Atmosphere réel |
| `src/components/HomePage.jsx` | Welcome Atmosphere |
| `src/components/appLock/LockScreen.jsx` | Diagnostics + fallback non silencieux |
| `src/components/tabs/SettingsTab/components/AtmosphereLockSettings.jsx` | Réglages indépendants |
| `src/components/tabs/SettingsTab.jsx` | Recherche chargement / welcome |
| `scripts/atmosphere/r035_act1_recipe.mjs` | Recette MODE isolée |
| `diagnostics/momentum-atmosphere/R035_ACT1_*.md` | Livrables |
