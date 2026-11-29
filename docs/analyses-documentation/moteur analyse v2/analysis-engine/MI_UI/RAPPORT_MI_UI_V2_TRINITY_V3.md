# Rapport commun — MI-UI v2 & TRINITY v3

Date : 2026-11-29  
Aucun commit de clôture sans validation artistique et fonctionnelle.

---

## Synthèse

| Chantier | État | Clôturable ? |
|----------|------|--------------|
| **MI-UI v2** | Refonte substantielle démarrée et en grande partie implémentée (surfaces, cartographie 3D, Accueil, Dashboard, Workspace démo, Activité, Mémoire, Laboratoire, contrôles) | **Non** — validations multi-fonds, captures et mesures instrumentées encore ouvertes |
| **TRINITY v3** | Horloge audio + timeline S.Pri mot-à-mot + SyncLab + parcours Discuter simplifié (CRASH) + Interaction N1 relative | **Non** — parcours navigateur intégral + mesures AV ≤100 ms non bouclés ici |

---

# PARTIE A — MI-UI v2

## A.1 Acquis préservés

- Sept espaces + subdivisions Lab / Système  
- Navigation, brouillons locaux, prefs `miUiPreferences`  
- Quatre vues Mémoire, masquage Trinity, contrats `miContracts`  
- Séparation Assistant / UI, lazy spaces  
- Palette spectrale (pas d’émeraude)

## A.2 Problèmes constatés (v1) et causes

| Problème | Cause |
|----------|--------|
| Transparence excessive / fond traversant | Surfaces `rgba(…,0.28–0.55)` + `backdrop-filter` seuls |
| Cartographie plate radiale | SVG 2D hub→rayons, labels toujours visibles |
| Accueil trop textuel | Pas de signature Trinity, compose générique |
| Contrôles natifs bleus | Aucun style range/checkbox MI |
| Messages MA2/MA8 omniprésents | `MiUnavailable.phase` affiché partout |
| Lab = points dispersés | SVG 2D sans profondeur / densités |

## A.3 Corrections apportées

### Design system / surfaces (`mi.css`, `miTheme.js`)

Niveaux centralisés :

- `--mi-surface-read` ~94 %  
- `--mi-surface-module` ~88 %  
- `--mi-surface-control` ~92 %  
- `--mi-surface-viz` ~90 %  
- `--mi-surface-float` ~96 %  

Classes : `.mi-surface--read|module|viz|float`.  
Pas de mega-conteneur : modules indépendants sur fond Momentum.  
Flou d’arrière-plan **retiré** comme protection principale.  
Sliders / checkboxes / boutons / focus-visible stylés MI.

### Cartographie 3D (`MiSourceMap.jsx`, `MiSourceDetail.jsx`)

- Projection Canvas 2D d’un volume sphérique (96 nœuds décoratifs + 12 sémantiques)  
- Drag pour pivoter, inertie courte, **pas de boucle au repos**  
- Liste accessible + panneau détail (description, données, utilité Trinity, auth, phase)  
- Aucune relation inventée entre domaines ; légende par statut + forme  
- three.js présent dans le monorepo mais **non requis** pour cette vue (choix perf / maintenabilité)

### Espaces

- **Accueil** : signature Spectre + compose + foot capacités  
- **Dashboard** : réseau dominant + détail + caps en cartes  
- **Workspace** : surfaces lecture/historique, textarea, mode **Démo UI** isolé (10 fixtures)  
- **Activité** : filtres, chronologie, panneau détail, aperçu démo  
- **Mémoire** : vraies cartes (catégorie, statut, actions), démo isolée  
- **Laboratoire** : scène `mi-surface--viz`, Spectre/Flux/Constellation Canvas 3D déterministe  

### Messages techniques

- Phase MA* masquée par défaut dans `.mi-unavailable .mi-phase`  
- Formulations utilisateur plus courtes (« En attente de connexion »)

## A.4 Offset shell `-440px` (`App.jsx`)

| Question | Réponse |
|----------|---------|
| Pourquoi ? | Les autres onglets utilisent ~`-700/−720px` pour coller au header. Intelligence a une sous-nav + titre : remonter autant masquait la barre d’onglets native au `scrollTop=0`. |
| Fragile ? | Oui, constante magique par onglet (convention existante du shell). |
| Action v2 | **Conservé** — aligné sur le pattern `mainOffsetByTab`. Refacto structurelle du shell global hors périmètre (risque transversal). |

## A.5 Mesures de performance

- Script sonde : `scripts/mi-perf-probe.mjs` (snippet DevTools `window.__miPerf`)  
- **Chiffres avant/après non formalisés dans cette passe navigateur** (environnement browser agent indisponible / instable).  
- Critère « mesures instrumentées » → **non satisfait** pour clôture.

## A.6 Matrice MI-UI (extrait)

