# RAPPORT AF0 — Momentum Adaptive Feedback Engine (MAFE)

**Date :** 2026-12-09  
**Mission :** Audit + architecture uniquement (pas d’implémentation AF1–AF9)  
**Verdict :** **GO** pour AF0 — passage à AF1 autorisé sous conditions listées en §J  
**Commit :** aucun (demande explicite)

---

## A. État de l’existant

### A.1 Cartographie des modules

| Couche | Fichiers | Rôle réel |
|--------|----------|-----------|
| Catalogue | `src/utils/sessionFeedbackCatalog.js` | Définitions questions, `ANSWER_STATES`, tiers, `makeAnswer`, IDs rapides/conditionnels |
| Validation | `src/utils/sessionFeedbackValidate.js` | Normalisation cellules, significativité, cohérence |
| Schéma / commit | `src/utils/sessionFeedbackSchema.js` | `commitSessionFeedback`, `commitCatalogFeedback`, miroirs historiques, reconcile |
| Utils | `src/utils/sessionFeedbackUtils.js` | `isSessionFeedbackFilled`, **score pondéré legacy** |
| Offre auto | `src/utils/sessionFeedbackOffer.js` | `shouldOfferSessionFeedback` |
| Contexte sportif | `src/utils/sessionFeedbackSportContext.js` | Snapshot prévu/enregistré, fiabilité, durée mesurée vs inconnue |
| Résumé UI | `src/utils/sessionFeedbackSessionSummary.js` | Headline compacte pour la barre |
| Conditionnel | `src/utils/sessionFeedbackConditional.js` | `collectCoverageTags`, `selectConditionalQuestions` |
| UI principale | `src/components/SessionFeedback.jsx` | Rapid + detailed + 1 question conditionnelle |
| Contrôles UI | `src/components/sessionFeedback/*` | Scale, segment, multi-select, collapsible, summary bar |
| Affichage historique | `src/components/sport/SessionFeedbackDisplay.jsx` | Lecture + **note pondérée legacy** |
| Persistance | `useWorkoutData.saveSessionFeedback` | Catalog commit ou legacy → `sessionFeedbacks[date]` |
| Ouverture | `TodayTab.handleSessionFeedback` + auto-offer post-save | Construit sportContext → modal |
| Consommateurs | Recap `extractDayFeedback`, CalendarHeatmap, History, XP (compte de clés seulement) | Miroirs root historiques |

**Absents (recherche code) :**  
`sessionFeedbackInterpret*`, `sessionFeedbackMemory*`, `QuestionMemory`, `FollowUpTopic`, `execution_quality`, `personal_rating`, `MAFE` — **aucun module**.

### A.2 Structures de données opérationnelles

**Cellule catalogue (contrat actuel) :**
```js
{ state: 'answered'|'not_answered'|'absent'|'declined'|'not_asked'|'not_applicable', value: * }
```

**Entry stockée (`sessionFeedbacks[YYYY-MM-DD]`) :**
- Miroirs historiques : `ressenti`, `difficulte`, `energieDebut`, `energieFin`, `douleur`, `motivation`, `sommeil`, `notes`, …
- `answers` : map catalogue v2
- `catalogVersion`, `completionState`, timestamps writer
- Métadonnées éventuelles : `totalReps`, `sessionDuration`, fingerprint sportif partiel

**Sport context (Lot A déjà livré) :**
- planned / recorded / missing, `isPartialVsPlan`
- `totalReps` (null si volume non résolu — pas de faux zéro)
- `durationKind`: `measured` | `unknown` (durée inventée interdite)
- `reliability.plan|volume|duration`

### A.3 Chemins d’exécution

1. **Ouverture manuelle / auto**  
   `TodayTab` → `buildSessionFeedbackSportContext` → `sportContextToSessionDataPayload` → `setShowSessionFeedback(true)`.

2. **Questionnaire**  
   Init `catalogAnswersFromStored` → UI rapid (4 Q) → optional detailed → `selectConditionalQuestions({ maxPrimary: 1 })` → patch sparse `dirtyKeys`.

3. **Sauvegarde**  
   `onSave` → `saveSessionFeedback(date, { useCatalogCommit, catalogDraft })` → `commitCatalogFeedback` → merge `sessionFeedbacks` → sync.

