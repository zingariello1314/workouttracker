# MOMENTUM ATMOSPHERE — COMPLÉMENT À LA MISSION R018
## §20 — Adaptive Widget Engine : stratégies de disposition spécifiques à chaque module et à chacune de ses variantes

---

# 1. Objectif de ce complément

Ce document complète la mission R018, particulièrement son §20 concernant le redimensionnement, la disposition interne et la personnalisation des widgets.

Il ne remplace aucune exigence de la mission principale et ne doit pas retarder les autres chantiers de la roadmap.

Jusqu'à présent, plusieurs améliorations ont porté sur les dimensions extérieures des widgets, sans que leur contenu interne bénéficie systématiquement d'une véritable adaptation.

Or, un lecteur musical avec pochette dominante, un lecteur minimaliste, une horloge monumentale, un calendrier de trois mois et une liste d'exercices ne peuvent pas partager exactement les mêmes stratégies de redimensionnement.

Il faut raisonner à deux niveaux :

- Par famille de widgets.
- Par variante de présentation au sein de chaque famille.

L'objectif n'est pas simplement de permettre à l'utilisateur d'agrandir ou de réduire un rectangle.

L'objectif est que chaque modification de largeur ou de hauteur produise une disposition cohérente, proportionnée, lisible et esthétiquement maîtrisée.

---

# 2. Inventorier l'existant avant toute modification

Relire `Momentum_Atmosphere_SPEC_V1.md`, les rapports A0–A4 et les implémentations actuellement présentes.

Inspecter notamment :

- `widgetRegistry.js`
- `widgetSizing.js`
- `AtmosphereStage.jsx`
- `SceneStudio.jsx`
- `MediaPlayer.jsx`
- `LyricsPanel.jsx`
- `CoverFlow.jsx`
- `textFit.js`
- `lyricsStylePrefs.js`
- `sceneSchema.js`
- Les composants d'horloge et de date.
- Les composants des widgets sportifs.
- Unlock Studio.
- Appearance Studio.
- Les styles CSS associés.

Les noms de fichiers constituent des points d'entrée connus ; compléter l'inventaire selon l'architecture réelle.

Pour chaque widget, établir :

| Propriété | Information attendue |
|---|---|
| Famille | Lecteur, paroles, horloge, etc. |
| Variantes existantes | Liste exhaustive issue du code |
| Variantes prévues | Liste issue de la SPEC |
| Composants | Implémentations réelles |
| Disposition actuelle | Organisation interne |
| Dimensions minimales | Déclarées et réellement utilisables |
| Dimensions préférées | Selon la variante |
| Réglages | Paramètres effectivement disponibles |
| Défauts | Rognage, débordement, chevauchement, espaces inutiles |
| Stratégie cible | Adaptation spécifique |

Les variantes décrites ci-dessous proviennent des travaux et spécifications précédents ou constituent des propositions complémentaires.

Ne suppose pas qu'elles sont toutes déjà implémentées.

Réutiliser les fonctionnalités existantes avant d'en créer de nouvelles.

---

# 3. Architecture générale du redimensionnement

## 3.1. Distinguer quatre notions

### A. Cadre du widget

Rectangle manipulé dans Scene Studio.

Il détermine :

- Position.
- Largeur.
- Hauteur.
- Ancrage.
- Limites.
- Ordre des calques.

### B. Zone de contenu

Espace réellement disponible après déduction :

- Du padding.
- Des bordures.
- Des commandes.
- Des en-têtes.
- Des éventuelles zones réservées.

### C. Disposition interne

Organisation des différents éléments dans la zone de contenu.

Elle peut changer selon :

- La largeur.
- La hauteur.
- Le ratio.
- La densité.
- La variante choisie.
- La quantité de contenu.
- Les informations réellement disponibles.

### D. Dimensions intrinsèques

Taille minimale et préférée du contenu lui-même.

Une horloge possède des dimensions typographiques intrinsèques.

Une pochette possède des proportions intrinsèques.

Un calendrier possède sept colonnes et un nombre déterminé de semaines.

Un bouton possède une zone interactive minimale.

Ces contraintes doivent être prises en compte par le moteur de disposition.

## 3.2. Contrat dimensionnel par variante

Étendre les contrats existants pour permettre à chaque variante de définir, lorsque pertinent :

- `minWidth`
- `minHeight`
- `preferredWidth`
- `preferredHeight`
- `maxUsefulWidth`
- `maxUsefulHeight`
- `preferredAspectRatio`
- `supportedLayouts`
- `densityModes`
- `overflowPolicy`
- `contentFitPolicy`
- `essentialContent`
- `secondaryContent`

Ces noms sont indicatifs.

Ne crée pas une seconde architecture dimensionnelle si les contrats actuels peuvent être complétés.

## 3.3. Les différents comportements possibles

Un widget doit pouvoir choisir la stratégie appropriée parmi :

| Stratégie | Comportement |
|---|---|
| Fit content | Le cadre épouse le contenu |
| Fit container | Le contenu exploite le cadre |
| Reflow | Les éléments se réorganisent |
| Intrinsic | Le contenu conserve ses proportions naturelles |
| Adaptive density | La densité évolue selon l'espace |
| Progressive disclosure | Les détails secondaires apparaissent progressivement |
| Internal scroll | Une liste défile sans déplacer ses commandes |
| Fixed composition | La composition choisie reste volontairement stable |

Ne pas appliquer toutes ces stratégies à tous les widgets.

Choisir selon la nature du contenu.

## 3.4. Comportements interdits

Ne résous pas les défauts de disposition uniquement avec :

- `overflow: hidden`.
- `transform: scale()` appliqué au widget entier.
- Des dimensions minimales excessives.
- Une réduction arbitraire de la police.
- Des espaces artificiels.
- Des marges disproportionnées.
- La suppression silencieuse d'informations.
- Un changement forcé de variante.
- Une déformation des images.
- Des positions absolues incompatibles entre elles.

Une information essentielle qui disparaît n'est pas une adaptation réussie.

## 3.5. Adaptation automatique et choix manuel

Lorsque plusieurs dispositions sont compatibles, proposer selon le widget :

- Automatique.
- Horizontale.
- Verticale.
- Compacte.
- Étendue.
- Proportions verrouillées.
- Dimensions libres.
- Ajuster au contenu.

Si l'utilisateur choisit volontairement une disposition, respecter cette préférence dans les limites réellement utilisables.

L'adaptation automatique ne doit pas remplacer silencieusement le style sélectionné.

Par exemple, un lecteur avec pochette dominante ne doit pas devenir un lecteur minimaliste simplement parce que sa largeur diminue.

---

# 4. Lecteur musical — stratégies spécifiques

Le lecteur musical est l'exemple le plus important de la nécessité de raisonner par variante.

Les formats pochette dominante, floating et minimaliste ne répondent pas aux mêmes contraintes.

Inventorier toutes les variantes réellement présentes.

