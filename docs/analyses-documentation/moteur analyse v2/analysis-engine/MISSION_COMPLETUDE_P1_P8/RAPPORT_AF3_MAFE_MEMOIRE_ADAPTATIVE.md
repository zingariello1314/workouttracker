# RAPPORT AF3 — MAFE Mémoire adaptative

**Date :** 2026-12-10  
**Révision moteur :** `AF3-2026-12-10` (base `AF2-validation-2026-12-10`)  
**Commit :** aucun  
**AF4 :** non démarrée  

Diagnostics : `diagnostics/mafe-af3/`  
Traces AF2 régénérées : `diagnostics/mafe-af2/selection-traces.json`

---

## A. Résumé exécutif

| Élément | Statut |
|---------|--------|
| Corrections sémantiques AF2 (B2/B6/C6/limiter) | **Implémenté** |
| Mémoire events + projections + prefs | **Implémenté** |
| Hooks AF3 sur AF2 (sans second moteur) | **Implémenté** |
| UI votes utilité / désactivation / réactivation | **Implémenté** |
| Persistance `workoutData.sessionFeedbackMemory` | **Implémenté** (agrégat + merge cloud + export) |
| Scénarios synthétiques A–H, L | **Tests** |
| Navigateur live isolé complet O | **Non exécuté** |
| Individualisation statistique des seuils | **Préparé (contrat)** — non simulé |

**Verdict :** **GO AF3 technique conditionnel** — mémoire et préférences opérationnelles ; éval externe + parcours navigateur isolé encore requis avant AF4.

---

## B. Corrections AF2

### B2 — couverture
**Avant :** `n.includes('technique')` + `technique_limiter_known` ⇒ `technique_sacrificed` `already_covered` à tort.  
**Après :** règles `NEED_COVERAGE_RULES` exactes ; B2 sélectionne `technique_sacrificed` (complémentarité).  
Kinds : `complete` / `partial` / `absent` + `coverageKind`.

### Limiter cluster
**Avant :** `technique_limiter` + `effort_demand` hard-redondants ; `limiter_known` supprimait l’effort.  
**Après :** groupes `session_limiter_equivalence` (hard) vs `effort_vs_technique_editorial` (soft) ; effort n’est plus écrasé par une cause d’exécution.

### B6 / V_tech
**Avant :** `execution_hard_exercises` redemandait l’id alors que assessments l’avaient.  
**Après :** tag `exercise_ids_known_localized` ⇒ pas de re-identification ; `exerciseHints.lowExerciseIds` conserve la provenance.

### C6
**Avant :** `concentration_maintained` (« as-tu maintenu ? ») alors que note 3/10 déjà là.  
**Après :** besoin `concentration_focus_disruptors` → `focus_disruptors` ; `concentration_maintained` seulement si concentration non évaluée.

---

## C. Architecture réelle

```
Réponses + sport + assessments
→ selectFeedbackQuestions (AF2)
→ af3Hooks (buildAf3HooksFromMemory)
→ annotatePersonalization
→ UI SessionFeedback (exposition, votes, prefs)
→ saveSessionFeedback (+ sessionFeedbackMemoryDraft)
→ workoutData.sessionFeedbackMemory
```

| Module | Rôle |
|--------|------|
| `sessionFeedbackMemory.js` | Events idempotents, projections, prefs, merge |
| `sessionFeedbackPersonalization.js` | Hooks + réactivation + annotation |
| `sessionFeedbackSelection*.js` | AF2 + couverture/redondance corrigées |
| `FeedbackUtilityControls.jsx` | Votes discrets |
| `SessionFeedback.jsx` | Branchement |
| `useWorkoutData.js` | Persist mémoire agrégat |
| `workoutAggregateDefaults` / cloud / export | Champ `sessionFeedbackMemory` |

Séparation conservée : pertinence séance (AF2) ≠ personnalisation (hooks) ≠ prefs explicites ≠ publication.

AF2 **reste utilisable** sans mémoire (hooks no-op).

---

## D. Politique adaptative

`AF3_STATE_POLICY` (provisoire, documenté) :

