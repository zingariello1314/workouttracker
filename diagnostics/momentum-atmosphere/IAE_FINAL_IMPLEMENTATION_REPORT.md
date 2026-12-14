# IAE-FINAL — Rapport d’implémentation

Date : 2026-12-14  
Base : évaluation utilisateur vidéo `Enregistrement de l'écran 2026-12-14 003657.mp4` + IAE-01/02/03 + R032.  
Aucune activation définitive. Aucun commit. HOLD activation conservés.

---

## 1. Défauts observés et causes identifiées

| Observation | Cause racine |
|---|---|
| Assombrissement / voile blanc-jaune / saturation globale | Canvas WebGL `premultipliedAlpha:true` + shaders source/composite en **straight alpha** ; bloom qui propage `bl.a` flouté → alpha opaque hors émission |
| Liquid remplit l’écran | Dye splat sans plafond, dissipation trop faible, advection sans masque périphérique, mix dye en `ONE,ONE` sans rim |
| Intensité liée à un ressenti « plein écran » | BloomAmt/exposure trop élevés ; presets Intense à 1.0 ; alpha bloom ≠ émission |
| Géométrie X/Y/L/H sans effet | Edge forcé plein écran (`inset:0`) sans mode cadre local |
| NaN dans inputs | `SliderRow` propage `Number('')` → NaN sans garde |
| Lab « R025 » | Libellé figé dans `AtmosphereLabRoot` |
| Secondaires paroles trop faibles | Défaut opacity 0.38 ; pas de prev/next indépendants |
| Editorial pochette minuscule / vide | Plan `playerComposition` non consommé (`data-grid` / CSS vars absents) + art 58px héritée |
| Alertes collision Horloge/Date permanentes | `detectCollisions` sans ignore volontaire par paire |
| `migrateIae03Defaults` / `COLOR_HARMONIES` / `density` en console | Export présents ; erreurs vidéo surtout HMR/stale — garde-fous ajoutés (`density` fallback, migration FINAL chaînée) |

---

## 2. Corrections apportées

### LOT 1 — Intégrité lumineuse
- Contrat **premultiplied** bout-en-bout : source `vec4(c*a,a)` ; composite tonemap sur unpremult puis re-premultiply.
- Alpha bloom dérivé de la **luminance**, pas de `bl.a` flouté ; kill des pixels sans émission.
- Intensité ≤ 0 → clear transparent (pipeline + fallback).
- BloomAmt / exposure plafonnés ; presets recalibrés (Intense utilisable).
- Intensité ≠ géométrie (épaisseur / profondeur / diffusion séparés).

### LOT 2 — Liquid / familles / géométrie / calques
- Dye : dissipation ↑, splat borné, masque rim, reset au (re)mount, force ∝ signal.
- Modes **Contour de scène** / **Cadre local** (`geometryMode`).
- Placement **Ambiance (behind)** / **Premier plan** (`layerPlacement`).
- Catalogues Edge : miniatures phénomènes (plus de simples rectangles).

### LOT 3 — Runtime
- `SliderRow` : jamais de NaN ; bornes finies.
- `migrateIaeFinalDefaults` : purge NaN props numériques + defaults geometry/layer/lyrics.
- Label Lab → **IAE-FINAL**.
- Doublon catalogue/select Edge retiré.

### LOT 4 — Lecteurs
- Editorial consomme `commonData` + `--atm-art-weight` / aspect / grid.
- CSS editorial stack vertical/carré ; cover sans max-width imposé.

### LOT 5–7
- Matériaux différenciés (crystal/frosted/smoked/obsidian/metal/pearl/matte/transparent).
- Contraste local borné (`color/localContrast.js`) sans readback GPU.
- Paroles : opacity secondary ↑, prev/next/scale indépendants.
- Collisions : ignore par paire ; `user-select:none` sur calques (inputs exclus).
- Géométrie Edge masquée en mode contour de scène.

---

## 3. Fichiers concernés (principaux)

- `edge/edgePremiumPipeline.js`, `edge/edgeWebglRenderer.js`, `edge/edgeStyles.js`
- `EdgeLighting.jsx`, `AtmosphereStage.jsx`, `AtmosphereLabRoot.jsx`
- `sceneSchema.js` (`migrateIaeFinalDefaults`, collisions), `sceneStore.js`
- `studio/StudioFormControls.jsx`, `studio/StyleCatalog.jsx`, `studio/inspectors/*`
- `MediaPlayer.jsx`, `styles/player.css`, `styles/materials.css`, `styles/stage-interactions.css`
- `LyricsPanel.jsx`, `lyrics/LyricsStyleBody.jsx`, `lyricsStylePrefs.js`
- `color/localContrast.js`
- `SceneStudio.jsx`

---

## 4. Réserves restantes

| Réserve | Niveau |
|---|---|
| Jugement artistique subjectif post-vidéo (re-validation visuelle utilisateur) | OPEN → R033 |
| Peintre libre de zones Edge | OPEN (volontairement non prioritaire) |
| Undo granulaire artistique (slider frame-by-frame) | PARTIAL |
| Sampling GPU réel derrière widget | Non — stratégie honnête cache/fond déclaré |
| Cover Flow polish exhaustif + soak perf | → R033 |
| Validation native Playback Clock complète | → R033 (comportement non réécrit) |
| WASAPI live / seek Spotify live | Héritage R032 |
| Activation Welcome / App Lock | **HOLD** |

---

## 5. Conditions pour reprendre R033

1. Build propre OK (vite build exit 0 vérifié).
2. Lab ouvrable (`?atmosphereLab=1`) — label IAE-FINAL.
3. Edge intensité 0 = transparent ; réglage normal sans voile global (contrat code).
4. Liquid borné (rim + dissipate) — reconfirm visuelle courte utilisateur recommandée.
5. Pas de NaN sur sliders corrigés ; migration FINAL chaînée.
6. Scènes historiques préservées (migrations idempotentes, non destructives).
7. Recette exhaustive / soak / Playwright massif **reportés à R033**.

**Verdict** : corrections P0 de rendu et runtime livrées en code. Pas de faux GO artistique total — la re-validation visuelle utilisateur ouvre R033 technique.
