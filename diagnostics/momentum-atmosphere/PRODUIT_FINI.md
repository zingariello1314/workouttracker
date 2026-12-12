# Momentum Atmosphere — Produit fini

*Document de référence pour valider les livraisons.*  
*Spécification source : V0.1 — chantier « écran de verrouillage » transformé en véritable espace Momentum.*

---

## 1. Qu’est-ce que Atmosphere ?

**Atmosphere** n’est pas une simple refonte cosmétique du lock screen actuel. C’est un **espace immersif** de Momentum qui peut servir, selon la scène choisie par l’utilisateur, de :

| Fonction | Description |
| -------- | ----------- |
| Écran de verrouillage | Protéger / masquer l’espace de travail (comportement lock actuel préservé) |
| Écran de veille | Agréable à regarder sans interaction |
| Bureau musical | Afficher et contrôler la musique en cours |
| Espace d’entraînement | Enregistrer rapidement séance, défis, GTG |
| Espace de consultation | Stats et historique |
| Centre de contrôle | Actions essentielles Momentum |
| Espace personnalisable | Composition libre (horloge seule → six modules + visualiseur + calendrier) |

**Aucune interface universelle imposée.** Un utilisateur peut n’avoir qu’une horloge + une image ; un autre, un bureau musical complet + widgets sport.

---

## 2. Verdict « produit fini » — critères globaux

Atmosphere est considéré **fini** quand les trois ambitions sont tenues :

1. **Niveau esthétique & expérience musicale** au moins au niveau d’**iBaila** (référence visuelle), **sans dépendre de l’app payante**, avec du code / des libs libres et des API Windows locales.
2. **Personnalisation poussée** : fonds, horloges, animations, widgets, comportements — pilotés par l’utilisateur (Scene Studio + scènes sauvegardées).
3. **Dépassement fonctionnel d’iBaila** grâce aux données Momentum (calendrier, séance du jour, défis, GTG, XP, analyses…) **sans second stockage métier**.

### Ce qui ne constitue PAS le produit fini

- Une fenêtre technique (barre de progression, 4 lignes « session / profil / avatar / fonds », bouton cyan) posée sur un fond assombri.
- Des widgets sport excellents sur une base visuelle médiocre.
- Une copie binaire / un rip d’iBaila (interdit) — on cherche une **équivalence fonctionnelle et artistique** maison.
- Un remplacement du lock screen Windows ou du bureau OS (v1 = Atmosphere **dans** Momentum).

---

## 3. Expérience utilisateur cible (scénario de fin)

1. Ouverture → fond habituel immédiat, horloge dans le style choisi (chiffres immenses, éventuellement intégrés au paysage).
2. Modules optionnels visibles selon la scène (ex. calendrier 3 mois à gauche, séance du jour à droite).
3. Lancement Spotify (ou autre lecteur Windows) → détection locale, lecteur qui apparaît, couleurs qui évoluent, edge lighting réactif, fond musical si configuré, paroles si dispo.
4. Entraînement possible **sans** entrer dans Sport → Aujourd’hui : coche, autofill, charges, enregistrement → calendrier / défis / XP mis à jour via **les mêmes opérations métier**.
5. Arrêt musique → retour progressif au fond habituel.
6. Demain : autre scène « Ambient » = uniquement horloge + image.

Atmosphere reste accessible **après** entrée dans l’app (raccourci / bouton) avec **retour exact** au contexte (onglet, filtres, scroll).

---

## 4. Socle esthétique « équivalent iBaila » (priorité absolue phase 1)

À valider **avant** d’investir massivement dans les widgets sport.

