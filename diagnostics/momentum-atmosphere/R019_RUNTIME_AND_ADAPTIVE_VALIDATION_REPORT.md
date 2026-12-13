# Atmosphere — R019 · Runtime, calendrier & Adaptive Widget Engine

**Date :** 2026-12-12  
**Révision :** `R019`  
**Export :** `diagnostics/momentum-atmosphere/proof/r019_diagnostic_export.json`  
**Commit Git :** aucun  

**Méthode :** contrat ≠ câblage ≠ unit ≠ rendu Chromium ≠ parcours Chromium ≠ validation utilisateur.  
Aucun GO global. A3 reste ouverte.

---

## Verdicts

| Porte | Verdict | Preuve |
|---|---|---|
| Calendrier | **GO partiel** | moteur + mesures DOM avant/après |
| Widgets §20 | **PARTIAL** | session/cover/player/shell progress |
| Mutations Chromium | **PARTIAL** | sonde IDB prête ; parcours Sport UI ouvert |
| QuietQuest | **PARTIAL** | formule XP partagée ; moteur live ouvert |
| A3 globale | **NO-GO** | |
| U10 / Unlock | **GO expérimental** | acquis R018 + inspecteurs |
| Équivalence historique U10 | **PARTIAL** | UNLOCK-31 ouvert |
| Sécurité | **GO partiel** | UNLOCK-30 ouvert |
| Performances 30 min | **NO-GO** | échantillon 8 s seulement |
| Shell Studio | **GO partiel** | SHELL-01 atténué |
| Intégration définitive | **NO-GO** | |

---

## A. Calendrier — régression P0

### Causes exactes (mesures avant correctif)

Sur Lab Chromium, widget **424×390**, 3 mois, layout `two-plus-one` :

| Métrique | Avant |
|---|---|
| `--atm-cal-cell` | **14px** |
| Overflow `.atm-cal-month` | **hidden** |
| Semaines | **rognées** (`scrollHeight > clientHeight`) |
| Marqueurs | stripes sur cellules 14px → illisibles |
| Cause racine 1 | `cellPx = max(14, min(36, byW, byH))` — shrinkage pour « faire tenir » |
| Cause racine 2 | `overflow: hidden` sur chaque mois → CAL-21 |
| Cause racine 3 | chrome sous-estimé ; pas de scroll parent maîtrisé |

Les captures R018 (grilles minuscules / Studio) sont des **contre-exemples** confirmés : une cellule invisible ou 14px n’est pas une réussite CAL-15.

### Correctif — `calendarLayoutEngine.js`

1. **MIN_READABLE_CELL = 22** — jamais en dessous pour forcer un fit.  
2. Évaluation des compositions `row` / `two-plus-one` / `stack` avec score.  
3. Si espace insuffisant → **scroll interne** + avertissement discret, mois **préservés**.  
4. Marqueurs : `stripes` / `dot` / `none` selon `cellPx`.  
5. CSS : mois `overflow: visible` ; `.atm-cal-months` `overflow: auto` si `data-scroll=1`.  
6. Flex colonne pour exploiter la hauteur du cadre.

### Mesures après

| Config | cell | cells | scroll | notes |
|---|---|---|---|---|
| 3 mois ~398×368 | **22px** | 92 | **1** | warning affiché ; overflow months = auto |
| 1 mois même cadre | **39px** | 31 | **0** | `markerMode: stripes`, lisible |

Preuve : `proof/r019_calendar_3m_after.png`

### Matrice Chromium

Observé : 1 mois et 3 mois en immersion.  
Édition Studio / 2 mois / 4–6 semaines systématiques : **partiel**.  
Parité couleurs Sport jour/jour : **ouverte**.

Démo disposition sans auth : `?atmosphereCalLayoutDemo=1` (non métier).

---

## B. §20 — du contrat au rendu

| ID | Sujet | Statut |
|---|---|---|
| SIZE-17 | Contrats sans runtime | **en cours** — calendrier/session/cover/player câblés |
| SPORT-LAYOUT-04 | Prescriptions compactes | **corrigé** — `N × reps · consultation` |
| PLAYER-UX-01 | Cadenas ambigu | **clarifié** — bouton consentement `Cmd` / `data-role=media-consent` (≠ App Lock) |
| Cover Flow | Composition | **amélioré** — `coverPx` / latéraux selon cadre |
| Horloge | fillBox | acquis R018 `clockTypoFromBox` conservé |
| Paroles 8 styles | matrice H/V | **ouverte** |
| Inspecteurs | effets réels | **partiel** |

