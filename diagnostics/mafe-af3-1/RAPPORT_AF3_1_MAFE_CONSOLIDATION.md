# RAPPORT AF3.1 — MAFE consolidation mémoire adaptative

**Révision :** `AF3.1-2026-12-10`  
**Révision examinée amont :** `AF3-2026-12-10`  
**Date :** 2026-12-10  
**Commit :** aucun (demande explicite)

---

## Verdict

**GO technique pour clôturer AF3** sur l’architecture et les correctifs comportementaux moteur.

**NO-GO temporaire AF4** — uniquement dans l’attente de la revalidation IDB post-`forcePersist` (parcours O S1–S4 après hard refresh), pas d’AF3.2.

### Addendum clôture navigateur / persistance (même jour)

- Anomalie démontrée : guest `ephemeral` → `saveToDB` sans écriture → mémoire/prefs absentes d’IndexedDB malgré UI.
- Correctifs : `forcePersist` sur `saveSessionFeedback` ; `sessionFeedbackMemory` explicite dans `dataToSave` ; prefs `persistOnly` sans fermer le dialogue.
- Protocole O corrigé : plus de « 2× Inutile » sur une seule opportunité ; séances distinctes S1–S4 (`diagnostics/mafe-af3-1/BROWSER.md`).
- Détail exécuté / non exécuté : voir `BROWSER.md`.

| Critère de clôture | Statut |
|---|---|
| Sommeil à effet comportemental | **Vérifié** (`dormant_block` → `dormant_no_publication`) |
| Réactivation justifiée / traçable | **Vérifié** (signaux + limits ; hard_block non contourné) |
| Préférences explicites respectées et modifiables | **Vérifié** (hard_block + panneau + clearPreference) |
| Exposition ≠ sélection | **Vérifié** (moteur + IO UI) ; parcours save live **partiel** |
| Temporalité fiable | **Vérifié** (`asOf` / `filterEventsAsOf`) |
| Contextualisation minimale | **Vérifié** (effort_need vs tech_need / new_exercise) |
| Persistance | **Déclaré** (chemins code + merge) ; save live IDB **non vérifié** cette passe |
| Séquences A–J | **Vérifié** (`diagnostics/mafe-af3-1/`) |
| Navigateur interactions essentielles | **Partiel** (Unlock + panneau prefs ; pas de save) |
| Perf sans régression significative | **Vérifié** (≤50k events, rebuild ~65 ms) |
| Tests existants | **Vérifié** (173/173 sessionFeedback) |

Calibration statistique avancée et contextes exercice×séance fins : **préparé / hors périmètre bloquant**.

---

## A. Anomalies

### A.1 D_dormant_effort — cause racine

**Avant :** `resolvePreference` renvoyait `soft_reduce` pour `dormant`. Avec 2 votes inutiles, `obs < MIN_OBS_FOR_CONFIDENCE` → pénalité ×0,35 → pertinence finale **38 ≥ 35** → sélection.

**Correction :** état dormant sans réactivation → `dormant_block` → éligibilité `dormant_no_publication` (pas une simple pénalité).

**Preuve :** `diagnostics/mafe-af3-1/profiles/D.json` — `selected: []`, `excluded: [{ decision: "dormant_no_publication" }]`.

Fichiers : `sessionFeedbackPersonalization.js`, `sessionFeedbackSelection.js`, `sessionFeedbackSelectionConfig.js`.

### A.2 Temporalité 2099 vs 2026-12-10

**Cause :** convention de **fixture** synthétique AF3 (`2099-*`), pas une fuite du moteur ni la date de génération du diagnostic.

**Correction :** chaque scénario porte `sessionDate`, `decisionAt`, `referenceDate`, `diagnosticGeneratedAt` ; relecture via `asOf` ignore les events `at > asOf` sans les supprimer du store.

### A.3 G_explicit_disable — traces vides

**Cause :** hard_block allait dans `ineligible`, non exporté dans `selected`/`rejected`.

**Correction :** champ `excluded` + `personalizationMeta.explicitlyDisabled` / `dormantBlocked`.

---

## B. Politique adaptative

Voir `diagnostics/mafe-af3-1/adaptive-policy.json` (`AF3_STATE_POLICY` inchangé + `ADAPTIVE_TRANSITION_TABLE`).

Publication :

| État / préf | Effet |
|---|---|
| new / active | allow si besoin AF2 |
| spaced | soft_reduce |
| dormant | dormant_block sauf réactivation documentée |
| auto_disable | hard_block |
| auto_enable | allow (réactivation manuelle) |

Réactivation : signaux contextuels (`evaluateReactivation`) ; **ne contourne pas** hard_block, éligibilité, couverture.

---

## C. Temporalité

