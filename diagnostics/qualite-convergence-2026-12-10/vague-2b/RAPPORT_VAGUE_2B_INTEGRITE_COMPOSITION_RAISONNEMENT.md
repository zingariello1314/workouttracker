# CONVERGENCE QUALITATIVE — VAGUE 2B

**Intégrité, cohérence des populations et fiabilité des raisonnements inter-créneaux**

Date : 2026-12-10  
HEAD : `3e8cf38fe1ad07ae8d6c296728f2867478cad0f9`  
Snapshot calcul : `a58e35de`  
Mission 3 : **non signée, non rouverte** · **aucun commit**

---

## Décision

| Gate | Verdict |
|---|---|
| **P0** | **GO** (intégrité + populations parallèles + traces cohérentes + prose qualifiée) |
| **P1 ciblé** | **PARTIAL → GO ciblé** sur Hyper / Tractions / Dips 30d ; Curl et horizons longs Dips encore PARTIAL |
| **P2** | **BACKLOG** inchangé |
| Intégrité globale | **PASS** (`integrityOk=true`, divergences 0) |
| Composition inter-créneaux | **PASS** (populations alignées titre/corps/OV) |
| Traces | **cohérentes** (classificateur partagé) |
| Rejeu 8 horizons | **exécuté** |

---

## 1. Intégrité (`integrityOk=false` → `true`)

### Cause exacte

`validateAnalyticalAudit` / `validateCardClaimConsistency` échouaient sur **16** `card_claim_divergence`, toutes sur `disc_composed_parallel_trajectories`.

Exemple Vague 2 :

- `slotWindowTotal:ex:503` carte **48** vs claim **192**
- Même id d’observedValue pour des agrégations incompatibles (moyenne/séance vs total de fenêtre)
- Plusieurs cartes du **même sujet de stockage** dans un cluster → OV dupliqués / indices narratifs décalés

`reconciledStrict=true` sur les dossiers période mesure la **publication locale** (prio/réserve/registre), pas la cohérence globale carte↔claim. Les deux contrôles ont des périmètres distincts ; l’échec global n’était **pas cosmétique**.

### Correctifs

1. Déduplication des membres du cluster **par sujet de stockage** (occurrence unique).
2. `sessionTotals` relus depuis le **snapshot** (autorité), sans conserver des totaux producteurs incomplets.
3. ObservedValues à ids uniques + `aggregation` / `population` / `unit` explicites (`habitualModalLevel`, `slotMeanPerSession:…`, `slotWindowTotal:…`).
4. Narration habituelle/stabilité : **niveau par séance** uniquement ; totaux de fenêtre étiquetés comme tels hors thèse habituelle.

### Preuve

`INTEGRITY_DIAGNOSTIC.json` · `ANALYTICAL_AUDIT.validation.json` :

- `integrityOk: true`
- `divergences: 0`
- `schemaOk: true`
- 805 cartes / 805 claims

---

## 2. Composition inter-créneaux

### Hyperextension (après)

Titre 7d/30d/3m :

> Hyperextension : niveau habituel 48 reps, 2 exceptions sur **18 séances**

Corps :

> Sur **18 séances au total (10+8 sur les créneaux)** … 16 restent à 48 … exceptions 2026-11-23, 2026-12-07 (24/24).

Populations cohérentes : union 18 = 10 + 8 ; modal 48 ; exceptions localisées. Pas de « 10 séances » ambiguës ni mélange total/moyenne.

### Dips

- **30d** : stabilité 48 sur les deux créneaux, **4+2** séances, narration en reps/séance.
- **3m** : titres « deux occurrences distinctes » ; corps avec **totaux de fenêtre** 528 vs 48 explicitement étiquetés (plus de juxtaposition 48/528/41,5 sans portée).

### Tractions pronation

- **30d** : stabilité 20 sur les deux créneaux, **2+2**, les deux occurrences chiffrées.
- Test négatif unitaire : occurrence non chiffrée → **pas** de titre « sur les deux créneaux ».

### Contrat population

Voir `POPULATION_CONTRACT_CHECKS.json`. Invariants respectés sur les cartes composées examinées : total ≠ moyenne ; N d’une occurrence ≠ union ; pas de stabilité commune sans les deux créneaux quantifiés.

---

## 3. Traces de raisonnement

### Contradiction Vague 2

`never_tested` classé à tort `executed_with_result` (regex `/tested/` matchait `never_tested`).

### Correctif

Module partagé `src/utils/sport/evaluation/underexplorationClassify.js` utilisé par le rejeu.

Sur 7d (`REASONING_TRACE_RECONCILIATION.json`) :

