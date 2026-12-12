# Atmosphere — Rapport de consolidation A2

**Date :** 2026-12-12  
**Verdict amont :** A2 partiellement validée — NO-GO temporaire A3  
**Export :** `proof/a2c_diagnostic_export.json`  
**Commit Git :** aucun (non autorisé)

---

## A. Résumé exécutif

Consolidation substantielle après les captures du 2026-12-11 23:31 et le retour utilisateur (sync paroles, collisions, Scene Studio « sans CSS », qualité vs iBaila).

**Réalisé**
- Playback Clock réécrit : plus de soft-resync vers un GSMTC en retard (cause des paliers 0:04↔0:03).
- Presets Music / Ambient / Lyrics Focus / Cover Focus sans collision horloge↔paroles ; réparation auto des anciennes scènes.
- Scene Studio : chrome graphite, onglets, calques, inspecteur, sliders+numériques, diag utilisateur vs développeur, aperçu avec inset.
- Édition directe : drag + 8 poignées de resize + undo coalescé.
- Lyrics Studio : 8 styles distincts (Monumental, Flow, Cinema, Echo, Karaoke ligne, Spread, Typewriter, Minimal) + chips d’offset + sélecteur de versions LRCLIB.
- Auth WS media : Bearer/`?token=` obligatoire (aligné audio).
- Barre de progression : transition CSS trompeuse retirée ; horloge partagée inchangée côté Root.

**Ouvert**
- Validation acoustique Spotify réelle (humaine).
- Profilage 30 min / non-régression App Lock rejouée.
- Polish DA lecteur, Edge, ambiances génératives, Cover Flow profond.
- Démo vidéo complète Scene Studio non tournée.

**A3 :** non proposé.

---

## N. Instructions utilisateur

1. Backend : `backend/` → `.venv` → `python -m uvicorn zlib_server:app --host 127.0.0.1 --port 8000`
2. Frontend Vite `:3001`
3. Lab : `http://127.0.0.1:3001/?atmosphereLab=1`
4. Scene Studio : bouton / FAB ✎ / `Ctrl+,`
5. Scènes : onglet Scènes → cartes / presets (`music`, `lyrics-focus`, …)
6. Paroles : onglet Paroles (ou Inspecteur sur calque Paroles) → style, offset ±50/100/250 ms, LRCLIB, LRC local, versions
7. Déplacer / redimensionner : clic élément → drag ; poignées ; flèches clavier
8. Enregistrer : `Ctrl+S` · Immersif : `Ctrl+.` · Quitter : lien → `/`
9. **Important :** si une ancienne scène Music est encore chargée, recharger le lab (réparation auto) ou créer un nouveau preset Music.

---

## B. Registre des anomalies

| ID | Statut | Cause racine | Correctif | Preuve |
|---|---|---|---|---|
| VID-01 | fixed_code_tested | Soft-resync → native lag | HOLD/catch_up | `playbackClock.test.js` |
| VID-02 | partial | Idem + LRC | Clock + styles | tests logique ; acoustique ouverte |
| VID-03 | partial | Styles génériques | 8 styles | `LyricsPanel.jsx` |
| VID-04 | partial | Transitions longues | tr ≤160 ms, interruptible | code |
| VID-05 | fixed_code_tested | Preset centre + z10 | zones + `detectCollisions` | `sceneSchema.layout.test.js` |
| VID-06 | partial | Overlay studio | inset scène `right: 36vw` | CSS |
| VID-07 | partial | CF rudimentaire | mode solo sans hint | `CoverFlow.jsx` |
| VID-08 | open | DA lecteur | formats déclarés | — |
| VID-09 | open | Fonds musicaux | politiques OK, gen faible | — |
| VID-10 | open | Edge mécanique | non relifté | — |
| VID-11 | partial | Studio technique | UX onglets | `SceneStudio.jsx` |
| VID-12 | partial | confirm/alert | LRCLIB encore `confirm` | — |
| VID-13 | open | Clock Studio | modèles existants | — |
| VID-14 | open | Couleurs | colorEngine | — |
| VID-15 | partial | Hints techniques | solo CF + diag masqué | captures→code |
| VID-16 | partial | Édition limitée | drag/resize | `AtmosphereStage.jsx` |
| A2-01 | partial | Soft-resync + LRC | clock rewrite | tests ; Spotify humain |
| A2-02 | fixed_code_tested | Collision preset | layout + repair | layout tests + `a2c_user_*.png` (avant) |
| A2-03 | partial | Pas overflow | contain/overflow | `itemToStyle` |
| A2-04 | partial | CSS studio faible | chrome dédié | CSS |
| A2-05 | partial | z10 brut | calques ordonnés | Studio |
| A2-06 | partial | Noms seuls | thumbs CSS | Wallpaper |
| A2-07 | fixed_code | JSON brut | diag user + toggle | Studio |
| A2-08 | partial | Select seul | cartes scènes | Studio |
| A2-09 | partial | file natif | label stylé | Studio |
| A2-10 | fixed_code_tested | CF centre | position droite + hide solo | layout |
| A2-11 | partial | Phrases longues | word-break + overflow | CSS lyrics |
| A2-12 | partial | Éditeur | drag/resize code | pas de vidéo |
| A2-13 | partial | Barre + clock | transition none + clock | CSS/MediaPlayer |
| A2-14 | fixed_code | WS sans token | `verify_ws_token` | `api_v1_atmosphere.py` |
| A2-15 | open | Perf 30 min | non fait | — |

