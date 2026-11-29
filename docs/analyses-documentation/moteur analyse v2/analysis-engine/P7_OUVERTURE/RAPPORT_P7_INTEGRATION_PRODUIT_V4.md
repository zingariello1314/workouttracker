# P7 — Intégration produit et convergence fonctionnelle (v4)

**Édition :** `p7-open-v4` · `p7: product-integration-v4`  
**Base :** `p7-open-v3` (conservée, non régressive)  
**Statut :** P7 ouverte · P6 clôturée · P8 non ouverte · **aucun commit**  
**Document conceptuel :** `Texte_coll__6_.txt` (réattaché) — nuances vérifiées, 18 scénarios non codés en dur.

---

## A — Branchement réel

### Chaîne complète

```text
snapshot (workoutData)
  ├─ calendarDayPlanSnapshots (+ isPlanCompareEligible)
  ├─ checkedExercises / reps / endurance
  ├─ dailyVariations (reports documentés)
  ├─ sessionFeedbacks (difficulté / douleur / notes)
  └─ trainingPrefs.sportObjective
        ↓
buildBehavioralContextFromProduct
        ↓
qualifyCalendarEvent (contrat existant)
        ↓
behavioralContext → applyP7Layer
        ↓
arbitrage (+ obsoleteCodes mémoire)
        ↓
buildPeriodDiscoveryBundle → UI Analyses (P7ImplicationBlock)
```

### Modules

| Rôle | Fichier |
|---|---|
| Adaptateur produit | `p7BehavioralContextFromProduct.js` |
| Objectif Analyses | `p7SportObjective.js` + Settings + `WorkoutContext.setSportObjectivePrefs` |
| Continuité épisode | `p7BehavioralEpisodeMemory.js` → `analyticalMemory` (pas de 2ᵉ store) |
| Nutrition | `p7NutritionImplication.js` |
| Branchement | `recapPeriodDiscoveries.js` (`p7BehavioralAdapter`) |
| Règles +2 | `sk.plan_proof_before_miss_claim`, `sk.nutrition_coverage_abstention` |

### Qualification fiable vs non

| Source | Qualification absence confirmée ? |
|---|---|
| Snapshot frozen **compare-eligible** + journée clôturée + 0 enregistrement | Oui |
| Snapshot provisional / live / non eligible | Non (`CURRENT_ONLY` / unknown) |
| Aucun snapshot | Non — fréquence enregistrée seule éventuelle |
| `dailyVariations.postponed` + réalisation | Report réalisé, pas absence nette |
| Programme actuel seul | Ne réécrit pas le passé |

---

## B — Cas comportementaux (pipeline produit)

| Test | Preuve | Résultat |
|---|---|---|
| 1 Interruption avec preuve | frozen plan + misses | `behavioralAttached` |
| 2 Vide sans preuve | pas de snapshots | `plannedMissEvidence=false`, aucune absence inventée |
| 3 Report réalisé | `dailyVariations` | `hasPostponedRealized`, pas miss |
| 4 Changement de programme | `programChanged` | cas D régularité |
| 5 Reprise / obsolescence | mémoire épisode | emergence → aggravation → `resolved_resume` |
| 6 Historiques (socle) | adaptateur + v3 A | épisode + qualifications |
| 7 Objectif | `trainingPrefs` | connu / inconnu / quiz confirmé seulement |
| 8 Bundle 30d | `buildPeriodDiscoveryBundle` | `p7.meta.productBehavioral` sans injection manuelle |

Parcours A–F v3 restent valides ; v4 les alimente depuis les sources Momentum.

---

## C — Objectifs

- Persistance : `trainingPrefs.sportObjective` `{ value, disabled, appliedAt, source }`
- Option : `useQuizGoalAsSportObjective` (confirmation explicite)
- UI : Paramètres → « Objectif sportif (Analyses) » (`data-p7-sport-objective`)
- Consommation : `resolveSportObjective` → `userObjective` dans `applyP7Layer` / normalité stratégique
- **Jamais** déduit du programme ou du physique
- Absence d’objectif : analyses non cassées (`objective_absent`)

---

## D — Mémoire

Exemple démontré (tests) :

