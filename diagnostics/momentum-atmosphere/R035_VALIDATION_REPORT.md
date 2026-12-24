# R035 — Rapport de validation

**Commits :** aucun  
**Mutations personnelles :** aucune  
**Activation définitive :** HOLD  
**Backlog cumulatif :** conservé (`R035_BACKLOG.md`)  
**Export :** `proof/r035_diagnostic_export.json`

Build : preview `http://127.0.0.1:4173` · Chrome channel · API `:8000` · GPU RTX 4060 Laptop.

Aucun faux GO. Soak 30 min **non lancé** (`immersiveReady=false`).

---

## 27.1 Synthèse exécutive

**Corrigé / avancé**
- Catalogue fonds Studio aligné sur l’accueil (334 images + 10 vidéos) ; ghibli réel.
- Smart Guides visibles pendant le drag ; resize géométrique ; zoom indépendant.
- Import historique réel + migration + reload ; JSON invalide sûr.
- Presets : reconstruction géométrique, application par copie.
- Lecteurs : 35 combinaisons avec fixture **étiquetée** titre long ; composition appliquée dans le DOM.
- Edge R034 rejoué 18/18 sans écraser la preuve R034.
- `data-boot` observé ; 429 conservé.

**Reconstruit**
- Layouts `createDefaultScene` et 7 compositions IAE.
- Bibliothèque widgets à miniatures distinctes (schémas).
- Miniatures presets capturées depuis le moteur.

**Préservé**
- Moteurs canoniques, Clock, Bridge, WASAPI, Edge, QQ, schéma v6, ordre CSS.
- Scènes / fonds / offsets personnels non réinitialisés.
- Preset personnel non ouvert.

**Incomplet**
- Studio encore un aside de formulaires, pas un outil 3 colonnes.
- Qualité artistique presets < ambition produit ; Album Gallery / Cinema faibles.
- WASAPI silence énergie 0 ; seek E2E ; paroles live ; soak.
- SIZE-09 données sport sur 127.0.0.1.
- Jugement utilisateur.

**Dépend de l’utilisateur**
- Relancer une lecture Spotify réelle (actuellement **pause**).
- Activer **Cmd** uniquement si une recette seek E2E est souhaitée — le runner ne l’a pas fait.
- Juger l’art des presets et de Studio.

**Décision produit**
- HOLD Welcome / App Lock.
- Peintre libre Edge : hors architecture actuelle (4 côtés ≠ peintre).

---

## 27.2 Scene Studio

Voir `R035_STUDIO_AUDIT.md` et `R035_STUDIO_INTERACTION_MATRIX.md`.

Résumé non cosmétique :
- Design system : tokens, densité, scrollbars — **PARTIAL** vs ambition « environnement de création ».
- Navigation contextuelle : **GO** sélection → Inspecteur.
- Bibliothèque fonds : **GO** parité quantitative/visuelle.
- Bibliothèque widgets : **PARTIAL** (schémas, pas rendu live).
- Canvas guides/resize/zoom : **GO** preuves dédiées.
- A11y : **PARTIAL**.

---

## 27.3 Presets

Voir `R035_PRESET_AUDIT.md` et `R035_PRESET_RECONSTRUCTION.md`.  
Application sans écrasement : **GO**. Art : **OPEN utilisateur**.

---

## 27.4 Fonds

| Mesure | Valeur |
|---|---|
| Images accueil / banque | 334 |
| Vidéos welcome | 10 |
| Atmosphere avant | 334 images + 2 vidéos visibles ; ghibli→epic |
| Atmosphere après | 346 vignettes Studio (334+10+animated+cover) |
| Manquantes restaurées | 8 vidéos welcome + alias ghibli corrigé |
| Indisponibles / LFS pointer | 0 sur welcome (octets réels) |
| Architecture | `wallpaperCatalog.js` lit les manifestes communs |
| Préférences | scène `mediaIds` ≠ collection accueil |
| Perso | uploads IndexedDB Momentum non recopiés |

Preuves : `R035_WALLPAPER_CATALOG_DIFF.json`, `r035_studio_sse.json`, `r035_wallpaper_*.png`.