| Paramètre | Valeur | Justification |
|-----------|-------:|---------------|
| MIN_EXPOSURES_FOR_SPACING | 3 | Évite apprentissage sur 1–2 vues |
| NEGATIVE_NONE_FOR_SPACING | 3 | Habitude « rien » stable (matériel…) |
| USELESS_VOTES_FOR_DORMANT | 2 | Sommeil après signal répété, pas 1 vote |
| REPETITIVE_VOTES_FOR_SPACING | 2 | Utile + répétitif peut coexister (1 vote) |
| SPACING_DAYS | 5 | Hystérésis simple |
| DORMANT_DAYS | 14 | Réactivation exige aussi un signal |
| MIN_OBS_FOR_CONFIDENCE | 3 | Atténue ajustements (×0,35) |

Bornes pertinence : boost ≤12, pénalité ≤28.  
Douleur : pénalité plancher −4 (absence répétée ≠ suppression).

États : `new → active → spaced → dormant` (+ préférence `auto_disable` distincte).  
Réactivation : signaux contextuels structurés ; **ne contourne pas** hard_block.

---

## E. Mémoire

- **Events** : id stable, type, questionId, date, provenance, payload  
- **Types** : exposed, answered, utility_vote, preference (+ candidats réservés)  
- **Idempotence** : même `id` → dedupe  
- **Projections** : reconstructibles via `rebuildProjections`  
- **Prefs** : `auto_disable` / `auto_enable`  
- **Fusion** : union events par id ; pref la plus récente  
- **Pas** de reconstruction d’expositions depuis anciens feedbacks

Emplacement retenu : `workoutData.sessionFeedbackMemory` (AF0) — compatible agrégat / export / merge cloud. Hors slice jour (global utilisateur).

---

## F. Scénarios longitudinaux (synthétiques)

Couverts par `sessionFeedbackAf3.test.js` :
- A sans mémoire  
- B none matériel → spaced  
- C douleur absente → pas de dormance dure  
- D/G useless → dormant + hard_block  
- E useful + repetitive  
- F réactivation signal  
- H obs insuffisante  
- L idempotence + merge  

Séquences complètes multi-semaines navigateur : **non exécutées** (compte perso protégé).

---

## G. Traces

- `diagnostics/mafe-af3/selection-traces.json` (extrait AF3)  
- `diagnostics/mafe-af2/selection-traces.json` régénéré post-corrections  

---

## H. Interface

| Fonction | Accessible UI |
|----------|---------------|
| Vote utile / inutile ici / trop répétitive | Oui (questions contextuelles) |
| Ne plus proposer auto / réactiver | Oui |
| Explication courte réactivation | Oui (bandeau amber) |
| Panneau prefs global | Non (préparé via mémoire) |

Captures navigateur live AF3 : **non** (Unlock / isolation).

---

## I. Tests

```
14 suites Feedback → 162 PASS
```

Dont AF3 : 14 ; AF2 : 35 ; validation : 5 ; AF1+UI : reste.

**Non exécutés :** parcours O navigateur isolé 15 étapes ; sync multi-instance réelle ; éval qualitative externe.

---

## J. Performance

- Hooks AF3 : O(1) par question (projection)  
- Pas de scan historique à chaque slider  
- Events append-only ; rebuild projections sur append seulement  
- Mesure comparative longue histoire : non collectée (limite)

---

## K. Intégrité

| Garantie | Preuve |
|----------|--------|
| Idempotence events | test L |
| Merge sans doublon | test merge |
| Pref hard_block | test D/G |
| Save mémoire agrégat | code `useWorkoutData` |
| IDB navigateur live | **Non** |

---

## L. Limites

| | |
|--|--|
| Vérifié | Corrections AF2 ; mémoire ; hooks ; UI votes ; 162 tests |
| Déclaré | Merge cloud mémoire ; export champ |
| Non vérifié | Navigateur O ; sync multi-device live |
| Préparé non implémenté | Seuils relatifs profil (AF3/AF6) ; contexts fins exercice×type |
| Hors périmètre | AF4–AF8 |

---

## M. Verdict

| | |
|--|--|
| **Verdict** | **GO AF3 technique conditionnel** |
| Réserves | Navigateur isolé + éval externe |
| Risques | Exposition comptée à la sélection contextuelle (pas IntersectionObserver) — acceptable AF3, affiner AF7 |
| AF4 | **Interdite** sans validation humaine |
| Commit | **Aucun** |
