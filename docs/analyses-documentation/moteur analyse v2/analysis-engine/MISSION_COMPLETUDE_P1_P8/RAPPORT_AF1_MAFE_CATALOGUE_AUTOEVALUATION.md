# RAPPORT AF1 — MAFE Catalogue, autoévaluation & évaluations individuelles

**Date :** 2026-12-09  
**Lot :** AF1 uniquement  
**Commit :** aucun  
**Verdict :** **GO AF1** (sous réserve de la vérification manuelle navigateur après Unlock)

Diagnostics : `diagnostics/mafe-af1/`  
Matrice JSON : `diagnostics/mafe-af1/catalog-matrix.json`  
Fixtures persistance : `diagnostics/mafe-af1/persistence-fixtures.json`

---

## A. Résumé exécutif

### Objectifs
Enrichir le langage Feedback (catalogue + dimensions + contrats exercice) pour alimenter AF2–AF8, sans simuler mémoire / interprétation / note Momentum.

### Périmètre réalisé
- Dimensions `execution_quality`, `personal_rating`, `concentration_quality`.
- Catalogue enrichi (familles B/C/D/G + stubs futurs) + métadonnées MAFE.
- Contrat `exerciseAssessments` versionné sur l’entry Feedback (séparé de `exercisePerceivedRatings`).
- UI rapide à 6 dimensions + sections complémentaires + panneau exercices.
- Score legacy relabelisé (pas promu MAFE).
- Tests : **102/102 PASS** (10 suites Feedback).
- Matrice exhaustive JSON + fixtures.

### Écarts
- Parcours navigateur live **bloqué** par le gate « Unlock the app » ; preuves UI via tests synthétiques isolés.
- Captures UI Feedback non obtenues en live (même raison) — action manuelle documentée.
- Une question spec E7 (ordre des exercices) **non retenue** (justifiée).
- Quelques items A6/E8/E9/F7/F8 définis mais `enabled:false` (lots ultérieurs).

### Verdict
**GO AF1** pour validation architecture + code + tests. Passage AF2 OK après validation humaine et check navigateur manuel post-Unlock.

---

## B. Matrice exhaustive du catalogue

Voir `diagnostics/mafe-af1/catalog-matrix.json`.

| Compteur | Valeur |
|----------|--------|
| Questions catalogue | 69 |
| Enabled | 61 |
| Disabled / futures | 8 |
| Lignes spec A–H mappées | 64 |
| Nouvelles implémentées AF1 | 28 |
| Réservées lots suivants | 5 |
| Non retenues | 1 (E7 ordre exercices) |

### Identifiants prioritaires AF1
| ID | Famille | Exposition | Lot |
|----|---------|------------|-----|
| `execution_quality` | B | rapid | AF1 |
| `personal_rating` | G | rapid (conclusion) | AF1 |
| `concentration_quality` | D | detailed | AF1 |

### Couverture spec (extrait)
- **A** : A1–A5/A7 existants ; A3 enrichi (anchors) ; A6 stub AF2.
- **B** : B1–B9 implémentés AF1.
- **C** : C1–C2 existants ; C3–C9 AF1.
- **D** : D1–D6 AF1.
- **E** : E1–E6/E10 existants ; E8–E9 stubs ; E7 non retenu.
- **F** : F1–F6 existants ; F7–F8 stubs AF4.
- **G** : G1/G3/G9 existants ; G2/G4–G8 AF1.
- **H** : réutilisé.

Sommeil : échelle 1–10 **conservée** + anchors qualitatifs ; pas de 2e question ; distinct Garmin.

---

## C. Contrats de données

### Cellule catalogue (inchangée)
```json
{ "state": "answered|not_answered|absent|declined|not_asked|not_applicable", "value": null }
```
- « Je ne sais pas » → `answered` + `value: "unknown"`.
- « Aucun » → `answered` + `value: "none"` (information réelle).
- Effacement → `not_answered`.

### Feedback ancien (synthétique)
```json
{
  "date": "2026-01-15",
  "ressenti": 7,
  "difficulte": 5,
  "answers": {
    "experience": { "state": "answered", "value": 7 },
    "effort": { "state": "answered", "value": 5 }
  }
}
```
→ `execution_quality` / `personal_rating` restent non renseignés (pas d’invention).

### Feedback AF1 partiel (combinaison « non contradictoire »)
```json
{
  "answers": {
    "experience": { "state": "answered", "value": 4 },
    "execution_quality": { "state": "answered", "value": 9 },
    "effort": { "state": "answered", "value": 9 },
    "energy_before": { "state": "answered", "value": 3 },
    "personal_rating": { "state": "answered", "value": 8 }
  }
}
```
Aucun miroir historique pour `execution_quality` / `personal_rating`.