---

## C. Shell Scene Studio (SHELL-01 / SIZE-18)

**Avant :** barre chrome en wrap 2 lignes empiétant sur l’horloge.  

**Après (mode édition) :**
- chrome `flex-wrap: nowrap`, `max-height: 44px`, scroll horizontal ;
- badges secondaires masqués ;
- stage canvas `top: 52px` (safe-area) ;
- attributs `data-studio-preview` préparés (fidèle vs responsive).

---

## D. Momentum Legacy / U10

Acquis R018 conservés (`MomentumLegacyUnlockButton`, `AppLockCodePanel`, params A/B/C, `beginCanonicalUnlock`).  

**UNLOCK-31** : comparaison visuelle module historique original vs U10 Atmosphere **non clôturée** cette passe (pas de capture Welcome Gate isolée).  
Les preuves catalogue U10 R018 restent valides.

---

## E. Métier — portes P0

### Mutations (MUT-04)

- Module `chromiumIsolatedMutationProbe.js` chargé si `atmosphereMutateIdb=1`.  
- Scope strict `atm-iso-*`.  
- **Pas** d’écriture profil personnel.  
- Parcours complet Atmosphere → Sport UI → QuietQuest live : **encore ouvert** (auth agent intermittente ; pas de GO).

### QuietQuest (MUT-05)

- `quietQuestXpMath.js` = même courbe que `updateUserXP` (level ×1.1).  
- Bridge isolé réutilise cette formule.  
- Validations / récompenses / provider `useQuietQuestEngine` : **ouverts**.

### Programme sans F5

Toujours **ouvert** (inchangé depuis R017/R018).

---

## F. Sécurité / Loading / Perf

| Item | Statut |
|---|---|
| UNLOCK-29 handoff | conservé |
| UNLOCK-30 matrice PIN Chromium | ouvert |
| WebSocket campaign | ouvert |
| Loading L01–L07 / signaux | partiel (R018) |
| PERF-01 30 min | **non exécuté** |
| Échantillon 8 s Lab HMR | ~59 fps, p95≈16.9 ms — **≠** stabilité prolongée |

---

## G. Registre (ajouts R019)

| ID | Observation | Correctif | Statut |
|---|---|---|---|
| CAL-19 | cellules 14px | min 22 + moteur | **corrigé partiel** |
| CAL-20 | grilles Studio | overflow + scroll | **corrigé partiel** |
| CAL-21 | semaines rognées | overflow visible | **corrigé partiel** |
| SIZE-17 | contrats seuls | runtime progress | **en cours** |
| SIZE-18 | géométrie édition | chrome/stage | **partiel** |
| PLAYER-UX-01 | cadenas ambigu | label Cmd | **corrigé** |
| SPORT-LAYOUT-04 | prescriptions absentes | compact rx | **corrigé** |
| SHELL-01 | barre sur horloge | nowrap + safe-area | **partiel** |
| UNLOCK-31 | compare historique | — | **ouvert** |

Anciens IDs R016–R018 **conservés**.

---

## H. Instructions utilisateur

1. Lab aperçu : `http://localhost:3001/?atmosphereLab=1&atmosphereLockPreview=1`  
2. Démo layout calendrier (sans auth) : ajouter `&atmosphereCalLayoutDemo=1`  
3. Tester 1 / 2 / 3 mois — vérifier cellule ≥ 22px et scroll si warning.  
4. Session : prescriptions `N × reps` visibles en compact.  
5. Mutations isolées : `?atmosphereMutateIdb=1` puis `await window.__ATM_RUN_MUTATION_PROBE__()` dans la console (scope `atm-iso-*` uniquement).  
6. Ne pas saisir le code App Lock personnel pour les captures.

---

## I. Conditions de réussite R019 — bilan

| Attendu | Résultat |
|---|---|
| Calendrier lisible / proportionné 1–3 mois | **progrès observable** (22px + scroll ; 39px en 1 mois) |
| Variantes exploitent dimensions | **partiel** |
| Prescriptions Aujourd’hui | **oui** |
| U10 démontré | acquis R018 ; compare historique ouverte |
| Parcours métier Chromium complet | **non** |
| Sécurité testée Chromium | **non** |
| Perf 30 min | **non** |

**Fondations → comportements :** le calendrier et la séance compacte sont maintenant observables ; A3 reste bloquée sur MUT-04/05 live et PERF-01.

---

*Fin du rapport R019.*