4. **Lecture Recap / Historique**  
   Miroirs root + `answers` via `extractDayFeedback` ; UI History affiche encore `computeSessionFeedbackWeightedScore10`.

### A.4 Fonctionnalités

| Fonctionnalité | Statut |
|----------------|--------|
| Stockage fiable par date | **Opérationnel** |
| Schéma v2 + cellules d’état | **Opérationnel** |
| Compatibilité anciennes données | **Opérationnel** |
| Catalogue central | **Opérationnel** (≈35 defs, périmètre MAFE incomplet) |
| Validation / normalisation | **Opérationnel** |
| Miroirs historiques | **Opérationnel** |
| Réponses partielles / effacements | **Opérationnel** |
| Ouverture auto post-exercices | **Opérationnel** |
| Feedback rapide + détails | **Opérationnel** |
| Résumé sportif fiable (fix 0 fantômes) | **Opérationnel** (séries absentes du résumé) |
| Moteur conditionnel v1 | **Partiel** (6–7 règles, budget 1, couverture sémantique basique) |
| Dimensions exécution / note personnelle | **Absentes** |
| Évaluations par exercice structurées MAFE | **Absentes** (notes perçu/exercice ailleurs, non branchées) |
| Mémoire adaptative / votes utilité | **Absentes** |
| Suivis longitudinaux | **Absentes** (stubs `perf_*` disabled) |
| Interprétation / restitution post-save | **Absentes** |
| Comparaisons multi-dimensions MAFE | **Absentes** |
| Évaluation Momentum versionnée | **Absente** ; **legacy weighted score encore exposé** |
| Adapter Recap MAFE | **Absent** (consomme miroirs) |

### A.5 Catalogue actuel vs familles MAFE

**Présent (proche spec) :**  
A1 énergie, A2 motivation, A3 sommeil (échelle 1–10 ≠ labels qualitatifs), A4/A5 fed/hydrated, C1 effort, E1/E2 intent, E4/E5 via adaptation, E10 partial, F1–F6 douleur (partiel), G1 experience, G3 energy_after, H place/equipment/partner/weather/notes.

**Manquant critique pour AF1 :**  
B1 exécution, G2 note personnelle, concentration (D), aspects techniques B2–B9, facteurs limitants riches C2–C9, bilans G4–G8, évaluations exercice.

**Conditionnels actifs :**  
`session_partial_status`, `adaptation_reason`, `effort_demand_reason`, `intent_blocker`, `dissatisfaction_reason`, `low_energy_reason`, `primary_limiter` (gate `maxPrimary>2` → rarement sélectionné).

---

## B. Écarts avec la spécification

Légende : ✅ satisfait · ◐ partiel · ❌ non · ⚠ à vérifier · ✖ incompatible (à isoler)

| Exigence MAFE | Verdict | Note |
|---------------|---------|------|
| Pertinence > quantité | ◐ | Conditionnel v1 + rapid 4Q ; pas d’arbitrage mémoire |
| Catalogue riche / UI sélective | ◐ | Catalogue moyen ; UI affiche encore beaucoup en detailed |
| Distinguer absence / zéro / non posé | ✅ | `ANSWER_STATES` + tests |
| Explicabilité interne | ◐ | Justifications dans candidats conditionnels ; pas exposées systématiquement |
| Résumé sportif fiable | ✅ | Correction 0 fantômes faite ; séries non affichées |
| Dimensions indépendantes (expérience, effort, énergie, exécution, concentration, note perso) | ◐ | 3/6 rapid ; exécution/concentration/note perso absents |
| Note Momentum versionnée | ❌ | Legacy `computeSessionFeedbackWeightedScore10` redistribue les poids — **à isoler, pas réutiliser comme MAFE** |
| Catalogue familles A–H complet | ◐ | Socle A/C/E/F/G/H partiel ; B/D/G2 absents |
| Sémantique réponses (none/unknown/declined) | ◐ | États OK ; taxonomies options incomplètes vs spec |
| Éval par exercice | ❌ | |
| Moteur conditionnel centralisé | ◐ | Pur + testé ; règles limitées, pas de recalcul d’inapplicabilité persisté |
| Couverture sémantique | ◐ | Tags basiques |
| Budget questions | ◐ | `maxPrimary: 1` UI |
| Mémoire adaptative | ❌ | |
| Réactivation / veille / désactivation explicite | ❌ | |
| Suivi longitudinal | ❌ | |
| Interprétation à niveaux de preuve | ❌ | |
| Restitution post-validation | ❌ | Fermeture après save |
| Analyses comparatives | ❌ | |
| Adaptation éditoriale analyses | ❌ | |
| Déterminisme local sans LLM | ✅ | Design actuel compatible |
| Protection données / XP | ✅ | XP = count keys ; ne pas brancher notes MAFE |
| Sync / reconcile | ✅ | Présent ; étendre sans casser |

