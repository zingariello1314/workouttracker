# P8 — Tranche 3 · Intégration finale et préparation de clôture

**Édition :** `p8-open-v3` · `p8: recap-listener-closure-prep-v3`  
**Base :** `p8-open-v2` / `product-bridge-v2`  
**P6/P7 :** clôturées, non rouvertes · **Git :** aucun commit

---

## Niveaux de preuve

| Niveau | Statut tranche 3 |
|--------|------------------|
| Test unitaire | **Oui** — invalidation, mutations A–D, concurrence, HypothesisPlanner roadmap |
| Intégration fixture | **Oui** — écouteur simulé + cache ciblé ; équivalence multi-horizons L1 ; non-régression P7/P8 (49 tests) |
| Publication produit observée (code) | **Oui** — `useRecapTabMetrics` écoute `momentum:p8-sport-mutation` → `resolveP8RecapInvalidation` → cache → génération |
| Parcours navigateur profil de test | **Non** — non exécuté dans cette tranche |
| Validation Chrome utilisateur | **Non** (volontaire) |

Aucun test n’écrit les données sportives personnelles.

---

## A — Branchement réel

```
Mutation UI (saisie / historique / Settings)
  → updateData  ou  setSportObjectivePrefs → updateData
       1. attachP8MutationsToPayload (journal si correction/séance)
       2. saveToDB
       3. emitP8MutationEvent (level: product_persistence)  — uniquement post-save confirmé
  → useRecapTabMetrics.onP8Mutation
       → resolveP8RecapInvalidation (impact.periods + previous/habit)
       → invalidateRecapMetricsCacheForP8 (targeted | full si conservateur)
       → genRef++ / softCancel / clearPublishableInsights si horizon courant touché
  → Worker runFor → decideProductPublication avant mémoire + setBundle
```

**Garanties code :**

| Garantie | Mécanisme |
|----------|-----------|
| Pas d’event définitif sur brouillon | Emit uniquement après `publishConfirmedSave` |
| Pas de mutation « sauvegardée » si écriture échoue | Event après succès persist |
| Pas de double chemin | Un seul emit post-`updateData` |
| Pas de recalcul hors pertinence | `FEEDBACK` ignoré ; plan `invalidate: false` court-circuite |
| Dépendances indirectes | Comparateurs `previous` / `habit` ; date absente → `SAFETY_BROADEN` |
| Pas de résultat périmé | `decideProductPublication` refuse écriture si génération / révision obsolète |

**Comparateurs :** les fenêtres `previous` et `habit` participent à l’invalidation. `baseline` / `longTerm` ne sont **pas** traités comme comparateurs automatiques des horizons courts (évite d’invalider `today`/`7d` pour une date d’octobre). En cas d’incertitude → invalidation conservatrice documentée.

---

## B — Mutations démontrées

| Parcours | Détection | Chemin produit | Preuve |
|----------|-----------|----------------|--------|
| **A** Correction historique | `HISTORICAL_SESSION_CORRECTION` + `notSportEvolution` | `updateReps` → draft → `updateData` | Intégration attach + journal ; **pas** parcours navigateur |
| **B** Nouvelle séance | `NEW_SESSION` | Idem persist séance | Contrat + attach ; **pas** UI live |
| **C** Suppression | `DELETE_OR_CANCEL` | Persist suppression / uncheck | Contrat ; **pas** UI live |
| **D** Objectif | `OBJECTIVE_CHANGE` | `SettingsTab` → `setSportObjectivePrefs` → `buildSportObjectivePrefsPatch` → **`updateData`** | Chemin exact Context vérifié ; invalidation 8 horizons conseils |

**Limite honnête :** les quatre parcours sont branchés et testés au niveau contrat/intégration fixture. Ils ne sont **pas** déclarés « démontrés produit UI » faute d’observation navigateur sur profil isolé.

---

## C — Dépendances

Cas couverts en tests :

1. Correction dans la fenêtre principale → horizons concernés.
2. Correction hors principal mais dans `previous` (ex. 10 oct vs 30d fin 28 nov) → `30d` invalidé ; `today`/`7d` préservés.
3. Agrégats / familles : mutation d’exercice peut toucher horizons via volume — indépendance carte homonyme (`exB`) non forcée comme invalidation exclusive.
4. Objectif → tous horizons (conseils P7), faits sportifs non réécrits comme évolution.
5. Date absente → élargissement conservateur.

Justesse > granularité : mieux invalider un horizon de trop que publier une carte périmée.

---

## D — Équivalence

### Niveaux de calcul

| Niveau | Signification | Statut |
|--------|---------------|--------|
| **L1** Invalidation ciblée des horizons | Horizons touchés reconstruits intégralement | **Atteint** (`P8_ACHIEVED_CALC_LEVEL = 1`) |
| **L2** Réutilisation indépendante | Caches des horizons `skipped` conservés | **Amorce** (`invalidateRecapMetricsCacheForP8` mode `targeted`) |
| **L3** Révision fine des dépendances | Faits/phénomènes unitaires seulement | **Non atteint** |

Ne pas confondre L1 opérationnel avec L3.

### Comparaison multi-horizons

`runEightHorizonEquivalence` :

- **A** = recalcul P8 sur `plan.periods` uniquement.
- **B** = recalcul froid indépendant sur les mêmes horizons (référence).
- Comparaison sémantique des listes de découvertes ; divergences listées (pas masquées dans un booléen seul).

Résultat fixture compacte (fin 2026-11-28) : `equivalent === true`, `calcLevel: 1`, horizons courts `today`/`7d` souvent `skipped` pour une correction mi-octobre.

Durée wall test équivalence ~**2,7 s** (machine de dev, Vitest) ; test perf exposé ~**1,8 s** sur sous-ensemble `[30d,3m,all]`.

