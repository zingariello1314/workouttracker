# Atmosphere — carte du code (R026 → R033)

Point d’entrée. Mise à jour **R033** (preuves post-IAE).

## Entrées

| Surface | Fichier | Rôle |
|---|---|---|
| Lab | `AtmosphereLabRoot.jsx` | Scène, palette, undo coalesce, chrome · label IAE-FINAL |
| Media / audio | `media/useAtmosphereMediaBridge.js`, `media/useAtmosphereAudioCapture.js` | Bridge, Clock v3, WASAPI |
| Stage | `AtmosphereStage.jsx` + `stage/useStagePointerGeometry.js` | Widgets, Edge geom/placement |
| Studio | `SceneStudio.jsx`, `studio/*` | Calques, catalogues, collisions ignore |
| Edge | `EdgeLighting.jsx` + `edge/*` | WebGL2 premultiplied + FBO/liquid · `preserveDrawingBuffer` |
| Wallpaper | `wallpaperCatalog.js`, `scene/LabBackground.jsx` | Banque + welcome videos (LFS) |
| Styles | `atmosphereLab.css` → `styles/*.css` | **Ne pas réordonner les `@import`** |

## Domaines

| Domaine | Emplacements | Notes R033 |
|---|---|---|
| **scene** | `sceneStore.js` (undo coalesce), `sceneSchema.js` (`migrateIaeFinalDefaults`) | v6 + flag FINAL |
| **edge** | `edgeWebglRenderer.js`, `edgePremiumPipeline.js` | Contrat alpha ; liquid rim |
| **player** | `MediaPlayer.jsx`, `player/playerComposition.js` | Toutes familles → plan/CSS vars |
| **clock** | `playbackClock.js` | HOLD = lag natif légitime |
| **color** | `color/colorRoles.js`, `color/localContrast.js` | Harmonies + contraste borné |
| **sport / QQ** | `sport/*`, `quietQuestXpBridge.js` | Iso only ; live OPEN |
| **unlock** | `unlock/` | **HOLD activation** |

## Preuves R033

| Artefact | Chemin |
|---|---|
| Edge verify 16/16 | `diagnostics/.../proof/r033_edge_verify.json` |
| Préflight immersif | `diagnostics/.../proof/r033_perf_preflight.json` |
| Export diagnostic | `diagnostics/.../proof/r033_diagnostic_export.json` |
| Soak court | `diagnostics/.../proof/r033_soak_short.json` |
| Scripts | `scripts/atmosphere/r033_edge_verify.mjs`, `r033_perf_preflight.mjs` |
| Vitest | `r033.migration.player.test.js` |

## Notes ops

- Vidéos welcome : `git lfs checkout -- public/welcome-videos/` si pointeurs ~132 B.
- Preuves vidéo : Playwright `channel: 'chrome'` (H264). Chromium bundlé = DEMUXER_ERROR.
- Preview non-HMR : `node node_modules/vite/bin/vite.js preview --port 4173`.
