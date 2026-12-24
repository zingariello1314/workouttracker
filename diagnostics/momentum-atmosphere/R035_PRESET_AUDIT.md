# R035 — Audit des presets et compositions intégrés

Inspection navigateur, profil Playwright isolé, preview 4173.  
Le preset **personnel** de l’utilisateur n’était **pas accessible** (autre origine / autre profil). Il n’a pas été lu, modifié, ni copié.

Qualité artistique finale : **NOT_TESTED** jusqu’au jugement utilisateur.

Les collisions unitaires des presets reconstruits sont `[]` (`r035.studio.sse.test.js`). Cela ne suffit pas à déclarer la composition satisfaisante.

---

## Presets `createDefaultScene`

### Ambient
- **Intention :** horloge éditoriale + date, fond forêt `w237`, Edge minimal.
- **Capture :** `r035_preset_ambient.png`, `r035_thumb_preset_ambient.png`
- **Constat :** composition simple, lisible, peu musicale.
- **Défauts restants :** identité encore « horloge centrée » ; Edge discret.

### Music
- **Intention :** horloge + date à gauche, paroles, Cover Flow, lecteur floating bas.
- **Fond :** `w201`
- **Capture :** `r035_preset_music.png`
- **Défauts initiaux historiques :** empilement central.
- **Après :** zones disjointes ; lecteur live visible quand média présent.
- **Réserves :** paroles `emptyMode: hide` → invisibles sans LRC ; Cover Flow `hideWhenSingle` souvent masqué ; horloge encore grande.

### Lyrics Focus
- **Intention :** paroles monumentales, chrome minimal, fond `w217`.
- **Avant reconstruction utile :** paroles `hide` → scène quasi vide sans LRC (`r035_composition_lyrics-focus.png` historique de session).
- **Après :** `emptyMode: quiet` + « Paroles en attente ».
- **Capture :** `r035_thumb_preset_lyrics-focus.png`
- **Réserve :** sans paroles réelles, le preset n’est pas encore une démonstration lyrique.

### Cover Focus
- **Intention :** Cover Flow solo + lecteur cover + petite horloge, fond `w202`.
- **Capture :** `r035_thumb_preset_cover-focus.png`
- **Réserve :** lecteur cover parfois très bas / croppé ; perspective Cover Flow encore limitée avec une seule pochette.

### Training
- **Intention :** calendrier + séance + défis + GTG + lecteur compact, fond `w264`.
- **Capture :** `r035_thumb_preset_training.png`
- **Défaut bloquant preview 127.0.0.1 :** widgets sport `INDISPONIBLE` (IndexedDB origine). Pas une preuve métier.
- **Réserve SIZE-09 / données :** rejeu localhost + compte isolé encore requis pour marqueurs.

### Analytics
- **Intention :** calendrier mensuel + lecteur compact, fond `w259`.
- **Même réserve IndexedDB** que Training.

### Personnalisé
- Horloge monumentale seule. Point de départ, pas une composition musicale.

---

## Compositions immersives IAE

### Nocturne
- Fond `w201`, horloge glass, paroles cinéma, capsule smoked.
- Capture : `r035_thumb_composition_nocturne.png`
- Paroles en attente visibles. Lecteur live OK. Identité encore proche de Music/`w201`.

### Cinema
- Fond `w259`, paroles cinéma, lecteur showcase obsidian.
- Capture : `r035_thumb_composition_cinema.png`
- Showcase trop transparent / titre peu lisible sur le fond. Paroles en attente, pas un plan cinéma réel.

### Album Gallery
- Cover Flow gallery + lecteur editorial, fond `w202`.
- Capture : `r035_composition_album-gallery.png` / thumb
- **Défaut majeur :** Cover Flow et lecteur se lisent comme des barres sombres ; une seule pochette ; galerie non convaincante.

### Lyrics Focus (composition)
- Alignée sur le preset lyrics-focus. Même réserve paroles live.

### Midnight Vinyl
- Vinyle à gauche, horloge haut droite, paroles à droite, fond `w281`.
- Capture : `r035_thumb_composition_midnight-vinyl.png`
- Vinyle lisible. Paroles en attente à droite. Identité plus distincte.

### Ambient Room
- Horloge Swiss, date, liquid-glass, fond `w237`.
- Capture : `r035_thumb_composition_ambient-room.png`
- Air et lisibilité corrects. Peu d’éléments musicaux.

### Hi-Fi Lounge
- Lecteur hifi brushed, Cover Flow stack, fond `w257`.
- Capture : `r035_composition_hifi-lounge.png` / thumb
- Lecteur présent. Titre parfois peu visible selon crop. Cover stack faible avec historique court. Horloge contrastée sur aplat rose du fond.

---

## Application / non-écrasement

`r035_preset_board.json` **ok true** : chaque preset/composition ajoute une scène nommée copie, fonds thématiques conservés.

Miniatures UI : fichiers moteur `public/atmosphere/preset-thumbs/` (stage réel, chrome Lab encore visible dans les PNG).

---

## Référence utilisateur

Preset personnel : **inaccessible** en lecture seule dans cette session. Qualités (placement, cohérence, marges) **non mesurées** sur la composition privée. Aucune copie vers les presets intégrés.