### Évaluation individuelle
```json
{
  "exerciseAssessments": {
    "schemaVersion": 1,
    "items": {
      "pullups": {
        "exerciseId": "pullups",
        "displayNameSnapshot": "Tractions",
        "dimensions": {
          "execution_quality": { "state": "answered", "value": 6 },
          "technical_difficulty": { "state": "answered", "value": "amplitude" },
          "limiter": { "state": "answered", "value": "grip" },
          "comment": { "state": "answered", "value": "…" }
        },
        "provenance": "session_feedback_af1"
      }
    }
  }
}
```

Persistance : `sessionFeedbacks[date].exerciseAssessments` — **pas** dans une cellule catalogue scalaire, **pas** dans `exercisePerceivedRatings`.

---

## D. Audit `exercisePerceivedRatings`

| Aspect | Constat |
|--------|---------|
| Signification | Ressenti **fiche exercice** (8 curseurs 1–5) → difficulté perçue globale |
| Granularité | Par exercice (clé catalogue / id), hors Feedback de séance |
| Stockage | `workoutData.exercisePerceivedRatings` |
| Consommateurs | `ExerciseDetailPage`, export sport, purge grades |
| Sync | Preferénces exercices / aggregate defaults |
| Influence analyses | Indépendante du Feedback séance |

**Choix AF1 :** contrat parallèle `exerciseAssessments` sur l’entry Feedback.  
**Collision :** aucune — chemins, sémantiques et clés distincts. Démontré par tests + provenance `session_feedback_af1`.

Structures apparentées non fusionnées : `exerciseSessionPerceived`, `exerciseSessionEffortStars` (étoiles séance calendrier).

---

## E. Interface

### Composition rapide AF1
1. Expérience  
2. Exécution  
3. Effort  
4. Énergie initiale  
5. Douleur  
6. Note personnelle (conclusion)

Compléments (sections repliables) : technique, performance, mental (concentration), bilan, objectif, douleur, contexte, notes, **Évaluer certains exercices**.

Conditionnel v1 inchangé (`maxPrimary: 1`).

### Captures
- Live app : **non disponibles** (gate Unlock) — voir `diagnostics/mafe-af1/screenshots/browser-unlock-gate.png` + `BROWSER_NOTES.md`.
- Preuve fonctionnelle UI : tests `SessionFeedbackAf1.ui.test.jsx` (données synthétiques).

**Action manuelle requise :** déverrouiller l’app puis rejouer le parcours §15 G sur profil/test isolé.

---

## F. Preuves de persistance

Fixtures : `diagnostics/mafe-af1/persistence-fixtures.json`.

Démontré par tests AF1 :
- Conservation exacte notes exécution / personnelle.
- Effacement explicite d’une note sans perte des autres.
- Feedback legacy sans dimensions AF1 inventées.
- Réconciliation conserve `exerciseAssessments`.
- Score legacy **identique** avec ou sans nouvelles notes dans `answers`.
- `personal_rating` ne mappe **pas** vers `ressenti`.

---

## G. Tests

### Commande
```bash
npx vitest run src/utils/__tests__/sessionFeedbackCatalog.test.js \
  src/utils/__tests__/sessionFeedbackConditional.test.js \
  src/utils/__tests__/sessionFeedbackSportContext.test.js \
  src/utils/__tests__/sessionFeedbackSchema.test.js \
  src/utils/__tests__/sessionFeedbackUtils.test.js \
  src/utils/__tests__/sessionFeedbackOffer.test.js \
  src/utils/__tests__/sessionFeedbackSessionSummary.test.js \
  src/utils/__tests__/sessionFeedbackAf1.test.js \
  src/components/__tests__/SessionFeedback.test.jsx \
  src/components/__tests__/SessionFeedbackAf1.ui.test.jsx
```

### Résultat brut
```
Test Files  10 passed (10)
Tests       102 passed (102)
```

### Ajoutés
- `sessionFeedbackAf1.test.js` (catalogue, sémantique, persist, exercices, legacy)
- `SessionFeedbackAf1.ui.test.jsx` (parcours UI synthétique)

### Non exécutés
- E2E navigateur live save/reload sur IndexedDB utilisateur — **bloqué Unlock** + protection données personnelles.
- Export/import sport bundle round-trip dédié AF1 — chemin existant non modifié ; non réexécuté ici.

---

## H. Performance