Captures utilisateur (avant consolidation) archivées :  
`proof/a2c_user_233112.png`, `233125.png`, `233138.png`.

---

## C. Recherche

| Référence | Licence / limite | Décision | Bénéfice |
|---|---|---|---|
| iBaila (yomilly / aestheticmac) | proprio — observation UI | **réimplémenter** principes composition | zones disjointes, styles nommés |
| Spotify Lyrics | Musixmatch privé | **écarter** API paroles ; **adapter** hiérarchie typo | Monumental |
| Apple Music Lyrics | proprio | **adapter** flow + point focal | style Flow |
| AMLL (applemusic-like-lyrics) | **AGPL-3.0** | **écarter intégration** ; principes généraux (interruptible, mesure) | archi sync≠présentation |
| Spicy Lyrics | Spicetify | **écarter** dépendance | inspiration visuelle |
| Aurora Lyrics | dépôt à vérifier | **écarter** ce run | — |
| Lyrics Tool | à vérifier | **écarter** (pas de RE non autorisée) | — |
| LRCLIB | service + docs | **réutiliser** search opt-in + scoring | matching + versions |
| dnd-kit / moveable / react-rnd | MIT typ. | **écarter deps** ; **réimplémenter** drag/resize léger | édition directe |
| Lively / Cadence / GMP / etc. | variables | non réintégrés ce run | — |

Vidéos iBaila / Atmosphere utilisateur : **non accessibles** comme fichiers vidéo dans cette session ; analyse limitée aux captures PNG 23:31 et au rapport A2 précédent.  
`extract_video_frames.html` : non exécuté faute de vidéo locale.

---

## D. Playback Clock

- **Instance :** `clockRef = useRef(createPlaybackClock())` unique dans `AtmosphereLabRoot` → timeline passée au lecteur **et** aux paroles.
- **Ancrage :** `position = anchorPos + (monoNow - anchorMono) * rate`
- **Réconciliation :** native derrière → `hold` ; native devant >120 ms → `catch_up` (blend 35 %) ; \|err\| > 2800 → `seek`
- **Cause racine confirmée :** soft-resync vers native retardée (preuves vidéo PROMENADE pré-A2 + diag `resync_soft` capture 23:31).
- **Tests :** 5/5 PASS (`playbackClock.test.js`) — continuité sans snap-back.
- **Graphique live position/temps :** non exporté ce run (réserve).
- **Verdict :** **GO** (logique) ; validation Spotify humaine encore recommandée.

---

## E. Lyrics Engine

- Sources : LRC local, LRCLIB opt-in, plain non sync.
- Matching : score titre/artiste/durée/album + pénalités live/remix ; sélection manuelle `preferredCandidateId`.
- Temporalité : `resolveActiveLyric` indépendant des animations ; publication visuelle retard ≤120 ms, annulations comptées.
- Offsets : fichier `[offset:]` + utilisateur (négatif = plus tôt) ; chips ±50/100/250.
- **Validation :** logique / fixtures — partielle acoustique.
- Défauts résiduels : qualité LRC externe ; karaoke = progression de **ligne** (honnête, pas mot-à-mot).

