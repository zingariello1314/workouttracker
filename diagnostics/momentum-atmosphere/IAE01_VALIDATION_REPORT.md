# IAE-01 — Rapport de validation (Immersive Artistic Engine)

**Date :** 2026-12-13  
**Portée :** transformation artistique Atmosphere (Edge Lighting WebGL2, modulation audio multi-bandes, Material Engine, lecteurs, Scene Studio UX, typo Date, migrations schéma v4).  
**Contraintes respectées :** aucun commit · aucune écriture compte personnel · Welcome / App Lock non activés · métier Sport / Calendrier / Défis / GTG / QuietQuest / Intelligence non modifié.

Les exigences fonctionnelles historiques encore ouvertes après R032 **restent ouvertes** (voir `R032_REQUIREMENTS_MATRIX.md`) — cette mission esthétique ne les efface pas.

---

## Verdict global

**TRANSFORMATION ARTISTIQUE SUBSTANTIELLE — VALIDÉE EN LAB (GO partiel sur modulation live WASAPI et séquences vidéo).**

Le Lab tourne avec Edge Lighting en **WebGL2** (SDF périmètre + FBM + bloom multicouche), fallback Canvas 2D intact, familles distinctes côté pipeline, désélection Studio (fond + Esc), typo Date manuelle indépendante de la géométrie, matériaux lecteurs, migration scènes idempotente `schemaVersion: 4`.

---

## Preuves

| Artefact | Rôle |
|---|---|
| `proof/iae01_artistic_proof.json` | Run Playwright automatisé — `ok: true` |
| `proof/iae01_diagnostic_export.json` | Export structuré verdicts / causes / licences |
| `proof/iae01_edge_{ambient,aurora,liquid,pulse,nebula,filaments}.png` | Comparatifs Edge familles |
| `proof/iae01_date_manual.png` | Date typo manuelle 28px, géométrie inchangée |
| `proof/iae01_studio_{selected,deselected}.png` | Parcours sélection / désélection |
| `edge/edgeAudioMod.test.js` | 2 tests Vitest — silence sans fake + enveloppes |
| `scripts/atmosphere/iae01_artistic_proof.mjs` | Script rejouable |

---

## Axes

### 1. Edge Lighting — réalisme & familles

| Check | Résultat |
|---|---|
| Backend WebGL2 prioritaire | **GO** — `data-backend=webgl2` sur ambient / aurora / liquid / pulse / nebula / filaments |
| Fallback Canvas 2D | **GO** — recovery si init WebGL échoue (loseContext + clone canvas) ; Strict Mode sans perdre le contexte au cleanup |
| SDF périmètre continu | **GO** code + rendu cadre organique (pas 4 barres indépendantes) |
| Couches noyau / couronne / halo / ambiance + tonemap ACES | **GO** shader `edgeWebglRenderer.js` |
| Familles Aurora / Liquid / Ambient Cinematic | **GO** pipeline + meta `edgeStyles.js` + captures |
| Premium (Nebula, Filaments, Ember, Prismatic, Pulse) | **PARTIAL** — IDs + shaders branchés ; différenciation visuelle fine à confirmer en live musical |
| Modulation multi-bandes (bass/mid/treble/punch/body) | **GO** unit + câblage ; **PARTIAL** validation WASAPI live (run headless en `simAudio`) |
| Profils perf economy / balanced / quality / auto | **GO** skip-frame + DPR adaptatif ; Studio fidèle a montré ~12 fps hint sous quality — surveiller |

### 2. Scene Studio UX

| Check | Résultat |
|---|---|
| Clic vide / fond → désélection | **GO** — fond `.atm-bg` + passthrough Edge ; preuves empty click |
| Esc → désélection | **GO** |
| Edge ne bloque plus le hit-testing | **GO** — `pointer-events: none` + `data-hit=passthrough` |
| Inspecteurs regroupés (Apparence / typo / musical / avancé) | **GO** Date / Edge / Player ; autres domaines héritage |
| Aperçus animés miniatures WebGL | **OPEN** — non livré (éviter N contextes WebGL) ; sélection styles + presets à la place |

