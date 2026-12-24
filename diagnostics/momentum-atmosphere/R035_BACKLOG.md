# R035 — Backlog cumulatif

Ne remplace pas `R034_BACKLOG.md`. Les cases R034 fermées restent fermées. Les réserves historiques indépendantes restent listées.

## Fermé / démontré R035

- [x] Baseline R034 capturée (`R035_BASELINE.md`, `r035_before_*`)
- [x] Catalogue fonds unifié 334 images + 10 vidéos welcome ; ghibli réel
- [x] Parité Studio 346 vignettes ; fond scène ≠ fond accueil
- [x] Smart Guides visibles pendant le drag
- [x] Resize Studio preuve géométrie
- [x] Zoom éditeur sans mutation de géométrie
- [x] Import fichier scène ancienne + offset 0 + reload
- [x] Import JSON invalide sans destruction
- [x] Collision ignore persistée
- [x] Presets / compositions : copie sans écrasement
- [x] Miniatures presets issues du moteur
- [x] 35 compositions lecteur + `data-composition` DOM (fixture étiquetée)
- [x] Edge non-régression 18/18 (preuve R034 conservée)
- [x] Liquid deltaTime formule, tolérance 0.02
- [x] `data-boot` observé au boot expérimental
- [x] 429 `/lab/session` observé, plafond conservé
- [x] 403 origine ; 401 jeton périmé

## Ouvert — dépendances natives / immersives

- [ ] **DEP_SPOTIFY_PLAYING** — rejeu final en **pause** ; observation lecture antérieure conservée
- [ ] SEEK UI → native → Clock → paroles (Cmd OFF, E2E non tenté ; GSMTC `seek: true`)
- [ ] Clock v3 cycle complet live (pause/reprise/restart/seek/reconnect/HOLD)
- [ ] WASAPI énergie réelle → Edge (capture process fraîche mais `silence`, energy 0)
- [ ] WASAPI matière / mouvement / diffusion IAE
- [ ] LRCLIB auto multi-pistes live + ligne active vs Clock
- [ ] Cover Flow perspective / inertie / multi-pochettes exhaustif
- [ ] Soak 30 min (`immersiveReady=false`)
- [ ] Auto hystérésis sous charge réelle
- [ ] Liquid dt GPU pixels sous soak

## Ouvert — Studio / art / métier / A4

- [ ] Studio 3 colonnes / inspecteur vraiment contextuel (horloge encore mixte)
- [ ] Miniatures bibliothèque = rendu réel composant (aujourd’hui schémas)
- [ ] Presets au niveau artistique du preset personnel (personnel inaccessible)
- [ ] Album Gallery / Cinema showcase lisibilité
- [ ] Lyrics live dans presets lyrics-focus
- [ ] Friction mesurée chronométrée avant/après
- [ ] Undo/redo campagne complète sliders / preset / import
- [ ] Export après migration + réimport
- [ ] A11y clavier exhaustive, contrastes, cibles
- [ ] SSE-PERF-01 mesures Studio vs baseline
- [ ] CAL-SIZE-09 données (localhost + compte isolé)
- [ ] Compact kinds calendrier
- [ ] MUT-06 runtime stores annexes
- [ ] QQ-REG-01 rejeu R035 (héritage R034 non rejoué ici)
- [ ] A4 App Lock frontière complète / retour transversal
- [ ] IAE3-EDGE-ZONE-PAINTER peintre libre
- [ ] Contraste local fond basse résolution
- [ ] 401 single-flight campagne longue
- [ ] Backoff 429 sous spam prolongé (observation courte faite)
- [ ] IAE-VIS-USER-JUDGE / qualité artistique utilisateur

## Hors scope jusqu’à décision produit

- Activation Welcome / Loading A4 (**HOLD**)
- Lock Atmosphere produit : voir `R034_ACT_BACKLOG.md` (activation opérationnelle R034-ACT)
- Mutations compte personnel
- Publication du preset personnel comme preset intégré
- Nouvelle roadmap artistique déconnectée