1. Jour 1 — `emergence` (1 absence confirmée)  
2. Jour 3–5 — `aggravation` (3 absences)  
3. Reprise — `resolved_resume` + `obsoleteAdviceCodes`  
4. Arbitrage déclasse prolongation / reprise urgente  

Store : `analyticalMemory.phenomena` / `publications` — **aucune** mémoire concurrente.

Pas de causalité « grâce à la recommandation ».

---

## E — Nutrition et couverture

| Situation | Décision |
|---|---|
| Aucune source | Abstention `nutrition_sources_absent` |
| Coches de plan ≥ 3 j. | Implication d’adhésion au plan **sans** macros / carences |
| Quantités présentes non calibrées | Abstention `nutrition_quantities_unparsed_for_p7` |
| Carence inventée | **Interdite** (règle + tests) |

Abstentions classées : `aucune_donnee` · `plan_historique_absent` · `aucune_conclusion_justifiee` · `observation_insuffisante` · `donnees_partielles`.

---

## F — Arbitrage

Conservé v2 + enrichi :

- Redondants → dédup  
- Tension progression/recovery → bilan unifié  
- Obsolètes (reprise / codes mémoire) → déclassés  
- Santé → bloque intensification  
- Charge déjà intensifiée → conditionnel  

P6 non supprimée.

---

## G — Huit horizons

| Contrôle | Statut |
|---|---|
| `voiceKey` week/month/today pilote P7 | Démontré code + tests bundle 30d |
| Pas 8 clones artificiels du même conseil | Conservé (sélection éditoriale existante) |
| Recette navigateur Chrome 8 périodes | **Non exécutée** (environnement / Chrome perso absent) |
| Observation UI Settings objectif | Code branché ; pas de capture navigateur ce tour |

---

## H — Non-régression

| Suite | Résultat |
|---|---|
| `p7ProductIntegration.test.js` | **12 PASS** |
| `p7BehavioralIntelligence.test.js` | **18 PASS** |
| `p7Tranche2Functional.test.js` | **14 PASS** |
| `p7VerticalOpen.test.js` | **17 PASS** |
| `P7ImplicationBlock.test.jsx` | **4 PASS** |
| **Total ciblé** | **65 PASS** |

Navigateur Chrome personnel : **non fourni / non déclaré**.

---

## I — Décision (exigences P7)

| Exigence | État |
|---|---|
| Implications sportives v1 | **Démontré** |
| Régularité adaptative | **Démontré** |
| Projections conditionnelles | **Démontré** |
| recovery_context | **Démontré** |
| Scénarios 1×/2× + contrefactuels | **Démontré** |
| Arbitrage multi-conseils | **Démontré** |
| Qualification + empreinte + A–F | **Démontré** |
| Calendrier → behavioralContext auto | **Démontré** (pipeline) |
| Objectif stocké + UI | **Démontré** |
| Mémoire épisode multi-jours | **Démontré** (store existant) |
| Couverture / abstentions classées | **Démontré** |
| Nutrition | **Abstention justifiée** (+ coche plan prudente) |
| Registre (10 règles actives) | **Démontré** / backlog réduit |
| Recette Chrome 8 horizons | **Non démontré** |
| Macronutriments calibrés | **Hors périmètre** / backlog |
| Probabilités de prolongation calibrées | **Hors périmètre** (volontaire) |

---

## Évaluation de clôture

**P7 dispose désormais des garanties essentielles d’intégration produit** (chaîne données → qualification → raisonnement → publication, objectifs, mémoire, abstentions nutrition/couverture) **pour être clôturée après une validation produit navigateur ciblée**.

### Obstacles précis restants avant clôture explicite

1. **Recette UI réelle** sur les 8 horizons (Chrome / app) — non faite ici.  
2. **Nutrition quantitative** : reste en backlog tant qu’aucune règle calibrée n’existe.  

Persistance mémoire : `analyticalMemoryOut` du bundle inclut désormais l’épisode comportemental P7 et emprunte le chemin existant `memoryUpdate` → `saveAnalyticalMemory` (Worker / Recap).

Aucun de ces points n’exige une nouvelle campagne de conception théorique ni un 4ᵉ moteur.

**Recommandation :** après recette navigateur 8 horizons sans régression P6, **décision de clôture P7** possible. P8 non ouverte.
