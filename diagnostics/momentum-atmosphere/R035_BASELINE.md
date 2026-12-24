# R035 — Baseline (reprise R034)

**Date :** 2026-12-23 / 2026-12-24  
**Origine preview :** `http://127.0.0.1:4173` (non-HMR)  
**HMR :** `http://127.0.0.1:3001`  
**API :** `http://127.0.0.1:8000`  
**Navigateur preuves :** Chrome channel  
**Activation :** HOLD · **Commits :** aucun · **Mutations personnelles :** aucune

Cette baseline photographie l’état **avant** les modifications SSE, puis sert de référence pour la recette intégrée.

---

## Documents confrontés

| Référence | Accessible | Usage R035 |
|---|---|---|
| `Momentum_Atmosphere_SPEC_V1.md` | oui | exigences souveraines |
| Missions / rapports A0–A4 | oui | continuité |
| R018 / R019 compositions dimensionnelles | oui | collisions / adaptation |
| R025–R032 | oui | héritage |
| IAE-01 / 02 / 03 / FINAL | oui | familles, Edge, compositions |
| R033 + preuves | oui | contradiction Edge déjà corrigée R034 |
| `R034_REQUIREMENTS_MATRIX.md` / `R034_BACKLOG.md` / export R034 | oui | matrice cumulative |
| Carte code Atmosphere R034 | oui | `ATMOSPHERE_CODE_MAP.md` |
| Analyses utilisateur Scene Studio / presets / fonds | **non trouvées comme fichiers dédiés** dans le dépôt | constat repris du brief R035 uniquement |
| Vidéos / captures de référence utilisateur | **aucune vidéo** sous `diagnostics/` | preset personnel **inaccessible** depuis le profil Playwright isolé |

---

## Build et tests

| Élément | Baseline R034 / début R035 | Après R035 |
|---|---|---|
| Preview 4173 | OK | OK après rebuild |
| `r035.studio.sse.test.js` | — | **21/21** |
| Schéma scènes | `SCENE_SCHEMA_VERSION = 6` | inchangé (migrations import seulement) |
| PACK_KEY | `momentum.atmosphere.scenes.v3` | inchangé |
| GPU | ANGLE NVIDIA RTX 4060 Laptop | reconfirmé préflight R035 |

`commitPack` marque dirty **sans** écrire `localStorage` tant que **Enregistrer** n’est pas cliqué. Les preuves de persistance sauvegardent explicitement.

---

## Scene Studio — baseline visuelle

Capture : `proof/r035_before_studio.png` et onglets `r035_before_tab_*.png`.

Onglets initiaux (6) : Scènes, Calques, Éléments, Fonds, Inspecteur, Paroles.

Constats LOT 00 :

- Studio = colonne droite de formulaires, largeur ~420 px avant correctif token.
- Bibliothèque d’éléments textuelle / miniatures quasi indiscernables.
- Catalogue fonds Atmosphere incomplet vs accueil Momentum (2 vidéos visibles, alias ghibli → epic).
- Smart Guides R034 : DOM non observé pendant le drag.
- Presets intégrés : compositions peu différenciées, collisions historiques R018/R019.
- Zoom / snap absents de la barre d’aperçu.

---

## Catalogues, widgets, lecteurs

| Inventaire | Baseline |
|---|---|
| Banque images | 334 (`w001`–`w334`) |
| Vidéos welcome | 10 (`v001`–`v010`), toutes matérialisées (pas de pointeur LFS) |
| Atmosphere avant SSE | 334 images + **2** vidéos visibles ; ghibli alias incorrect |
| Widgets registre | clock, date, player, lyrics, coverFlow, edge, background, calendar, sessionToday, challenges, gtg, unlockButton |
| Familles lecteur | floating, liquid-glass, editorial, showcase, vinyl, hifi, compact-bar (+ cover / minimal / compact historiques) |
| Edge | WebGL2 premultiplied, `preserveDrawingBuffer: false` (acquis R034) |
| Clock | `a2c-runtime-clock-v3` |
| A4 | expérimental HOLD |

---

## Stores et données personnelles

- Aucune réinitialisation de scènes personnelles.
- Preset personnel utilisateur **non ouvert**, **non modifié**, **non publié**.
- Recettes Playwright : profil isolé, pas le compte Chrome personnel.
- Sport sur `127.0.0.1` : bandeau IndexedDB (origine ≠ localhost) — widgets sport en erreur honnête, pas de wipe.

---

## Musique native au moment des recettes R035

| Instant | État | Note |
|---|---|---|
| Observation lecture | playing · `Ghalta` / Draganov | Clock GSMTC avance ; Cmd OFF ; WASAPI énergie 0 |
| Recette finale | **paused** · `Instanonymat #3` / Saïf | lecture absente ; pas de commande envoyée |

Voir `proof/r035_native_observe_playing.json` et `proof/r035_native_observe.json`.