## 4.1. Lecteur avec pochette dominante

La pochette constitue l'élément visuel principal.

### Composition cible

En format vertical :

```text
┌──────────────────────┐
│                      │
│       POCHETTE       │
│                      │
│                      │
├──────────────────────┤
│ Titre                │
│ Artiste              │
│ ━━━━━━━━━━━━━━━      │
│ 1:24           3:45  │
│      ◀   ▶   ▶       │
└──────────────────────┘
```

### Augmentation de la largeur

- Augmenter la surface utile de la pochette.
- Préserver ses proportions.
- Donner davantage de place au titre et à l'artiste.
- Adapter la barre de progression.
- Répartir intelligemment les commandes.
- Envisager une composition horizontale si le ratio et les préférences le permettent.

### Augmentation de la hauteur

- Agrandir réellement la pochette si l'espace le permet.
- Enrichir les informations secondaires autorisées.
- Adapter les proportions entre illustration et commandes.
- Ne pas simplement augmenter les marges au-dessus et en dessous de la pochette.

### Réduction de la largeur

- Réduire la pochette proportionnellement.
- Adapter la typographie.
- Permettre le retour à la ligne du titre si configuré.
- Réorganiser les commandes.
- Conserver les interactions essentielles.

### Réduction de la hauteur

- Réduire la taille de la pochette.
- Compacter les informations secondaires.
- Préserver le titre, la progression et les commandes disponibles.
- Ne pas rogner silencieusement les commandes.

### Gestion de la pochette

Proposer des politiques explicites :

- Proportions originales.
- Contain.
- Cover.
- Carré.
- Recadrage choisi par l'utilisateur.

Ne jamais étirer l'image pour remplir artificiellement un rectangle.

Lorsque l'utilisateur choisit un mode sans recadrage, les proportions originales doivent être respectées.

## 4.2. Lecteur horizontal

Composition indicative :

```text
┌──────────────────────────────────────┐
│ ┌─────────┐  Titre                    │
│ │         │  Artiste                  │
│ │ Pochette│  ━━━━━━━━━━━━━━━━━━━      │
│ │         │  1:24             3:45    │
│ └─────────┘       ◀   ▶   ▶           │
└──────────────────────────────────────┘
```

### Largeur supplémentaire

Elle doit principalement bénéficier :

- Au titre.
- Aux informations musicales.
- À la timeline.
- À l'organisation des commandes.

Ne pas augmenter systématiquement la pochette jusqu'à réduire la place disponible pour le reste.

### Hauteur supplémentaire

Permettre :

- Une pochette plus confortable.
- Des commandes plus grandes.
- Davantage d'informations si disponibles et sélectionnées.

### Largeur insuffisante

Réorganiser progressivement les éléments.

Passer éventuellement à une disposition sur plusieurs lignes, sans changer l'identité visuelle du modèle.

## 4.3. Lecteur minimaliste

La nature même de cette variante est sa sobriété.

Il ne faut pas chercher à la transformer en lecteur détaillé simplement parce que l'utilisateur agrandit son cadre.

```text
┌────────────────────────────────┐
│ Titre · Artiste       ◀ ▶ ▶    │
│ ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━  │
└────────────────────────────────┘
```

### Largeur supplémentaire

- Donner plus de place au titre.
- Agrandir la barre de progression.
- Améliorer l'espacement des commandes.
- Adapter la taille de la typographie dans les limites choisies.

### Hauteur supplémentaire

- Permettre une typographie légèrement plus importante.
- Répartir les informations sur plusieurs lignes si souhaité.
- Améliorer la zone interactive.

Ne pas introduire automatiquement :

- Une grande pochette.
- Des informations inutiles.
- Un fond opaque.
- Des éléments décoratifs massifs.

Le lecteur doit rester minimaliste.

Prévoir une hauteur préférée compacte et une commande Ajuster au contenu.

## 4.4. Lecteur Floating

Préserver son caractère flottant au-dessus du fond.

Travailler particulièrement :

- L'indépendance entre surface et contenu.
- La transparence.
- Le contraste.
- Les proportions.
- Le regroupement des commandes.
- Le comportement sans fond.
- Les alignements.

Le redimensionnement ne doit pas produire un immense panneau de verre derrière quelques informations musicales.

## 4.5. Lecteur compact et étendu

Si ces modes existent déjà, les perfectionner.

Le mode compact privilégie :

- Titre.
- Artiste.
- Commandes essentielles.
- Progression.
- Petite pochette facultative.

Le mode étendu peut ajouter :

- Album.
- Source musicale.
- Informations temporelles.
- Commandes supplémentaires réellement supportées.
- Pochette plus importante.

Ne présente jamais des commandes non supportées par le lecteur connecté comme fonctionnelles.

## 4.6. États particuliers du lecteur

Prévoir des dispositions adaptées lorsque :

- La musique est en pause.
- Aucun morceau n'est détecté.
- La pochette manque.
- Le titre est très long.
- Plusieurs artistes sont présents.
- La timeline est indisponible.
- Les commandes ne sont pas autorisées.
- La connexion est interrompue.
- La source change.

L'absence de pochette ne doit pas nécessairement conserver une immense surface vide.

Proposer selon les préférences :

- Conservation du format.
- Illustration de secours.
- Format compact temporaire.
- Masquage de l'illustration.
- Ajustement au contenu.

Ne pas modifier définitivement la scène sauvegardée.

## 4.7. Inspecteur du lecteur

Finaliser les réglages réellement pertinents :

- Variante.
- Orientation.
- Taille de pochette.
- Proportions.
- Recadrage.
- Position de la pochette.
- Taille du titre.
- Taille de l'artiste.
- Alignement.
- Espacement.
- Taille des commandes.
- Progression.
- Informations visibles.
- Surface.
- Opacité.
- Flou.
- Bordure.
- Rayon.
- Ombre.
- Couleurs.
- Politique sans pochette.
- Politique sans musique.

Préserver les connexions musicales, Playback Clock et consentements.

Un resize ne doit jamais provoquer une reconnexion musicale, une remise à zéro de la progression ou un rechargement inutile des paroles.

---

# 5. Paroles — stratégies spécifiques à chaque style

Les travaux précédents ont introduit huit styles :

- Monumental.
- Flow.
- Cinema.
- Echo.
- Karaoke.
- Spread.
- Typewriter.
- Minimal.

Les présentations antérieures comportaient également des directions monumentales, éditoriales, scroll immersif et compactes.

Vérifier leurs correspondances exactes dans le code actuel.

Ne supprime pas une variante existante parce qu'elle n'apparaît pas explicitement dans cette liste.

## 5.1. Monumental

La phrase active constitue l'élément principal.

L'augmentation de largeur doit permettre :

- Des caractères plus grands.
- Davantage de mots sur une ligne.
- Une meilleure composition typographique.

L'augmentation de hauteur doit permettre :