---

## F. Lyrics Studio

Styles réellement branchés : monumental, flow, cinema, echo, karaoke (ligne), spread, typewriter, minimal (+ alias scroll/editorial/compact).  
Polices : Instrument Sans / Bodoni Moda / mono UI (Google Fonts CSS import existant) — bibliothèque 14 familles **non** embarquée WOFF2 locale ce run.  
Phrases longues : `overflow: hidden` zone + `overflow-wrap`.  
Préférences par style : **partielles** (model + offset persistés dans `props` scène).

---

## G. Scene Studio

**Cause rendu rudimentaire :** panneau overlay avec styles minimaux + contrôles natifs ; lab hors shell App → pas de DS Momentum complet (hypothèse confirmée par absence d’imports DS dans `AtmosphereLabRoot`).

**Avant :** captures `a2c_user_2331*.png` — JSON brut, z10×4, collisions.  
**Après (code) :** chrome graphite, onglets, calques, collision banner, inset scène, drag/resize — **vérification visuelle navigateur à faire par l’utilisateur**.

---

## H. Moteurs graphiques

| Moteur | Accessible UI | Niveau |
|---|---|---|
| Clock Studio | modèles + taille | partial |
| Media Player | layouts select | partial |
| Cover Flow | solo/flow + hideWhenSingle | partial |
| Wallpaper | grille + politiques | partial |
| Color | adaptive existant | partial |
| Edge | styles + intensité | partial |
| Motion | reduced flag | partial |

---

## I. Sécurité

| Canal | État |
|---|---|
| REST lab | Bearer (acquis) |
| WS audio | token (acquis) |
| WS media | **token requis (A2C)** |
| Consentements | inchangés |
| Tests négatifs browser | non rejoués ce run |

---

## J. Performances

Non mesurées sur 30 min ce run. Référence antérieure : `proof/a1c_perf.json` (~3 s).  
**Verdict performances : NO-GO** (porte non franchie).

---

## K. Non-régression

Pas de rejeu Welcome Gate / App Lock ce run.  
Aucun branchement sportif A3.  
Schéma scènes reste **v3** (repair non cassant).  
**Verdict : conditionnel.**

---

## L. Traçabilité SPEC V1 (extrait)

| Exigence | Implémentation | Statut |
|---|---|---|
| Horloge musicale commune | `playbackClock.js` | verified (unit) |
| Paroles sync | engine + panel | partial |
| Scene Studio éditable | Stage + Studio | partial |
| Collections fonds | multi mediaIds | partial |
| Auth media | WS token | partial (code, tests négatifs ouverts) |
| Widgets métier A3 | placeholders only | not_applicable |
| Clips Spotify Canvas | — | blocked / not_applicable |

---

## M. Export diagnostic

Fichier unique : `diagnostics/momentum-atmosphere/proof/a2c_diagnostic_export.json`  
Preuves regroupées : captures utilisateur + ce rapport + tests unitaires.

---

## 34. Verdicts

| Domaine | Verdict |
|---|---|
| Playback Clock | **GO** |
| Synchronisation des paroles | **conditionnel** |
| Lyrics Studio | **conditionnel** |
| Composition | **conditionnel** |
| Scene Studio | **conditionnel** |
| Personnalisation | **conditionnel** |
| Fonds | **conditionnel** |
| Lecteur et Cover Flow | **conditionnel** |
| Couleurs et lumières | **conditionnel** |
| Sécurité | **conditionnel** |
| Performances | **NO-GO** |
| Non-régression | **conditionnel** |
| Complétude A2 | **conditionnel** |

**Blocages non transférables :** perf 30 min ; validation acoustique Spotify ; rejeu App Lock.  
**Réserves transférables :** polish DA Edge/lecteur ; polices WOFF2 locales ; AGPL AMLL écarté.  
**Proposition A3 :** **non** — attendre GO utilisateur après rechargement du lab + lecture Spotify réelle.
