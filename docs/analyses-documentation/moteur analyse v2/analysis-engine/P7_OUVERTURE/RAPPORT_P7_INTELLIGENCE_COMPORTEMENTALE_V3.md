# P7 — Intelligence comportementale multidimensionnelle (v3)

**Édition :** `p7-open-v3` · partie `p7: behavioral-intelligence-v3`  
**Base :** `p7-open-v2` (non régressive)  
**Statut :** P7 ouverte · P6 clôturée · P8 non ouverte · **aucun commit**  
**Source conceptuelle :** contenu des sections I–XIII + 18 scénarios fournis dans la requête (`Texte collé(6).txt` absent du disque).

---

## A — État v2 préservé

| Capacité v1/v2 | Module | Statut |
|---|---|---|
| Implication fréquence/contenu | `p7SportingLayer.js` | Conservé |
| Régularité adaptative (`athleteTrainingIdentity`) | `assessAdaptiveRegularity` | Conservé, composé |
| Projection pratique | `buildPracticeContinuityProjection` | Conservé |
| `recovery_context` | `p7RecoveryContext.js` | Conservé |
| Scénarios 1× vs 2× | `p7ProgramScenarios.js` | Conservé + enrichi hints |
| Arbitrage multi-conseils | `p7AdviceArbitration.js` | Conservé + obsolescence / contraintes |
| UI `P7ImplicationBlock` | inchangée structurellement | Étiquettes `data-p7-behavioral` ajoutées |

**Tests non-régression exécutés :** 82 PASS  
(v1 17 + v2 14 + v39 11 + v38/traj 22 + **v3 comportemental 18**)

Aucun second moteur de régularité, aucun score de discipline, aucune chaîne de publication parallèle.

---

## B — Matrice d’intégration (conceptuel → code)

| Exigence conceptuelle | Spec | Impl. v2 | Couverture réelle v3 | Écart restant | Source nécessaire |
|---|---|---|---|---|---|
| 4 normalités | §11/13 | Partiel (statistique via z) | `assessFourNormalities` | Stratégique sans objectif stocké | Objectif produit |
| Empreinte A–G | — | Fréquence seule | `buildBehavioralFootprint` | Adhérence plan si plan non fourni | Plan historique |
| Dynamique trajectoire | — | Non | `classifyFrequencyTrajectory` | Cycles fins | — |
| Interruptions / reprises | recovery gap | Gaps d’exposition | `detectQuietStretches` + profil empirique | Absences confirmées ↔ plan | Qualification |
| Résilience | — | Non | `buildResumeProfile` | Pas de survie/Bayes calibrés | Effectifs |
| Seuils multidimensionnels | — | Cas A–E régularité | 7 dimensions ordinales | Pas de notes /100 | — |
| Facteurs ± | — | Tensions arbitrage | `confrontBehavioralEvidence` | — | — |
| Confrontation hypothèses | — | Non | openHypotheses + confiance séparée | — | — |
| Soutenabilité | scénario B | Partiel | path E + hints scénario | — | Feedback difficulté |
| Conséquences sportives | ledger | recovery | Localisation famille (F) ; pas de déficit physio | Ledger séries multi-groupes | — |
| Mémoire multi-temporelle | mémoire éditoriale | Non comportementale | `buildMultiTemporalReferences` | Pas de persistance dérivée dédiée | Registry existant |
| Contrefactuels | projection | 1×/2× | + maintien / antérieur / reprise allégée | — | — |
| Évolution conseils | arbitrage | Dédup | `obsolete` si reprise | Continuum multi-jours mémoire | Publications |
| Intentions rédactionnelles | — | Non | `editorialIntents` | LLM non branché | — |
| 8 horizons | voix | voiceKey | Focalisation via voiceKey ; pas 8 textes clones | Recette Chrome | — |
| Qualification événements | P6 contracts | plannedMissEvidence bool | `p7EventQualification.js` | Branchement calendrier produit | Plan frozen |
| Objectifs | §11 | Paramètre optionnel | Consommé si fourni ; jamais inventé | Persistance UI | Produit |
| Couverture | — | Abstentions | `insufficient_miss_proof` | — | — |
| Nutrition | registre | Backlog | Non développé (abstention documentée) | Sources nutrition | — |