- Une taille de texte plus importante.
- Plusieurs lignes lorsque nécessaires.
- Une meilleure exploitation de l'interligne.
- Éventuellement des phrases secondaires si le style le prévoit.

La phrase active ne doit jamais être coupée au milieu de ses caractères.

Privilégier un véritable Text Fit basé sur les dimensions mesurées.

## 5.2. Flow / Scroll

Ce style privilégie la continuité entre les phrases.

Lorsque la hauteur augmente :

- Afficher davantage de contexte.
- Conserver une phrase active clairement identifiable.
- Distribuer correctement les phrases précédentes et suivantes.
- Adapter la distance entre les lignes.

Lorsque la largeur augmente :

- Réduire les retours à la ligne inutiles.
- Permettre une typographie plus confortable.
- Préserver une longueur de ligne maîtrisée.

Ne pas transformer une disposition fluide en liste de phrases excessivement espacées.

Le défilement doit rester interruptible lors d'un seek ou changement de morceau.

## 5.3. Cinema

Préserver une composition cinématographique.

Travailler :

- Le centrage.
- La hiérarchie.
- Le nombre de lignes.
- L'équilibre des marges.
- Le placement vertical.
- Les transitions.
- La lisibilité sur fonds animés.

Une augmentation de hauteur ne doit pas simplement déplacer les paroles au centre d'un immense espace vide.

Permettre de choisir un ancrage supérieur, central ou inférieur.

## 5.4. Echo

La phrase active doit rester dominante.

Les phrases secondaires doivent être distinctes par :

- Taille.
- Opacité.
- Position.
- Graisse.
- Éventuellement flou maîtrisé.

Lorsque l'espace diminue, réduire le nombre de phrases secondaires avant de sacrifier la lisibilité de la phrase active.

Les phrases secondaires ne doivent jamais recouvrir la phrase principale.

## 5.5. Karaoke

Distinguer impérativement :

- Horodatage par phrase.
- Horodatage par mot.
- Absence d'horodatage.

Un véritable surlignage par mot nécessite des informations temporelles compatibles.

Ne fabrique pas une synchronisation syllabique ou mot par mot à partir d'une simple durée moyenne en la présentant comme exacte.

Le redimensionnement doit préserver :

- L'alignement entre texte et surlignage.
- La position temporelle.
- Les retours à la ligne.
- La cohérence du masque ou de l'effet de progression.

## 5.6. Spread

Travailler la répartition des mots ou phrases selon la présentation réelle de ce style.

La largeur supplémentaire doit servir à une meilleure composition.

Ne répartis pas arbitrairement chaque mot sur toute la largeur si cela nuit à la compréhension.

Préserver des espacements cohérents avec la typographie.

## 5.7. Typewriter

Le redimensionnement ne doit pas :

- Redémarrer l'animation.
- Rejouer les caractères déjà affichés.
- Créer un décalage temporel.
- Réinitialiser la phrase active.
- Déclencher un nouveau chargement des paroles.

L'état de l'animation doit rester indépendant de la géométrie du widget.

## 5.8. Minimal

Conserver une présentation sobre.

Privilégier :

- Phrase active.
- Typographie.
- Alignement.
- Contraste.
- Transition discrète.

Ne pas ajouter automatiquement des phrases secondaires simplement parce que l'espace augmente.

## 5.9. Text Fit Engine

Perfectionner le moteur existant `textFit.js`.

Mesurer :

- Largeur disponible.
- Hauteur disponible.
- Police réellement chargée.
- Graisse.
- Espacement des caractères.
- Interligne.
- Nombre de lignes.
- Dimensions réelles du texte.

Une dichotomie sur la taille de police peut être pertinente, à condition de mesurer le véritable rendu et de respecter les autres paramètres.

Ne présume pas que le nombre de caractères suffit à déterminer la taille du texte.

Tester notamment :

- Phrases très courtes.
- Phrases très longues.
- Plusieurs lignes.
- Français.
- Anglais.
- Arabe.
- Texte bidirectionnel.
- Caractères spéciaux.
- Changement de police.
- Changement de graisse.
- Espacement personnalisé.

Préserver un comportement stable entre deux phrases de longueurs différentes.

Éviter une variation brutale et systématique de taille à chaque changement de ligne.

Permettre plusieurs politiques :

- Taille fixe.
- Ajustement automatique par phrase.
- Taille harmonisée sur le morceau.
- Taille adaptative bornée.

## 5.10. Synchronisation indépendante du rendu

Préserver intégralement les acquis du Playback Clock et du Lyrics Engine.

La disposition ne doit jamais déterminer la phrase active.

La chaîne reste :

```text
Media Bridge
    ↓
Playback Clock
    ↓
Lyrics Engine
    ↓
Phrase active et contexte
    ↓
Moteur de présentation
```

Le resize intervient uniquement dans la dernière couche.

Un redimensionnement ne doit provoquer ni rollback, ni saut temporel, ni recalcul de matching, ni requête LRCLIB.

## 5.11. Inspecteur des paroles

Prévoir des réglages contextualisés :

- Style.
- Police.
- Taille.
- Taille automatique.
- Graisse.
- Interlettrage.
- Interligne.
- Alignement.
- Nombre de phrases visibles.
- Position de la phrase active.
- Opacité des phrases secondaires.
- Couleurs.
- Flou secondaire.
- Ombres.
- Transitions.
- Vitesse d'animation.
- Marges.
- Retour à la ligne.
- Politique de débordement.
- Sens de lecture.
- Offset temporel.
- Comportement sans paroles.

Ne propose pas un réglage de phrases secondaires dans un style qui ne les utilise pas, sauf si ce réglage active explicitement une nouvelle présentation compatible.

---

# 6. Cover Flow — disposition tridimensionnelle

Le Cover Flow ne doit pas être redimensionné comme une liste horizontale ordinaire.

Il possède des contraintes propres :

- Perspective.
- Profondeur.
- Pochettes.
- Angles.
- Superpositions.
- Espacement.
- Ordre de rendu.
- Position centrale.
- Transitions.

## 6.1. Augmentation de largeur

Selon la configuration :

- Afficher davantage de pochettes latérales.
- Augmenter leur espacement.
- Renforcer la perspective.
- Donner plus d'espace à la pochette centrale.

Ne pas agrandir toutes les pochettes uniformément jusqu'à provoquer des collisions indésirables.

## 6.2. Augmentation de hauteur

Permettre :

- Une pochette centrale plus grande.
- Une profondeur visuelle plus importante.
- Des métadonnées supplémentaires.
- Un reflet facultatif.
- Une composition verticale mieux équilibrée.

Ne pas simplement ajouter du vide sous le carrousel.

## 6.3. Réduction de l'espace

Réduire progressivement :

- Le nombre de pochettes latérales visibles.
- La profondeur.
- L'espacement.
- Les métadonnées secondaires.
- Les effets facultatifs.

Préserver la pochette principale et la navigation.

