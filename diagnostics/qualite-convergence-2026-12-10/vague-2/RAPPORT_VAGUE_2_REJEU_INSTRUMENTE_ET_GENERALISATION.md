# CONVERGENCE QUALITATIVE — VAGUE 2

**Rejeu instrumenté des huit horizons, validation des mécanismes et généralisation**

Date : 2026-12-10  
Mission 3 : **non signée, non rouverte**  
Commit : **aucun**

---

## Décision

| Gate | Verdict | Motif |
|---|---|---|
| **P0 Fiabilité** | **PARTIAL** | F03/F04/F05/F06/F07/F10/F11 (partiel) OK sur rejeu ; F12 relations manquantes ; F13 DOM non vérifié ; empreinte UI non égale |
| **P1 Compréhension** | **PARTIAL → quasi-GO** | Hyper + Dips + Kickbacks généralisés ; Curl plus faible ; holdouts tractions OK ; relations never_tested réelles |
| **P2** | **BACKLOG** | Visuels, éditorial avancé, nouvelles familles |
| Rejeu 8 horizons | **exécuté** | `executionMode: instrumented_recompute` |
| Comparaison avant/après | **observationnelle** vs UI `52cff6af` ; **contrôlée** vs baseline live `a58e35de` |

---

## A. Identité du rejeu

| Champ | Valeur |
|---|---|
| HEAD | `3e8cf38fe1ad07ae8d6c296728f2867478cad0f9` |
| Diff local analyses | `collectiveSelection`, `parallelTrajectoryComposition`, `recapEditorialPolish`, `recapMilestoneEngine`, `recapPeriodDetectDiscoveries`, `recapMuscleP32bDiscoveries`, `analyticalClaim`, `buildAnalyticalAudit` + tests |
| Édition moteur | `analysisEditionKey()` courant (p8-open-v3 / fingerprint multi-source-v5) |
| Fingerprint calcul | **`a58e35de`** (match baseline LIVE) |
| Fingerprint UI Dec10 | `52cff6af` — **non reproduit** depuis `LIVE_INPUTS` |
| Sources | `diagnostics/m3-qual-audit-2026-12-09/replay/LIVE_INPUTS.json` + challenges backup |
| Fin de fenêtre | `2026-12-10` Europe/Paris |
| Dernière séance reps | `2026-12-08` |
| Couverture catalog minutes | 17/119 séances, **159 min ≈ 2,65 h** |
| Garmin sleep days | 416 |
| Mode | `instrumented_recompute` (≠ `reuse_existing_packs`) |
| Cartes / claims | **805 / 805** |
| Durée calcul Node | ~197 s |

Référence snapshot : `vague-2/SNAPSHOT_REF.json`, `SUMMARY.json`.

### Pourquoi pas `52cff6af`

Le pack LIVE + challenges backup produit stablement `a58e35de`. Ne pas forcer l’égalité. Snapshot canonique Vague 2 = **`a58e35de`**. La comparaison aux 766 cartes UI reste **observationnelle**.

---

## B. Résultats avant / après (textes moteurs)

### Hyperextension (P1 golden)

**Après (rejeu)** — `disc_composed_parallel_trajectories` sur 7d…all :

> Hyperextension : niveau habituel 48 reps, 2 exceptions sur 10 séances  
> Sur 10 séances… 8 restent à 48 ; exceptions 2026-11-23, 2026-12-07 (24/24). La moyenne des totaux de créneau n’est pas la meilleure thèse…

**Avant (UI)** : titres structurels « 4 séances sur ces 30 jours » / accords « pèsent ».

**Lecture** : thèse habituelle+exceptions présente ; historiques distincts ; pas de cause inventée.

### Durées 7j (F04)

**Après** : « 4 séances, 838 répétitions et 6 min chronométrées sur les défis… » ; densité « non calculable (durée surtout chronométrée sur les défis) ».

**Verdict F04** : **GO** — pas de « séances longues » sur défis partiels.

### Jalon 100 h (F05)

| Preuve ledger | Valeur |
|---|---|
| Somme minutes catalog | 159 min (2,65 h) |
| Séances avec minutes | 17 / 119 |
| Seuil 100 h | **non atteignable** |
| Cartes `disc_ms_hours` après | **0** |
| Cartes UI avant | « 100 heures… franchi » (sur-affirmation) |

