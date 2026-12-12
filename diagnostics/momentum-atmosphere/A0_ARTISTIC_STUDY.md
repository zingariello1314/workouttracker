# A0 — Étude artistique (iBaila vs Momentum)

## Accès aux sources

| Source | Statut |
| ------ | ------ |
| Vidéo Momentum `…214244.mp4` | **Trouvée** : `C:\Users\zinga\Videos\Enregistrements d'écran\Enregistrement de l'écran 2026-12-06 214244.mp4` |
| Vidéo iBaila `…214839.mp4` | **Trouvée** : même dossier |
| Extraction de frames (ffmpeg) | **Indisponible** sur la machine agent (pas de `ffmpeg`/`ffprobe` dans le PATH) |
| [yomilly.com/ibaila](https://yomilly.com/ibaila) | Consulté |
| [Privacy iBaila](https://www.yomilly.com/ibaila/privacy) | Consulté |
| What’s new | Consulté (changelog 1.0→1.15.3 : edge styles, lyrics, browser sources, rest when hidden) |

**Limite honnête :** sans frames extraites, l’analyse pixel-par-pixel des deux MP4 reste à compléter (procédure utilisateur ou install ffmpeg). Ci-dessous : principes publics iBaila + contraste avec le code/UI Momentum déjà audité + ce que la spec / conversation décrivent des vidéos.

---

## 1. Ce qu’iBaila revendique (observable public)

- **Edge light** : couleurs de la pochette + mouvement lié au beat ; 22 styles ; côtés sélectionnables ; multi-écran ; s’éteint / s’allège si silence, batterie, plein écran.  
- **Lecteur glass** : playlist / covers ; source choisie (Spotify, Apple Music, YTM, SoundCloud, Amazon, navigateur).  
- **Paroles** : plusieurs styles (Fisheye, Karaoke, Typewriter…) ; sync ; timing manuel possible.  
- **Wallpaper** : pochette animée / clip ; plein bord d’écran.  
- **Audio** (privacy) : analyse **en mémoire** du son joué, jamais enregistré ni envoyé ; métadonnées locales ; paroles via services publics (ex. LRCLIB) avec titre/artiste seulement.  
- **Perf** : repose quand invisible ; moins de mémoire que le player ; mode économie.

### Observable vs conjectures

| Observable | Conjecture (non affirmée) |
| ---------- | ------------------------- |
| Lumières en bord, réactives | FFT WASAPI ou équivalent |
| Couleurs proches de la cover | Quantification + mapping accent |
| Paroles synchronisées | Timestamps LRC / services |
| Multi-sources | GSMTC + onglets navigateur |

---

## 2. Composition (principes à reproduire)

1. **Fond = héros** — large surface libre ; UI ne « pose » pas une carte opaque au centre.  
2. **Hiérarchie** — horloge / paroles monumentales ; lecteur et modules secondaires.  
3. **Respiration** — espace négatif volontaire ; pas une grille de cards.  
4. **Calques** — profondeur (horloge derrière sujet possible plus tard).  
5. **Unité chromatique** — dérivée du contenu, pas palette imposée bleu-gris/vert.

### Anti-patterns (spec + règles design Momentum)

- Cartes identiques empilées  
- Néon / glass / glow sans intention  
- Gros bouton cyan qui écrase le fond  
- Assombrissement global trop fort  
- Animations décoratives sans lien musique/fond  

---

## 3. Contraste avec Momentum Welcome Gate (code + description vidéo)

| Critère | Momentum actuel | Cible Atmosphere |
| ------- | --------------- | ---------------- |
| Relation au fond | Overlay technique + radial dark | Composition intégrée |
| Élément dominant | Panneau étapes + bouton | Horloge / ambiance |
| Progression | Liste session/profil/avatar/fonds | Indication discrète, diagnostics dépliables |
| Musique | Module Spotify séparé (sidebar) | Lecteur + lumière + couleurs dans la scène |
| Personnalisation scène | Faible sur le gate | Clock / player / lights / fonds |

---

## 4. Horloge — direction

Référence iBaila / lock Apple : **chiffres ultra-hauts, condensés**, graisse forte, tracking serré.  
Fonts libres à prototyper : **Oswald**, **Barlow Condensed**, éventuellement glyphes SVG.  
Réglages labo : hauteur, largeur (scaleX/scaleY indépendants), graisse, position.  
**Éviter :** Arial squashed horizontalement présenté comme résultat final.

---

## 5. Compléter l’analyse vidéo (procédure)

Quand ffmpeg disponible :

```powershell
ffmpeg -ss 00:00:05 -i "...\214839.mp4" -frames:v 1 diagnostics\momentum-atmosphere\proofs\ibaila-frame-05s.png
ffmpeg -ss 00:00:05 -i "...\214244.mp4" -frames:v 1 diagnostics\momentum-atmosphere\proofs\momentum-frame-05s.png
```

Puis annoter proportions horloge / marges / densité dans ce fichier.

---

## 6. Auto-critique (état A0 début)

Les pages marketing iBaila + le code Welcome Gate suffisent à fixer les **principes**.  
Ils ne remplacent **pas** une lecture frame-by-frame des MP4 pour caler les proportions exactes — à faire avant clôture A0 ou en GO conditionnel graphique.
