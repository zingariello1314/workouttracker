# R035 — Audit Scene Studio (avant / après)

Studio reste l’éditeur Atmosphere réel (`SceneStudio.jsx` + inspecteurs). Aucune page parallèle.

Légende : **implémenté** ≠ **intégré** ≠ **prouvé navigateur** ≠ **validé utilisateur**.

---

## Structure

| Surface | Avant R035 | Après R035 | Preuve |
|---|---|---|---|
| Shell | Aside sombre, onglets formulaires | Tokens SSE, largeur 400 px, titres denses | `r035_after_studio.png` |
| Onglets | 6 | 8 : + Déverrouillage, Chargement | `r035_studio_sse.json` `studio_tabs` |
| Canevas | prioritaire mais Studio large | canevas conservé ; zoom/snap barre d’aperçu | `zoom_does_not_mutate_geometry` |
| Inspecteur | onglet manuel | sélection → Inspecteur contextuel | `contextual_inspect_on_select` |
| Sauvegarde | Enregistrer / dirty | inchangé ; persist explicite | rest + import reload |

Le Studio **n’est pas encore** un espace de création à trois colonnes (bibliothèque gauche / canevas / inspecteur). C’est une consolidation de l’aside existant, plus lisible, toujours distinct de la scène.

---

## Onglets

### Scènes
- **Avant :** liste + chips presets texte.
- **Après :** cartes scènes ; presets et compositions en tuiles avec miniatures moteur (`/atmosphere/preset-thumbs/`).
- **Comportement :** appliquer un preset **crée une copie** (`Music · copie`) sans retirer les scènes existantes.
- **Réserve :** miniatures encore petites dans 400 px ; planche comparative = captures `r035_preset_*.png` / `r035_composition_*.png`.

### Calques
- Liste, type, plan, visibilité, verrou, duplication, suppression, ordre.
- Verrou masque les poignées ; le widget continue de fonctionner.
- Groupes : **non introduits** (évite un système partiel).
- Sélection multiple : **non livrée**.

### Éléments
- Recherche, filtres de catégorie, indication « Déjà présent ».
- Miniatures : schémas distincts par famille (`WidgetLibraryThumb.jsx`), **pas** le rendu live WebGL/vidéo.
- Réserve SSE-06 : miniatures identifiables, encore schématiques.

### Fonds
- Catalogue commun banque + welcome : **346** vignettes (334+10+animé+cover).
- Hauteur mini ~124 px.
- Apparence : fit, zoom, flou, dim, opacité.
- Vidéo ghibli (`v006`) sélectionnable et décodée.
- Catalogue partagé ≠ fond actif partagé.

### Inspecteur
- Géométrie + inspecteurs domaine.
- Horloge / date : resets indépendants typo / couleur (code + tests hérités R034).
- Lecteur : familles via catalogue de styles.
- Réserve : inspecteur Lecteur encore dense ; pas une refonte complète « essentiel / avancé » sur toutes les familles.

### Paroles
- Diagnostic LRCLIB local ; offset `0` conservé à l’import.
- Styles historiques conservés.

### Déverrouillage / Chargement
- Panneaux A4 expérimentaux conservés. Activation HOLD.

---

## Canvas

| Interaction | État R035 | Preuve |
|---|---|---|
| Sélection / Esc | GO | `escape_deselect_or_close` |
| Drag + Smart Guides visibles | GO | `r035_smart_guides_during_drag.png` |
| Resize poignée SE | GO géométrie 0.40×0.10 → ~0.44×0.14 | `r035_studio_rest.json` |
| Zoom ≠ géométrie persistée | GO | `r035_studio_sse.json` |
| Undo geste | héritage R034 `begin/endGesture` | non rejoué exhaustivement slider par slider |

---

## Défauts encore visibles

1. Studio toujours perçu comme un formulaire latéral.
2. Inspecteur horloge : styles lecteur affichés alors que l’horloge est sélectionnée (capture `r035_inspect_clock.png`) — contexte incomplet.
3. Collision clock/date encore possible après drag de recette ; bannière honnête + Ignorer persisté.
4. Qualité artistique Studio : **jugement utilisateur non rendu**.