## 6.4. Superposition volontaire

Certaines superpositions entre pochettes sont normales dans Cover Flow.

Le moteur de collisions doit distinguer :

- Superposition volontaire constitutive du style.
- Recouvrement accidentel des commandes.
- Rognage de la pochette principale.
- Débordement hors du widget.

Ne considère pas toute intersection géométrique comme une anomalie.

## 6.5. Cas d'une seule pochette

Lorsque l'historique ne contient qu'un morceau :

- Afficher une composition centrée et cohérente.
- Éviter les emplacements fantômes.
- Permettre de masquer le Cover Flow.
- Permettre un mode solo.
- Ne pas afficher d'informations techniques inutiles.

Ne présente pas l'historique musical local comme la véritable file d'attente Spotify.

## 6.6. Inspecteur Cover Flow

Proposer les réglages compatibles :

- Nombre maximal de pochettes visibles.
- Taille centrale.
- Taille latérale.
- Perspective.
- Profondeur.
- Angle.
- Espacement.
- Recouvrement.
- Réflexion.
- Opacité.
- Animation.
- Métadonnées.
- Surface.
- Alignement.
- Comportement en mode solo.

Vérifier le coût GPU et préserver la fluidité.

---

# 7. Horloge — véritable adaptation typographique

Une horloge n'est pas un panneau contenant du texte ordinaire.

Le chiffre, ses proportions et son espace visuel constituent l'élément principal.

Inventorier toutes les variantes existantes, notamment :

- Horloge horizontale.
- Horloge monumentale.
- Horloge condensée.
- Horloge verticale.
- Chiffres empilés.
- Présentations avec et sans séparateur.
- Autres modèles présents.

## 7.1. Horloge horizontale

Exemple :

```text
┌────────────────────────┐
│         09:41          │
└────────────────────────┘
```

Lorsque la largeur augmente, les chiffres doivent pouvoir occuper davantage d'espace horizontal.

Lorsque la hauteur augmente, leur taille visuelle doit réellement augmenter si le modèle le permet.

Ne laisse pas une horloge de taille fixe au milieu d'un cadre immense.

## 7.2. Horloge monumentale et style Apple

L'objectif esthétique recherché comprend notamment des chiffres de grande taille, condensés ou élancés.

Il faut distinguer :

- Taille de police.
- Largeur réelle des glyphes.
- Hauteur réelle des glyphes.
- Graisse.
- Interlettrage.
- Condensation.
- Proportions typographiques.

Privilégier les véritables axes de variation des polices lorsque disponibles, notamment largeur et graisse.

Étudier des polices locales adaptées aux proportions recherchées.

Ne considère pas une déformation arbitraire comme équivalente à une typographie condensée de qualité.

Une transformation volontaire peut être proposée comme option artistique, mais elle doit rester maîtrisée.

## 7.3. Horloge verticale

Exemple :

```text
┌─────────┐
│   09    │
│   41    │
└─────────┘
```

L'augmentation de hauteur doit principalement bénéficier :

- À la taille des chiffres.
- À l'équilibre entre les lignes.
- À leur disposition verticale.

L'augmentation de largeur doit permettre d'élargir la composition ou d'agrandir les glyphes selon la police.

Ne transforme pas l'espace supplémentaire en une distance excessive entre les heures et les minutes.

## 7.4. Séparateurs

Conserver les variantes compatibles :

- Deux-points.
- Point.
- Absence de séparateur.
- Séparateur personnalisé si prévu.
- Animation facultative.

Le séparateur doit être pris en compte dans le calcul des dimensions.

Il ne doit pas être rogné lors du redimensionnement.

## 7.5. Mesure typographique réelle

Les cadres CSS des caractères incluent parfois des espaces invisibles autour des glyphes.

Cela peut expliquer pourquoi une horloge paraît ne pas remplir réellement sa boîte.

Auditer :

- `line-height`.
- Métriques de police.
- Ascenders et descenders.
- Baseline.
- Hauteur visuelle.
- Largeur des glyphes.
- Padding implicite.
- Alignement.

Étudier les mesures Canvas TextMetrics ou DOM lorsque pertinentes.

Le moteur doit prendre en compte le contenu visuellement occupé, pas uniquement la hauteur théorique de la ligne.

## 7.6. Stabilité lors des changements d'heure

Tester notamment :

- 00:00.
- 01:11.
- 08:08.
- 11:11.
- 22:58.
- 23:59.

Les chiffres ne possèdent pas tous la même largeur selon les polices.

Éviter que l'horloge se déplace ou change brutalement de taille chaque minute.

Prévoir les chiffres tabulaires lorsque compatibles avec la direction artistique.

## 7.7. Inspecteur horloge

Prévoir :

- Variante.
- Police.
- Graisse.
- Largeur typographique.
- Hauteur ou taille visuelle.
- Espacement.
- Interligne.
- Séparateur.
- Format 12/24 heures.
- Secondes si supportées.
- Alignement.
- Couleur.
- Dégradé.
- Opacité.
- Ombre.
- Contour.
- Animation.
- Ajustement automatique.
- Taille manuelle.
- Proportions verrouillées ou libres.

L'heure ne doit déclencher aucun recalcul métier lors de son actualisation.

---

# 8. Date — module véritablement indépendant

Préserver la séparation entre l'heure et la date.

Le widget Date doit posséder ses propres stratégies dimensionnelles, préférences et ancrages.

## 8.1. Variantes de présentation à inventorier ou proposer

- Date courte.
- Date longue.
- Jour de la semaine.
- Jour et mois.
- Date éditoriale.
- Présentation verticale.
- Jour du mois dominant.
- Présentation sur plusieurs lignes.

Exemples :

```text
Samedi 12 décembre
```

```text
SAMEDI
12 DÉCEMBRE
```

```text
12
DÉCEMBRE
2026
```

## 8.2. Redimensionnement

Lorsque la largeur augmente :

- Permettre une date complète.
- Réduire les retours à la ligne inutiles.
- Agrandir la typographie.

Lorsque la hauteur augmente :

- Permettre des compositions verticales.
- Agrandir certains éléments selon la hiérarchie choisie.

Ne supprime pas automatiquement l'année ou le jour de semaine si l'utilisateur les a explicitement sélectionnés.

Si une adaptation automatique du format existe, la rendre configurable.

Tester les dates longues et les différentes langues prises en charge.

## 8.3. Inspecteur date

Prévoir :

- Format.
- Éléments visibles.
- Langue.
- Capitalisation.
- Police.
- Taille.
- Graisse.
- Espacement.
- Alignement.
- Interligne.
- Couleur.
- Disposition.
- Ajustement automatique.
- Animation facultative.

Une modification de date ne doit pas déplacer l'horloge.

---

# 9. Aujourd'hui — widget de séance sportive

Ce widget doit être pensé comme une véritable interface interactive, pas comme une liste de texte distribuée dans un panneau.

