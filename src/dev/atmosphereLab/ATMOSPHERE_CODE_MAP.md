# Atmosphere — carte du code (R026 → R034)

Point d’entrée. Mise à jour **R034** (consolidation preuves / runtime).

## Entrées

| Surface | Fichier | Rôle |
|---|---|---|
| Lab | `AtmosphereLabRoot.jsx` | Scène, undo geste `begin/end`, chrome · label IAE-FINAL |
| Media / audio | `media/useAtmosphereMediaBridge.js`, `media/useAtmosphereAudioCapture.js` | Bridge, Clock v3, WASAPI |
| Stage | `AtmosphereStage.jsx` + `stage/useStagePointerGeometry.js` | Widgets, Edge geom/placement, gestes undo |
| Studio | `SceneStudio.jsx`, `studio/*` | Calques, inspecteurs, sliders transactionnels |
| Edge | `EdgeLighting.jsx` + `edge/*` | WebGL2 premultiplied + FBO/liquid · `preserveDrawingBuffer: false` |
| Wallpaper | `wallpaperCatalog.js`, `scene/LabBackground.jsx` | Banque + welcome videos (LFS + fallback) |
| Styles | `atmosphereLab.css` → `styles/*.css` | **Ne pas réordonner les `@import`** |

## Domaines

| Domaine | Emplacements | Notes R034 |
|---|---|---|
| **scene** | `sceneStore.js` (`beginGesture`/`endGesture`), `sceneSchema.js` | transaction undo par geste |
| **edge** | `edgeWebglRenderer.js`, `edgePremiumPipeline.js` | émission RGB straight×alpha ; diag in-frame |
| **player** | `MediaPlayer.jsx`, `player/playerComposition.js` | familles rendues H/V/carré/compact/XL |
| **clock** | `playbackClock.js` | HOLD = lag natif légitime |
| **motion** | `motion/resolveMotionProfile.js` | Auto hystérésis ; reduced ≠ economy |
| **sport / QQ** | `sport/*`, `useQuietQuestEngine.js` | live canonique via widget + compte iso |
| **unlock** | `unlock/` | **HOLD activation** |

## Preuves R034

| Artefact | Chemin |
|---|---|
| Edge verify 18/18 | `diagnostics/.../proof/r034_edge_verify.json` |
| Sonde pixels avant fix | `diagnostics/.../proof/r034_pixel_probe.json` |
| Préflight infra/immersif | `diagnostics/.../proof/r034_perf_preflight.json` |
| QQ canonique isolé | `diagnostics/.../proof/r034_qq_canonical.json` |
| Musique native | `diagnostics/.../proof/r034_native_music.json` |
| Studio / lecteurs / A4 | `diagnostics/.../proof/r034_studio_players_a4.json` |
| Motion reduced/Auto | `diagnostics/.../proof/r034_motion_profile.json` |
| Sécurité | `diagnostics/.../proof/r034_security_replay.json` |
| Export | `diagnostics/.../proof/r034_diagnostic_export.json` |

## Notes ops

- Vidéos welcome : `git lfs checkout -- public/welcome-videos/` si pointeurs ~132 B. Ne pas écraser des médias personnels déjà matérialisés.
- Si le fichier reste un pointeur LFS, `LabBackground` affiche `data-video-fallback` et l’image `w201`.
- Preuves vidéo : Playwright `channel: 'chrome'` (H264). Chromium bundlé = DEMUXER_ERROR.
- Preview non-HMR : `node node_modules/vite/bin/vite.js preview --port 4173`.
- `/lab/session` : 10 req / 60 s — un 429 est un rate-limit, pas un défaut Edge.
