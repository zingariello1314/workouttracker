# R035 — Matrice d’interactions Scene Studio

Cartographie LOT 00 / SSE. Chaque ligne : objectif, propriété, persistance, preuve.

| ID | Interaction | Emplacement | Propriété | Persistance | Avant | Après | Preuve | Réserve |
|---|---|---|---|---|---|---|---|---|
| TAB-SCENES | Changer d’onglet | `.atm-tab` | UI only | session | 6 onglets | 8 onglets | sse `studio_tabs` | pas de nav 3 colonnes |
| SEL-CLICK | Sélection widget | canevas / calques | `selectedItemId` | non persisté | OK | OK + inspecteur auto | rest | — |
| SEL-ESC | Désélection | Escape | sélection nulle | — | R034 | GO | sse | — |
| DRAG | Déplacer | pointeur | `x,y` ancrés | dirty puis save | OK | OK + guides | `r035_smart_guides_during_drag.png` | snap configurable UI présent |
| NUDGE | Flèches clavier | canevas | `x,y` | dirty | partiel | conservé | non rejoué R035 dédié | OPEN clavier fin |
| RESIZE | Poignée SE | `.atm-handle-se` | `w,h` | dirty puis save | R034 faible | GO PointerEvent | rest resize | Playwright mouse parfois inopérant |
| ZOOM | Zoom éditeur | barre aperçu | `studioZoom` | non géométrie | absent | GO | sse | — |
| SNAP | Snap / guides | barre + drag | guides | UI | R034 invisible | visibles pendant drag | capture | désactivation temporaire non filmée |
| LAYER-VIS | Visibilité | calques | `visible` | dirty | OK | OK | layers.png | — |
| LAYER-LOCK | Verrou | calques | `locked` | dirty | OK | poignées masquées | sse lock | — |
| LAYER-Z | Ordre | ↑↓ | `zIndex` | dirty | OK | OK | code | — |
| LAYER-DUP | Dupliquer | calques | nouvel item | dirty | OK | OK | sse | sélection après dup non filmée |
| LIB-ADD | Ajouter widget | Éléments | `scene.items` | dirty | liste | grille + recherche | library.png | miniatures schématiques |
| WALL-SEL | Choisir fond | Fonds | `background.mediaIds` | dirty | catalogue partiel | 346 thumbs | sse wallpaper | — |
| WALL-APP | Fit/zoom/blur/dim | Apparence du fond | `background.*` | dirty | incomplet | contrôles présents | appearance.png | 0 conservé (unit) |
| PRESET-APPLY | Preset intégré | Scènes | nouvelle scène copie | dirty | chips | tuiles + copie | sse + board | pas d’écrasement perso |
| COMP-DUP | Composition IAE | Scènes | nouvelle scène | dirty | tuiles gradient | miniatures moteur | board | art utilisateur OPEN |
| IMPORT | Import JSON | Scènes | `migrateImportedScene` | save/reload | UI only R034 | GO fichier v3 | sse + rest | fixture R035, pas archive utilisateur réelle |
| IMPORT-BAD | JSON invalide | Scènes | aucune | scène active intacte | — | GO | sse + security | — |
| EXPORT | Export scène | Scènes | fichier | — | présent | présent | UI | export après migration non rejoué fichier |
| UNDO | Annuler | boutons | historique | session | R034 geste | conservé | R034 | campagne R035 partielle |
| SAVE | Enregistrer | footer | `saveScenePack` | localStorage | Ctrl+S peu fiable runner | footer GO | rest ignore persist | — |
| INSPECT-CLOCK | Typo horloge | Inspecteur | `props` clock | dirty | R034 | resets séparés | inspect_clock.png | styles lecteur encore visibles |
| INSPECT-DATE | Date indépendante | Inspecteur | date props | dirty | R034 GO | conservé | R034 | — |
| LYRICS-OFF | Offset | Paroles / inspecteur | `userOffsetMs` | 0 conservé | R034 | import 0 | sse | live LRCLIB OPEN |
| COLLIDE-IGN | Ignorer overlap | bannière | `ignoredCollisionPairs` | save/reload | code | GO `clock::date` | rest | — |
| A11Y-TAB | Tab focus | Studio | focus | — | faible | Tab → INPUT | rest | campagne exhaustive OPEN |
| HELP | Aide raccourcis | `?` | UI | — | — | panneau aide | after_studio | — |

---

## Friction — parcours fréquents (estimation d’actions)

Comptage **approximatif**, profil isolé, Studio déjà ouvert.

| Tâche | Avant (approx.) | Après (approx.) | Commentaire |
|---|---|---|---|
| Changer un fond | 3 (Fonds → petite liste → clic) | 3 (Fonds → grille → clic) | moins d’échecs : 10 vidéos + grandes vignettes |
| Ajouter un widget | 3 (Éléments → ligne texte → ajout) | 3 (Éléments → tuile → ajout) | identification avant ajout améliorée |
| Modifier une police | 4+ (sélection → Inspecteur → sous-liste) | 2–3 (sélection → Inspecteur contextuel) | GO contextuel |
| Modifier une couleur | 4+ | 2–3 | même principe |
| Déplacer un élément | 1 drag | 1 drag | guides visibles |
| Changer famille lecteur | 4 (Inspecteur → layout) | 3 (sélection lecteur → catalogue) | familles encore à juger visuellement |
| Créer une scène | 2 | 2 | copie preset = 1 clic + save |
| Dupliquer une scène | 1 | 1 | ⧉ |
| Sauver | 1 Enregistrer | 1 | Ctrl+S non fiable en runner |

Les tâches fréquentes sont **un peu** plus simples. La baisse de friction n’est **pas** encore celle d’un studio 3 colonnes.

---

## Contrôles sans effet / propriétés sans contrôle

- `playerComposition` : maintenant exposé DOM `data-composition` / `data-aspect` / `data-grid` — consommé par `MediaPlayer`.
- Fixture `__ATM_R035_FIXTURE__` : **recette uniquement**, absente en usage normal.
- Peintre libre de zones Edge : **absent** ; 4 poids de côtés ≠ peintre libre.
- Groupes de calques : absents volontairement.