**Cas C** correct. Titre `documentary_present` corrigé pour futurs franchissements partiels (ne plus titrer « 100 heures cumulées » si couverture insuffisante). Opérateur claim respecte désormais `metrics.operator`.

**Verdict F05** : **GO** (abstention correcte + garde-fous titre/opérateur).

### Aujourd’hui (F03)

Priorité / accessibles Today :

- « Aujourd'hui est un jour de repos » (`autonomous`)
- Hyperextension en **`historical_followup_context`** : « contexte des 30 derniers jours (hors événement d'aujourd'hui) »

**Verdict F03** : **GO**.

### Sommeil atypique (F06)

Garmin `2026-12-08` : `duration=9.02 h`, `deepSleep=0.03 h` → **2 min** profond (mesure réelle).

**Après** : mesure conservée +  
« La valeur de sommeil profond est atypique… mesure Garmin enregistrée, sans en déduire une mauvaise récupération, une pathologie ou une cause sportive. »

**Verdict F06** : **GO** sur ce cas ; tests synthétiques nuit ordinaire / absente encore backlog léger.

### Triceps (F07)

Valeurs **6→2** jours et **338→0** mono : cohérentes avec population **exposition primaire mono**.

**Après** : titre « exposition **primaire** » ; corps explicite que secondaire/multi/GTG hors compteur ; `disc_muscle_now` montre encore 65 reps triceps attribuées sur 7j.

**Verdict F07** : **GO** (pas d’erreur numérique ; clarification population).

### Curl / Dips / Tractions / Mollets

Voir pack `HOLDOUT_EVALUATION.json` et `BEFORE_AFTER_CASES.json`.  
Mollets : retours multi-horizons toujours présents (mémoire / renouvellement : PARTIAL).

---

## C. Comparaison des huit horizons

| Horizon | Candidats | Priorité | Réserve | ms |
|---|---:|---:|---:|---:|
| today | 13 | 4 | 9 | 8491 |
| 7d | 64 | 11 | 53 | 9858 |
| 30d | 108 | 11 | 98 | 22332 |
| 3m | 114 | 11 | 109 | 30742 |
| 6m | 119 | 11 | 116 | 34725 |
| 1y | 122 | 11 | 115 | 50095 |
| 2y | 116 | 11 | 111 | 25702 |
| all | 118 | 11 | 113 | 13430 |

Publication : `computed_not_rendered` · DOM : **non vérifié**.

Compare sémantique vs UI (observationnel) : identique 186 · texte seul 81 · enrichie 71 · remplacée 30 · sortie légitime 10 · absente sans justif. **39** (empreinte différente — ne pas traiter comme perte contrôlée).

---

## D. Raisonnement

Sur 7d (`REASONING_COVERAGE.json`) :

| Relation | Statut instrumenté |
|---|---|
| exercise_x_session | tested_with_candidate |
| session_x_variant | tested_with_candidate |
| cycle_x_cycle | tested_with_candidate |
| frequency_x_volume | tested_with_candidate |
| interruption_x_return | tested_with_candidate |
| **session_x_cycle** | **mechanism_absent_or_trigger_not_reached** (`never_tested`) |
| **prescribed_x_realized** | **mechanism_absent_or_trigger_not_reached** (`never_tested`) |
| **load_x_sets_x_reps** | **mechanism_absent_or_trigger_not_reached** (`never_tested`) |

Ces `never_tested` survivent au rejeu instrumenté → **mécanismes / triggers absents**, pas artefact d’assemblage.

---

## E. Tests

| Suite | Résultat |
|---|---|
| `qualiteConvergenceP0P1.test.js` | **9/9 PASS** |
| Rejeu 8 périodes Node | exécuté |
| Smoke 7d post F06/F07/F11 | OK (atypique / primaire / population pass>0) |
| Holdouts live | évalués (pas de calibration a posteriori des règles) |
| Navigateur / DOM | **non exécuté** |

---

## F. Matrice C01–C16