| Relation | raw | classification |
|---|---|---|
| session_x_cycle | never_tested | mechanism_absent_or_trigger_not_reached |
| prescribed_x_realized | never_tested | mechanism_absent_or_trigger_not_reached |
| load_x_sets_x_reps | never_tested | mechanism_absent_or_trigger_not_reached |
| exercise_x_session | tested_with_candidate | executed_with_result |

`hypothesisTrace` reste `null` : pas de remplissage artificiel. `methodExecuted` = kinds candidats, **≠** journal d’hypothèses formelles.

**Décision P1 relations** : gaps **réels** (pas d’assemblage). Ne pas ajouter de producteurs dans 2B ; dossier d’intégration ciblée reporté après stabilisation.

---

## 4. Prose (12 findings) et validateurs

Export : `SEMANTIC_AND_PROSE_ISSUES.json`.

| Type | Exemples | Traitement |
|---|---|---|
| technical_leak `streak` / `pushPull` | kinds rhythm/pushPull | **Qualifiés** : souvent faux positifs non user-facing |
| overclaim sommeil | seuil personnel / échantillon | Conservé comme signal réel (carte d’abstention) |
| « dans de tes jambes » | possessif + dans | **Corrigé** (templates + polish `dans de tes` → `dans tes`) |

Population metrics : **49 pass / 0 fail / 756 not_evaluated** — absences surtout « triple numérique non stampé », pas échecs cachés. Priorité maintenue sur les analyses composées (couvertes via OV + integrity).

---

## 5. Holdouts requalifiés

| Cas | Identité | Population | Thèse | Verdict 2B |
|---|---|---|---|---|
| Curl | GO | GO ciblé | PARTIAL | **PARTIAL** |
| Dips | GO | GO 30d / PARTIAL longs | PARTIAL | **PARTIAL** |
| Tractions | GO | GO | GO si les deux quantifiés | **GO ciblé** |
| Hyperextension | GO | GO 10+8 | GO habituel+exceptions | **GO ciblé** |

Détail : `HOLDOUT_REEVALUATION.json`.

---

## 6. Tests

| Suite | Résultat |
|---|---|
| `qualiteConvergenceP0P1.test.js` | **11/11 PASS** (dont OV uniques, cas négatif tractions, classify never_tested) |
| Rejeu 8 horizons Node | exécuté · `integrityOk=true` |
| DOM navigateur | **non exécuté** |

---

## 7. Fichiers

`diagnostics/qualite-convergence-2026-12-10/vague-2b/`

- `RAPPORT_VAGUE_2B_INTEGRITE_COMPOSITION_RAISONNEMENT.md`
- `INTEGRITY_DIAGNOSTIC.json`
- `PARALLEL_TRAJECTORIES_BEFORE_AFTER.json`
- `POPULATION_CONTRACT_CHECKS.json`
- `REASONING_TRACE_RECONCILIATION.json`
- `HOLDOUT_REEVALUATION.json`
- `SEMANTIC_AND_PROSE_ISSUES.json`
- `EIGHT_PERIOD_FINAL_SUMMARY.json`
- `OPEN_ISSUES.json`
- `SUMMARY.json` · `ANALYTICAL_AUDIT.json` · pack `chatgpt-pack/`

### Code modifié

- `parallelTrajectoryComposition.js` — populations / dédup / OV / narration
- `underexplorationClassify.js` — **nouveau** classificateur partagé
- `recapPeriodDetectDiscoveries.js` / `recapEditorialPolish.js` — possessif
- tests `qualiteConvergenceP0P1.test.js`

---

## 8. Restitution finale

**CONVERGENCE QUALITATIVE — VAGUE 2B**

- **P0** : **GO**
- **P1 ciblé** : **PARTIAL** (GO ciblé Hyper/Tractions/Dips-30d ; Curl et Dips longs PARTIAL)
- **Intégrité globale** : **PASS** (cause : OV parallèles ; corrigée)
- **Composition inter-créneaux** : **PASS**
- **Traces** : **cohérentes**
- **Holdouts** : Curl PARTIAL · Dips PARTIAL · Tractions GO ciblé · Hyper GO ciblé
- **Rejeu huit horizons** : **exécuté**
- **Différences** : vs UI `52cff6af` toujours observationnelles ; vs Vague 2 `a58e35de` contrôlée
- **Tests non exécutés** : DOM navigateur
- **Réserves acceptables** : DOM ; relations never_tested documentées ; not_evaluated population résiduel ; fuites prose techniques qualifiées
- **Défauts bloquants** : **aucun** pour clôturer la fiabilité des raisonnements déjà implémentés
- **Prochaine décision** : intégrer `prescribed_x_realized` / `load_x_sets_x_reps` / `session_x_cycle` **seulement** avec diagnostic métier + tests ±, sans rouvrir M3

**Objectif atteint pour 2B** : consolider le raisonnement inter-créneaux (chiffres démontrables jusqu’au texte) avant d’étendre le répertoire de relations.
