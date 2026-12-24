# R035 — Carte du code Atmosphere

Mise à jour R035. Les `@import` de `atmosphereLab.css` restent dans l’ordre historique ; `studio-sse.css` est **append only**.

## Entrées

| Surface | Fichier | Rôle R035 |
|---|---|---|
| Lab | `AtmosphereLabRoot.jsx` | zoom/snap barre aperçu, LabBackground appearance |
| Stage | `AtmosphereStage.jsx` | fixture recette étiquetée, lock handles, lyrics offset `?? 0` |
| Studio | `SceneStudio.jsx` | onglets, bibliothèque, presets tuiles, import message |
| Miniatures widgets | `studio/WidgetLibraryThumb.jsx` | schémas distincts, pas de WebGL catalogue |
| Inspecteurs | `studio/inspectors/*` | géométrie, domaines, paroles |
| Wallpaper | `wallpaperCatalog.js`, `WallpaperStudioPanel.jsx`, `scene/LabBackground.jsx` | source commune, apparence, null-safe |
| Presets | `sceneSchema.js` `createDefaultScene` | layouts reconstruits |
| Compositions | `scene/immersiveCompositions.js` | 7 identités IAE, duplication |
| Import | `migrateImportedScene` | migrations IAE + fond défaut, pas de repair collision |
| Player | `MediaPlayer.jsx`, `player/playerComposition.js` | `data-composition` / aspect / grid |
| Guides | `smartGuides.js` | snap bords/centres indépendant des ancres |
| Boot | `boot/AtmosphereBootLoading.jsx`, `loading/LoadingPreview.jsx` | `data-boot-*` |
| Calendrier | `widgets/AtmosphereCalendarWidget.jsx` | `data-activity-kinds` |
| CSS | `styles/studio-sse.css` | design tokens Studio |
| Thumbs presets | `public/atmosphere/preset-thumbs/` | captures moteur |

## Moteurs conservés (non concurrents)

Playback Clock v3 · Media Bridge · WASAPI · Scene Store · Scene Schema v6 · Player Composition · Edge Premium · QuietQuest · Welcome/App Lock séparés · HOLD.

## Scripts / preuves

Voir `R035_VALIDATION_REPORT.md` et `proof/r035_*`.