Il doit réutiliser le véritable programme actif et les véritables opérations Sport.

## 9.1. Format compact

```text
Séance du jour             2/6

☑ Tractions               4 × 5
☑ Dips                    4 × 12
☐ Pompes                  5 × 10
☐ Gainage                 3 × 30 s

+ Exercice exceptionnel

           Enregistrer
```

Privilégier :

- Densité.
- Coche.
- Prescription.
- Progression.
- Action Enregistrer.
- Accès à l'édition.
- Ajout exceptionnel.

Ne montre pas nécessairement toutes les séries développées simultanément.

## 9.2. Format standard

Permettre de déplier un exercice :

```text
☑ Tractions                 4 × 5

   S1     S2     S3     S4
   [5]    [5]    [4]    [3]

☐ Dips                     4 × 12
☐ Pompes                   5 × 10
```

Prévoir :

- Modification des valeurs.
- Répétitions.
- Charges.
- Durées.
- Nombre de séries.
- Informations pertinentes à l'exercice.

Réutiliser les véritables contrats d'édition d'Aujourd'hui.

## 9.3. Format étendu

Lorsque le widget grandit, permettre :

- Davantage d'exercices visibles.
- Plusieurs exercices développés.
- Édition détaillée des séries.
- Colonnes adaptées.
- Historique immédiat lorsque pertinent.
- Informations sur l'état du brouillon.
- Actions plus confortables.

Ne distribue pas les exercices sur toute la hauteur via `justify-content: space-between` si cela crée des espaces disproportionnés.

## 9.4. Augmentation de largeur

La largeur supplémentaire doit permettre :

- Affichage complet des noms.
- Meilleure répartition des séries.
- Colonnes.
- Édition plus confortable.
- Distinction entre prescription et réalisation.

Pour une largeur importante, étudier une disposition multi-colonnes si elle reste cohérente avec l'ordre de la séance.

Ne change pas l'ordre métier des exercices.

## 9.5. Augmentation de hauteur

Elle doit principalement permettre :

- Davantage d'exercices visibles.
- Davantage de détails.
- Moins de défilement.
- Des interactions plus confortables.

Ne crée pas artificiellement de grandes lignes.

## 9.6. Contenu important

La liste doit pouvoir défiler indépendamment de ses commandes principales.

Prévoir :

- En-tête.
- Zone de contenu défilante.
- Actions persistantes lorsque nécessaire.

Le bouton Enregistrer ne doit pas devenir inaccessible lorsqu'une séance comporte beaucoup d'exercices.

## 9.7. Types d'exercices

Tester les dispositions avec :

- Répétitions simples.
- Séries inégales.
- Charges.
- Exercices au poids du corps.
- Isométrie.
- Durées.
- Exercices par bras.
- Exercices exceptionnels.
- Noms très longs.

Ne suppose pas que tous les exercices peuvent être représentés par quatre petites cases de répétitions.

## 9.8. Préservation des données

Un redimensionnement, changement de densité ou changement de scène ne doit jamais :

- Réinitialiser le brouillon.
- Décocher les exercices.
- Réappliquer l'autofill.
- Effacer une charge.
- Modifier le nombre de séries.
- Déclencher un enregistrement.
- Attribuer des XP.

Les états métier doivent rester indépendants des composants de présentation.

Préserver les règles PROG-03 et PROG-04.

---

# 10. Défis — adaptation selon leur nature

Inventorier tous les types réellement présents, notamment :

- Ponctuels.
- Récurrents.
- Sur une période.
- Objectifs cumulatifs.
- Défis manuels.
- Défis automatiques.
- Autres types historiques.

Ne construis pas une présentation unique pour tous les défis.

## 10.1. Défi ponctuel

Peut privilégier :

- Nom.
- Objectif.
- État.
- Validation lorsque compatible.
- Récompense.

## 10.2. Défi récurrent

Peut présenter :

- Progression du jour.
- Fréquence.
- Échéance.
- État actuel.
- Action autorisée.

## 10.3. Défi cumulatif

Privilégier :

```text
Objectif pompes

250 / 1 000 répétitions
━━━━━━━━──────────────
25 %
```

Les informations et unités doivent provenir du véritable défi.

Ne confonds pas :

- Répétitions.
- Séances.
- Jours.
- Passages.
- Pourcentage.
- Validation.

## 10.4. Formats

Proposer :

- Un défi unique.
- Liste compacte.
- Liste détaillée.
- Cartes.
- Plusieurs défis horizontalement.
- Synthèse des défis actifs.

Lorsque le widget grandit, permettre davantage de défis visibles ou des informations supplémentaires.

Ne transforme pas une petite barre de progression en un panneau immense.

## 10.5. Sélection

Permettre de sélectionner :

- Tous les défis actifs.
- Certains défis.
- Défis favoris si cette notion est compatible.
- Défis terminés.
- Défis du jour.
- Autres filtres pertinents.

Le redimensionnement ne doit pas modifier la sélection sauvegardée.

## 10.6. Actions

Adapter les actions aux règles véritables.

Un défi automatique ne doit pas recevoir un bouton de validation manuelle incompatible.

Le changement de variante ne doit jamais modifier la progression.

Supprimer les identifiants techniques de l'interface normale.

---

# 11. GTG — passages, répétitions et disposition

Préserver strictement l'indépendance du GTG.

Un passage prévu n'est pas une réalisation.

Les passages et les répétitions représentent deux informations distinctes.

## 11.1. Format compact

```text
Tractions             2/7 passages
● ● ○ ○ ○ ○ ○
6/21 répétitions             [+]
```

Cet exemple est uniquement illustratif.

Le nombre de segments doit correspondre aux véritables objectifs.

## 11.2. Format standard

Afficher selon les données disponibles :

- Exercice.
- Passages réalisés.
- Passages prévus.
- Répétitions.
- Objectif.
- Actions.
- Durées lorsque pertinentes.

## 11.3. Format étendu

Permettre :

- Plusieurs exercices visibles.
- Historique des passages.
- Détails horaires lorsque disponibles.
- Correction.
- Annulation.
- Informations utiles à l'objectif.

## 11.4. Redimensionnement

Largeur supplémentaire :

- Meilleure distribution des informations.
- Progression segmentée plus lisible.
- Plusieurs exercices côte à côte lorsque pertinent.

Hauteur supplémentaire :

- Davantage d'exercices.
- Davantage de passages détaillés.
- Consultation plus confortable.

Réduction :

- Préserver le compteur de passages.
- Préserver l'unité.
- Préserver l'action essentielle.
- Déplacer les détails secondaires dans une consultation facultative.

Ne réduis pas les passages à un simple nombre de répétitions.

Ne présume pas que tous les exercices possèdent le même nombre de passages.

## 11.5. Inspecteur GTG

Proposer :

- Exercices sélectionnés.
- Ordre.
- Densité.
- Présentation segmentée.
- Présentation textuelle.
- Objectifs visibles.
- Répétitions.
- Passages.
- Durées.
- Actions.
- Surface.
- Couleurs.
- Typographie.

