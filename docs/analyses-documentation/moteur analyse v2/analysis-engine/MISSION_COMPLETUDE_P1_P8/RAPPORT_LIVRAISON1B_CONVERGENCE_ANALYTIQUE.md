# RAPPORT — Livraison 1B — Convergence analytique

**Date :** 9 décembre 2026  
**Édition :** `human-language-closure-v5.2` / `p8-open-v3`  
**État initial :** Livraison 1 = PARTIAL (16 tests)  
**Verdict :** **PARTIAL**  
**Commit Git :** aucun  
**Mission 3 globale :** **non clôturée**

Export diagnostique : `diagnostics/livraison1b-convergence-export.json`

---

## 1. Édition, révisions et état initial

Acquis Livraison 1 conservés (`ASSERTION_SCOPE`, gap≠span, `ahpStructuralFacts`, `resistance_same_format`, inspection v1.1).  
Cette livraison porte sur la **circulation réelle** des informations, les textes produits et les preuves manquantes — pas une nouvelle architecture.

---

## 2. Fichiers et fonctions réellement modifiés

| Fichier | Fonctions / rôle |
|---|---|
| `parallelTrajectoryComposition.js` | `resolvePrescriptionFromDayPlanSnapshots`, `attachPrescriptionFromSnapshotsToMembers`, `analyzeSessionPairGaps` ; `applyParallelTrajectoryComposition(..., { snapshot })` |
| `p6Pipeline.js` | `applyP6({ snapshot })` → parallèle |
| `recapPeriodDiscoveries.js` | Passe `opts.snapshot` à `applyP6` |
| `p8AnalyticalHypothesisPlanner.js` | Suppression du `slice` silencieux des candidats AHP (budget + `resourceSkipped` dans le pass) |
| `phenomenonComposition.js` | Prose « autre créneau » (`otherOccurrenceDates`) |
| `analysisPeriodExport.js` | `sessionAnalysis`, `ahpInvestigation` |
| `__tests__/livraison1bConvergenceAnalytique.test.js` | 12 tests fixtures + export |

---

## 3. Corrections nouvelles et raisons

1. **Prescription non transmise** : la composition parallèle ne voyait la Rx que si déjà sur metrics. Correction : lecture `calendarDayPlanSnapshots` → attach → composition. Pipeline `snapshot → applyP6 → parallèle` branché.
2. **Séance 24 reps** : scénario A (événement documenté) vs B (abstention) — plus d’invention d’écourtée.
3. **Budget AHP** : `composeCandidateQuestions` tranchait à 5 sans `resourceSkipped`. Les familles résistance/format pouvaient disparaître sans trace. Le tranchage est désormais explicite dans `runAhpDiscoveryPass`.
4. **Collectif / autres créneaux** : prose si `otherOccurrenceDates` — interruption d’emplacement ≠ absence générale du geste.

---

## 4–6. Hyperextension et collectif — textes réellement produits

### Hyperextension scénario A (écourtée documentée)

**Titre produit :**  
`Hyperextension : deux historiques distincts au même rythme (environ 4 séances chacune)`

**Corps produit (extrait vérifié dans l’export) :** prescription commune `4×12` ; séance écourtée documentée le `2026-11-03` (24 vs 48 prescrites) ; totaux 168 / 192 ; enregistrements non fusionnés.

Texte intégral : champ `hyperextension.scenarioA.body` de `diagnostics/livraison1b-convergence-export.json` (généré par le moteur, pas une rédaction manuelle).

### Hyperextension scénario B (sans cause)

Le corps contient **« la cause n’est pas documentée — on ne peut pas conclure à une séance écourtée volontaire »**.  
`documentedShortened: false`.

### Collectif (9 participants)

| Champ | Valeur |
|---|---|
| `participantGapMin/Max` | 28 |
| `episodeSpanDays` | 0 |
| `regroupingThresholdDays` | 14 |
| Autre créneau | prose présente (ex. 2026-11-08) |

### Provenance historique `gapMin=14`

**Statut : `UNRESOLVED_AS_OF`.**  
Aucun artefact JSON du dépôt ne contient `gapMin: 14` pour ce cas. Le code moderne dérive `gapMin` des `participantGaps` ; 14 est le **seuil de regroupement**. Une confusion seuil↔gap est **plausible** mais **non démontrée** comme cause exacte de l’ancien export.

---

## 7. AHP, P6, P8

| Scénario | Résultat |
|---|---|
| A Résistance 7→8 kg / 3×12 | Carte `ahp_resistance_same_format` via `runAhpDiscoveryPass` ; inspection avec `resistance` + verdict |
| B Format 5×20→4×25 | Faits trusted → investigation format |
| C Abstention | `UNTESTABLE`, pas de carte |
| Budget | `resourceSkipped` explicite si `maxQuestions` dépassé |
| Révision P8 après mutation | **Non exécutée navigateur** ; contrat P8 existant non réouvert |

P6 : `applyP6({ snapshot })` produit bien le parallèle avec Rx (test dédié).

---

## 8. Inspection v1.1

Schéma **inchangé** (`momentum.inspection.v1.1`).  
Champs consommés vérifiés sur fixtures : `planContext.prescription`, `sessionAnalysis`, `collectiveTiming`, `publishedText` = texte carte, `ahpInvestigation`, `resistance`.

---

