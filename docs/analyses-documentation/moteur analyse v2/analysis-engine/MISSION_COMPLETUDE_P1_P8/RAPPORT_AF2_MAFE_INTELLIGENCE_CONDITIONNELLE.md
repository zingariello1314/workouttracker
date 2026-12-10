# RAPPORT AF2 — MAFE Intelligence conditionnelle

**Date :** 2026-12-09 (complément porte : 2026-12-10)  
**Lot :** AF2 uniquement  
**Révision :** `AF2-validation-2026-12-10`  
**Commit :** aucun  
**Verdict :** **GO AF2 technique confirmé** — voir `RAPPORT_AF2_COMPLEMENT_VALIDATION_PORTE.md`  
(sous réserves IndexedDB navigateur live + évaluation qualitative externe ; AF3 interdite)

Diagnostics : `diagnostics/mafe-af2/`  
Traces : `diagnostics/mafe-af2/selection-traces.json`  
Matrice règles : `diagnostics/mafe-af2/rules-matrix.json`  
Pack externe : `diagnostics/mafe-af2/chatgpt-pack/`

---

## A. Clôture des réserves AF1

Voir `diagnostics/mafe-af2/AF1_GATE_CLOSURE.md` et `diagnostics/mafe-af1/AF1_GATE_STATUS.md`.

| Garantie | Statut |
|----------|--------|
| Unlock + Feedback rapide AF1 live | OK (sans sauvegarde compte perso) |
| UI 6 dimensions AF1 | OK |
| Tombstones / anti-résurrection | OK (tests) |
| Occurrences multiples | OK (tests) |
| Export merge `sessionFeedbacks` | OK (tests) |
| Save → reload IndexedDB live | **Non** (volontairement non écrit sur compte perso) |
| Export/import live | **Non** |

Porte AF1 jugée **suffisante** pour livrer AF2 ; persistance live reste à valider sur profil isolé.

---

## B. Architecture réelle

### Pipeline centralisé
`selectFeedbackQuestions` (`src/utils/sessionFeedbackSelection.js`) :

1. Normalisation contexte (answers, sport, assessments, budget, previouslySelected)
2. Couverture AF2 (`collectAf2Coverage`)
3. Besoins sémantiques (`detectSemanticNeeds`)
4. Éligibilité (`assessEligibility`)
5. Couverture / pertinence / coût
6. Candidats
7. Stabilité (`previouslySelectedIds`)
8. Redondance (groupes + 1/famille)
9. Budget (`BUDGET_DEFAULT=2`, `BUDGET_MAX=3`)
10. Publication + traces explicatives
11. Patch inapplicabilité (`computeInapplicablePatch`)

### Modules
| Fichier | Rôle |
|---------|------|
| `sessionFeedbackSelection.js` | Moteur AF2 pur |
| `sessionFeedbackSelectionConfig.js` | Seuils, décisions, redondance, hooks AF3 no-op |
| `sessionFeedbackConditional.js` | v1 conservé + `collectCoverageTags` réutilisé |
| `SessionFeedback.jsx` | Consomme `selectFeedbackQuestions` ; stabilité ; filtre douleur UI |

### Contrats résultat
- `selected`, `rejected`, `ineligible`, `covered`, `traces`, `needs`, `coverageTags`, `budget`, `inapplicablePatch`, `exerciseHints`, `af3Interface`
- Adaptateur `selectConditionalQuestionsAf2` pour forme v1

### Opérationnel vs préparé
| Opérationnel AF2 | Préparé AF3 (no-op) |
|------------------|---------------------|
| Éligibilité, besoins, coverage, redondance, budget, stabilité, inapplicabilité brouillon | `resolvePreference`, `relevanceAdjust`, `presentationMemory` |

Pas de LLM, pas de mémoire persistée, pas de XP.

---

## C. Catalogue

Aucune nouvelle question catalogue créée pour AF2.  
Aucune question future AF1 (`enabled:false`) activée automatiquement.

Questions **consommées** par le moteur (déjà enabled AF1 / existantes) :
`technique_limiter`, `technique_sacrificed`, `technique_maintained`, `execution_hard_exercises`, `effort_demand_reason`, `low_energy_reason`, `dissatisfaction_reason`, `main_satisfaction`, `main_regret`, `concentration_maintained`, `pain_intensity`, `pain_effect`, `session_partial_status`, `adaptation_reason`, `intent_blocker`.

UI : précisions douleur restent dans le bloc rapide dédié ; filtrées du bandeau « Questions contextuelles » pour éviter le doublon.

---

## D. Règles (synthèse)

Détail : `diagnostics/mafe-af2/rules-matrix.json`.

### Déclencheurs (exemples)
- Exécution ≤4 → limiter / dégradation technique
- Exécution ≥8 + effort ≥8 → maintien technique (contextual)
- Effort ≥8 → cause d’effort (si limiter inconnu)
- Énergie ≤3 → `low_energy_reason`
- Énergie basse + note perso haute → `main_satisfaction`
- Expérience haute + note perso basse → `main_regret`
- Douleur `yes` → intensité / effet éligibles
- Partiel vs plan **connu** → `session_partial_status`
- Adaptation déclarée → `adaptation_reason`

### Éligibilité
Douleur absente/declined → précisions inéligibles.  
Questions exercice sans exercices enregistrés → inéligibles.  
`hard_block` AF3 → inéligible.  
Déjà répondu / declined / not_applicable → non reposé.

### Couverture
Tags enrichis (AF1 + assessments exercices) ; besoins non réémis si information déjà connue.

