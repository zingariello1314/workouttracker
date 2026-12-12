# Checklist de suivi — Momentum Atmosphere

Cocher au fur et à mesure. Ne pas cocher sans preuve (capture / vidéo / test) quand la case l’exige.  
Référence produit : [`PRODUIT_FINI.md`](./PRODUIT_FINI.md).

**Légende :** `[ ]` todo · `[~]` en cours · `[x]` done avec preuve · `[-]` reporté / hors scope V1

---

## Phase 0 — Audit & recherche

- [~] Audit vidéo iBaila (sites + lab ; frames MP4 bloquées sans ffmpeg)
- [x] Audit lock Momentum actuel (LockScreen, init, fonds, bouton unlock, assombrissement) — `A0_EXISTING_ARCHITECTURE.md`
- [x] Clarifier : Welcome Gate = présentation ; App Lock = frontière privacy
- [x] Inventaire fonds existants + API de sélection / rotation
- [x] Revue licences / sources prioritaires — `A0_GITHUB_REGISTRY.md`
- [x] Labo isolé `?atmosphereLab=1` (port 3001) sans casser l’app
- [x] Prototype **Media Bridge** — détection Spotify Desktop (probe GSMTC) — commandes non envoyées
- [ ] Prototype **Media Commands** — play/pause/prev/next (consentement requis)
- [~] Prototype **Audio Capture** — FFT sur tone de test ; WASAPI réel not_tested
- [~] Prototype **Edge Light** — Canvas lab (pas encore parité iBaila)
- [x] Prototype **Clock** — 3 modèles + H/V
- [x] Prototype **Wallpaper** — wallpaper-bank + vidéo + AnimatedBackground
- [~] Prototype **Palette** — extraction OKLCH lab
- [ ] Prototype **Cover Flow** — reporté A1
- [ ] Prototype **Lyrics** — reporté A1+
- [x] Livrable écrit : `A0_CLOSURE_REPORT.md` + architecture + preuves

**Phase 0 done :** `[x]` avec **GO conditionnel A1** (voir rapport)

---

## Phase 1 — Équivalent esthétique iBaila

- [ ] Composition pleine surface (fond visible, respiration)
- [ ] Clock Studio — ≥ 2 modèles réels + étirement H/V
- [ ] Lecteur musical local (GSMTC) + au moins 2 layouts
- [ ] Edge lighting ≥ 2 styles + réaction audio lissée
- [ ] Fonds fixes + animés Momentum branchés
- [ ] Adaptation chromatique depuis fond / pochette
- [ ] Transitions morceau / pause / reprise
- [ ] Personnalisation de base (positions / tailles minimales)
- [ ] Fonds génératifs (MVP) depuis couleurs pochette
- [ ] Cover Flow (MVP historique local)
- [ ] Paroles (si dispo) avec disparition propre sinon
- [ ] Preuves : captures multi-fonds + vidéos musique

**Phase 1 done (bureau musical convaincant) :** `[ ]`

---

## Phase 2 — Personnalisation & scènes

- [ ] Scene Studio (éditeur visuel)
- [ ] Drag / resize / z-order / positions relatives
- [ ] Undo/redo + prévisualisation
- [ ] Propriétés par widget (surface, bordure, typo, visibilité…)
- [ ] Scènes Ambient / Music / Training / Analytics (modèles)
- [ ] Créer / dupliquer / renommer / supprimer / restaurer après restart
- [ ] Collections fonds + favoris + exclusions
- [ ] Politique d’ambiance musicale configurable (fond ≠ lumières ≠ lecteur dissociables)
- [ ] Association manuelle fond ↔ titre/album/artiste

**Phase 2 done :** `[ ]`

---

## Phase 3 — Widgets Momentum

### Calendrier
- [ ] Vue thermique
- [ ] Vue calendaire
- [ ] Vue statistique
- [ ] Périodes 1 / 3 / 6 mois (ou équivalent)
- [ ] Métrique choisie + légende claire (volume ≠ intensité)
- [ ] Sans données ≠ repos prévu
- [ ] Hover + détail jour sans quitter Atmosphere

### Séance du jour
- [ ] Programme réel du jour (alternances / exceptions)
- [ ] Coche + autofill = Aujourd’hui
- [ ] Séries / reps / charges (bras / total) / séries inégales / chrono
- [ ] Exercice exceptionnel (banque réelle)
- [ ] Enregistrement partiel/complet + reprise
- [ ] Test parité : mêmes mutations / XP / calendrier qu’Aujourd’hui

### Défis & GTG
- [ ] Widget défis multi-types, sans double saisie
- [ ] Widget GTG (prévu vs réalisé, horaires distincts)

### Divers
- [ ] Aucun second store sport
- [ ] Preuves tests sport (pas de doublons XP)

**Phase 3 done :** `[ ]`

---

## Phase 4 — Intégration définitive

- [ ] Nouvelle séquence d’ouverture (pas de panneau technique dominant)
- [ ] Diagnostics dépliables + retry
- [ ] Pas d’allongement artificiel du load
- [ ] États Init / Atmosphere / Auth / App
- [ ] Accès transversal Atmosphere + restore contexte (onglet, filtres, scroll)
- [ ] Profils perf Économie / Équilibré / Qualité / Auto
- [ ] Suspension anim si page masquée
- [ ] Isolation rythmes (audio ≠ sport ≠ analytique)
- [ ] Recette non-régression sport / lock / fonds
- [ ] Rapport final + auto-critique vs iBaila

**Phase 4 done :** `[ ]`

---

## Recette fonctionnelle (22)

### Musique
- [ ] Spotify Desktop détecté
- [ ] Lecteur navigateur détecté (si exposé)
- [ ] Play / pause / prev / next
- [ ] Changements rapides de morceaux
- [ ] Multi-sessions gérées

### Fonds
- [ ] Tous les fonds Momentum conservés
- [ ] Rotation fixes + animés
- [ ] Changement auto en lecture (si config)
- [ ] Retour fond habituel
- [ ] Fallback si pas de clip/pochette

### Personnalisation
- [ ] Création / édition / sauvegarde scènes
- [ ] Restauration après redémarrage

### Sport
- [ ] Coche + autofill = Aujourd’hui
- [ ] Modif séries / reps / charges
- [ ] Exercice exceptionnel
- [ ] Save + restore après refresh
- [ ] Pas de doublons / double XP
- [ ] Défis + GTG à jour

### Sécurité
- [ ] Données protégées si session verrouillée

### Performance
- [ ] Aucun recalcul sport au rythme des animations
- [ ] Usage prolongé sans fuite mémoire évidente

### Intégration
- [ ] Retour onglet précédent sans perte de contexte

**Score recette :** `0 / 22`

---

## Objectifs perf (mesurer, pas déclarer)

| Objectif | Cible | Mesure réelle | OK |
| -------- | ----- | ------------- | -- |
| Réaction UI | ≤ 100 ms | | [ ] |
| FPS anim (équilibré) | 60 | | [ ] |
| Calendrier cache | ≤ 200 ms | | [ ] |
| Recalculs analytiques pendant anim | 0 | | [ ] |

---

## Journal des livraisons

| Date | Phase | Résumé | Preuves (chemins) | Notes |
| ---- | ----- | ------ | ----------------- | ----- |
| | | | | |
