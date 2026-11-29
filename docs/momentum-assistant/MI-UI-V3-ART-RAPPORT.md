# MI-UI v3 — Rapport artistique (Accueil + Flux Trinity)

**Date :** 2026-11-29  
**Statut :** Implémentation livrée — **validation artistique utilisateur non accordée**  
**Commit de clôture :** aucun

---

## 1. Synthèse

Intervention de direction artistique sur l’Accueil Momentum Intelligence et la représentation Trinity (**Flux** WebGL 3D), sans toucher au didacticiel TRINITY, SyncLab, ni démarrer MA3-B.

| Critère | État |
|---|---|
| Qualité graphique observée | Flux WebGL actif (filaments / champs) ; polish matière encore perfectible |
| Fonctionnalité implémentée | Oui (Accueil, Lab, presets, 3 géométries, tokens, typos) |
| Fonctionnalité testée | Prefs + géométrie Flux (Vitest) ; UI naviguée dans le navigateur |
| Performance mesurée | `buildMs` ~90 ms (balanced) via `window.__MI_FLUX_LAST_BUILD__` |
| Validation artistique utilisateur | **Non** |

---

## 2. Références étudiées

- Champs de flux / filaments (clicktorelease generative flow fields — principe)
- Three.js BufferGeometry, LineSegments, ShaderMaterial, InstancedMesh (docs)
- React Three Fiber (frameloop demand, pièges perf)
- Shadertoy (curl noise, flow fields — inspiration, pas de copie)
- Polices Google Specimens : Syne, Instrument Sans, IBM Plex Mono (licences OFL via fontsource)

---

## 3. Technologies

### Initialement présentes
- `three@0.181.2`
- `@react-three/fiber@8.x` (React 18)
- `@react-three/drei`
- `postprocessing`

### Ajoutées
- `@fontsource/syne@^5.3.0`
- `@fontsource/instrument-sans@^5.3.0`
- `@fontsource/ibm-plex-mono@^5.3.0`

### Choix techniques
- **R3F + Three.js** (déjà dans le dépôt) plutôt qu’un nouveau stack
- **LineSegments + Points** (BufferGeometry, typed arrays) — solution légère / intermédiaire
- **frameloop=`demand`** Accueil ; **`always`** Laboratoire (interaction)
- Pas d’upgrade React
- Pas de bloom permanent / glitch / aberration

---

## 4. Flux — Creative Coding

### Géométries (3 concepts distincts)
1. **Entrelacs** — faisceaux croisés + attracteurs asymétriques  
2. **Vortex** — tube torsadé autour d’un vide (défaut Accueil)  
3. **Organisme** — plusieurs noyaux reliés

### Champ
Curl noise 3D + swirl + attracteurs + force d’enveloppe ; intégration **RK2** ; seeds déterministes.

### Qualités
| Niveau | Filaments (cible) | Steps | Particules |
|---|---|---|---|
| Économique | 420 | 42 | 180 |
| Équilibré | 920 | 64 | 420 |
| Haute | 1480 | 84 | 720 |

Mesure runtime (Vortex balanced, dens. ~0.72) : ~662 filaments, ~41k segments, build ~88–95 ms.

### Matières
`obsidian`, `silver`, `iridescent`, `incandescent`, `spectral` (vertex colors spatiaux + fade extrémités).

### Préréglages
Obsidienne (défaut), Chrome spectral, Titane incandescent, Ultraviolet, Entrelacs minéral.

### Abandonné / différé
- Tubes Mesh / LineMaterial2 (complexité vs délai) — LineSegments d’abord  
- Bloom sélectif — non activé tant que la silhouette n’est pas jugée  
- Web Worker pour génération — non nécessaire à ~90 ms

---

## 5. Accueil

- Grille asymétrique ~3 / 6 / 3  
- Module central : scène Flux (~280–360 px H) + identité **Trinity** (Syne) + question d’accueil + compose  
- Gauche : Travaux récents (vrais drafts) + Points de départ  
- Droite : Centre d’observation (état vide) + Environnement  
- Bas : 4 capacités (Comprendre / Analyser / Agir / Mémoriser) avec glyphes SVG conceptuels  
- Fond Momentum **non modifié**

---

## 6. Typo & chroma

- **Syne** (identité / titres) · **Instrument Sans** (corps) · **IBM Plex Mono** (tech)  
- Direction **Obsidienne prismatique × Titane** (`#09090D`, `#191721`, `#9678FF`, `#FFAB61`…)  
- Vert émeraude exclu des tokens MI  
- Surfaces distinctes : read / module / control / viz / float

---

## 7. Laboratoire

- Aperçu interactif (OrbitControls)  
- Presets, formes, matières, qualité, densité, torsion, turbulence, allongement  
- Persistance `miUiPreferences` (migration douce champs Flux)  
- Spectre & Constellation 3D distincts du Flux

---

## 8. Fichiers clés

**Créés**
- `src/modules/intelligence/visuals/**` (TrinityVisual, flux/*, spectre, constellation, quality)
- `src/modules/intelligence/components/CapabilityGlyph.jsx`
- `src/modules/intelligence/__tests__/fluxGeometry.test.js`
- `docs/momentum-assistant/MI-UI-V3-ART-DIAGNOSTIC.json`
- `docs/momentum-assistant/MI-UI-V3-ART-RAPPORT.md`

**Modifiés**
- AccueilSpace, LabSpace, WorkspaceSpace, IntelligenceShell  
- mi.css, miTheme.js, miUiPreferences.js (+ test)

**Intact**
- `trinity/*` didacticiel, SyncLab, moteurs MA, fonds, sidebar

---

## 9. Captures / mesures

- Captures navigateur prises pendant la session (Accueil + Lab) ; artefacts de lecture WebGL possibles sans `preserveDrawingBuffer`  
- Diagnostic : `window.__MI_FLUX_LAST_BUILD__`  
- Export : `MI-UI-V3-ART-DIAGNOSTIC.json`  
- Enregistrements vidéo : non produits  
- Comparaison multi-fonds systématique : **partielle** (fond animé vert actuel observé ; autres fonds à valider manuellement)

---

## 10. Limites

### Techniques
- Rendu Accueil à la demande : premier frame nécessite `invalidate()` (corrigé)  
- Lab : canvas parfois perçu sombre selon timing HMR / buffer — à revalider après refresh complet  
- Matière = vertex colors sur lignes (pas de vrais spéculaires métalliques sur tubes)

### Artistiques
- Silhouette Flux encore perfectible sous certains angles  
- Typo Syne visible dans MI ; contraste sur fonds très lumineux à vérifier  
- Pas de validation utilisateur = pas de « direction figée »

### Non exécuté
- Planches multi-angles exhaustives exportées  
- Mesures long-tasks / mémoire isolées fond vs Flux  
- MA3-B

---

## 11. Pour juger

1. Ouvrir Momentum Intelligence → Accueil (passer l’intro si besoin)  
2. Observer le Flux central + typo Trinity  
3. Laboratoire → presets Obsidienne / Titane / Ultraviolet + formes Entrelacs / Vortex / Organisme  
4. Confirmer ou demander itérations (silhouette, matière, densité)

**Aucun commit sans votre accord.**