| Exigence | Statut |
|----------|--------|
| Surfaces autonomes lisibles | Implémenté — **non vérifié multi-fonds** |
| Contraste 4,5:1 mesuré | **Non satisfait** (pas de mesures WCAG formalisées) |
| Cartographie 3D manipulable | Implémenté — **non vérifié** perf interaction |
| Panneau info nœud | Implémenté |
| Accueil présence Trinity | Implémenté — validation artistique ouverte |
| Workspace lecture opaque | Implémenté |
| Catalogue démo 10 types | Implémenté |
| Lab volume abstrait | Amélioré — validation artistique ouverte |
| Mesures perf comparables | **Reporté** |

---

# PARTIE B — TRINITY v3

## B.1 Acquis préservés

Deux parcours, médias HAR, prefs, rejeu, skip sans reload, esthétique rétrofuturiste.

**Parcours Discuter (complément prioritaire utilisateur, prévaut sur B1 « Pression »)** :

Interaction N1 → **CRASH DU SYSTÈME** → Simulation → … (écrans pression / YouTube UI retirés).

## B.2 Sync audiovisuelle

| Avant (v2) | Après (v3) |
|------------|------------|
| `durationMs / chars` + waits séquentiels | `snapshotAt(currentTime)` via rAF |
| Dérive cumulative possible | Horloge audio maîtresse |
| TRINITY retardé artificiellement | Repères 18850–19220 ms (`hillz-end.json`) |

Fichiers : `wordTimeline.js`, `Typewriter.jsx`, `timelines/hillz-end.json`, SyncLab `?trinitySync=1`.

Alignement : énergie ffmpeg (dev) + correction manuelle. **Pas** WhisperX/MFA au runtime.

Autres séquences : `stampAbsoluteTimeline` = **estimé**.

## B.3 Compensation `syncOffsetMs`

Plage **−1500…+1500** ms (step 25), libellés +/- explicites, reset.  
Ne remplace pas une mauvaise timeline.

## B.4 Contradiction « validation » v2

Clarification : v2 a validé **partiellement** (sélection Discuter, Interaction corps).  
**Non** exécutés jusqu’au bout dans cette passe : crash Matrix complet, hologramme + dialogue final bout-en-bout, mesures AV ≤100 ms à l’écoute.

## B.5 Matrice TRINITY (extrait)

| Exigence | Statut |
|----------|--------|
| Timeline absolue S.Pri | Implémenté + test snapshot Node |
| SyncLab | Implémenté |
| Interaction N1 composition relative | Implémenté (v3 complément) |
| Parcours Entraînement intégral navigateur | **Non vérifié** cette passe |
| Parcours Discuter intégral navigateur | **Non vérifié** cette passe |
| Écart ≤100 ms mesuré | **Non satisfait** |

---

# PARTIE C — Fichiers principaux touchés

**MI** : `miTheme.js`, `mi.css`, `IntelligenceShell.jsx`, `MiSourceMap.jsx`, `MiSourceDetail.jsx`, `TrinitySpectre.jsx`, `MiDemoMessage.jsx`, `spaces/*`, `demo/miDemoFixtures.js`

**TRINITY** : `Typewriter.jsx`, `wordTimeline.js`, `timelines/hillz-end.json`, `sequences.js`, `states.js`, `useTrinityMachine.js`, `InteractionStage.jsx`, `TrinitySyncLab.jsx`, `trinityPreferences.js`, `IntelligenceTab.jsx`

**Scripts** : `scripts/mi-perf-probe.mjs`, `scripts/analyze_hillz_energy.py`, `scripts/test_word_timeline.mjs`

---

# PARTIE D — Tests réellement exécutés

| Test | Résultat |
|------|----------|
| `vitest` `src/modules/intelligence/__tests__` | 12/12 OK |
| Snapshot timeline S.Pri (Node) | OK (18700 / 19000 / 19250) |
| Validation navigateur multi-fonds | **Non exécutée** |
| Parcours TRINITY bout-en-bout | **Non exécutée** cette passe |
| Captures obligatoires | **Non produites** (browser agent en erreur) |

---

# PARTIE E — Limites et suite

1. Captures Accueil / Dashboard 3D / Lab / Workspace démo / SyncLab sur **plusieurs fonds**.  
2. Coller résultats `__miPerf.flush()` avant/après.  
3. Affiner timelines `manuel.mp3` / `simulation.mp3` via SyncLab.  
4. Validation artistique utilisateur (composition Accueil, densité réseau, Lab).  
5. Commit uniquement après validation.

---

## Intention

Les fondations MI-UI v1 et TRINITY v2 sont conservées. Cette passe substitue des **modules matériels** au verre trop transparent, remplace le diagramme radial par un **réseau 3D explorabile**, et asservit l’écriture TRINITY à l’**horloge audio** sur S.Pri. La clôture reste conditionnée à vos yeux, vos oreilles, et aux mesures encore manquantes.
