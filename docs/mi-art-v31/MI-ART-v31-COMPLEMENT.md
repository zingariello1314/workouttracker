# MI-ART v3.1 — Complément technique

## Décision

Correctif particules carrées : **accepté provisoirement** (technique), sous réserve de validation visuelle utilisateur.  
**Pas** une clôture artistique. **Pas** d’ouverture MA3-C / phases suivantes.

## Versions observées

| Package | Version |
|---------|---------|
| three | 0.181.2 |
| @react-three/fiber | 8.18.0 |
| @react-three/drei | 9.122.0 |

## Fichiers effectivement modifiés (ce complément)

- `src/modules/intelligence/visuals/TrinityVisual.jsx` — `applyLabDiagnostics` (anti-fuite isolation)
- `src/modules/intelligence/spaces/LabSpace.jsx` — diagnostics Lab explicites
- `src/modules/intelligence/visuals/points/softPointMaterial.js` — canal G `alphaMap` + dispose
- `src/modules/intelligence/visuals/flux/buildGeometry.js` — cache trajectoires ≠ bake matière + stats rebuild
- `src/modules/intelligence/visuals/flux/FluxMesh.jsx` — stats + dispose soft points
- tests unitaires + `tests/e2e/mi-art-v31-boards.spec.js` + `scripts/mi-art-v31-bench.mjs`

Non touchés : TRINITY tutorial, SyncLab, timelines/audios, moteur Assistant / MA3-C.

## Matériaux / shaders

- Filaments : `LineBasicMaterial` vertexColors, `NormalBlending`
- Particules : `PointsMaterial` + `sizeAttenuation:false` + map/alphaMap circulaire (canal **vert**) + `onBeforeCompile` discard `gl_PointCoord`
- Hybride/fibres : `TubeGeometry` regroupées + `MeshStandardMaterial`
- Texture partagée : non détruite au unmount matériau ; `disposeSoftCircleMap()` disponible au teardown global

## Isolation diagnostic vs Accueil

**Observé (Playwright)** : préférence Lab `fluxDebugLayer=filaments` → Accueil `data-layer=full` (`accueilIgnoresLabIsolation.observedOk: true`).  
Seules prefs artistiques (représentation, matière, qualité, `showParticles`, taille px) s’appliquent hors Lab.

## Planches comparatives

Dossier `docs/mi-art-v31/boards/` + `boards-manifest.json` (config exacte, filaments/particules, buildMs).

Conditions fixes : vortex / obsidienne / seed 1103 / balanced / DPR 1 (Chromium test).

| Board | Contenu |
|-------|---------|
| 01 | Filaments seuls |
| 02 | Particules seules |
| 03 | Complet lignes |
| 04 | Hybride |
| 05 | Fibres (tubes) |
| 06–08 | Multi-angles / zoom |
| 09–10 | Spectre / Constellation |
| 11 | Accueil ignore isolation Lab |

## Performance (observé Node + navigateur)

Banc `MI-ART-v31-bench.json` :

| Scénario | ms (observé) |
|----------|--------------|
| cold eco | ~33 |
| cold balanced | ~64 |
| cold high | ~134 |
| material-only balanced | ~5 (sans nouvelle intégration RK2) |
| 20 ticks densité | ~991 total / ~50 ms avg → **risque curseur** |

Navigateur (manifest boards) : pathMs ~80–90 ms cold balanced.

### Classification paramètres

- **Géométrie (RK2)** : shape, seed, twist, turbulence, elongation, asymmetry, density, quality
- **Bake matière** : material
- **Uniforms / visibilité** : brightness, particlePixelSize, showParticles, fluxDebugLayer, fluxRenderMode
- **Caméra** : labSize, orbit, zoom

### Risques → MA3-C.0 (enregistrer, ne pas ouvrir ici)

1. Debounce / preview eco pendant drag curseur
2. Rebuild définitif au pointerup
3. Worker si long tasks interaction réelle persistent
4. Streaming LLM ≠ rebuild Flux
5. Mesure GPU/VRAM / long tasks navigateur (non mesurés ici de façon complète)

## Indépendance moteur

Architecture actuelle : Flux ne lit pas les buffers de streaming Assistant.  
`trinityHidden` coupe le rendu Accueil/Workspace sans retirer les capacités conversationnelles Workspace.  
**Affirmation d’architecture** ; pas de test E2E streaming fragment→Flux dans ce complément.

## Tests exécutés

- vitest fluxGeometry + miUiPreferences (7)
- node `mi-art-v31-bench.mjs`
- playwright `mi-art-v31-boards.spec.js` (1 passed)

## Tests non réalisés

- Isolation A/B individuelle sizeAttenuation vs mask vs blending vs opacity en captures séparées automatisées
- Mesure VRAM / GPU counters
- Long Tasks PerformanceObserver en session utilisateur prolongée
- DPR 2 / high quality planches multi-device
- Hybride/tubes timing Node (TubeGeometry navigateur)

## Défauts résiduels / décisions artistiques ouvertes

- Validation visuelle utilisateur des planches (non déclarée ici)
- Sculpture Flux encore perfectible (silhouette, matérialité spéculaire)
- Debounce curseurs non branché (risque MA3-C.0)
- Pas de commit de clôture

## Preuves partageables

Archive : `docs/mi-art-v31/MI-ART-v31-SHARE.zip` (rapports, JSON, captures, boards — sans secrets ni données personnelles).