| Bloc | Produit fini attendu |
| ---- | -------------------- |
| **Composition** | Fond panoramique visible ; respiration (grands éléments + discrets) ; pas de cartes partout ni symétrie forcée |
| **Clock Studio** | Plusieurs **vrais modèles** d’horloge (pas une seule police) : ultra-condensée, minimaliste, verticale, éditoriale, analogique, flip… ; étirement H/V indépendant ; couleur manuelle / auto / fond / musique ; matière ; profondeur (devant/derrière détourage) ; position libre ; date ; 12/24 h ; animations de changement |
| **Media Player Studio** | Variantes (flottant horizontal, pochette dominante, minimaliste, circulaire, vinyle, vertical, plein écran, miniature, étendu + paroles) ; commandes **adaptées** à ce que la session Windows expose (pas de barre seek factice) |
| **Cover Flow** | Carrousel 3D (perspective CSS) : rotation, `translateZ`, inertie, snap, reflets optionnels, transition de couleurs ; source = historique local d’abord |
| **Edge Lighting** | Pas un cadre RGB plat : styles Ambient / Pulse / Liquid / Fire / Aurora / Spectrum / Wave / Neon / Minimal ; réaction FFT (basses / médiums / aigus) + lissage ; idéalement scoped au process lecteur |
| **Paroles** | Styles imposants possibles (pas un petit widget) ; sync sur position réelle ; resync pause/seek/changement ; pas d’invention mot-à-mot si seule sync ligne ; disparition propre si absentes |
| **Fonds** | Système **actuel conservé** + orchestrateur (fixes, animés, pochette, clips si dispo, génératifs, neutres) + rotations + **politique musicale** configurable (conserver fond / pochette / clip / génératif / collection) |
| **Color Engine** | Palette dérivée du contenu (OKLCH), accents intelligents (pas « couleur majoritaire noire ») ; couleurs fonctionnelles sport **non ambiguës** |
| **Profondeur** | Horloge pouvant passer derrière un sujet détouré (masque à l’import ; vidéo = V1 réaliste limitée) |

### Priorités relatives (ordre de construction, pas scores de faisabilité)

| Élément | Priorité |
| ------- | -------- |
| Horloge + composition | 100 |
| Lecteur musical local | 100 |
| Bordures lumineuses réactives | 100 |
| Fonds fixes et animés | 100 |
| Adaptation chromatique | 95 |
| Transitions / animations | 95 |
| Personnalisation de base | 90 |
| Fonds musicaux génératifs | 90 |
| Carrousel pochettes | 80 |
| Paroles synchronisées | 75 |
| Clips automatiques | 55 |
| Recherche multiplateforme | 45 |

---

## 5. Personnalisation (phase 2) — produit fini

| Capacité | Attendu |
| -------- | ------- |
| **Scene Studio** | Éditeur visuel : bibliothèque d’éléments, canvas, propriétés ; drag/resize/alignement ; grille mag. ; undo/redo ; positions **relatives** (pas pixels seuls) |
| **Widgets** | Propriétés individuelles (surface, bordure, typo, données, visibilité conditionnelle, animation…) ; multi-instances si pertinent ; agrandissement temporaire |
| **Scènes** | Ambient / Music / Training / Analytics (modèles de départ) + créer / dupliquer / renommer / supprimer ; scène au lancement, nocturne, musicale, etc. (auto = optionnel) |
| **Collections fonds** | Organisation, favoris, exclusions, association manuelle fond ↔ morceau/album/artiste |

---

## 6. Widgets Momentum (phase 3) — produit fini

Premier ensemble **explicitement demandé** : **calendrier**, **séance du jour**, **défis** (+ **GTG** souhaité).

### Règle d’or métier

> Même opération depuis Atmosphere ou depuis Sport → Aujourd’hui → **mêmes mutations**, IDs, reps, charges, XP, calendrier.  
> **Zéro second stockage** des séances / défis / GTG.

| Widget | Produit fini |
| ------ | ------------ |
| **Calendrier** | Modes thermique / calendaire / statistique ; 1 / 3 / 6 mois ou fenêtre glissante ; métrique choisie (reps ≠ intensité physiologique) ; jours sans données ≠ repos prévu ; hover + panneau détail **sans** quitter Atmosphere |
| **Séance du jour** | Programme réel (alternances / exceptions) ; coche ; autofill ; séries/reps/charges (bras / total) ; séries inégales ; chrono ; exercice exceptionnel (vraie banque) ; enregistrement partiel/complet ; reprise |
| **Défis** | Tout défi « action rapide » compatible ; UI adaptée au type ; pas de double saisie si déjà calculé depuis les séances |
| **GTG** | Widget dédié : passages prévus vs réalisés, horaires documentés vs prévus distincts |
| Autres (non bloquants V1) | Chrono, repos, programme sem., dernière séance, records, XP, récap, BodyMap, endurance, sommeil, nutrition, notes, Trinity, raccourcis… |

---

## 7. Chargement, lock, accès transversal (phase 4)

| Attendu | Détail |
| ------- | ------ |
| Ouverture | Identité discrète sur le fond → horloge → widgets prêts **indépendamment** → commande d’entrée élégante |
| Pas d’allongement artificiel | Si prêt, utilisable tout de suite |
| Diagnostics | Progression technique dépliable en cas d’erreur + retry |
| États | Init / Atmosphere / Auth requise / App principale — auditer le lock actuel (sécurité réelle vs porte esthétique) |
| Partout | Raccourci / bouton pour rouvrir Atmosphere depuis n’importe où, **restauration du contexte** |