### Pertinence
Scores force : strong 72 / moderate 52 / contextual 40 ; coût réponse ; boosts relatifs (limiter technique, partiel).  
`MIN_RELEVANCE = 35`.

### Redondance
Groupes `REDUNDANCY_GROUPS` + une question par `family` (sauf stabilité).

### Limites affichées
Toujours liées au besoin (`limits`) — pas de conclusion causale forcée.

---

## E. Diagnostics de sélection

20 scénarios synthétiques dans `selection-traces.json` (groupes A–E + QUAL).

Exemples :
- **A1** ordinaire satisfaisante → `selected: []`
- **B3** exécution faible + effort élevé → `technique_limiter` (effort_demand écarté redondant)
- **C1** énergie basse + note haute → `low_energy_reason` + `main_satisfaction`
- **D5** douleur annulée → `inapplicablePatch` sur précisions
- **E budget 1** → 1 sélection + rejets budget/redondance

---

## F. Évaluation qualitative

Pack externe sans verdict prérempli : `diagnostics/mafe-af2/chatgpt-pack/external-eval-pack.json` (8 scénarios).

### Auto-évaluation technique (non substitut du pack externe)
| Point | Observation |
|-------|-------------|
| Capacité à ne rien demander | OK (A1 / Q1) |
| Multi-dimensions | OK (C1, B3) |
| Redondance limiter | OK |
| Douleur sans diagnostic | OK (limites) |
| Lacunes | Pas de besoin dédié « énergie haute + note basse » ; concentration faible + exécution haute volontairement non liée |

Cas ambigus documentés dans `rules-matrix.json` → `knownGaps`.

---

## G. Tests

### Commandes
```
npx vitest run src/utils/__tests__/sessionFeedback*.test.js
npx vitest run src/components/__tests__/SessionFeedback.test.jsx
npx vitest run src/components/__tests__/SessionFeedbackAf1.ui.test.jsx
```

### Résultats (2026-12-09)
| Suite | Tests |
|-------|------:|
| sessionFeedbackAf2 | 32 |
| sessionFeedbackAf1 | 21 |
| sessionFeedbackAf1Gate | 6 |
| sessionFeedbackCatalog | 30 |
| sessionFeedbackConditional | 11 |
| sessionFeedbackOffer | 10 |
| sessionFeedbackSportContext | 4 |
| sessionFeedbackUtils | 6 |
| sessionFeedbackSchema | 8 |
| sessionFeedbackSessionSummary | 4 |
| SessionFeedback.test.jsx | 6 |
| SessionFeedbackAf1.ui.test.jsx | 2 |
| **Total** | **140** |

Tous **PASS** (exécutés par lots ; UI séparée pour éviter timeout shell).

### Propriétés couvertes
Déterminisme, budget 0/1/max, éligibilité douleur, inapplicabilité, redondance, stabilité, hooks AF3 soft/hard, scénarios A–D, non-régression AF1 UI.

### Non exécutés
- E2E Playwright save/reload IndexedDB live
- Évaluation qualitative humaine externe

---

## H. Navigateur

| Preuve | Statut |
|--------|--------|
| Unlock | Action utilisateur / re-clic après reload |
| Ouverture Feedback AF1 | OK |
| Apparition contextuelle AF2 | OK tests UI (partiel vs plan) ; live effort→contextuel non re-capturé (Unlock instable en fin de session) |
| Absence de question inutile | OK tests A1 |
| Inapplicabilité douleur | OK code + tests (pas de save live) |
| Stabilité engaged ids | OK (fix boucle infinie `engagedConditionalIds`) |
| Sauvegarde / réouverture live | **Non** (compte perso protégé) |

Ne pas présenter les tests unitaires comme preuve IndexedDB live.

---

## I. Performance

| Mesure | Protocole | Résultat |
|--------|-----------|----------|
| `selectFeedbackQuestions` pur (Node) | 500 appels, scénario multi-besoins budget 2 | ~0,20 ms / appel (total ~100 ms) |
| Interactions UI live chronométrées | Non instrumentées | Non collectées |

Environnement : Windows, Node local, pas de profiling navigateur.

---

## J. Modifications techniques

### Créés
- `src/utils/sessionFeedbackSelection.js`
- `src/utils/sessionFeedbackSelectionConfig.js`
- `src/utils/__tests__/sessionFeedbackAf2.test.js`
- `diagnostics/mafe-af2/**`
- ce rapport

### Modifiés
- `src/components/SessionFeedback.jsx` — branchement AF2, stabilité, filtre douleur, fix boucle `engagedConditionalIds`

### Non touchés (volontairement)
- Mémoire AF3, follow-ups AF4, score Momentum AF5, XP, LLM

---

## K. Risques & suites

1. Unlock instable après reload → re-clic manuel parfois nécessaire.
2. IndexedDB live non prouvée sur compte perso.
3. Pack qual externe à faire juger hors équipe.
4. AF3 pourra consommer `af3Interface` sans changer le pipeline.

---

## L. Verdict final

| | |
|--|--|
| **Verdict** | **GO AF2 technique** |
| Garanties démontrées | Pipeline pur + traces ; budget/redondance/stabilité ; inapplicabilité douleur ; UI branchée ; 140 tests Feedback |
| Garanties déclarées | Hooks AF3 prêts ; pas d’activation questions futures |
| Non vérifiées | Save/reload IndexedDB live ; jugement qualitatif externe complet |
| Blocages AF3 | Aucun technique bloquant ; attendre validation humaine AF2 |
| Commit | **Aucun** |

**Ne pas démarrer AF3 sans validation.**
