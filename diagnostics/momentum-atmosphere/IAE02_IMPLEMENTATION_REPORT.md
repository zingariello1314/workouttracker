# IAE-02 — Rapport d’implémentation

**Date :** 2026-12-13  
**Méthode :** implémentation artistique prioritaire — pas de campagne Playwright / soaks / captures massives. Vérification minimale (`edgeAudioMod` vitest). Validation visuelle globale laissée à l’utilisateur en fin de chantier IAE.

Aucun commit · pas d’activation · pas d’écriture compte personnel · métier Momentum non modifié.  
Exigences R032 encore ouvertes : inchangées (`R032_REQUIREMENTS_MATRIX.md`).

---

## Réellement implémenté

### Edge Lighting
- Shader WebGL2 enrichi : curl noise / advection légère, bloom analytique multicouche (`softBloom`), familles différenciées (Aurora multi-rubans, Liquid curl, Pulse multi-têtes, Nebula masses, Ember durée de vie, Filaments ramifiés, Prismatic irisé, Ambient profond).
- Continuité d’angles améliorée dans `perimeterU`.
- Profils audio **par famille** (`edge/edgeStyleAudio.js`) — même signal, interprétations distinctes.
- `edgeAudioMod` : triple temporalité (attaque / spectral / ambiance), remanence, flux spectral bande-à-bande, normalisation adaptative renforcée.
- Zones écran : `zoneMask` full / top-bottom / sides / corners (clip CSS).
- Fallback Canvas 2D + profils perf conservés.

### Lecteurs premium
- Constructions JSX distinctes : **Vinyl** (disque/sillons/bras/spin), **Hi-Fi** (VU liés au signal), **Editorial**, **Showcase**, **Floating Capsule** (extension hover/focus), **Liquid Glass** enrichi, Minimal / Vertical / Compact préservés.
- Matériau overlayable via props + catalogue Studio.
- Timer / commandes toujours canoniques (Playback Clock).

### Paroles
- Styles ajoutés : Editorial Serif, Fisheye, Neon, Chromatic, Floating Words (timings ligne uniquement).
- Catalogue existant enrichi (`LYRIC_STYLE_META`) ; timing R032 non touché.

### Clock & Date
- Compositions : Analog Precision, Flip, Editorial Serif, Swiss, Outline, Ultra-condensed, Glass, Monochrome, Vertical Architectural, Minimal (+ héritage).
- Date : correction IAE-01 typo≠géométrie préservée.
- Inspecteur horloge : catalogue Styles + Typographie.

### Cover Flow
- Modes : flow, gallery, stack, floating, editorial (+ solo/history).
- Inertie / perspective / reflet / provenance « historique local » explicite.

### Color / Materials / Motion
- `color/colorRoles.js` branché sur la palette Lab (rôles core/halo/reflect/shadow…).
- Materials catalogues Studio.
- `motion/atmosphereMotion.js` : bus léger lecture/silence/palette (pas de 2e horloge).

### Scene Studio
- Catalogues visuels CSS (Edge, Player, Material, Clock) — pas de multi-WebGL.
- Inspecteurs regroupés (Styles / Typo / Matériau / Présentation).
- Désélection IAE-01 préservée.
- Schéma **v5** + `migrateIae02Defaults` idempotent (chaîne v4→v5).

---

## Fichiers principaux

| Zone | Fichiers |
|---|---|
| Edge | `edge/edgeWebglRenderer.js`, `edge/edgeAudioMod.js`, `edge/edgeStyleAudio.js`, `EdgeLighting.jsx` |
| Motion / color | `motion/atmosphereMotion.js`, `color/colorRoles.js`, `AtmosphereLabRoot.jsx` |
| Lecteur | `MediaPlayer.jsx`, `styles/player.css`, `materials/materialTokens.js` |
| Cover | `CoverFlow.jsx`, `styles/coverflow.css` |
| Clock | `ClockFace.jsx`, `styles/clock-date.css` |
| Lyrics | `lyrics/LyricsStyleBody.jsx`, `lyricsStylePrefs.js`, `styles/lyrics-engines.css` |
| Studio | `studio/StyleCatalog.jsx`, `studio/inspectors/DomainInspectors.jsx`, `styles/studio-controls.css` |
| Schema | `sceneSchema.js` (v5), `sceneStore.js` |
| Stage | `AtmosphereStage.jsx` |

---

## Encore partiel

| Sujet | État |
|---|---|
| Bloom multipasse FBO réel | Non — bloom analytique multicouche volontaire (perf) |
| Advection fluide ping-pong GPU | Curl procédural seulement |
| Zones asymétriques libres / paint | Presets 4 zones, pas peintre libre |
| Vinyl / Hi-Fi polish optique ultime | Constructions distinctes ; raffinement matière ouvert |
| Miniatures Studio animées mutualisées | Tuiles CSS statiques |
| Motion transversal complet (tous widgets) | Bus + Edge branchés ; lecteurs/paroles à consommer davantage en IAE-03 |
| Harmonisation transitions track/palette globale | Amorcée |
| Validation visuelle user / WASAPI live | Reportée fin IAE |

---

## Vérifications minimales

- `npx vitest run src/dev/atmosphereLab/edge/edgeAudioMod.test.js` → 2/2 OK.

Pas d’autres campagnes de preuve automatisées (conforme brief IAE-02).