La matrice a guidé le code ; ce rapport ne remplace pas l’implémentation.

---

## C — Intelligence comportementale ajoutée

### Modules

| Fichier | Rôle |
|---|---|
| `p7EventQualification.js` | Qualifie l’événement **avant** interprétation |
| `p7BehavioralFootprint.js` | Empreinte A–G + refs multi-temporelles + profil reprise |
| `p7BehavioralReasoning.js` | Dimensions, 4 normalités, confrontation, texte, paths A–F |
| `p7SportingLayer.js` | `behavioralContext` → carte `disc_p7_behavioral_intelligence` |
| `p7AdviceArbitration.js` | Obsolète / santé / charge conditionnelle |
| `p7ProgramScenarios.js` | `behavioralHints` + scénarios contrefactuels |
| `P7ImplicationBlock.jsx` | Dimensions, intentions, obsolete |

### Règles essentielles respectées

- Pas d’absence comportementale sans preuve de plan.
- Épisode ouvert exclu de sa propre référence.
- Pas de moyenne pondérée → verdict unique.
- Pas de causalité inventée (path E = hypothèse ouverte).
- Pas de score discipline.

### Intégration

```text
applyP7Layer({ ..., behavioralContext: {
  qualifiedEvents, episode, justification,
  resumeObserved, loadIntensifiedBefore,
  familySkew, confirmedMissEpisodes, behavioralHints
}})
```

Calcul hors React ; consommé via extras + `P7ImplicationBlock` existant.

---

## D — Parcours A–F démontrés

| Parcours | Preuve test | Résultat |
|---|---|---|
| **A** Même absence, reprise opposée | `resilient_profile` vs `fragile_resume_profile` | Conseils distincts |
| **B** Absence / report / maladie / inconnue | 4 codes/abstentions distincts | Inconnue → abstention |
| **C** Même taux, trajectoires inverses | ascending vs descending | Textes différents |
| **D** Interruption → reprise | `consolidate_resume` + obsolete arbitrage | Alerte prolongation déclassée |
| **E** Après intensification | hypothèse `sustainability_strain` | Sans causalité forcée |
| **F** Famille localisée | `local_session_structure` | Pas de déficit physiologique |

Entrées : événements qualifiés synthétiques 2025 (pas nov. 2026).  
Sorties : implication + dimensions + confrontation + limites + publication ou abstention.

---

## E — Arbitrage et interactions

Exemples couverts :

| Situation | Effet |
|---|---|
| Reprise documentée + conseil prolongation | Relation `obsolete` |
| Contrainte santé + conseil d’intensification | Filtré `insufficiently_supported` |
| Charge déjà intensifiée + progression pure | Marqué `conditional` (score ↓) |
| Progression vs recovery même sujet | Bilan unifié v2 conservé |

Facteurs qui **renforcent** / **atténuent** / **contredisent** : structure `confrontation` sur chaque carte comportementale.

---

## F — Mémoire et temporalité

- Références : immédiat / récent / 90 j / historique / période soutenable / trajectoire.
- Interruption ouverte **exclue** de la référence (`openEpisodeExcluded`).
- Reprise : change `pathTag` et déclasse les conseils de prolongation.
- Pas d’apprentissage causal « grâce à la reco ».
- Mémoire éditoriale P6/registry : non dupliquée ; continuité via arbitrage + path D.

---

## G — Intégration UI

| Élément | Statut |
|---|---|
| `P7ImplicationBlock` | Réutilisé |
| `data-p7-behavioral` / `data-p7-path` | Ajoutés |
| `data-p7-dimensions` / `data-p7-intents` / `data-p7-obsolete` | Ajoutés |
| Nouvelle catégorie UI indépendante | **Non créée** |
| Observation Chrome 8 horizons | **Non faite** |

