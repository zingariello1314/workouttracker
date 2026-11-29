# P7 — Tranche 2 fonctionnelle

**Base :** `p7-open-v1` → **édition :** `p7-open-v2` (`p7=recovery-scenario-arbitration-v2`)  
**P6 clôturée · P7 ouverte · P8 non ouverte · aucun commit**

Spécification : `Analyse spec complete (1).md` §11.2–11.8, §13 P7, §20.

---

## 1. Modules développés et branchés

| Module | Rôle |
|---|---|
| `p7RecoveryContext.js` | Collecte expositions primaires / groupe, `recovery_context`, implication |
| `p7ProgramScenarios.js` | Scénario type B : 1× vs 2× expositions/semaine (famille) |
| `p7AdviceArbitration.js` | Arbitrage multi-conseils §11.2 |
| `sportingKnowledgeRules.js` | +4 règles actives + backlog documenté |
| `p7SportingLayer.js` | Intègre A/B/C dans `applyP7Layer` + `p7Prep.arbitration` |
| `recapPeriodDiscoveries.js` | Passe `userObjective`, flags programme |
| `P7ImplicationBlock.jsx` | Affiche scénarios, conditions, limites, arbitrage |
| `RecapAnalyseView.jsx` | Motifs recovery / scénario programme |

---

## 2. Parcours livrés

### A — `recovery_context`
Kinds : `closely_reexposed` · `spaced_habitual` · `return_after_unusual_gap` · `frequency_changing` · `insufficient_data`.

- Carte : `disc_p7_recovery_context` si informatif.
- Homonymes : storageId distincts dans les lignes.
- **Interdit :** « muscle récupéré / non récupéré », fatigue diagnostiquée.

### B — Scénario programmation 1× vs 2×
Couches séparées : programme documenté · pratique observée · scénario hypothétique · conditions · limites.

- Carte : `disc_p7_program_frequency_scenario`
- Abstention si &lt;3 expositions, rythme hors zone, ou données insuffisantes.
- Programme non reconstructible ⇒ comparaison sur pratique seule.

### C — Arbitrage multi-conseils
- Déduplique, lie même phénomène, détecte tensions progression↔recovery.
- Bilan unifié si conflit même sujet ; masque advice redondants **sans supprimer** les cartes P6.
- Pas de quota fixe ; pas de priorité universelle de domaine ; objectif seulement s’il est fourni.

---

## 3. Exemples de sorties

| Cas | Sortie |
|---|---|
| Back à J+2 après habitude ~7 j. | Implication réexposition courte + orientation recovery prudente |
| Gap 29 j. vs médiane 7 | Reprise après intervalle inhabituel |
| ~1×/sem. observé, horizon 6 sem. | 1× → 6 occasions · 2× → 12 · « pas une garantie de muscle » |
| Deux advice progression identiques | Une seule publiée |
| Progression + recovery même groupe | `arbitrated_tension` / bilan unifié |
| Aucun advice | Abstention `no_advice_candidates` |

---

## 4. Conditions d’abstention (sélection)

- Recovery : &lt;2 expositions ; aucun kind actionnable.
- Scénario : observations insuffisantes ; rythme hors 1×/2× ; règle indisponible.
- Arbitrage : aucun candidat ; preuves trop faibles.
- Objectif utilisateur : **jamais inventé**.

---

## 5. Registre sportif (D)

**Actives (8) :** volume_freq_not_capacity · adaptive_regularity · practice_continuity_projection · outlier_session · **recovery_context_exposure** · **program_family_frequency_scenario** · **exposure_occasions_not_hypertrophy** · **load_increase_comparable_format**.

**Backlog documenté (non activé) :** séries multi-semaines hypertrophie · nutrition rappel · omission couverture · (interdiction perf linéaire déjà couverte).

Pas de quota artificiel de 20 règles.

---

## 6. Tests exécutés

| Suite | Résultat |
|---|---|
| `p7Tranche2Functional.test.js` | **14/14 PASS** |
| `p7VerticalOpen.test.js` | **17/17 PASS** |
| `P7ImplicationBlock.test.jsx` | **3/3 PASS** |
| `postP6V39Coherence.test.js` | **11/11 PASS** |

---

## 7. Branchement UI

| Preuve | Statut |
|---|---|
| React `P7ImplicationBlock` (scénarios, `data-p7-*`) | **PASS** vitest/jsdom |
| Observation navigateur Chrome utilisateur | **Non faite** |

Repères : `data-p7-block`, `data-p7-recovery`, `data-p7-scenarios`, `data-p7-arbitration`, `data-p7-advice-suppressed`.

---

## 8. Spec encore non couverte / état P7

| Exigence | Après tranche 2 |
|---|---|
| recovery_context | **Couvert** (ledger expositions primaires) |
| Scénarios type B 1×/2× | **Couvert** (premier vertical) |
| Arbitrage §11.2 | **Couvert** |
| Registre familles critiques | **Partiel** (8 actives + backlog) |
| Objectif utilisateur stocké → formulations hypertrophie | **Absent** (nécessite donnée produit) |
| Scénarios réorganisation famille omise | **Absent** |
| recovery_context sur ledger séries multi-groupes enrichi | **Partiel** (primary only) |
| Recette Chrome 8 horizons | **Non faite** |

### Avancement P7
Tranche 1 (implication / régularité / projection pratique) + **tranche 2** (recovery / scénario programme / arbitrage) = **socle P7 fonctionnel démontrable**.

### Pour clôturer P7 (plan fini, inchangé dans l’esprit)
1. Objectif sportif explicitement stocké → débloquer formulations « susceptible de soutenir… ».
2. 1–2 règles backlog réellement branchées (séries / couverture) si données fiables.
3. Recette navigateur 8 horizons sans regression P6.
4. Vérifier familles de conseils : continuity ✓ · progression ✓ · recovery ✓ · coverage (partiel/backlog) · nutrition (abstention documentée sans objectif).

**P8 non ouverte. Aucun commit.**