### 3. Typographie Date / Horloge / Paroles

| Check | Résultat |
|---|---|
| Date `typographyMode` auto \| manual | **GO** — fontPx 18→28, `w/h` inchangés |
| Wrap sans couper « Dimanche » | **GO** mode wrap + inspecteur |
| Horloge fontPx / sizingMode indépendants | **INHERIT GO** ClockFace manual déjà présent ; polish optique PARTIAL |
| Paroles `--atm-ly-font` cascade | **GO** CSS var (R032 timing préservé) |

### 4. Materials & lecteurs

| Check | Résultat |
|---|---|
| Tokens matériaux + `materials.css` | **GO** crystal / frosted / smoked / obsidian / pearl / brushed / matte / transparent |
| Lecteur `data-layout=liquid-glass` + `data-material` | **GO** preuve |
| Autres layouts (Vinyl, Hi-Fi, Editorial…) | **PARTIAL** — familles déclarées / layouts existants enrichis ; pas toutes re-sculptées |

### 5. Migrations & perf

| Check | Résultat |
|---|---|
| `SCENE_SCHEMA_VERSION = 4` + `migrateIae01Defaults` | **GO** chaîne `normalizePack` |
| Pas d’écrasement scènes historiques | **GO** défauts seulement si props absentes |
| Pas de capture audio parallèle | **GO** |
| PERF soak immersif R032 | **INHERIT OPEN** — stubs vidéo inchangés |

---

## Références techniques & licences (inspirations, non vendored)

| Référence | Licence | Usage IAE-01 |
|---|---|---|
| [WebGL-Fluid-Simulation](https://github.com/PavelDoGreat/WebGL-Fluid-Simulation) | MIT | Concepts advection / dissipation (pas de copie) |
| [psrdnoise](https://github.com/stegu/psrdnoise) | MIT | Inspiration FBM / simplex procédural |
| three.js Unreal Bloom | MIT | Inspiration bloom multicouche + tonemap |
| PixiJS filters | MIT | Référence diffusion (non installé) |
| Butterchurn / Meyda | MIT | Référence mapping audio→visuel (non installé) |

**Aucune de ces bibliothèques n’a été ajoutée comme dépendance.** Code Edge / materials = original Momentum.

---

## Limites honnêtes

1. **Réactivité musicale live WASAPI** non rejouée dans le run headless (flags `simAudio`) — enveloppes unit-testées, câblage natif préservé.
2. **Séquences vidéo** avant/après non générées ; comparatifs PNG familles + Studio.
3. **Différenciation premium** (Ember / Prismatic Silk…) moins spectaculaire en silence / sim qu’avec un morceau dense.
4. **Studio ~12 fps** hint observé en mode quality + panneau ouvert — profil auto/economy disponible.
5. Exigences R032 encore ouvertes (soak vidéo, seek live, QQ live, HOLD activation) **inchangées**.

---

## Fichiers touchés (principaux)

- `edge/edgeWebglRenderer.js`, `edge/edgeAudioMod.js`, `edge/edgeStyles.js`
- `EdgeLighting.jsx`, `AtmosphereStage.jsx`, `DateFace.jsx`
- `materials/materialTokens.js`, `styles/materials.css`
- `MediaPlayer.jsx`, `studio/inspectors/DomainInspectors.jsx`
- `sceneSchema.js` (v4), `sceneStore.js`
- `lyrics` CSS `--atm-ly-font` (héritage R032)
- Scripts / diagnostics IAE01_*

---

## Prochaine consolidation recommandée (sans GO intermédiaire bloquant)

- Session live Edge + WASAPI (calme / intense / pause) avec captures vidéo courtes.
- Finaliser layouts lecteurs Vinyl / Hi-Fi / Editorial comme constructions distinctes.
- Aperçus CSS/Canvas 2D légers pour miniatures Studio (pas N×WebGL).
