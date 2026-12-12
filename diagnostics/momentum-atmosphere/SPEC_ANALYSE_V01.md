# Analyse structurée — Momentum Atmosphere V0.1

Document d’analyse du brief complet. Pour le **produit terminé**, voir [`PRODUIT_FINI.md`](./PRODUIT_FINI.md).

---

## Ambitions (trois axes)

1. Reproduire le niveau esthétique et l’expérience musicale d’**iBaila**, sans app payante.
2. Personnalisation bien plus poussée (fonds, horloges, animations, widgets, comportements).
3. Dépasser iBaila côté fonctionnel via les données Momentum déjà présentes.

**Ordre imposé :** esthétique convaincante **avant** multiplication des modules.

---

## Partie I — Résultat recherché

### Problème du lock Momentum actuel

- Fonds OK (façade bleue, piscine…) mais **UI non dialoguée** avec le fond.
- Fenêtre centrale petite, barre de progression, étapes techniques (session, profil, avatar, fonds), bouton cyan « Déverrouiller », assombrissement fort.
- Sensation d’outil technique posé sur une ambiance immersive.

### Référence iBaila

Composition cohérente : horloge haute condensée, paroles imposantes, pochettes en perspective, barre musicale flottante, lueurs de bord, fond lié au contenu musical.

### Philosophie

Multi-rôles (lock, veille, bureau musical, entraînement, consultation, contrôle, personnalisation) **sans imposer** une UI unique.

---

## Partie II — Reproduire iBaila gratuitement

### Briques (faisabilité)

Excellentes / très bonnes en gratuit : horloge, fonds fixes/animés/rotation, lecteur flottant, détection Windows, couleurs pochette, edge lighting, réaction rythme, cover flow 3D, fonds depuis pochettes.  
Partielles / dépendantes : clips auto, Spotify Canvas, recherche multiplateforme, paroles (selon dispos).

### Références GitHub à étudier **en profondeur** (pas seulement README)