---

## E — Mémoire

- Correction journalisée : `eventTime` = date séance, `knownAt` = date de correction, `notSportEvolution: true`.
- As-of reconstruit uniquement avec journal ; sans journal → `reconstructible: false` (pas d’invention).
- Objectif : `appliedAt` via patch prefs ; pas de réécriture rétroactive des faits de reps.
- Distinction documentée : correction historique ≠ nouvel épisode sportif au jour de correction.

---

## F — Concurrence

`simulateOutOfOrderPublication` + gate produit :

1. Mutation A → calcul A.
2. Mutation B → calcul B termine avant A → B publié.
3. A arrive ensuite → `decideProductPublication` : `publish: false`, `writeMemory: false`.

Dans le flux Recap réel : écouteur incrémente `genRef`, annule soft la requête en cours, efface les insights publiables de l’horizon courant si touché — puis le Worker republie uniquement si la génération courante matche.

Un paquet P6/P7/P8 ne doit pas mélanger deux révisions : gate unique au point d’écriture.

---

## G — Performance

Environnement : Vitest / fixture isolée compacte — **pas** une référence utilisateur Chrome.

| Mesure | Observation |
|--------|-------------|
| Équivalence multi-horizons (test) | ~2715 ms wall |
| Perf sous-ensemble 3 horizons | ~1849 ms wall |
| Champs exposés | `incrementalMs`, `fullMs`, `periodsInvalidated`, `periodsPreserved`, note textuelle |
| Long Tasks / mémoire navigateur | **Non mesurés** (hors harness) |
| Accélération % seule | **Non publiée** comme preuve |

Sur petite fixture, le chemin P8 (horizons touchés) peut être comparable au froid restreint ; l’intérêt réel est l’**économie d’horizons préservés** (`periodsPreserved`), pas un pourcentage marketing.

Tranche 2 ~530 ms = autre fixture / autre périmètre — ne pas les fusionner.

---

## H — Produit

| Élément | Démontré code | Observé UI |
|---------|---------------|------------|
| Bandeau / cartes après mutation | Invalidation + republish path | Non |
| Graphiques même snapshot | Gate génération | Non |
| Conclusions infirmées retirées | Clear insights + recalcul | Non |
| Conseils P7 objectif | Invalidation 8 horizons | Non |
| Navigation fluide | Soft cancel + startTransition | Non |

Instrumentation : traces `f70iTrace` / `p8_mutation_invalidate` (génération, periods, skipped, calcLevel) — pas de console P8 géante. Export Chrome utilisateur : non généré ici ; déclenchable côté utilisateur si besoin.

---

## I — AnalyticalHypothesisPlanner

**Statut :** `roadmap_only_not_shipped` — `p8HypothesisPlannerRoadmap.js`.

Conservé explicitement :

- Sources canoniques (P6/P7/faits/détecteurs/P8).
- Phénomènes déclencheurs exemples.
- Registre questions (vide).
- Méthodes de vérification + politique anti-opportunisme.
- Bornes de calcul ; dépendances P8 (`journal`, invalidation, publication).
- Premier parcours vertical prévu : `ahp-v1-organization-shift` (fréquence↓ + volume/séance↑ + répartition) — **planned_after_p8_recalc_closure**.

Pas de LLM externe, pas d’API payante, aucune hypothèse non vérifiée publiable.  
**Non livré** — chantier Mission 3 prêt à démarrer après clôture recalcul dynamique.

---

## J — Décision

### Verdict : **PARTIAL**

**Pourquoi pas GO clôture P8 :**

1. Les quatre parcours produit ne sont pas observés dans un navigateur / profil de test isolé.
2. Le niveau de calcul réel est **L1** (pas L3) ; L2 n’est qu’amorcé via cache ciblé.
3. Perf / Long Tasks / fluidité UI non mesurées hors Vitest.
4. HypothesisPlanner volontairement hors livraison — OK pour clôture recalcul, mais le brief exige un fonctionnement produit **démontré** avant de libérer l’exploration.

**Pourquoi pas NO-GO :**

- Aucune preuve qu’une correction publie un résultat incorrect ou périmé au point gate.
- Écouteur Recap + invalidation ciblée + équivalence L1 fixtures + concurrence A/B verts.
- Non-régression P7/P8 : 49 tests passés.

**Prochaine étape minimale pour GO clôture recalcul P8 :**

1. Parcours navigateur profil isolé : A correction, B nouvelle séance, C suppression, D objectif — cartes / graphiques / absence de faux progrès.
2. Confirmer qu’aucun cache ancien n’écrase après mutation rapide d’horizon.
3. (Optionnel) export compact Chrome déclenché par l’utilisateur.

Ensuite : ouvrir le premier parcours `AnalyticalHypothesisPlanner` sans rouvrir P6/P7.

---

## Fichiers tranche 3

| Fichier | Rôle |
|---------|------|
| `p8RecapInvalidation.js` | Plan 8 horizons + previous/habit + niveau L1 |
| `p8MultiHorizonEquivalence.js` | Équivalence A≡B + sim concurrence |
| `p8HypothesisPlannerRoadmap.js` | Feuille de route Mission 3 |
| `p8DependencyContract.js` | Dépendances (baseline hors comps courts) |
| `useRecapTabMetrics.js` | Écouteur + `invalidateRecapMetricsCacheForP8` |
| `analysisEdition.js` | `p8-open-v3` / `recap-listener-closure-prep-v3` |
| `p8Tranche3ClosurePrep.test.js` | Suite tranche 3 |

**Conservés (tranches 1–2) :** `p8DependencyContract`, `p8RevisionPipeline`, `p8ConcurrencyGate`, `p8SportEventJournal`, `p8ProductBridge`, branchement `updateData`.