- `filterEventsAsOf` / `rebuildProjections(..., { asOf })`
- Live UI : **pas** d’`asOf` (projections courantes)
- Relecture historique : `asOf` explicite
- Tests : futur / ancien / frontière / fusion après clear

---

## D. Exposition

Chaîne : évaluation → candidature → sélection → montage → **exposition observable** → interaction → réponse → vote.

Mécanisme UI : `FeedbackQuestionVisibility` (IntersectionObserver, threshold 0,15) + preuve `direct_interaction` (vote/réponse).  
`SELECTED` n’incrémente **pas** `exposures`.

---

## E. Contextualisation

`buildFeedbackContextKey` : `habitual` | `effort_need` | `tech_need` | `equipment_changed` | `new_exercise` | `session:*` — **sans invention** de matériel.

Démo : même question dormante en `effort_need`, publiable en `tech_need` / réactivable en `new_exercise` (profils D/G).

---

## F. Séquences longitudinales

`diagnostics/mafe-af3-1/longitudinal-profiles.json` + `profiles/A.json`…`J.json`.

Régénération : `node diagnostics/mafe-af3-1/generate-af31-pack.mjs`

---

## G. Intégrité

- Source de vérité : **events** ; projections reconstruites
- Votes : `payload.logicalKey` pour modify/clear ; legacy = 1 event = 1 vote
- `clearQuestionPreference` ≠ effacement mémoire apprise
- Merge : union par id + résolution logical votes (pas de résurrection d’annulation)
- Persistance : `sessionFeedbackMemoryDraft` → `useWorkoutData` → aggregate / cloud merge / export bundle — **câblage vérifié dans le code** ; round-trip IDB live **non rejoué** ici

---

## H. Performance

`diagnostics/mafe-af3-1/performance.json` (Node v24, win32) :

| Events | rebuild ms | select ms | append+rebuild 1 |
|---|---|---|---|
| 100 | 0,37 | 0,26 | 0,24 |
| 1 000 | 1,14 | 0,14 | 1,37 |
| 10 000 | 7,86 | 0,62 | 6,58 |
| 50 000 | 65,45 | 1,27 | 31,78 |

Pas de worker / nouvelle infra. Rebuild incrémental reporté si volumétrie réelle ≫ 50k events fréquents.

---

## I. Interface

- Panneau `FeedbackPreferencesPanel` (consultation / réactivation / retrait)
- Votes utility + désactivation inline conservés
- Capture : `diagnostics/mafe-af3-1/browser/feedback-prefs-panel.png`
- Détail : `BROWSER.md`

---

## J. Tests

Voir `TEST_RESULTS.md` — **173/173** passés.

---

## K. Décisions

| Choix | Alternative rejetée | Pourquoi |
|---|---|---|
| `dormant_block` | ↑ pénalité numérique | Mission : conséquence publication, pas seuil |
| `asOf` opt-in | Filtrer toujours sur decisionAt live | Casserait les votes de la séance en cours |
| logicalKey explicite | Toujours clé session | Compat fixtures multi-votes |
| Context keys minimales | Inférence matériel | Pas de donnée inventée |
| Prefs panel minimal | Refonte UX | Risque fonctionnel AF3, pas redesign |

**Fichiers modifiés / ajoutés (principaux) :**

- `src/utils/sessionFeedbackMemory.js`
- `src/utils/sessionFeedbackPersonalization.js`
- `src/utils/sessionFeedbackSelection.js`
- `src/utils/sessionFeedbackSelectionConfig.js`
- `src/components/SessionFeedback.jsx`
- `src/components/sessionFeedback/FeedbackQuestionVisibility.jsx`
- `src/components/sessionFeedback/FeedbackPreferencesPanel.jsx`
- `src/utils/__tests__/sessionFeedbackAf31.test.js`
- `diagnostics/mafe-af3-1/*`

---

## L. Verdict détaillé & AF4

- **Vérifié :** anomalies A.1–A.3, politique, temporalité moteur, contextes minimaux, perf, tests, packs A–J, panneau prefs affiché
- **Déclaré :** persistance aggregate/export (chemins existants AF3)
- **Non vérifié :** save/reload IndexedDB live, votes navigateur persistés, export/import UI
- **Préparé :** signal `computeProfileRelativeSignal` (baseline insuffisante → `implemented: false`)
- **Hors périmètre :** AF4, calibration statistique poussée, contextes exercice×type fins

### Conditions de passage à AF4

1. Validation externe de ce rapport / pack `mafe-af3-1`
2. Optionnel mais recommandé : clôturer parcours O save/reload sur env synthétique isolé (`BROWSER.md`)
3. Aucune reconstruction du moteur events/projections/prefs

**AF4 non commencé.**
