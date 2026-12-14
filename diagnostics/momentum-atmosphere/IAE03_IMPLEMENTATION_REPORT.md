# IAE-03 — Rapport d’implémentation

**Date :** 2026-12-14  
**Portée :** finition artistique majeure (Edge volumétrique, composition lecteurs, motion, couleurs, Studio, compositions).  
**Méthode :** implémentation prioritaire — pas de campagne Playwright / soaks / captures. Vérifs minimales uniquement.

Aucun commit · pas d’activation · pas d’écriture compte personnel · métier Momentum non modifié.  
Qualité artistique **non déclarée validée** — évaluation utilisateur globale requise.  
Réserves R032 et WebGL/IAE conservées pour traitement ultérieur.

---

## Implémenté

### Edge Lighting
- Pipeline premium FBO : source → bloom multipasse basse rés. → composite + tonemap (`edgePremiumPipeline.js`).
- Profil **economy** : bloom analytique (IAE-02) ; **balanced/quality** : FBO.
- **Liquid Energy** : dye ping-pong (advection, dissipation, splat musical, champ de vitesse curl).
- Zones shader : full / top-bottom / sides / corners / **custom** (poids H/D/B/G).
- Specular directionnel via dérivées du champ (`dFdx`/`dFdy`).
- `u_presence` lié au Motion Engine.

### Lecteurs
- Moteur `playerComposition.js` : aspects horizontal / vertical / carré / compact / xl.
- Plans par famille (art/meta/controls/progress/grid) — adaptation au ratio sans forcer la géométrie.
- Action Studio « dimensions recommandées » (explicite).
- Miniatures SVG distinctes par layout dans le catalogue.

### Motion
- Playback / track / reduced notés depuis le Lab.
- Consommateurs : Edge, MediaPlayer, CoverFlow.
- `MOTION_LANG` + CSS vars de présence.

### Couleur
- Harmonies : cover / natural / mono / warm / cool / contrast / manual.
- Rôles lyrics active/secondary pour lisibilité des lignes adjacentes.
- Migration défaut `opacitySecondary` plus lisible.

### Date / Paroles / Cover / Compositions
- Date : comportements single / wrap / fixed (+ bascule manuel).
- Cover Flow : présence motion (ralentissement pause/silence).
- 7 compositions immersives duplicables (Nocturne, Cinema, Album Gallery, Lyrics Focus, Midnight Vinyl, Ambient Room, Hi-Fi Lounge) — sans écraser scènes/fonds.

### Studio / Schema
- Catalogues SVG Edge/Player ; compositions dans l’onglet Scènes.
- Zones Edge asymétriques dans l’inspecteur.
- Schéma **v6** + `migrateIae03Defaults` idempotent.

---

## Partiel

| Sujet | Note |
|---|---|
| Qualité visuelle « volume » Edge | Pipeline en place ; jugement user OPEN |
| Peintre de zones libre sur périmètre | Poids custom 4 côtés, pas peintre libre |
| Bloom FBO sur tous GPU | Dépend EXT float ; fallback analytique |
| Motion sur horloge / matériaux CSS | Amorcé ; pas toutes surfaces |
| Undo artistique dédié | Non — s’appuie sur undo Studio existant |
| Aperçus Edge animés mutualisés | Tuiles SVG/CSS statiques |
| Contraste local par widget (fond derrière) | Rôles + harmony ; sampling local bg OPEN |

## Non réalisé (volontairement reporté hors esthétique)

- Campagnes perf / soak / Playwright
- Activation Welcome / App Lock
- Clips officiels / modification fonds personnels imposée
- Validation artistique déclarée GO

---

## Fichiers principaux

| Zone | Fichiers |
|---|---|
| Edge premium | `edge/edgePremiumPipeline.js`, `edge/edgeWebglRenderer.js`, `EdgeLighting.jsx` |
| Player | `player/playerComposition.js`, `MediaPlayer.jsx`, `styles/player.css` |
| Motion / color | `motion/atmosphereMotion.js`, `color/colorRoles.js`, `AtmosphereLabRoot.jsx` |
| Compositions | `scene/immersiveCompositions.js`, `SceneStudio.jsx` |
| Studio | `studio/StyleCatalog.jsx`, `studio/inspectors/DomainInspectors.jsx` |
| Schema | `sceneSchema.js` (v6), `sceneStore.js` |
| Date | `DateFace.jsx` |

---

## Vérifications minimales

- `edgeAudioMod` vitest : 2/2 OK
- Import `edgePremiumPipeline` / `planPlayerComposition` : OK