| ID | Avant Vague 2 | Après | Preuve | Verdict |
|---|---|---|---|---|
| C01 Identités | PARTIEL | PARTIEL+ | Curl non fusionné ; cluster nom+créneaux | **PARTIAL** |
| C02 Réalisé | acquis | inchangé | — | GO acquis |
| C03 Plan daté | acquis | inchangé | prescribed_x_realized never_tested | **PARTIAL** |
| C04 Stabilité/exception | amélioré unitaire | **démontré live** | Hyper, Dips, Kickbacks | **GO** |
| C05 Cycle | amélioré | **démontré** | parallèle créneaux | **GO** |
| C06 Attribution | — | — | — | inchangé |
| C07–C09 | — | — | — | inchangé / backlog |
| C10 Sommeil | ouvert | atypique contextualisé | F06 | **GO** cas live |
| C11 Muscle | ouvert | population primaire clarifiée | F07 | **GO** |
| C12 Temporalité | amélioré | Today repos + historique démoté | F03 | **GO** |
| C13 Admissibilité | budget 11 | inchangé | counts | GO présentation |
| C14 Mémoire | ouvert | Mollets multi-horizons | encore répétitif | **PARTIAL** |
| C15 Prose/claim | amélioré | accords, durée, 100h, validateurs | F04/F10/F11 | **GO** partiel pop |
| C16 Éval indépendante | en cours | holdouts + rejeu | ce rapport | **PARTIAL** |

---

## G. Risques restants

1. **Relations never_tested** (F12) — non bloquant immédiat si thèses parallèles couvrent Hyper/Dips ; bloquant pour GO P1 total.  
2. **Population not_evaluated 756** — non bloquant (fail=0 sur évaluables).  
3. **39 absences vs UI** — observationnel.  
4. **DOM** — réserve acceptable si explicite.

---

## H. Pack ChatGPT

Répertoire : `diagnostics/qualite-convergence-2026-12-10/vague-2/chatgpt-pack/`

- `SUMMARY.json`
- `BEFORE_AFTER_CASES.json`
- `EIGHT_PERIOD_COUNTS.json`
- `HOLDOUT_EVALUATION.json`
- `REASONING_COVERAGE.json`
- `SEMANTIC_VALIDATION.json`
- `EDITORIAL_CHANGES.json`
- `OPEN_ISSUES.json`

Autres preuves : `ANALYTICAL_AUDIT.json`, `eight-period-export.json`, `smoke-7d-after-f06-f11.json`, `SNAPSHOT_REF.json`.

---

## Modifications majeures Vague 2

1. Rejeu `instrumented_recompute` 8 horizons.  
2. F06 — prose profond atypique non pathologique.  
3. F07 — titre/corps exposition **primaire** + non-confusion sollicitation totale.  
4. F05 — titre documentary si couverture insuffisante ; claim respecte opérateur.  
5. F11 — alias `totalReps` → **49 pass / 0 fail** (vs 805 not_evaluated).  
6. Confirmation live Hyper + généralisation Dips/Kickbacks.

## Non-régressions

Saisie Today, calendrier, GTG, défis, Garmin, AHP, P6/P7/P8, caches : non touchés hors modules analyses listés. IndexedDB non modifié.

## Défauts bloquants

**Aucun bloquant absolu** pour poursuivre la convergence.  
**Empêche un GO P0/P1 plein** : F12 (relations), couverture population résiduelle, absence DOM, empreinte UI non appariée.

## Prochaines corrections bornées (si GO plein requis)

1. Producteurs/triggers pour `prescribed_x_realized` et `load_x_sets_x_reps` quand une différence de reps est détectée.  
2. Stamp métrique population sur plus de kinds.  
3. Vérification DOM navigateur sur un horizon.  
4. Ne **pas** rouvrir M3.

---

## Restitution finale

**CONVERGENCE QUALITATIVE — VAGUE 2**

- **P0** : **PARTIAL**
- **P1** : **PARTIAL**
- **P2** : **BACKLOG**
- Rejeu huit horizons : **exécuté**
- Comparaison avant/après : **observationnelle** (UI) / **contrôlée** (a58e35de)
- Holdouts : Curl PARTIAL · Dips GO · Tractions GO · bonus Kickbacks
- Modifications majeures : voir § ci-dessus
- Non-régressions : OK périmètre analyses
- Défauts bloquants : aucun critique ; gaps F12/DOM/empreinte
- Réserves acceptables : DOM, Cas C 100h, not_evaluated résiduel
- Fichiers à transmettre : `vague-2/chatgpt-pack/*` + ce rapport