Préserver les opérations métier canoniques.

---

# 12. Calendrier — rappel de la stratégie spécifique

Les exigences précédentes du calendrier restent intégralement applicables.

Ne réduis pas le travail de redimensionnement au simple calcul de `--atm-cal-cell`.

Le widget doit déterminer une disposition cohérente entre :

- Nombre de mois.
- Nombre réel de semaines.
- Largeur disponible.
- Hauteur disponible.
- En-têtes.
- Statistiques.
- Navigation.
- Légende.
- Bandes et marqueurs.

Prévoir :

- Un mois compact.
- Un mois détaillé.
- Deux mois horizontaux.
- Deux mois verticaux.
- Trois mois horizontaux.
- Trois mois verticaux.
- Trois mois intermédiaires.
- Ajustement au contenu.

Les cellules doivent correspondre à leurs pistes Grid.

Les chiffres et bandes doivent rester dans leur propre cellule.

La taille des cases peut être bornée à partir des contraintes réelles :

- Largeur disponible divisée entre sept colonnes.
- Hauteur disponible divisée entre les rangées nécessaires.
- Espacements.
- Taille minimale lisible.

Une formule dimensionnelle ne doit pas ignorer les en-têtes et statistiques.

Préserver les véritables couleurs du calendrier Sport, y compris les composantes Garmin.

Le Color Engine musical ne doit pas modifier arbitrairement les couleurs sémantiques d'intensité ou le trait orange d'activité.

Ne supprime pas silencieusement un mois pour adapter la disposition.

---

# 13. Déverrouillage — adaptation selon les modèles U01 à U10

Le bouton de déverrouillage possède des contraintes particulières.

Il doit rester accessible et fonctionnel indépendamment de sa personnalisation.

## 13.1. U01 — Minimal Outline

L'agrandissement doit bénéficier :

- À la typographie.
- Au padding.
- À la zone interactive.
- Aux proportions du contour.

Ne crée pas un immense rectangle vide entourant un petit texte.

## 13.2. U02 — Glass Pill

Préserver :

- Forme allongée.
- Proportions.
- Effet de verre.
- Lisibilité.
- Espacement interne.

L'augmentation de hauteur ne doit pas transformer involontairement la capsule en panneau massif.

## 13.3. U03 — Solid Editorial

Adapter :

- Typographie.
- Flèche.
- Composition.
- Alignement.
- Surface.
- Contraste.

Préserver la hiérarchie éditoriale.

## 13.4. U04 — Circular Lock

Le modèle circulaire doit rester circulaire, sauf choix volontaire d'une autre forme.

Préserver son ratio.

Lorsque le cadre augmente :

- Agrandir le cercle selon les contraintes disponibles.
- Agrandir l'icône proportionnellement.
- Préserver une zone interactive confortable.

Ne déforme pas le cadenas.

## 13.5. U05 — Typography Only

Le contenu typographique constitue l'élément principal.

Appliquer une logique proche du Text Fit de l'horloge et de la date.

Ne crée pas une surface artificielle derrière ce modèle.

## 13.6. U06 — Immersive Chevron

Adapter :

- Taille du chevron.
- Position du texte.
- Distance entre les éléments.
- Zone d'interaction.
- Animation.

Préserver les interactions alternatives accessibles.

## 13.7. U07 — Compact Icon

Ce modèle doit rester compact.

L'utilisateur peut agrandir l'icône, mais l'agrandissement du cadre ne doit pas ajouter automatiquement du texte ou un panneau.

Préserver un nom accessible.

## 13.8. U08 — Ambient Glow

Le halo doit suivre les dimensions du contenu.

Ne laisse pas un halo excessivement important recouvrir les autres widgets.

Distinguer :

- Dimensions interactives.
- Dimensions visibles.
- Extension décorative de la lumière.

## 13.9. U09 — Custom

La disposition dépend du modèle de base et des préférences choisies.

Préserver les contraintes essentielles.

Ne permet pas une personnalisation qui rende le véritable déverrouillage inaccessible sans solution de secours.

## 13.10. U10 — Momentum Legacy

Nouvelle exigence officielle de R018.

Réutiliser exactement le véritable module historique de déverrouillage de Momentum.

Respecter :

- Dimensions intrinsèques.
- Apparence.
- Composition.
- Typographie.
- Animations.
- Interactions.
- Comportement historique.

Prévoir deux politiques :

### Fidélité historique

Le composant conserve ses proportions et sa présentation originales.

Le cadre peut être ajusté au contenu.

### Adaptation compatible

Permettre les modifications réellement compatibles avec le composant historique, sans dégrader son identité.

Ne réécris pas le composant historique uniquement pour lui appliquer une logique générique de resize.

Ne déforme pas son interface de saisie du code.

## 13.11. Sécurité

Tous les modèles doivent continuer à utiliser `beginCanonicalUnlock` et le véritable système App Lock.

Les changements de géométrie et d'apparence ne doivent jamais modifier :

- Le mode de code.
- La vérification.
- Le lockout.
- Les tentatives.
- Les autorisations.
- La récupération.
- La destination.

Le bouton de secours doit rester indépendant des erreurs de composition et soumis au même parcours de sécurité.

Le bouton Déverrouiller doit toujours conduire au véritable accueil lorsque les conditions historiques le permettent.

---

# 14. Interface de saisie du code — disposition indépendante

Ne confonds pas les dimensions du bouton Déverrouiller avec celles du panneau de saisie.

Préserver les présentations :

- Historique.
- Minimal.
- Glass.
- Keypad.
- Centered.
- Fullscreen.

Le panneau doit disposer de ses propres contraintes dimensionnelles.

Il doit rester utilisable avec :

- PIN 4 chiffres.
- PIN 6 chiffres.
- Code alphanumérique.

Ne suppose pas qu'un clavier numérique convient à tous les modes.

Préserver :

- Focus.
- Clavier physique.
- Saisie.
- Effacement.
- Validation.
- Erreurs.
- Annulation.
- Lockout.
- Code oublié.

L'augmentation de taille doit améliorer la lisibilité et l'interaction.

La réduction ne doit pas couper les champs ou les messages de sécurité.

---

# 15. Appearance Studio — propriétés communes et spécifiques

Le système doit distinguer les propriétés communes des propriétés spécifiques à chaque widget.

## 15.1. Propriétés communes pertinentes

- Position.
- Dimensions.
- Ancrage.
- Alignement.
- Ordre des calques.
- Visibilité.
- Surface.
- Opacité de surface.
- Bordure.
- Rayon.
- Ombre.
- Padding.
- Animation.
- Couleurs personnalisées.

## 15.2. Propriétés spécifiques