Publication réelle si `behavioralContext` fournit un signal d’épisode (qualification / reprise / report / couverture inconnue).

---

## H — Tests et limites

| Suite | Résultat |
|---|---|
| `p7BehavioralIntelligence.test.js` | **18 PASS** |
| `p7Tranche2Functional.test.js` | **14 PASS** |
| `p7VerticalOpen.test.js` | **17 PASS** |
| Cohérence / v38 / trajectoire | **33 PASS** |
| **Total exécuté cette passe** | **82 PASS** |

### Non couvert / non démontré

- Branchement automatique calendrier produit → `behavioralContext` (nécessite wiring UI/pipeline des plans frozen).
- Persistance objectif utilisateur.
- Nutrition (sources insuffisantes → abstention volontaire).
- Analyse de survie / Bayes calibrés (effectif faible → profil empirique borné).
- Recette navigateur 8 horizons.
- LLM rédactionnel (structure déterministe seule).

---

## I — Avancement P7

| Exigence | Code consommé | UI | État |
|---|---|---|---|
| Implication / régularité / projection v1 | Oui | Oui | **Démontré** |
| recovery_context | Oui | Oui | **Démontré** |
| Scénarios 1×/2× + contrefactuels légers | Oui | Oui | **Démontré** |
| Arbitrage multi-conseils contextuel | Oui | Oui | **Démontré** |
| Qualification événements | Oui (API) | Via contexte | **Démontré** (tests) / **Partiel** produit |
| Empreinte + refs multi-temporelles | Oui | Via dimensions | **Démontré** |
| Raisonnement multifactoriel A–F | Oui | Oui si contexte | **Démontré** |
| Objectif stocké | Paramètre | Non | **Préparé** / non produit |
| Couverture / abstention | Oui | Texte limites | **Démontré** |
| Nutrition | Non | — | **Non développé** (abstention) |
| Registre connaissances | 8 actives + backlog | — | **Partiel** |
| Mémoire rétrospective multi-jours | Arbitrage + path D | — | **Partiel** |
| Recette Chrome 8 h | — | — | **Non démontré** |
| Probabilités précises de prolongation | Explicitement évitées | — | **Non développé** (volontaire) |

---

## J — Plan de clôture P7 (fini, non remplacé)

Obligations initiales **conservées** + capacités comportementales intégrées en 3 ensembles de travail (pas 3 phases B0–B9 supplémentaires).

### Ensemble 1 — Comprendre les habitudes
1. Qualification branchée sur les plans frozen réels du calendrier.
2. Empreinte + refs multi-temporelles (déjà en code) alimentées en prod.
3. Interruptions / reprises confirmées dès que la preuve plan existe.

### Ensemble 2 — Comprendre leurs implications
4. `recovery_context` + confrontation comportementale (déjà composés).
5. Arbitrage contextuel (déjà étendu).
6. Soutenabilité / familles localisées (paths E–F) dès feedback / ledger dispo.

### Ensemble 3 — Comprendre leur évolution
7. Scénarios conditionnels enrichis (déjà) + réorganisation famille omise si données.
8. Continuité mémoire publications (éviter 4× le même conseil) — **à finaliser**.
9. Validation sorties + recette produit 8 horizons.

### Toujours requis pour clôturer P7
- **Objectif sportif explicitement stocké** (chemin minimal produit).
- **1–2 règles backlog** branchées si preuves fiables.
- **Nutrition :** abstention précise ou règle sourcée — pas de carence inventée.
- **Recette navigateur** 8 horizons sans régression P6.

### Extensions futures (ne bloquent pas indéfiniment P7)
- Analyse de survie / modèles de transition calibrés.
- Apprentissage rétrospectif multi-épisodes persisté.
- Intelligence rédactionnelle LLM sur dossier de preuves uniquement.
- Extension de la même philosophie hors absences (stagnation, abandons d’exercices, etc.).

---

## Décision

**P7 reste ouverte.** Socle v1+v2+v3 comportemental démontrable.  
P8 non ouverte. Aucun commit. Aucune migration destructive.
