# P7 — Ouverture officielle · Vertical v1

**Décision :** GO P7  
**Base :** `p6-sovereign-v39` (contrats P6 inchangés)  
**Édition courante :** `editorial=p7-open-v1` · `p7=implications-regularity-projection-v1`  
**P8 :** non ouverte · **Git :** aucun commit

Spécification lue : `docs/analyse/analysenginev3/Analyse spec complete (1).md` §11, §13 (P7), §20.

---

## 1. État des exigences P7

| Exigence spec | Statut v1 |
|---|---|
| `SportingKnowledgeRule` versionnées | **Couvert** (4 règles initiales) |
| `recovery_context` complet | **Partiel** (outlier / régularité seulement ; pas le ledger musculaire complet) |
| Politique de conseils (rares, contextualisés) | **Couvert** sur parcours A/B ; abstention si non utile |
| Projections de pratique (type A) | **Couvert** |
| Scénarios de réorganisation (type B) | **Absent** (hors tranche v1) |
| Évolution de performance (type C) | **Interdit / non livré** (conforme) |
| Tolérance adaptative personnalisée | **Couvert** (cas A–E) |
| Intégration onglet Analyses | **Couvert** (`metrics.p7` + `P7ImplicationBlock`) |
| Objectif utilisateur connu | **Non inventé** (aucune règle n’en suppose un) |

---

## 2. Code intégré

| Module | Rôle |
|---|---|
| `sportingKnowledgeRules.js` | Registre versionné (permis / interdits / limites) |
| `p7SportingLayer.js` | Parcours A/B/C + `applyP7Layer` + `buildP7ActionabilityFromDiscoveries` |
| `recapPeriodDiscoveries.js` | Branche `p7Layer` après polish, avant sélection |
| `p6Pipeline.js` | `p7Prep` rempli depuis les découvertes enrichies |
| `conclusionHierarchyContract.js` | Fallback prep aligné P7 |
| `analysisEdition.js` | `p7-open-v1` |
| `P7ImplicationBlock.jsx` | UI distincte du constat P6 |
| `RecapAnalyseView.jsx` | Consomme `card.metrics.p7` |

---

## 3. Trois parcours fonctionnels

### A — Implication volume fréquence / contenu
- Entrée : `disc_composed_volume_decomp` / `volume_freq_content`
- Règle : `sk.volume_freq_not_capacity`
- Sortie : implication + orientation « formats comparables »
- Abstention si décomposition non informative

### B — Régularité adaptative
- Entrée : `buildAthleteTrainingIdentity`
- Cas A isolé · B dérive vs routine stable · C variabilité · D programme · E données insuffisantes / pas de preuve de séance prévue
- Carte éventuelle : `disc_p7_adaptive_regularity`

### C — Projection conditionnelle de pratique
- Scénario déterministe : `meanPerWeek × horizon/7`
- Hypothèses explicites · `uncertaintyStatus: deterministic_scenario`
- Carte : `disc_p7_practice_projection` (week/month)
- Abstention si identité non prête ou trop variable

---

## 4. Exemples de conclusions

| Entrée | Sortie | Limite |
|---|---|---|
| +2130 freq / −490 contenu | Hausse ≠ capacité par séance | Pas d’hypertrophie affirmée |
| Routine 4±0,3 → 1,5/sem | Écart inhabituel (cas B) | Pas de moralisation |
| Routine 3±1,4 | Creux cohérent (cas C) | Pas d’alerte |
| Identité non prête | Abstention | Pas de seuil universel |
| 3,5 séances/sem × 28 j | ≈14 journées si le rythme tient | Pas de gain musculaire |

---

## 5. Généralisation

Tests synthétiques (ids/dates génériques) dans `p7VerticalOpen.test.js` — indépendants de l’historique nov. 2026.

---

## 6. Tests exécutés

| Suite | Résultat |
|---|---|
| `p7VerticalOpen.test.js` | **17/17 PASS** |
| `P7ImplicationBlock.test.jsx` | **3/3 PASS** |
| `postP6V39Coherence` + v38 ranking/recipe | **PASS** (édition `p7-open-v1`) |

---

## 7. Branchement UI

| Preuve | Statut |
|---|---|
| React (`P7ImplicationBlock.test.jsx`) | Exécuté en vitest/jsdom |
| Observation navigateur Chrome | **Non faite dans cette passe** — à valider chez toi |

Repères DOM : `[data-p7-block]`, `[data-p7-toggle]`.

---

## 8. Limites & plan de clôture P7 (fini)

### Restant pour clôturer P7 (pas une série de missions)
1. Étendre le registre (~20 règles spec) avec revue `validUntil`.
2. `recovery_context` musculaire (espacé / rapproché / reprise) branché sur le ledger d’exposition.
3. Scénarios de programmation (type B) : 1 vs 2 expositions famille.
4. Arbitrage multi-conseils (§11.2) quand plusieurs implications coexistent.
5. Objectif utilisateur **explicitement stocké** → débloquer formulations « susceptible de soutenir ton objectif » sans invention.
6. Recette visuelle navigateur + jeux A/B/C de projection.

### Condition de clôture P7
- Les cinq familles de conseils ont au moins un parcours tracé **ou** un motif d’abstention documenté.
- Aucune projection présentée comme constat.
- Recette navigateur verte sur 8 horizons sans regression P6.
- Registre ≥ règles critiques hypertrophy/strength/recovery/adherence/progression avec `reviewedAt`.

### Hors scope
- P8 recalcul dynamique  
- Diagnostic P6 / Mission 38  
- Commit Git sans autorisation