**Incompatibilités à traiter (pas bloquantes AF0) :**
1. Score pondéré legacy ≠ contrat note Momentum — affiché dans History.
2. `effort` miroir `difficulte` (sémantique historique « difficulté » ≠ effort perçu MAFE) — conserver provenance, ne pas fusionner.
3. Sommeil catalogue = échelle 1–10 vs enum qualitatif spec — migrer options sans écraser l’historique.

---

## C. Architecture proposée

### C.1 Principe

**Étendre le socle existant** (`catalog` → `validate` → `schema` → `conditional` → `sportContext` → UI).  
Ne pas créer 13 packages artificiels. Introduire des modules purs derrière des facades stables.

### C.2 Modules

| ID | Responsabilité | Action |
|----|----------------|--------|
| A Catalogue | `sessionFeedbackCatalog.js` | **Réutiliser / enrichir** (AF1) |
| B Contexte sportif | `sessionFeedbackSportContext.js` + summary | **Réutiliser** ; ajouter `seriesCount` si fiable |
| C État questionnaire | UI + draft sparse | **Réutiliser** ; extraire hook `useFeedbackDraft` en AF7 si besoin |
| D Conditionnel | `sessionFeedbackConditional.js` | **Étendre** (AF2) → éligibilité / coverage / budget |
| E Mémoire | **Créer** `sessionFeedbackMemory.js` + events store (AF3) | Dérivés reconstruisibles |
| F Pertinence | **Créer** `sessionFeedbackRelevance.js` (AF3) ou fusionner dans conditional v2 | Règles puis score interne optionnel |
| G Suivis | **Créer** `sessionFeedbackFollowUps.js` (AF4) | |
| H Notation | **Créer** `sessionFeedbackScoring.js` (AF5) | Note perso / exécution / Momentum **gated** |
| I Interprétation | **Créer** `sessionFeedbackInterpret.js` (AF5) | Observations + preuves |
| J Comparatif | **Créer** `sessionFeedbackCompare.js` (AF6) | |
| K Éditorial | **Créer** `sessionFeedbackEditorial.js` (AF8) | |
| L Interface | `SessionFeedback.jsx` + sous-composants | **Évoluer** AF7 ; pas de refonte avant moteurs |
| M Persistance | schema + `sessionFeedbacks` + map mémoire séparée | **Étendre** |
| N Adapter Recap | **Créer** plus tard `sessionFeedbackRecapAdapter.js` | Après AF5–AF6 ; pas de circularité |

### C.3 Contrats (cibles — extension compatible)

```ts
QuestionDefinition // déjà ~QuestionDef ; ajouter: family, semanticNeeds[], eligibility, reactivationPolicy, cost
QuestionCandidate  // déjà dans conditional (priority, trigger, justificationFr, evidence, limits)
QuestionSelection  // { selected, rejected[], budget, reasons }
QuestionMemory     // stats + adaptiveState + explicitPreference (dérivé d’événements)
FeedbackAnswer     // cellule actuelle + temporalité (answeredAt, sessionDate)
ExerciseAssessment // { exerciseId, occurrenceKey?, dimensions: FeedbackAnswer[] }
FollowUpTopic      // id, origin, exerciseId?, state, history[]
SessionEvaluation  // { kind: 'personal'|'execution'|'momentum', value, version, coverage, limits }
FeedbackObservation // id, family, evidenceLevel, sources[], textFr, limits[], fingerprint
EditorialPreference // targetType, targetId, vote, contextKey, updatedAt
PresentationEvent  // questionId, sessionDate, shownAt, reason — pas un render React
UtilityVote        // questionId|observationId, vote, sessionDate, updatedAt (idempotent)
```

