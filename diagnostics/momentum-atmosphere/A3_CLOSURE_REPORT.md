# Atmosphere — Rapport de clôture A3

**Date :** 2026-12-12  
**Révision :** a3-local-uncommitted  
**Lab :** `http://127.0.0.1:3001/?atmosphereLab=1`  
**Export :** `diagnostics/momentum-atmosphere/proof/a3_diagnostic_export.json`  
**Commit Git :** aucun (interdit sans autorisation)

## Verdict

**GO conditionnel A3.** Socle composition / shell / wallpaper / date / resize / widgets sur fixtures livré. Branchements métier live, profilage 30 min et seeks externes courts 3–7 s restent des **réserves explicites**. A4 non démarré. Playback Clock `a2c-runtime-clock-v2` et Lyrics Engine non réécrits.

Validation humaine A2C (vidéo `Enregistrement de l'écran 2026-12-12 003336.mp4`, ~123 s) enregistrée : paroles + sync améliorées, pas de rollback lecteur dans l’usage courant — **ne prouve pas** tous les seeks externes.

---

## A. Corrections utilisateur (registre §27)

| ID | Cause racine | Correctif | Fichier(s) | Test / preuve | Statut |
|---|---|---|---|---|---|
| UX-01 | `.atm-chrome` sans `position:absolute` → `left/right` ignorés | Chrome absolute + colonne réservée `--atm-studio-w` | `atmosphereLab.css`, `AtmosphereLabRoot.jsx` | Browser : Quitter visible studio ouvert | **closed** |
| UX-02 | Pas de sortie Studio claire | Fermer (tête/pied) + « Fermer Studio » chrome + Esc | `SceneStudio.jsx`, `AtmosphereLabRoot.jsx` | Snapshot refs Fermer / Fermer Studio | **closed** |
| UX-07 | Save / abandon / quitter mélangés | 4 actions + dialogue dirty | idem | Dialogue dirty branché | **closed** |
| SIZE-01 | Conteneur resize ≠ contenu | Contrats `widgetSizing` + fill par type | `widgetSizing.js`, Clock/Date/Player | vitest 6 | **mitigated** |
| SIZE-02 | Horloge verticale rognée | Typo stack via box + CSS stack | `ClockFace.jsx`, CSS | vitest vertical | **mitigated** |
| SIZE-03 | Zones vides | `typo-fill` / density player | idem | — | **mitigated** |
| SIZE-04 | Pas de stratégie par widget | Registre SIZING par type | `widgetSizing.js` | vitest | **mitigated** |
| SIZE-05 | Sélection vs contenu | Poignées sur boîte logique ; contenu remplit | Stage | partiel | **open_partial** |
| CLOCK-01 | Date dans horloge | Widget `date` + migration idempotente | `DateFace.jsx`, `sceneSchema.js`, `sceneStore.js` | vitest migrate + calque Date | **closed** |
| CLOCK-02 | Poignées ≠ typo | modes auto/free/preserve/manual | ClockFace + inspecteur | — | **mitigated** |
| UX-03 | Menus natifs blancs | Selects studio graphite ; restes natifs | CSS studio | partiel | **open_partial** |
| UX-04 | Params non contextualisés | Inspecteur par type (clock/date/…) | SceneStudio | partiel | **open_partial** |
| UX-05 | Perso rapide incomplète | Studio complet prioritaire ; rapide = chrome/fonds | — | **open_partial** |
| UX-06 | Fonds sans miniatures | Catalogue wallpaper-bank + thumbs | `WallpaperStudioPanel.jsx` | 334 images, grille live | **closed** |
| COLOR-01 | Paroles sur fond clair | `contrastMode` veil/shadow/outline/adaptive | LyricsPanel + CSS | code | **mitigated** |
| WALL-01 | Fond quasi noir | Crossfade + fallback src ; cause média à rejouer | LabBackground | investigué | **open** |

Anciens registres VID / A2 / A2C : **conservés** ; clock humainement OK dans le périmètre déclaré.

---

## B. Redimensionnement

### Contrat commun (`widgetSizing.js`)

Chaque type déclare : `minW/H`, `preferred*`, `resizePolicy`, `supportedLayouts`, `contentFillsBox`.

Politiques : `independent-axis` | `preserve-ratio` | `responsive-layout` | `text-fit` | `typo-fill` | `adaptive-grid`.

**Pas** de `transform: scale()` universel ni `overflow:hidden` universel.

### Stratégies

| Widget | Politique | Comportement |
|---|---|---|
| clock | typo-fill | ResizeObserver → `fontPx` + `scaleX/Y` |
| date | typo-fill | ResizeObserver → `fontPx` |
| lyrics | text-fit | Text Fit existant + contrast local |
| player | responsive-layout | densités compact/standard/wide/tall |
| coverFlow | preserve-ratio | inchangé structurellement |
| calendar | adaptive-grid | taille de cases vs boîte |
| session / challenges / gtg | responsive-layout | compact / standard / extended |

### Modes horloge

- **auto** : remplit la boîte  
- **free** : axes indépendants (condensation)  
- **preserve** : ratio  
- **manual** : `fontPx` inspecteur  

### Tests

- `widgetSizing.test.js` — 6 OK  
- Limites : Flip/analogique non implémentés comme modèles distincts ; SIZE-05 (hitbox vs glyphes) encore partiel.

---

## C. Heure et date

- Widgets séparés `clock` / `date` dans `WIDGET_TYPES`.  
- Formats date : long, short, numeric, weekday, day, editorial, vertical.  
- Migration `migrateClockDateSplit` : extrait date embarquée, idempotente (`_a3DateSplit`), pas de doublon.  
- Regroupement facultatif : non imposé (déplacement indépendant).  
- Persistance : pack scènes v3 inchangé (pas de v4).  
- Preuve browser : calque « Date plan 4 ».