| Widget | Réglages spécifiques |
|---|---|
| Lecteur | Pochette, commandes, timeline, métadonnées |
| Paroles | Phrase active, contexte, Text Fit, transitions |
| Cover Flow | Perspective, profondeur, angles |
| Horloge | Glyphes, séparateur, proportions |
| Date | Format, langue, éléments visibles |
| Calendrier | Mois, cellules, bandes, statistiques |
| Aujourd'hui | Exercices, séries, densité, actions |
| Défis | Sélection, progression, échéance |
| GTG | Passages, répétitions, objectifs |
| Déverrouillage | Modèle, interaction, présentation |
| Code | Mode de présentation compatible |

Ne présente pas toutes les propriétés possibles dans tous les inspecteurs.

Ne crée pas de réglages sans effet.

## 15.3. Surface indépendante du contenu

L'utilisateur doit pouvoir supprimer complètement la surface d'un widget tout en conservant :

- Le texte.
- Les icônes.
- Les chiffres.
- Les commandes.
- Les interactions.

L'opacité du fond ne doit pas réduire automatiquement l'opacité de tout le contenu.

Distinguer le flou d'arrière-plan du flou appliqué aux éléments eux-mêmes.

## 15.4. Préférences par variante

Lorsqu'un utilisateur personnalise le lecteur pochette dominante puis sélectionne le lecteur minimaliste, il doit pouvoir retrouver ses précédentes préférences en revenant au premier modèle.

Appliquer ce principe aux variantes pertinentes.

Prévoir :

- Préférences propres au modèle.
- Préférences globales compatibles.
- Préférences de l'instance.
- Réinitialisation de la variante.
- Réinitialisation de l'apparence.

Auditer la persistance actuelle avant toute modification du schéma.

Ne perds pas les scènes existantes lors d'une migration.

---

# 16. Scene Studio — outils d'assistance au dimensionnement

## 16.1. Commandes dimensionnelles

Prévoir selon les widgets :

- Ajuster au contenu.
- Restaurer la taille préférée.
- Restaurer les proportions.
- Verrouiller le ratio.
- Libérer le ratio.
- Centrer le contenu.
- Aligner à gauche.
- Aligner à droite.
- Aligner en haut.
- Aligner en bas.

Les commandes doivent produire un résultat réel.

## 16.2. Dimensions recommandées

L'inspecteur peut afficher :

- Dimensions actuelles.
- Dimensions minimales utilisables.
- Dimensions préférées.
- Ratio.
- Mode de disposition actif.

Les dimensions préférées doivent dépendre de la variante et du contenu.

Un calendrier de trois mois ne possède pas nécessairement les mêmes dimensions préférées qu'un calendrier d'un mois.

## 16.3. Guides visuels

Perfectionner :

- Magnétisme.
- Alignement.
- Marges.
- Guides.
- Distribution.
- Ancrage.
- Centre.
- Dimensions communes.
- Alignement des contenus visibles.

Distinguer le cadre du widget de son contenu visuellement occupé.

Ne signale pas systématiquement une collision entre deux grands cadres transparents dont les contenus ne se recouvrent pas.

## 16.4. Fidélité édition/immersion

La scène normale et Scene Studio doivent utiliser le même véritable moteur de rendu.

Éviter un aperçu approximatif dont les positions ou dimensions diffèrent de la scène immersive.

Le passage entre les deux modes ne doit pas :

- Réinitialiser les dimensions.
- Déplacer les widgets.
- Modifier les polices.
- Reconnecter les médias.
- Recalculer les données sportives.
- Effacer les brouillons.

---

# 17. Techniques recommandées

Étudier et employer lorsque pertinent :

- CSS Grid.
- Flexbox.
- Container queries.
- `minmax(0, 1fr)`.
- `min-width: 0`.
- `min-height: 0`.
- `box-sizing: border-box`.
- `aspect-ratio`.
- `object-fit`.
- `clamp()`.
- ResizeObserver.
- Mesures DOM.
- Mesures typographiques.
- Références React.
- Mémorisation ciblée.

Ne considère pas cette liste comme une obligation d'utiliser toutes ces techniques.

Choisir l'approche la plus simple et la plus robuste pour chaque variante.

## 17.1. Container queries

Privilégier les décisions fondées sur la taille réelle du widget plutôt que sur celle de toute la fenêtre.

Deux widgets présents dans la même scène peuvent avoir des dimensions complètement différentes.

## 17.2. ResizeObserver

Lorsque des mesures JavaScript sont nécessaires :

- Limiter les observations aux éléments utiles.
- Nettoyer les abonnements.
- Éviter les boucles de redimensionnement.
- Regrouper les mesures lorsque nécessaire.
- Éviter les lectures et écritures DOM alternées provoquant du layout thrashing.

## 17.3. Stabilisation des dispositions

Éviter qu'un widget oscille entre deux dispositions lorsque sa taille se situe près d'un seuil.

Définir des transitions stables et, lorsque nécessaire, une marge d'hystérésis.

Ne change pas de disposition plusieurs fois par seconde pendant un simple mouvement de poignée.

## 17.4. Séparation métier / présentation

Les widgets doivent recevoir leurs données depuis leurs véritables sources.

Le moteur dimensionnel décide uniquement de leur présentation.

Une variation géométrique ne doit jamais provoquer :

- Une lecture IndexedDB injustifiée.
- Une invalidation métier.
- Une sauvegarde de séance.
- Une attribution d'XP.
- Une reconnexion WebSocket.
- Une recherche de paroles.
- Une réinitialisation musicale.

---

# 18. Matrice de validation par variante

Ne teste pas seulement une instance de chaque famille.

Tester chaque variante réellement disponible.

Pour chaque variante, couvrir :

| Scénario | Vérification |
|---|---|
| Taille minimale | Contenu essentiel utilisable |
| Format compact | Densité et lisibilité |
| Format standard | Composition normale |
| Grande largeur | Exploitation horizontale |
| Grande hauteur | Exploitation verticale |
| Format carré | Organisation adaptée |
| Format très étroit | Comportement maîtrisé |
| Format très large | Absence de vide injustifié |
| Resize rapide | Stabilité |
| Zoom navigateur | Accessibilité |
| Changement de fond | Contraste |
| Changement de contenu | Adaptation |
| Édition/immersion | Fidélité |
| Rechargement | Persistance des préférences |

Les dimensions de test doivent être déterminées selon les véritables contraintes de chaque variante.

Ne fixe pas une taille minimale universelle pour tous les widgets.

## 18.1. Scénarios de contenu

Inclure notamment :

- Titre musical très long.
- Pochette absente.
- Paroles très longues.
- Paroles arabes.
- Cover Flow avec une seule pochette.
- Cover Flow avec plusieurs pochettes.
- Horloge 11:11 et 08:08.
- Date longue.
- Calendrier de six semaines.
- Calendrier de trois mois.
- Séance de nombreux exercices.
- Séries inégales.
- Défi cumulatif.
- Plusieurs défis.
- Plusieurs exercices GTG.
- Bouton de déverrouillage sans texte.
- Module Legacy.
- PIN 4/6 et code alphanumérique sur environnement isolé.