### C.4 Flux de données cible

```
Snapshot sport → SportContext
     ↓
Answers draft + Memory + FollowUps + Prefs
     ↓
Eligibility → Triggers → Coverage → Relevance → Budget
     ↓
UI (rapid / conditional / optional deep)
     ↓
commitCatalogFeedback (réponses)  ‖  appendMemoryEvents (apprentissage)
     ↓
Interpret + Compare (post-save, non bloquant pour persist)
     ↓
Restitution UI  →  (plus tard) Recap adapter
```

### C.5 Persistance proposée

| Donnée | Emplacement | Notes |
|--------|-------------|-------|
| Réponses séance | `workoutData.sessionFeedbacks[date]` | **Inchangé** comme source de vérité |
| Évals exercice | `answers.exercise_assessments` ou sous-clé versionnée dans l’entry | Éviter store parallèle concurrent |
| Events mémoire / votes / follow-ups | `workoutData.sessionFeedbackMemory` (map séparée) | Reconstructible ; sync via reconcile dédié |
| Prefs explicites désactivation | dans memory `explicitPrefs[questionId]` | Priorité absolue |

Pas de migration destructive. Champs inconnus conservés.

### C.6 Sync

Étendre le pattern `reconcireSessionFeedbackEntry` : merge par date pour feedbacks ; merge idempotent par `eventId` / `voteKey` pour mémoire. Réouverture Feedback ≠ nouvel événement de présentation.

---

## D. Décisions techniques

### D1 — Réutiliser le catalogue + cellules d’état
- **Solution :** enrichir `SESSION_FEEDBACK_QUESTIONS`, garder `ANSWER_STATES`.
- **Alt. :** nouveau schéma parallèle → rejeté (double vérité).
- **Risque :** inflation catalogue sans moteur → mitigué par tiers + sélection.
- **Réversible :** questions `enabled: false` / tier `future`.

### D2 — Ne pas promouvoir le score pondéré legacy en « Note Momentum »
- **Solution :** garder la fonction pour compat History ; marquer deprecated ; MAFE scoring versionné séparé, **désactivé** jusqu’à contrat validé (AF5).
- **Alt. :** supprimer immédiatement → risque régression UI History.
- **Risque :** confusion utilisateur si les deux coexistent → label clair + ne pas comparer.
- **Réversible :** feature flag d’affichage.

### D3 — Mémoire par événements reconstruisibles
- **Solution :** journal d’événements (présentation réelle, réponse, vote, désactivation) → agrégats dérivés.
- **Alt. :** compteurs seuls → rejeté (inauditable, double-comptage).
- **Risque :** volume storage → events sparsés, compaction périodique optionnelle.
- **Réversible :** rebuild depuis events.

### D4 — Conditionnel v1 reste le noyau AF2
- **Solution :** étendre `selectConditionalQuestions` (éligibilité stricte → candidats → coverage → budget) plutôt que nouveau moteur React.
- **Alt. :** rules engine générique → suringénierie AF2.
- **Risque :** fichier monolithique → extraire `coverage.js` / `eligibility.js` si >~500 L.

### D5 — Séries dans le résumé seulement si fiables
- **Solution :** ajouter `seriesCount` au sportContext uniquement depuis logs structurés ; sinon omettre (comme durée).
- **Alt. :** estimer séries depuis reps/sets théoriques → rejeté (invention).

### D6 — Note personnelle ≠ experience
- **Solution :** nouveaux IDs `execution_quality`, `personal_rating` (AF1) ; `experience` reste G1.
- **Alt. :** renommer `ressenti` → note perso → **interdit** (casse historique / Recap).

### D7 — Pas de LLM / pas de lien XP
- Confirmé. Exploration = stratégie déterministe (hash stable sessionDate+questionId si besoin).

---

## E. Mémoire adaptative (contrat AF3)

