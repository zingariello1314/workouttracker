# R026 — MOD-01 approfondie (modularisation substantielle)

**Statut :** terminée et vérifiée (tests unitaires + esbuild LabRoot).  
**Commits :** aucun.  
**Suite :** enchaînement direct des quatre axes R026 (sans nouveau GO).

---

## Avant / après

| Surface | Avant | Après | Responsabilités extraites |
|---|---|---|---|
| `atmosphereLab.css` | ~3603 L monolithe | **25 L** entrée + **21** modules `styles/` | tokens/fonts, lab-shell, clock, player, coverflow, panels, lyrics, stage, sport, calendar, media-studio, studio-edit/controls/diag, wallpaper, unlock, loading, session-transversal |
| `AtmosphereLabRoot.jsx` | ~1672 | **~1316** | `media/useAtmosphereMediaBridge`, `media/useAtmosphereAudioCapture` (+ `scene/LabBackground` passe 1) |
| `SceneStudio.jsx` | ~1221 | **~444** | inspecteurs domaine + Lyrics Studio + géométrie commune |
| `AtmosphereStage.jsx` | ~793 | **~537** | `stage/useStagePointerGeometry` (drag / resize 8 / guides) |
| `LyricsPanel.jsx` | ~669 | **~581** | `lyrics/LyricsStyleBody` (styles groupés) |
| `sportDataGateway.js` | ~735 → 512 → | **~343** | `sport/sportCalendarBuild` + `sport/sportCanonicalViews` |

**Tokens approximatifs :** monolithe CSS ~45–55k tok → entrée négligeable + modules ouverts à la demande ; LabRoot/Studio/Stage réduits d’environ 35–65 % chacun.

---

## Extractions (bénéfice / risque)

### CSS — cascade maîtrisée

- Découpe **contiguë** selon l’ordre historique (pas de regroupement sémantique qui casserait les overrides tardifs, ex. CAL-30 dans `studio-edit.css`).
- Point d’entrée explicite : `atmosphereLab.css` avec `@import` ordonnés.
- Backup : `atmosphereLab.css.monolith.bak`.
- Risque cascade : **maîtrisé par conservation de l’ordre**, pas abandonné.

### LabRoot — orchestrateur

- Audio isolé pour **AUDIO-REAL-01/02** (`useAtmosphereAudioCapture`).
- Media Bridge + Playback Clock + commandes/consent (`useAtmosphereMediaBridge`).
- Ordre des effets / refs / source de vérité préservés dans les hooks.

### SceneStudio — inspecteurs par domaine

- `ItemGeometryInspector`, `DomainTypeInspector` (clock/date/calendar/player/sport/edge/cover/unlock), `LyricsInspector`.
- Un seul système `patchItem` / `patchProps` — pas de duplication de préférences.

### Stage / Lyrics

- Interactions pointer isolées ; rendu widgets reste dans Stage (cohésion WYSIWYG).
- Styles paroles regroupés ; `lyricsEngine` + clock inchangés.

### Sport gateway

- Loaders IDB/auth uniquement dans le gateway ; vues séance/défis/GTG en `sportCanonicalViews.js`.

---

## Non-régression

| Check | Résultat |
|---|---|
| `vitest` sportDataGateway + smartGuides + playbackClock + sceneSchema.layout + bootFlags | **39/39 PASS** (puis 5/5 gateway après extract views) |
| `esbuild` bundle `AtmosphereLabRoot.jsx` | **OK** (~2 s) |
| Schémas / clés storage / providers | inchangés |
| Vite `build` full app | timeout/abort env (warnings préexistants dynamic-import tabs) — modules Lab OK via esbuild |

### Preuve CSS

Script : comparer sélecteurs/ordre monolithe vs concat modules (voir `scripts/atmosphere/mod01_css_cascade_check.mjs`).

---

## Organisation dossiers

```
atmosphereLab/
  media/          useAtmosphereMediaBridge.js, useAtmosphereAudioCapture.js
  stage/          useStagePointerGeometry.js
  studio/inspectors/  ItemGeometry, Domain, Lyrics
  lyrics/         LyricsStyleBody.jsx
  sport/          sportCalendarBuild.js, sportCanonicalViews.js
  scene/          LabBackground.jsx
  styles/         21 fichiers CSS domaine
```

---

## Carte

`src/dev/atmosphereLab/ATMOSPHERE_CODE_MAP.md`
