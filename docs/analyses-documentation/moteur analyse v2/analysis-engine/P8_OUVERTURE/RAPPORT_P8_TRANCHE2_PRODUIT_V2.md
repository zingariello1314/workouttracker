# P8 — Tranche 2 fonctionnelle · Branchement produit

**Édition :** `p8-open-v2` · `p8: product-bridge-v2`  
**Base :** `p8-open-v1` / `dependency-revision-v1`  
**P6/P7 :** clôturées, non rouvertes · **Git :** aucun commit

---

## Niveaux de preuve (obligatoire)

| Niveau | Statut tranche 2 |
|--------|------------------|
| Test unitaire réussi | **Oui** (contrat, journal, concurrence, mutations A/B/C) |
| Intégration démontrée | **Oui** — `runProductMutationRevision` appelle `buildPeriodDiscoveryBundle` + `applyP7Layer` sur fixtures isolées ; équivalence référence froide |
| Publication produit observée | **Partiel** — branchement `updateData` (journal + event) et gate `decideProductPublication` dans `useRecapTabMetrics` ; **pas** d’observation navigateur utilisateur |
| Validation utilisateur | **Non effectuée** (volontaire) |

Aucun test n’écrit les données sportives personnelles de l’utilisateur.

---

## 1. Chemin de persistance exact

```
updateReps (useWorkoutLogic)
  → updateTempExerciseData (brouillon séance)
  → persistFullDraft / CalendarHeatmap updateData(..., { strict, sessionDay })
  → useWorkoutData.updateData
       1. previousForP8 = dataRef.current
       2. attachP8MutationsToPayload(previous, next)  → sportEventJournal (clone)
       3. saveToDB / session incrémentale
       4. publishConfirmedSave → emitP8MutationEvent (momentum:p8-sport-mutation)
  → fingerprint / Recap invalidation naturelle via snapshot React
  → useRecapTabMetrics runFor (Worker)
       → decideProductPublication avant écriture mémoire et setBundle
```

Modules : `p8ProductBridge.js`, `p8SportEventJournal.js`, hooks ci-dessus.

---

## 2. Contrat de dépendances étendu

- Fenêtres de **comparaison / previous / habit / baseline** (hors période principale).
- **Agrégats** : exerciseId distinct peut invalider volume / familles / concentration.
- Sujet non agrégé + ID distinct → indépendant.
- Sécurité : date absente → élargissement.

États d’invalidation ≠ publication : `RECOMPUTE_NEEDED`, `FACT_CHANGED`, `DISCOVERY_UNCHANGED`, `DISCOVERY_REFINED`, `DISCOVERY_REFUTED`, `P7_CHANGED`, `VALUES_ONLY`.

---

## 3. Temporalité (§2.8)

Journal `sportEventJournal` : `eventTime`, `knownAt`, before/after, `notSportEvolution`.

Démontré : séance 20 oct (30) corrigée 5 nov (36) → as-of 25 oct = 30 ; as-of 11 nov = 36.  
Sans journal : `reconstructible: false` — **pas d’invention de knownAt**.

---

## 4. Mutations couvertes

| Mutation | Détection | Recalcul |
|----------|-----------|----------|
| Correction historique | `HISTORICAL_SESSION_CORRECTION` | Faits + découvertes + P7 |
| A Nouvelle séance | `NEW_SESSION` | Idem, pas taguée correction |
| B Suppression | `DELETE_OR_CANCEL` | Retrait contributions |
| C Objectif | `OBJECTIVE_CHANGE` | Implications / conseils ; faits non invalidés |

Suite planifiée : programme, Garmin, feedback, identité.

---

## 5. Concurrence unifiée

`decideProductPublication` = seul verdict au point produit (génération UI + requestId).  
Refuse écriture mémoire et `setBundle` si périmé.  
Workers : `matchesWorkerPublicationGate` conserve dataRevision ; P8 n’ajoute pas un second gate incompatible.

---

## 6. Équivalence incrémental / complet

Sur fixture isolée : second appel froid `buildPeriodDiscoveryBundle` + `applyP7Layer` sur le même `snapshotAfter` (pas la sortie incrémentale).  
Résultat test : `equivalence.equivalent === true` (~530 ms intégration sur machine de dev).

Mesures exposées : `factsTouched`, `discoveriesRecomputed`, `periodsAffected`, `independentPreserved`, `timingMsTotal`.

---

## 7. AnalyticalHypothesisPlanner (conservé hors tranche)

| Point | État |
|-------|------|
| Place | Chantier **Mission 3 / extension P8+** — **non livré** en tranche 2 |
| Sources | Phénomènes P6, implications P7, faits partagés, catalogues détecteurs |
| Dépendances | Graphe P8 (invalidation) + registre de questions |
| Premier parcours | Après branchement produit stable (condition : publication produit observée + 3 mutations branchées en UI) |
| Interdits | Pas de LLM externe, pas d’API payante, pas d’hypothèses spéculatives sans retour aux faits |

**Ne pas déclarer Mission 3 terminée** à la seule clôture du recalcul dynamique.

---

## 8. Plan de clôture P8 actualisé

Clôture possible quand :

1. ~~Journal + attach sur `updateData`~~ **fait**
2. ~~Gate publication réel~~ **fait** (code) — reste observation UI
3. Écouteur Recap de `momentum:p8-sport-mutation` pour invalidation ciblée des périodes `impact.periods` (pas seulement fingerprint global)
4. Vertical UI nouvelle séance / suppression / objectif branchés et testés en intégration
5. Jeu de périodes multi-horizons : équivalence incrémental ≡ complet
6. Mesures perf documentées sur profil isolé (pas données perso)
7. HypothesisPlanner : fiche d’ouverture dédiée (hors blocage si recalcul seul est jugé clos)
8. Non-régression P6/P7

**Limites restantes :** pas d’écouteur Recap ciblé encore ; pas de validation navigateur ; programme/Garmin non branchés ; planner non démarré.

---

## 9. Fichiers

| Fichier | Rôle |
|---------|------|
| `p8SportEventJournal.js` | Journal eventTime/knownAt + as-of |
| `p8ProductBridge.js` | Diff, attach, recalcul réel, équivalence |
| `p8DependencyContract.js` | Dépendances transitives |
| `p8ConcurrencyGate.js` | `decideProductPublication` |
| `useWorkoutData.js` | Branchement persistance |
| `useRecapTabMetrics.js` | Gate mémoire + publish |
| `p8ProductBridge.test.js` | Tests tranche 2 |