### E.1 Mémorisé
Par `questionId` (+ optionnellement `contextKey` : focus séance / famille exo) :
- presentationsShown, responses, significantResponses, noneCount, unknownCount, declinedCount, ignoredShownCount
- votes useful / useless / repetitive (derniers votes idempotents)
- lastPresentedAt, lastSignificantAnswerAt, lastVoteAt
- adaptiveState : `new|active|spaced|dormant|reactivated|explicitly_disabled`
- explicitPreference : `null|prefer|reduce|disable`

### E.2 Comptage
- **Présentation** = question effectivement montée dans le DOM parcours (pas un `useMemo` candidat).
- Fermeture globale Feedback ≠ vote « inutile » sur toutes les questions.
- Question calculée non affichée ≠ présentation.
- Vote modifié = upsert, pas +1.

### E.3 Reconstruction
`rebuildQuestionMemory(events) → QuestionMemory` pur, testable, déterministe.

### E.4 Application préférences
Ordre : désactivation explicite → non-éligible → coverage → relevance → spacing/dormant → budget.

### E.5 Veille / espacement
Règles documentées (seuils configurables) : ex. nombreuses réponses « none » **sur questions où none = faible info nouvelle** → spaced/dormant.  
**Ne pas** pénaliser uniformément « aucune douleur ».

### E.6 Réactivation
Nécessite : changement identifiable + lien plausible + incertitude ouverte + pas de disable explicite + cooldown.  
Trace `reactivationReason` obligatoire.

### E.7 Désactivation explicite
Jamais contournée par le score de pertinence. Réactivation seulement via prefs utilisateur.

---

## F. Notation

| Note | Contrat | Statut proposé |
|------|---------|----------------|
| Personnelle (`personal_rating`) | Jugement global user 1–10, jamais corrigé, indépendant XP | **À ajouter AF1** ; restitution AF5/AF7 |
| Exécution (`execution_quality`) | Auto-éval technique 1–10, non biomécanique | **À ajouter AF1** |
| Expérience (`experience`) | Déjà là — distincte de la note perso | Conserver |
| Effort / énergie | Déjà là — contextuelles, non pénalisantes auto | Conserver |
| Momentum | Appréciation structurée versionnée ; couverture min ; pas de redistribution silencieuse des poids ; si couverture insuffisante → qualitative / indisponible | **Contrat AF5, formule non activée sans validation** |
| Legacy weighted | Existe ; **ne pas** la présenter comme vérité MAFE | Isoler / déprécier affichage |

**Comparabilité :** même `kind` + même `formulaVersion` uniquement.  
**Décisions à valider avant activation Momentum score :** dimensions, pondérations, couverture min, texte d’explication utilisateur.

---

## G. Plan de tests

### G.1 Existant (exécuté 2026-12-09)
```
8 files / 79 tests PASS
sessionFeedbackCatalog, Conditional, SportContext, Schema, Utils, Offer, SessionSummary, SessionFeedback.test.jsx
```

### G.2 À ajouter par lot
- **AF1 :** nouvelles questions, mapping historique, non-régression miroirs, exercise assessments schema
- **AF2 :** matrice conditionnelle spec §70 + changement de réponse → inapplicable
- **AF3 :** profils longitudinaux A–H (§72), no double-count, disable explicite
- **AF4 :** follow-ups create/resolve/reopen
- **AF5 :** notation + observations niveaux de preuve (§73–74)
- **AF6 :** populations, jours sans feedback ≠ 0 (§75)
- **AF7/AF9 :** navigateur (ouverture, résumé, conditional UI, restitution, reload)
- **Caractérisation AF0 :** tests existants **servent déjà** de filet ; pas de nouveau code métier AF0

### G.3 Non exécuté ici
- Tests navigateur manuels E2E (hors scope AF0 audit)
- Sync multi-device mémoire (module absent)

---

## H. Plan d’implémentation (AF1–AF9 ajusté)

