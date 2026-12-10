# RAPPORT AF2 — Complément porte de validation

**Date :** 2026-12-10  
**Révision moteur :** `AF2-validation-2026-12-10`  
**Commit :** aucun  
**AF3 :** non démarrée  

Preuves : `diagnostics/mafe-af2/`  
Cartographie : `catalog-exposure-map.json`  
Traces (même révision) : `selection-traces.json`  
Pack externe : `chatgpt-pack/external-eval-pack.json`

---

## 1. Décision

GO technique AF2 **confirmé et renforcé** après audits ciblés + 2 correctifs minimaux (budget douleur, famille).

Évaluation qualitative externe et validation humaine **toujours requises** avant AF3.

---

## 2. Audit couverture catalogue

Source : `diagnostics/mafe-af2/catalog-exposure-map.json`

| Bucket | n | Rôle |
|--------|--:|------|
| Socle rapide | 6 | `experience`, `execution_quality`, `effort`, `energy_before`, `pain_presence`, `personal_rating` |
| AF2 auto-sélectionnables / tracées | 15 | Via `NEED_TO_QUESTION` |
| dont UI-owned douleur (hors budget) | 2+ | `pain_intensity`, `pain_effect` (+ autres précisions UI) |
| Dépendantes d’une réponse | 8 | Douleur détail, `intent_attained`, `equipment_changed_note` |
| Complémentaires volontaires | ~31 | Sections « Ajouter des détails » |
| Conditionnel non câblé | 1 | `primary_limiter` |
| Non auto-sélectionnables | 2 | `music`, `weather` |
| Réservées longitudinal / AF4 | stubs | `pain_unusual`, `pain_followup_evolution`, `prochain_objectif`, … |
| Désactivées | 8 | Stubs futurs |

### Justifications d’exclusion (pas de forçage 69→auto)
- **Complémentaires** : coût élevé ; volontaire.
- **Désactivées** : sémantique / deps incomplets.
- **Longitudinal** : AF4.
- **`primary_limiter`** : redondant avec `technique_limiter` / `effort_demand` (`limiter_cluster`).
- **Ambiance** : faible valeur pour l’intelligence d’exécution.

### Lacunes réelles (pas artificielles)
| Lacune | Impact | Action |
|--------|--------|--------|
| `difficulty_moment` / `premature_fatigue` non câblés | Timing vs cause | Dispo en complémentaire ; câblage futur si besoin confirmé |
| Pas de besoin « énergie haute + note basse » | Faible | Documenté |
| Concentration faible + exécution haute | Volontairement non lié | Évite causalité abusive |

---

## 3. Audit redondance par famille

### Hypothèse testée
« Une question par famille » bloque des besoins sémantiques **indépendants**.

### Scénario démonstrateur
Exécution faible + assessments localisés (budget 3) :

**Avant correctif :** `technique_limiter` seul ; `execution_hard_exercises` rejeté `family:B_technique` alors que le besoin (exercice concerné) ≠ cause.

**Après correctif :** coexistent `technique_limiter` + `technique_sacrificed` + `execution_hard_exercises` sous budget — cause / évolution / exercice.

### Règle actualisée
- Redondance **informationnelle** : `REDUNDANCY_GROUPS` + même `needId`.
- Proximité thématique seule **ne bloque plus**.
- Budget reste le plafond.

### Hypothèse réfutée
Limiter_cluster (`technique_limiter` vs `effort_demand_reason`) reste correctement redondant — pas de régression.

---

## 4. Audit budget × douleur

### Défaut confirmé (avant)
Chaîne : moteur sélectionne `pain_intensity` → consomme 1 slot budget → UI filtre la douleur (bloc rapide) → **slot perdu** ; autres besoins écartés à tort.

Exemple `pain + effort + exec`, budget 2 :
- Avant publication : douleur + technique dans le pool budgété
- UI contextuelle : 1 seule question non-douleur

### Correctif
`UI_OWNED_PAIN_QUESTION_IDS` → décision `selected_ui_owned`, **hors budget**.  
API résultat : `selected` (conditionnel), `uiOwnedSelected`, `selectedBeforePublish`, `budget.uiOwnedExempt`.

### Après
`budget.used` = nb conditionnelles uniquement ; douleur tracée sans voler de slot.

### Stabilité retrait douleur
`pain yes→no` : patch `not_applicable` ; `effort_demand` conservé ; pas de perte injustifiée.

