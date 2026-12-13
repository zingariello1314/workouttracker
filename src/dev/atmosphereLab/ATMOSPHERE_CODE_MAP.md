# Atmosphere — carte du code (R026 MOD-01 approfondie)

Point d’entrée pour éviter de relire les gros fichiers. Mise à jour après modularisation substantielle.

## Entrées

| Surface | Fichier | Rôle |
|---|---|---|
| Lab plein écran | `AtmosphereLabRoot.jsx` → `AtmosphereLabRoot` / `AtmosphereLabRootInner` | Orchestrateur : scène, providers, boot, UI chrome |
| Media / audio | `media/useAtmosphereMediaBridge.js`, `media/useAtmosphereAudioCapture.js` | Bridge GSMTC, Playback Clock, consentements, capture audio (AUDIO-REAL) |
| Overlay transversal | `boot/AtmosphereOverlayLab.jsx` + `AtmosphereTransversalEntry.jsx` | Ouverture depuis Momentum, retour contexte |
| Flags boot / transversal | `boot/atmosphereBootFlags.js` | Prefs expérimentales, U/L ids, réversibilité |
| Stage / drag-resize | `AtmosphereStage.jsx` + `stage/useStagePointerGeometry.js` | Widgets, poignées 8 dir., Smart Guides |
| Studio | `SceneStudio.jsx` + `studio/inspectors/*` | Calques, inspecteurs domaine, import/export |
| Styles | `atmosphereLab.css` → `styles/*.css` | Point d’entrée cascade ; **ne pas réordonner les `@import`** |

## Domaines

| Domaine | Emplacements | Notes |
|---|---|---|
| **core / scene** | `sceneStore.js`, `sceneSchema.js`, `scene/LabBackground.jsx` | Pack scènes, fond |
| **studio** | `SceneStudio.jsx` (~444), `studio/StudioFormControls.jsx`, `studio/inspectors/{ItemGeometry,Domain,Lyrics}Inspector.jsx` | Un seul pipeline `patchProps` |
| **stage** | `AtmosphereStage.jsx` (~537), `stage/useStagePointerGeometry.js` (~278) | Interactions isolées du rendu widgets |
| **sport** | `sportDataGateway.js` (loaders ~343), `sport/sportCalendarBuild.js`, `sport/sportCanonicalViews.js` (séance/défis/GTG) | Gateway = IDB/auth ; views = pure |
| **media / audio** | `mediaBridgeClient.js`, hooks `media/useAtmosphere*`, `MediaPlayer.jsx`, `MediaConnectionStudio.jsx` | AUDIO-REAL cible les hooks |
| **artistic / lyrics** | `LyricsPanel.jsx` (~581), `lyrics/LyricsStyleBody.jsx`, `lyricsEngine.js`, `EdgeLighting.jsx`, `CoverFlow.jsx` | Engine + clock amont ; styles groupés |
| **styles** | `atmosphereLab.css` (25 L entry) + `styles/` (21 modules) | Ordre = monolithe historique (backup `.monolith.bak`) |
| **unlock / loading** | `unlock/`, `loading/` | Déjà modularisés R016/R017 |

## CSS — ordre de cascade (immuable sans preuve)

`fonts → lab-shell → clock-date → player → coverflow → panels → lyrics-base → stage-interactions → sport-widgets → calendar → media-studio → studio-edit (incl. CAL-30 late) → studio-controls → wallpaper → studio-diag → lyrics-engines → sport-context → unlock → loading → unlock-legacy → session-transversal`

## Paramètres / stockage clés

- Scènes : `momentum.atmosphere.scenes.v3` (`sceneStore.js`)
- Prefs expérimentales : `momentum.atmosphere.experimentalPrefs.v1` (`atmosphereBootFlags.js`)
- Unlock appearance : `unlockAppearanceStore.js`
- Consent commandes / audio : `mediaControlPrefs.js` / bridge
- Connexion musicale : `mediaConnectionPrefs.js` (hors scène)

## Fonctions / hooks importants

| Symbole | Fichier | Rôle |
|---|---|---|
| `useAtmosphereMediaBridge` | `media/useAtmosphereMediaBridge.js` | Snapshot, clock, commandes, heal source |
| `useAtmosphereAudioCapture` | `media/useAtmosphereAudioCapture.js` | Consent + features + sim |
| `useStagePointerGeometry` | `stage/useStagePointerGeometry.js` | Drag, resize, guides |
| `DomainTypeInspector` | `studio/inspectors/DomainInspectors.jsx` | Routeur inspecteurs widget |
| `buildSportCalendarMonths` | `sport/sportCalendarBuild.js` | Mois + stripes Sport |
| `resolveMarkerMode` / `markersMode` | `calendarLayoutEngine.js` | CAL-33 richesse ≠ densité en-tête |
| `AtmosphereMonthSportStats` | `widgets/AtmosphereMonthSportStats.jsx` | CAL-34 récap Sport sous mois |
| `buildCanonicalTodaySession` | `sport/sportCanonicalViews.js` | Séance lecture seule |

## Tests associés

- `sportDataGateway.test.js`, `smartGuides.test.js`, `playbackClock.test.js`
- `sceneSchema.layout.test.js`, `boot/atmosphereBootFlags.test.js`
- Scripts preuve : `scripts/atmosphere/r025_*.mjs`, `r026_*` (à étendre)

## Bilan lignes (MOD-01 deep)

| Fichier | Avant (approx.) | Après |
|---|---|---|
| `atmosphereLab.css` | ~3603 | **25** (+ 21 modules ~3580) |
| `AtmosphereLabRoot.jsx` | ~1672 | **~1316** |
| `SceneStudio.jsx` | ~1221 | **~444** |
| `AtmosphereStage.jsx` | ~793 | **~537** |
| `LyricsPanel.jsx` | ~669 | **~581** |
| `sportDataGateway.js` | ~735→512→ | **~343** |