---

## 8. Architecture cible (noms proposés — à caler sur le code réel)

Moteurs : **Atmosphere Core**, Clock Studio, Wallpaper Engine, Media Engine, Color Engine, Motion Engine, Audio Engine, Lyrics Engine, Widget Engine, Scene Studio, Performance Manager, Quick Actions.

**Media Bridge** local (Python / PyWinRT / GSMTC → FastAPI / WebSocket) : métadonnées + commandes sans API Spotify payante. Musique toujours jouée par l’app source.

Trois niveaux médias : Local → Enrichi (LRCLIB optionnel) → Étendu (intégrations autorisées). Chaque enrichissement **activable / désactivable**.

Persistance **nouvelle** limitée aux scènes, prefs graphiques, métadonnées multimédia — **pas** de divergence du store sport.

---

## 9. Performance — objectifs de validation

| Mesure | Cible |
| ------ | ----- |
| Réaction visuelle (coche, contrôle) | ≤ 100 ms |
| Animations (profil équilibré) | 60 FPS |
| Calendrier en cache (changement période) | ≤ 200 ms |
| Recalculs analytiques pendant anim graphiques | **0** |
| Isolation des rythmes | Audio 60 Hz ≠ re-render calendrier / BodyMap |
| Profils | Économie / Équilibré / Qualité / Auto |
| Page masquée | Suspension animations, libération vidéo, plafonds FPS |

---

## 10. Preuves exigées à chaque livraison

- Fonctionnalités réellement implémentées vs fictives vs prévues (distinction explicite)
- Fichiers créés / modifiés
- Code externe réutilisé + **licences** (GPL = obligations)
- Captures avant/après sur fonds : sombre, clair, coloré, mono, archi, paysage, vidéo, pochette
- Courtes **vidéos** (changement morceau, pause, fond, cover flow, paroles, scène, unlock)
- Tests exécutés + mesures CPU/GPU/RAM/VRAM
- Auto-critique esthétique vs iBaila (ce qui colle / ce qui manque / pourquoi)

---

## 11. Phases et livrables « done »

| Phase | Nom | Done when |
| ----- | --- | --------- |
| **0** | Audit & recherche | Archi justifiée, inventaire, refs visuelles, labo (ex. :3002), prototypes Media / Audio / Edge / Clock / Wallpaper / Palette / Cover / Lyrics |
| **1** | Équivalent esthétique iBaila | Bureau musical utilisable et **visuellement convaincant** |
| **2** | Personnalisation & scènes | Environnement graphique entièrement personnalisable |
| **3** | Widgets Momentum | Actions quotidiennes sans navigation profonde ; parité métier Aujourd’hui |
| **4** | Intégration définitive | Chargement, unlock, accès transversal, perfs, non-régression |

---

## 12. Checklist rapide « est-ce qu’on a livré ce qui était demandé ? »

Utiliser aussi `CHECKLIST_SUIVI.md` pour le détail. Questions de garde :

- [ ] Le fond **dialogue** avec l’UI (plus une fenêtre technique posée dessus) ?
- [ ] Horloge monumentale personnalisable (vraiment condensable H/V) ?
- [ ] Musique via Windows local (détection + contrôle) sans clé Spotify payante ?
- [ ] Edge lighting **réactif** (pas un cadre fixe) ?
- [ ] Fonds Momentum **conservés** + politique musicale **configurable** ?
- [ ] Couleurs dérivées du contenu, sans casser les couleurs métier sport ?
- [ ] Widgets sport = **même source de vérité** qu’Aujourd’hui ?
- [ ] Scènes sauvegardables / restaurables ?
- [ ] Atmosphere accessible hors démarrage, avec retour de contexte ?
- [ ] Preuves visuelles + vidéo + perfs fournies ?

---

## 13. Limites assumées (ne pas promettre le contraire)

- Pas d’accès au code propriétaire iBaila.
- Clips / catalogues / paroles = selon sources accessibles (hiérarchie de fallback).
- GSMTC / WASAPI = Windows ; comportement selon ce que Spotify (ou autre) expose.
- Conditions Spotify : pas de sync visuelle fondée sur contournements / cookies.
- V1 ≠ lock screen Windows natif.

---

*Référence de suivi : mettre à jour `CHECKLIST_SUIVI.md` à chaque phase. Ne pas marquer une phase « done » sans les preuves de la section 10.*