---

## D. Scene Studio

| Action | Comportement |
|---|---|
| Fermer | Revient scène ; dirty → dialogue |
| Enregistrer | `Ctrl+S` / pied / chrome |
| Enregistrer et fermer | Persist + ferme |
| Abandonner | Restaure `baselinePack` |
| Quitter Atmosphere | Vers `/` avec garde dirty |
| Esc | niveau actif → fermer studio |
| Ctrl+Z / Shift+Z / Ctrl+Y | undo/redo (pas dans champs) |

Shell : en-tête sticky, pied persistant, scroll propriétés, chrome hors colonne studio.  
Wallpaper Studio : recherche, thème, type, filtre rotation in/out, likes, aperçu grand, advancePolicy.  
Guides collision : inchangés (avertissement, pas blocage).  
Import/export : préservés.

---

## E. Calendrier

- Source : **fixture** `sportFixtures` (90 j), pas IndexedDB profil.  
- Métriques : reps, sets, exercises, activity, gtg (séparés).  
- Périodes : mois civil, 30 j / 90 j glissants.  
- États : done / partial / rest / none.  
- Vues : heatmap (+ stats si étendu).  
- Équivalence live : **non branchée** (porte métier).  
- Perf : agrégat mémoïsé ; pas de rebuild au tick musical.

---

## F. Aujourd’hui

- Fixture `session` : coche, autofill local, séries étendues, save fixture.  
- Auth flag `canMutate` — refus si false.  
- **Aucune** écriture profil / XP réel.  
- Concurrence live : non applicable (fixture mémoire).

---

## G. Défis

Inventaire fixture : `streak`, `volume_reps`, `manual_check`, `weekly`.  
Manuel : +1/−1 sans double sur auto.  
Live Momentum : non branché.

---

## H. GTG

Widget indépendant (badge). Passages / reps sur fixture. Pas de fusion avec renforcement classique.

---

## I. Sécurité et non-régression

| Sujet | Statut |
|---|---|
| REST / Media Bridge | Préservé |
| WS auth | Code A2C présent ; `test_atmosphere_ws_auth_a2c.py` **non exécuté** (pytest absent du venv) |
| Consentements | Préservés |
| App Lock / Welcome Gate | **Non modifiés** |
| Données métier live | Non exposées ; fixtures lab seulement |
| Token WS query | Risque résiduel documenté |

---

## J. Performances

- Observers localisés, disconnect au démontage.  
- Pas de mesure scène entière chaque frame.  
- **Profilage 30 min (P03) : non exécuté** — réserve.  
- Pas de preuve « 3 secondes » recyclée.

---

## K. Registre permanent

- VID / A2 / A2C : conservés ; validation humaine clock/lyrics notée.  
- UX / SIZE / CLOCK / COLOR / WALL : table §A.  
- Nouvelles notes A3 : `RC-UX-01-CHROME-POSITION`, fixtures-only widgets.

---

## L. Preuves visuelles (session lab)

Réalisées dans Chromium lab (onglet Atmosphere) :

1. Chrome **A3** + Quitter bouton  
2. Studio ouvert : Quitter toujours cliquable  
3. Pied Studio : Fermer / Enregistrer / Enregistrer et fermer / Abandonner / Quitter Atmosphere  
4. Calque Date indépendant  
5. Wallpaper Studio : banque indexée (manifest 334), filtres, advance policies  

À rejouer côté utilisateur pour captures fichier : resize horloge H/V, paroles multi-tailles, lecteur densités, scène Training complète, coche/autofill fixture.

---

## M. Export diagnostic

`proof/a3_diagnostic_export.json` — causes, anomalies, tests, sécurité, perf, verdicts, chemins. Sans secrets / PCM / données perso.

---

## N. Instructions utilisateur (courtes)

1. Ouvrir `http://127.0.0.1:3001/?atmosphereLab=1`  
2. **Scene Studio** → éditer ; **Fermer Studio** / Esc / pied **Fermer**  
3. Modifications → dialogue Enregistrer / Abandonner / Continuer  
4. Onglet **Fonds** → chercher, filtrer rotation, favoris, Grand aperçu, mode clic/musique  
5. Sélectionner **Horloge** → Adaptation auto/libre/manuel ; redimensionner les poignées  
6. Calque **Date** → déplacer / formater indépendamment  
7. Scène **Training** (bibliothèque) → calendrier / séance / défis / GTG sur **fixture**  
8. Diagnostics : ce rapport + `proof/a3_diagnostic_export.json`  
9. Quitter : bouton **Quitter** (chrome) ou **Quitter Atmosphere** (pied)

---

## Portes de clôture

| Porte | Verdict |
|---|---|
| Composition | **Conditionnel** — resize adaptatif livré ; SIZE-05 / modèles analogiques ouverts |
| Métier | **Fixtures only** — pas de branchement canonique live |
| Sécurité | **Partiel** — App Lock intact ; WS tests non rejoués ici |
| Performance | **Réserve** — pas de run 30 min |
| Artistique | Fondations OK ; réserves SPEC (Edge matière, Cover Flow avancé, etc.) ouvertes |

## Préservation A4

Non démarré : Welcome Gate, App Lock, centre de contrôle transversal, retour onglet, etc.

## Acquis préservés

Media Bridge, métadonnées, consentements, timeline, seek, Playback Clock v2, lyrics parsing/match/offsets/styles/Text Fit, drag/resize, scènes v3, calques, import/export, fonds Momentum, séparation Welcome/App Lock.