---

## 5. Audit seuils

Seuils AF2 **conservés** (aucune personnalisation AF3).

| Frontière | ≤ seuil | > seuil |
|-----------|---------|---------|
| Exécution 4 / 5 | limiter (+ sacrificed) | rien |
| Effort 7 / 8 | rien | `effort_demand_reason` |
| Énergie 3 / 4 | `low_energy_reason` | rien |
| Exp 3 + effort 4 / 5 | `dissatisfaction_reason` | rien |

Discontinuités = **seuils absolus documentés**, pas des vérités sportives.

Contrat préparé (non câblé) : `TRIGGER_KIND_CONTRACT`  
`absolute` | `profile_relative` (AF3) | `contextual`.

---

## 6. Persistance

### Exécuté (isolé)
Suite `sessionFeedbackAf2Validation.test.js` avec **fake-indexeddb** + vrais `commitCatalogFeedback` / `commitExerciseAssessments` / `reconcileSessionFeedbackEntry` :

save → reload → modify (douleur inapplicable) → clear assessment → anti-résurrection → delete.

Base : `mafe-af2-validation-isolated` (jetable, zéro donnée perso).

### Non exécuté
- Parcours navigateur live Unlock → IndexedDB compte utilisateur
- Export/import UI Settings live

### Procédure manuelle (si validation humaine)
1. Unlock si demandé (ne pas contourner).
2. **Profil / navigateur de test isolé** (pas le compte perso).
3. Sport → Session feedback → répondre → **Sauvegarder**.
4. Recharger la page → rouvrir Feedback → vérifier valeurs.
5. Modifier douleur Oui→Non → sauver → vérifier précisions inapplicables.
6. Évaluer un exercice → clear → sync/reconcile si dispo.
7. Export sport → import sur le même profil test.

---

## 7. Évaluation externe

Pack régénéré, **même révision** `AF2-validation-2026-12-10` :

- `chatgpt-pack/external-eval-pack.json` (sans verdict)
- `selection-traces.json` (inclut scénarios V_pain_budget / V_tech_complementary)
- `rules-matrix.json`
- `catalog-exposure-map.json`

Cas difficiles conservés (A1 vide, signaux mixtes, douleur+adaptation).

---

## 8. Protection des acquis

```
npx vitest run [13 suites Feedback]
→ Test Files 13 passed | Tests 148 passed
```

| Avant porte | Après porte |
|-------------|-------------|
| 140 | **148** (+5 validation +3 AF2 audit) |

Assertions existantes **non affaiblies**.  
Non touchés : XP, programmes, Garmin, GTG, score legacy, moteurs analytiques généraux.

---

## 9. Corrections réalisées

| Fichier | Changement |
|---------|------------|
| `sessionFeedbackSelectionConfig.js` | `UI_OWNED_PAIN_*`, `SELECTED_UI_OWNED`, `TRIGGER_KIND_CONTRACT` |
| `sessionFeedbackSelection.js` | Budget exempt douleur ; famille soft ; `revision` ; champs publish |
| `sessionFeedbackAf2.test.js` | Assertions douleur/famille |
| `sessionFeedbackAf2Validation.test.js` | **Nouveau** — seuils + IDB isolée |
| `diagnostics/mafe-af2/*` | Regen traces + cartographie |

Moteur **non reconstruit** — arbitrage local uniquement.

---

## 10. Preuves navigateur

| Preuve | Statut |
|--------|--------|
| Feedback AF1 live (session antérieure) | OK sans save perso |
| AF2 contextuel live effort→UI | Incomplet (Unlock instable) |
| Partiel vs plan (tests UI) | OK |
| IDB live compte perso | **Non** (volontaire) |

---

## 11. Limites résiduelles

1. Éval qualitative externe non encore jugée.
2. IndexedDB **navigateur réel** non démontrée (isolée fake-idb oui).
3. Timing (`difficulty_moment`) toujours manuel/complémentaire.
4. Unlock flaky après reload.

---

## 12. Verdict technique actualisé

| | |
|--|--|
| **Verdict** | **GO AF2 technique confirmé** (porte validation) |
| Correctifs | Douleur hors budget ; complémentarité intra-famille |
| Tests | **148 PASS** |
| AF3 | **Interdite** jusqu’à éval externe + validation humaine |
| Commit | **Aucun** |