---

## 27.5 Consolidation technique — réserves R034

| Réserve R034 | État R035 |
|---|---|
| DEP_SPOTIFY_PLAYING | lecture vue puis **pause** en fin de mission |
| SEEK E2E | OPEN — Cmd OFF, barre absente, seek GSMTC true |
| Clock live cycle | PARTIAL — avance en lecture observée |
| WASAPI énergie | OPEN — process frais, signal silence, energy 0 |
| WASAPI matière | OPEN |
| LRCLIB multi-pistes live | OPEN |
| Cover Flow exhaustif | PARTIAL |
| Soak 30 min | non lancé |
| Liquid dt | formule GO ; GPU soak OPEN |
| Smart Guides | **GO** R035 |
| Resize | **GO** R035 |
| Import ancien | **GO** fixture UI |
| Collision ignore | **GO** |
| SIZE-09 | PARTIAL montage / données bloquées origine |
| MUT-06 | OPEN |
| data-boot | **GO** observation |
| App Lock complet | OPEN / HOLD |
| Zone painter | documenté absent |
| Contraste local | OPEN |
| 401 long | PARTIAL |
| 429 | observé GO conservation |
| Art utilisateur | NOT_TESTED |

---

## 27.6 Tests

| Campagne | Résultat | Environnement | Artefact |
|---|---|---|---|
| Unit R035 | 21/21 | vitest | `r035.studio.sse.test.js` |
| Studio SSE | GO | Chrome 4173 isolé | `r035_studio_sse.json` |
| Studio rest | GO | idem | `r035_studio_rest.json` |
| Preset board | GO | idem | `r035_preset_board.json` |
| Players 35 | GO fixture étiquetée | idem | `r035_players_content.json` + 35 PNG |
| Wallpaper diff | GO | disque + manifestes | `R035_WALLPAPER_CATALOG_DIFF.json` |
| Liquid dt | GO formule | node | `r035_liquid_dt.json` |
| Edge 18/18 | GO | Chrome GPU | `r035_edge_verify.json` |
| Native playing | PARTIAL | GSMTC | `r035_native_observe_playing.json` |
| Native final | pause | GSMTC | `r035_native_observe.json` |
| Preflight | infra GO / immersif false | Chrome | `r035_perf_preflight.json` |
| Soak 30 min | **non exécuté** | — | — |
| Calendar size | PARTIAL | 127.0.0.1 | `r035_calendar_size.json` |
| A4 boot | GO data-boot | Chrome | `r035_a4_boot.json` |
| Security | GO ciblé | API + Chrome | `r035_security.json` |
| QQ R035 | **non rejoué** | — | héritage R034 |

Limites : Playwright isolé ≠ compte personnel ; fixture player ≠ Spotify ; IndexedDB sport bloqué sur 127.0.0.1 ; 429 visible dans logs Edge, non filtré.

Échecs / non-exécutés assumés : WASAPI energy, seek E2E, soak, art utilisateur, MUT-06, QQ rejeu.

---

## 27.7 Verdicts séparés

| Domaine | Verdict |
|---|---|
| Architecture | **GO** conservation moteurs ; SSE dans l’éditeur réel |
| Fonctionnement | **PARTIAL** Studio/fonds/import GO ; musique live incomplète |
| Intégration | **PARTIAL** SSE intégré ; pas encore l’expérience cible |
| Persistance | **GO** import/reload/ignore (profil isolé) |
| Performance | **PARTIAL** infra GO ; immersif/soak OPEN ; perf Studio non chiffrée |
| Sécurité | **GO** ciblé origine/401/429/import ; campagnes longues OPEN |
| Ergonomie | **PARTIAL** friction un peu réduite |
| Qualité artistique | **NOT_TESTED** utilisateur ; constats PARTIAL inspectés |
| Recette native | **PARTIAL / OPEN** |
| Recette immersive | **OPEN** soak non lancé |
| Activation | **HOLD** |

---

## 27.8 État final

- Commits : **aucun**
- Mutations personnelles : **aucune**
- Activation définitive : **HOLD**
- Backlog cumulatif : **conservé**
- Réserves restantes : **documentées**
