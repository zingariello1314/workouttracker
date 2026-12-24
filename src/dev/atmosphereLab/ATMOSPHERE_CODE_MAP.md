# Atmosphere — carte du code (R026 → R034-ACT)

Point d’entrée. Mise à jour **R034-ACT** (intégration lock produit). SSE R035 non repris ici.

## Entrées

| Surface | Fichier | Rôle |
|---|---|---|
| Lab | `AtmosphereLabRoot.jsx` | Scène, undo geste, zoom/snap · label IAE-FINAL |
| Lock produit | `boot/AtmosphereProductionLock.jsx` | Overlay App Lock, sans URL Lab |
| Studio produit | `boot/AtmosphereStudioHost.jsx` | Personnalisation depuis Paramètres |
| Prefs lock | `services/atmosphere/atmosphereLockPrefs.js` | historique \| atmosphere, par compte |
| Media / audio | `media/useAtmosphereMediaBridge.js`, `media/useAtmosphereAudioCapture.js` | Bridge, Clock v3, WASAPI |
| Stage | `AtmosphereStage.jsx` + `stage/useStagePointerGeometry.js` | Widgets, Edge, gestes, fixture recette étiquetée |
| Studio | `SceneStudio.jsx`, `studio/*` | SSE : bibliothèque, fonds, presets, inspecteurs |
| Edge | `EdgeLighting.jsx` + `edge/*` | WebGL2 premultiplied · `preserveDrawingBuffer: false` |
| Wallpaper | `wallpaperCatalog.js`, `scene/LabBackground.jsx` | Banque + 10 welcome videos |
| Styles | `atmosphereLab.css` → `styles/*.css` | **Ne pas réordonner les `@import`** ; SSE en append |

## Domaines

| Domaine | Emplacements | Notes R035 |
|---|---|---|
| **scene** | `sceneStore.js`, `sceneSchema.js`, `immersiveCompositions.js` | presets reconstruits ; import migré |
| **edge** | `edgeWebglRenderer.js`, `edgePremiumPipeline.js` | non-régression R034 18/18 |
| **player** | `MediaPlayer.jsx`, `player/playerComposition.js` | composition exposée DOM |
| **clock** | `playbackClock.js` | live partiel ; seek E2E OPEN |
| **boot** | `boot/AtmosphereBootLoading.jsx` | `data-boot` |
| **sport / QQ** | `sport/*` | moteurs canoniques inchangés |
| **unlock** | `unlock/` | Lock produit autorisé ; Welcome/Loading A4 HOLD |

## Notes ops

- Preview non-HMR : `node node_modules/vite/bin/vite.js preview --port 4173`.
- `/lab/session` : 10 req / 60 s — un 429 est un rate-limit.
- Preuves vidéo : Playwright `channel: 'chrome'`.
- `127.0.0.1` ≠ `localhost` pour IndexedDB sport.