Mesures disponibles (Vitest, environnement local Windows) :
- Suites Feedback complètes : ~13,5 s (transform + jsdom).
- Interaction UI test « notes indépendantes » : ~1,2 s (render + clicks + save mock).
- Pas de mesure runtime production (ouverure Feedback live indisponible).

Limites : pas de profiling React Profiler / Lighthouse sur AF1. Aucune lecture historique complète ajoutée au clic.

---

## I. Modifications techniques

### Créés
- `src/utils/sessionFeedbackCatalogAf1Questions.js`
- `src/utils/sessionFeedbackMafeMeta.js`
- `src/utils/sessionFeedbackExerciseAssessments.js`
- `src/components/sessionFeedback/ExerciseAssessmentPanel.jsx`
- `src/utils/__tests__/sessionFeedbackAf1.test.js`
- `src/components/__tests__/SessionFeedbackAf1.ui.test.jsx`
- `diagnostics/mafe-af1/*`
- ce rapport

### Modifiés
- `sessionFeedbackCatalog.js` — merge AF1, RAPID 6 ids, `CATALOG_ANSWER_KEYS`, `getQuestion`+meta, sleep anchors
- `sessionFeedbackValidate.js` — multi_enum exclusif + ids exercices séance
- `sessionFeedbackSchema.js` — clés dérivées, union `exerciseAssessments`
- `SessionFeedback.jsx` — UI AF1
- `FeedbackScaleControl.jsx` — helpFr
- `FeedbackMultiSelect.jsx` — exclusivité + optionsOverride
- `useWorkoutData.js` — commit exerciseAssessments
- `SessionFeedbackDisplay.jsx` — label legacy + affichage notes AF1
- tests catalogue / UI existants (assertions RAPID)

### Décisions
1. Enrichir catalogue existant (pas de schéma parallèle).
2. Pas de miroirs historiques pour nouvelles notes.
3. Exercise assessments hors cellules scalaires.
4. Meta MAFE fusionnée via `getQuestion` (AF2/AF3 prêts).
5. Legacy weighted : relabel only.

### Alternatives écartées
- Convertir `experience` → note personnelle.
- Migrer sommeil vers enum qualitatif destructif.
- Fusionner avec `exercisePerceivedRatings`.
- Étendre `computeSessionFeedbackWeightedScore10`.

### Risques résiduels
- Gate Unlock empêche preuve navigateur live dans cette session.
- UI detailed plus riche → risque de surcharge si l’utilisateur déplie tout (mitigé : sections fermées par défaut sauf recovery/pain).
- `pride_level` proche sémantiquement de satisfaction / note perso — AF2 pourra éviter co-présentation inutile.

---

## J. Préparation AF2

### Prêt pour dépendances conditionnelles
- `execution_quality` bas/haut → `technique_limiter`, `technique_sacrificed`, `technique_maintained`.
- Douleur (déjà v1) + futurs `pain_unusual`.
- Couverture tags à étendre pour aspects techniques / regrets.

### Besoins sémantiques
Présents dans `QUESTION_MAFE_META.semanticNeeds` (ex. `execution_quality`, `technique_limiter_cause`, `personal_session_rating`).

### Limites conditionnel v1
- Budget 1 ; pas de purge persistée `not_applicable` ; pas de mémoire ; pas de règles exécution.

### Questions encore désactivées
`prior_fatigue_type`, `session_obstacles`, `desired_modifications`, `pain_unusual`, `pain_followup_evolution`, `perf_*`, `prochain_objectif`.

### Contrats inapplicabilité
`ANSWER_STATES.NOT_APPLICABLE` déjà prévu ; AF2 doit recalculer et retirer de l’UI sans effacer l’historique indépendant.

### Présentation AF3 (documenté, non instrumenté)
`PRESENTATION_COUNTING_RULES_AF3` dans `sessionFeedbackExerciseAssessments.js` :
exposé ≠ monté dans section repliée ≠ candidat calculé ≠ rerender.

---

## K. Verdict final

| | |
|--|--|
| **Verdict** | **GO AF1** |
| Garanties démontrées | Indépendance notes ; catalogue enrichi ; persist/reopen/clear ; pas de miroirs parasites ; legacy non étendu ; pas de collision perceivedRatings ; 102 tests |
| Garanties déclarées | Méta AF2/AF3 prêtes ; politique négative différenciée (pas de seuils) |
| Non vérifiées | Parcours navigateur live save/reload ; sync multi-device exerciseAssessments en prod |
| Blocages | Gate Unlock pour captures live |
| Passage AF2 | Après validation humaine + check manuel Feedback post-Unlock |

**Ne pas démarrer AF2 sans validation.**  
**Aucun commit effectué.**