| Priorité | Projet | Intérêt |
| -------- | ------ | ------- |
| Très haute | [Lively Wallpaper](https://github.com/lively-community/lively) | Fonds animés HTML/WebGL, perf |
| Très haute | [Cadence](https://github.com/MowkE/cadence) | Paroles, 3D, holographie, couleurs |
| Haute | [GMP](https://github.com/george-g-girgis/GMP) | Lecteur intégré, profondeur, multi-sources |
| Haute | [Walumina](https://github.com/Eternalynx04/walumina) | GSMTC → pochette → couleurs |
| Artistique | [Wynil](https://github.com/Twaxxr/wynil) | Platine, parallaxe |

Outils moteur : PyWinRT, py-now-playing, windows-media-sessions, PyAudioWPatch, ProcessAudioCapture, LRCLIB, Lirica, dnd-kit, CanvasSync.

**Règle :** analyser sources, algos, shaders, licences fichier par fichier. **Équivalence**, pas copie d’iBaila (pas de dépôt public officiel trouvé).

### Spotify sans API payante

Pont local : **Windows GSMTC** → **Media Bridge** (Python / PyWinRT / FastAPI) → store Atmosphere.  
Métadonnées + commandes si exposées. Lecture reste chez Spotify/autre. Pas de contournement d’abonnement.

### Trois niveaux médias

1. **Local** — Windows only, pas d’Internet requis par Momentum.  
2. **Enrichi** — LRCLIB etc. facultatif.  
3. **Étendu** — intégrations autorisées.  
Chaque enrichissement on/off. Pas de cookies / scrapes fragiles Spotify.

---

## Partie III — Esthétique

### Composition

Respiration : grands éléments + discrets ; fond largement visible ; pas de grille de cartes obligatoire.

### Clock Studio

Vrais modèles (ultra-condensée, minimaliste, verticale, éditoriale, analogique, flip).  
Props : typo, dimensions H/V **indépendantes**, composition, couleur, matière, profondeur, position, date, 12/24 h, animation, ombre.  
Fonts libres type Oswald / Barlow Condensed ; SVG custom possible.

### Media Player Studio

Formes multiples ; commandes = capacités réelles de la session.

### Cover Flow

CSS 3D + inertie ; historique local ≠ queue Spotify.

### Edge Lighting

Moteur graphique (styles listés) + moteur audio WASAPI loopback / FFT / lissage / normalisation / transitoires. Pas d’enregistrement disque. Idéal : capture scoped process.

### Paroles

Styles grands possibles ; sync honnête ; fallback propre.

---

## Partie IV — Fonds

### Contrainte forte

**Préserver** bibliothèque, sélection et réglages fonds actuels. Ajouter un **orchestrateur**.

### Sources

Fixes · animés · pochettes · clips · génératifs · neutres.

### Rotations

Unique, multi, collection, aléatoire, séquentiel, par ouverture, temporel, contextuel, musical, hybride.

### Politique musicale (paramétrable)

Hors lecture / pendant lecture / pause / fin → comportements indépendants pour fond, lecteur, couleurs, lumières (dissociables).

### Hiérarchie contenus musicaux (défaut personnalisable)

Association perso → contenu animé autorisé → pochette → ambiance générative → fond Momentum.

### Color Engine

Quantification → OKLCH → variantes ; accent ≠ dominante sombre ; couleurs fonctionnelles sport préservées.

### Profondeur

4 couches ; masque segmentation à l’import (fixe) ; vidéo dynamique = hors V1 stricte.

---

## Partie V — Au-delà d’iBaila (Momentum)

### Widget Engine universel

Déclaration : identité, source, dimensions, présentation, apparence, interactions, refresh, visibilité, permissions, coût.

### Widgets prioritaires

Calendrier (heat / calendaire / stats) · Séance aujourd’hui (parité métier) · Défis · GTG.  
Liste longue d’autres widgets = possibilité d’archi, pas obligation V1.

---

## Partie VI — Scene Studio

Éditeur visuel (pas une page de checkboxes).  
Scènes Ambient / Music / Training / Analytics + custom.  
Positions relatives au viewport.

---

## Partie VII — Chargement / lock / transversal

Séparer init technique et représentation.  
Séquence : apparition → init discrète → widgets indépendants → espace disponible.  
Quatre états app.  
Atmosphere accessible partout + restore contexte.

---

## Partie VIII — Architecture & tech

Stack proposée : React 18 + Tailwind ; CSS/WAAPI/Motion si justifié ; Canvas/WebGL ; CSS 3D ; HTML5 video ; dnd-kit ; PyWinRT/GSMTC ; WASAPI/FFT ; FastAPI/WS ; IndexedDB ; Playwright ; segmentation locale optionnelle.  
**Pas** Electron/Tauri requis pour Spotify.  
Perf : isoler horloge / media / audio 60 fps / widgets sport / analytique. Profils perf.

---

## Partie IX — Roadmap

Phases **0 → 4** (voir PRODUIT_FINI §11).  
Phase 0 = labo indépendant (ex. port 3002) + prototypes ciblés.  
V1 désirée = équivalent iBaila d’abord.

---

## Partie X — Qualité

Recette visuelle multi-fonds + vidéos.  
Objectifs fluidité.  
Checklist fonctionnelle 22 points (voir CHECKLIST_SUIVI).  
Preuves à chaque livraison + auto-critique esthétique.

---

## Partie XI — Vision finale

Scénario immersif décrit dans PRODUIT_FINI §3.  
**iBaila = référence de départ visuelle, pas plafond fonctionnel.**

---

## État code Momentum aujourd’hui (ancre)

| Zone | Fichiers repérés |
| ---- | ---------------- |
| Lock UI | `src/components/appLock/LockScreen.jsx` |
| État lock | `src/context/AppLockContext.jsx` |
| Fonds lock | `src/hooks/useLockWallpaperUrls.js`, `src/utils/lockWallpaperPreload.js` |

À auditer en phase 0 : séquence d’init, rôle réel du bouton déverrouiller (sécurité vs porte), bibliothèque fonds réutilisable, points d’injection Atmosphere.