## 18.2. Assertions

Mesurer autant que possible :

- Cadre.
- Zone de contenu.
- Dimensions intrinsèques.
- Dimensions réellement rendues.
- Débordements horizontaux.
- Débordements verticaux.
- Intersections indésirables.
- Visibilité des commandes.
- Taille des zones interactives.
- Alignement.
- Proportions.
- Contenu essentiel visible.
- Nombre d'observers.
- Nombre de rerendus.

Ne transforme pas toute superposition en défaut.

Les effets décoratifs et certaines dispositions, notamment Cover Flow, peuvent comporter des superpositions volontaires.

## 18.3. Validation visuelle

Les assertions DOM ne suffisent pas à démontrer la qualité esthétique.

Produire de véritables captures comparables :

- Avant.
- Après.
- Compact.
- Standard.
- Large.
- Haut.

Évaluer :

- Composition.
- Hiérarchie.
- Proportions.
- Lisibilité.
- Densité.
- Équilibre.
- Cohérence avec la variante.
- Qualité des surfaces.
- Contraste.
- Exploitation de l'espace.

Ne revendique pas une validation artistique uniquement parce qu'aucun rectangle ne se chevauche.

---

# 19. Registre complémentaire

Ajouter les identifiants suivants sans supprimer les anciens :

| ID | Domaine |
|---|---|
| SIZE-12 | Contrats dimensionnels par variante |
| SIZE-13 | Distinction cadre/contenu |
| SIZE-14 | Ajustement au contenu |
| SIZE-15 | Stabilisation des changements de disposition |
| SIZE-16 | Fidélité édition/immersion |
| PLAYER-LAYOUT-01 | Pochette dominante |
| PLAYER-LAYOUT-02 | Lecteur horizontal |
| PLAYER-LAYOUT-03 | Lecteur minimaliste |
| PLAYER-LAYOUT-04 | Floating |
| PLAYER-LAYOUT-05 | États sans pochette ou musique |
| LYRICS-LAYOUT-01 | Adaptation spécifique aux styles |
| LYRICS-LAYOUT-02 | Text Fit avancé |
| LYRICS-LAYOUT-03 | Stabilité des animations pendant resize |
| COVER-LAYOUT-01 | Perspective et proportions adaptatives |
| CLOCK-LAYOUT-01 | Dimensions visuelles des glyphes |
| CLOCK-LAYOUT-02 | Variantes horizontales et verticales |
| DATE-LAYOUT-01 | Formats indépendants et adaptatifs |
| SPORT-LAYOUT-01 | Aujourd'hui compact et détaillé |
| SPORT-LAYOUT-02 | Adaptation selon le type de défi |
| SPORT-LAYOUT-03 | GTG adaptatif |
| UNLOCK-LAYOUT-01 | Dimensionnement U01–U10 |
| APPEARANCE-01 | Surface indépendante du contenu |
| APPEARANCE-02 | Préférences par variante |
| PERF-LAYOUT-01 | Absence de recalculs métier pendant resize |

Rattacher ces identifiants aux anomalies précédentes lorsqu'ils décrivent un même problème.

Ne crée pas de doublons dans le registre permanent.

---

# 20. Restitution complémentaire R018

Intégrer les résultats au rapport :

`diagnostics/momentum-atmosphere/R018_LEGACY_AND_RUNTIME_VALIDATION_REPORT.md`

Ajouter une section :

**Adaptive Widget Engine — Variant-Level Validation**

Pour chaque famille et chaque variante, restituer :

1. Variante identifiée.
2. Implémentation existante.
3. Défaut initial.
4. Cause exacte.
5. Stratégie de disposition retenue.
6. Dimensions minimales.
7. Dimensions préférées.
8. Comportement horizontal.
9. Comportement vertical.
10. Comportement compact.
11. Politique de débordement.
12. Réglages réellement opérationnels.
13. Tests exécutés.
14. Mesures DOM.
15. Captures.
16. Réserves.
17. Verdict.

Inclure ces résultats dans `proof/r018_diagnostic_export.json`, ou dans un artefact complémentaire clairement référencé contenant les résultats bruts.

Les captures doivent correspondre à la véritable révision testée.

Ne présente pas les dimensions déclarées dans le registre comme des mesures réellement observées.

---

# 21. Organisation des travaux

Ce complément ne doit pas absorber toute la mission R018 au détriment des opérations métier, de QuietQuest, de la sécurité, du chargement ou de l'intégration.

Faire avancer conjointement :

### Axe 1 — Correction structurelle

Contrats dimensionnels, mesure, stabilité et séparation entre cadre et contenu.

### Axe 2 — Adaptation par variante

Lecteurs, paroles, Cover Flow, horloge, date, widgets sportifs et déverrouillage.

### Axe 3 — Personnalisation

Inspecteurs contextualisés, préférences par variante, apparence et assistance à la composition.

### Axe 4 — Validation

Matrice Chromium, mesures, captures, stabilité et performances.

Préserver les portes métier et sécurité de la mission R018.

Aucune modification de données personnelles pour tester le redimensionnement.

Aucun commit Git sans autorisation.

---

# 22. Principe directeur final

Un widget ne doit pas simplement posséder une largeur et une hauteur modifiables.

Il doit comprendre ce que ces dimensions impliquent pour sa propre présentation.

Lorsque l'utilisateur agrandit une horloge, il doit pouvoir obtenir une horloge visuellement plus grande.

Lorsqu'il agrandit un calendrier, les cases, les statistiques et les dispositions doivent évoluer intelligemment.

Lorsqu'il agrandit un lecteur pochette dominante, la pochette et les commandes doivent exploiter cette surface de manière cohérente.

Lorsqu'il agrandit un lecteur minimaliste, celui-ci doit rester minimaliste.

Lorsqu'il agrandit les paroles, leur typographie et leur composition doivent s'adapter sans dégrader leur synchronisation.

Lorsqu'il agrandit Cover Flow, la perspective et la présentation des pochettes doivent réellement évoluer.

Lorsqu'il agrandit une séance, il doit pouvoir consulter ou modifier davantage d'informations, sans obtenir simplement une liste excessivement espacée.

Lorsqu'il choisit le déverrouillage historique, il doit retrouver le véritable module historique.

L'espace supplémentaire peut améliorer la lisibilité, enrichir les informations ou préserver une composition artistique volontairement aérée. Il ne doit pas résulter d'une mauvaise gestion du layout.

La liberté de personnalisation doit rester compatible avec la nature de chaque module.

**Un moteur dimensionnel commun pour les garanties techniques, des stratégies spécifiques pour chaque widget, et des comportements encore plus précis pour chaque variante.**

C'est cette approche qui doit permettre à Atmosphere d'atteindre un véritable niveau de qualité produit, plutôt qu'une simple collection de composants redimensionnables.