| Lot | Contenu | Ajustement vs spec | Dépendance |
|-----|---------|-------------------|------------|
| **AF1** | Catalogue : `execution_quality`, `personal_rating`, amorces B/D/C utiles, schéma exercise assessment, sleep enum **compatible**, ne pas afficher tout | Prioriser IDs critiques + `enabled` flags | GO AF0 |
| **AF2** | Conditionnel v2 : éligibilité, deps exécution, douleur, coverage élargie, budget configurable, purge inapplicables | S’appuyer sur fichier existant | AF1 IDs |
| **AF3** | Mémoire + events + relevance légère + prefs | Fusion relevance dans conditional OK si plus simple | AF2 |
| **AF4** | Follow-ups longitudinaux | Après mémoire (réutilise events) | AF3 |
| **AF5** | Restitution notes + interpret ; **Momentum score gated off** | Ne pas activer formule | AF1 + historique |
| **AF6** | Historique 7 feedbacks + comparaisons | | AF5 observations |
| **AF7** | UX complète branchée sur moteurs réels | Pas de fake intelligence | AF2–AF6 partiels OK en progressive disclosure |
| **AF8** | Éditorial analyses | | AF5+AF6 |
| **AF9** | Validation globale + doc + prep Recap adapter | | tout |

**Correctifs ciblés possibles avant/pendant AF1 (hors refonte) :**
- Masquer ou relabeliser note pondérée legacy dans History.
- Afficher `seriesCount` si logs structurés disponibles.
- Exposer `justificationFr` conditionnelle discrètement (déjà dans moteur).

---

## I. Preuves

### I.1 Tests exécutés
```
npx vitest run [8 suites feedback]
→ Test Files 8 passed | Tests 79 passed
Duration ~11s
```

### I.2 Fichiers inspectés (principaux)
- `sessionFeedbackCatalog.js`, `Conditional.js`, `SportContext.js`, `SessionSummary.js`, `Schema.js`, `Validate.js`, `Utils.js`, `Offer.js`
- `SessionFeedback.jsx`, `sessionFeedback/*`, `SessionFeedbackDisplay.jsx`
- `TodayTab.jsx` (handleSessionFeedback), `useWorkoutData.js` (saveSessionFeedback)
- Consommateurs Recap / CalendarHeatmap / XP
- Suites `__tests__` associées

### I.3 Fichiers modifiés pendant AF0
- **Ce rapport uniquement** : `RAPPORT_AF0_MAFE_AUDIT_ARCHITECTURE.md`
- Aucune modification métier / UI / tests

### I.4 Limites observées
- Graft `callers` incomplet sur certaines méthodes hook (ex. `saveSessionFeedback`) — complété par grep.
- Pas d’audit runtime navigateur dans AF0.
- Volume exact « séries » non encore dans sportContext.

### I.5 Risques ouverts
1. Confusion legacy weighted vs futures notes MAFE.
2. Miroir `difficulte` ← effort (sémantique historique).
3. Croissance catalogue sans AF2/AF3 → surcharge UI detailed.
4. Sync mémoire multi-device à spécifier en AF3.
5. Exercise assessments : collision possible avec `exercisePerceivedRatings` existants — **ne pas fusionner sans adaptateur**.

---

## J. Verdict

### GO / NO-GO
**GO pour AF0.**

Le socle (stockage, catalogue v2, validation, sport context, conditional v1, UI rapid/detailed, tests 79/79) est **suffisamment fiable** pour construire MAFE par lots.  
Les écarts majeurs (mémoire, interprétation, note perso/exécution, restitution, comparaisons) sont **absents mais non bloqués** par une architecture incompatible.

### Conditions de passage à AF1
1. Validation humaine de ce rapport (architecture §C, décisions §D, notation §F).
2. Accord sur les IDs AF1 prioritaires : au minimum `execution_quality` + `personal_rating`.
3. Accord : **ne pas** activer de note Momentum numérique dans AF1.
4. Accord : isoler / ne pas étendre `computeSessionFeedbackWeightedScore10` comme score MAFE.
5. Pas de commit sans demande explicite.

### Décisions restant à valider
- Libellés FR exacts note personnelle vs expérience.
- Forme sommeil (enum qualitatif vs échelle) et stratégie de compat.
- Emplacement persisté des exercise assessments vs stores perçus existants.
- Seuils mémoire (veille / réactivation) — proposer valeurs en AF3, valider avant prod.
- Formule Momentum (AF5) — validation séparée avant affichage.

---

*Fin du rapport AF0 — MAFE.*