## 9–10. Backup 30/11 et 40/60

| Item | Statut |
|---|---|
| Fichier `momentum-sport-backup-2026-11-30.json` | **Absent** du dépôt |
| Présent | `artifacts/analysis-eval/snapshots/momentum-sport-backup-2026-11-21.json` |
| Bent-Arm dans Nov 21 | `2026-11-01` et `2026-11-08` → **60** (pas 40) |
| 40/60 | **`UNRESOLVED_AS_OF`** — pas de choix arbitraire 40 vs 60 ; pas de mutation |

**Pour un rejeu :** fournir `momentum-sport-backup-2026-11-30.json` (ou export as-of) avec `reps`, `exerciseSetLogs`, `calendarDayPlanSnapshots`, journal du jour Bent-Arm.

---

## 11. Recette navigateur 4×15 / 4×10

| Niveau | Statut |
|---|---|
| Fonctions (`applyExerciseSetLog` / sync / export) | OK (Livraison 1) |
| **E2E navigateur UI** (enregistrement → reload → Calendrier → Récap → export → P8) | **`NOT_EXECUTED`** |

Ne pas qualifier E2E navigateur le test unitaire. Playwright isolé existe (`tests/e2e/p8-recette-produit-isolated.spec.js`) mais le parcours prescrit/réalisé UI n’a pas été traversé ici.

---

## 12. Huit horizons

| Niveau | Statut |
|---|---|
| Contrats P8 `EIGHT_PERIODS` | OK (non-régression antérieure) |
| Campagne produit snapshot synthétique UI | **Non exécutée** |

---

## 13. Cartes secondaires

Échantillon moteur (AHP / parallèle / collectif) contrôlé sur fixtures.  
Audit qualitatif des ~49 complémentaires navigateur : **non exécuté**.  
Les nouveautés L1/L1B n’imposent pas de cartes supplémentaires hors verdict éditorial (`EQUIVALENT_EXISTING`).

---

## 14. Tests

| Suite | Résultat |
|---|---|
| `livraison1bConvergenceAnalytique.test.js` | **12/12** |
| `livraison1EnrichissementAnalytique.test.js` | **16/16** (non-régression) |
| Navigateur Playwright 4×15/4×10 | Non exécuté |
| Rejeu backup 30/11 | Impossible (fichier absent) |
| Campagne 8 horizons UI | Non exécutée |

---

## 15. Performance

- Composition parallèle + resolve snapshots : coût O(dates × exercices snapshot) borné aux membres du cluster.  
- AHP : plus de candidats visibles, budget inchangé (5) avec `resourceSkipped` tracé.  
- Pas de scan O(n²) global ajouté.

---

## 16. Limites restantes

- E2E navigateur prescrit/réalisé  
- Backup 30/11 absent → 40/60 `UNRESOLVED_AS_OF`  
- Campagne 8 horizons produit  
- Audit secondaires exhaustif  
- Cause exacte historique `gapMin=14` non démontrée  
- Hyperextension réelle profil perso non rejouée (isolation)

---

## 17. Verdict

**PARTIAL**

**Démontré :** pipeline Rx snapshot → parallèle → textes A/B ; collectif gap/span + autres créneaux ; AHP publication/abstention/budget ; inspection fidèle sur fixtures ; export diagnostique.

**Non démontré (blocage) :** E2E navigateur UI ; rejeu backup 30/11 ; campagne 8 horizons produit.

---

## 18. Conditions de la prochaine livraison

1. Parcours Playwright isolé : prescription 4×15 → saisie 4×10 → reload → Calendrier → Récap → export → correction → invalidation P8.  
2. Si l’utilisateur fournit le backup 30/11 (copie isolée) : rejeu lecture seule Bent-Arm / 40/60.  
3. Campagne 8 horizons sur snapshot synthétique.  

**Ne pas clôturer Mission 3.**

---

## Restitution ChatGPT (obligatoire)

1. Édition `human-language-closure-v5.2` / `p8-open-v3` ; L1 PARTIAL → L1B PARTIAL.  
2. Modifiés : parallèle (+snapshots), P6, recapPeriodDiscoveries, AHP budget, composition collectif, export inspection, tests 1B.  
3. Corrections : Rx via snapshots ; A/B écourtée ; budget AHP tracé ; autres créneaux.  
4. Fixtures Hyper 168/192 + collectif 9×28/span0.  
5. Textes L1/L2 réels dans `diagnostics/livraison1b-convergence-export.json`.  
6. vs anciennes : Rx contextualise ; pas d’invention d’écourtée en B.  
7. AHP résistance publiée ; format investigué ; abstention OK ; P8 UI non rejoué.  
8. Inspection v1.1 + `sessionAnalysis` / `ahpInvestigation`.  
9. Backup 30/11 absent ; Nov 21 Bent-Arm=60.  
10. 40/60 = `UNRESOLVED_AS_OF`.  
11. Navigateur UI = `NOT_EXECUTED`.  
12. 8 horizons produit = non.  
13. Secondaires = non audit nav.  
14. 12+16 tests OK ; E2E/backup/horizons UI non.  
15. Perf : coût borné snapshots cluster.  
16. Limites : UI, backup, horizons, gapMin=14 historique.  
17. **PARTIAL**.  
18. Prochaine : Playwright 4×15/4×10 + backup 30/11 si fourni.
