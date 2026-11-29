# P8 — Ouverture officielle · Vertical v1

**Décision :** GO P8  
**Base :** `p7-open-v5.2` / `human-language-closure-v5.2` (P7 clôturée, inchangée)  
**Édition à l’ouverture :** `editorial=p8-open-v1` · `p8=dependency-revision-v1`  
**Suite :** tranche 2 → `p8-open-v2` / `product-bridge-v2` — voir `RAPPORT_P8_TRANCHE2_PRODUIT_V2.md`  
**P6/P7 :** non rouvertes · **Git :** aucun commit · **Score d’objectif :** non ajouté · **Visual Insight Engine :** hors chantier P8

Spécification lue : `docs/analyse/analysenginev3/Analyse spec complete (1).md` §8.6, §13 (P8), §13.5.

---

## 1. Cartographie des dépendances existantes

| Mécanisme | État | Rôle pour P8 |
|-----------|------|--------------|
| `fingerprintWorkoutAnalytics` / `snapshotFingerprint` / `checkedVolumeFingerprint` | **Fonctionnel** | Empreintes de révision des sources |
| `cacheReuseDecision` (édition + fingerprint + période) | **Fonctionnel** | Refuse de republier un cache obsolète |
| Workers adaptive/diagnostic + `matchesWorkerPublicationGate` | **Fonctionnel** | `requestId` + `dataRevision` ; soft-cancel / superseded |
| `useDeferredWorkoutData` / `analyticsRevision` | **Fonctionnel** | UI différée sans mélange de versions |
| Journal programme P34 (`appendProgramRevision`) | **Fonctionnel** | Révisions structurelles programme |
| Mémoire analytique (`upsertPhenomenon`, transitions) | **Partiel** | États de phénomène ; **manquait** `data_correction` vs évolution sportive |
| Discoveries P6 + `metrics.p7` | **Fonctionnel** | Ancres implicites (exerciseId, fenêtres, kinds) |
| Visual Insight / publication 8 horizons | **Implicite** | Liés via fingerprint global, pas encore graphe d’arêtes explicites |
| **Graphe de dépendances découverte↔source** | **Absent → v1** | Contrat `p8DependencyContract` |
| **Pipeline révision correction historique** | **Absent → v1** | `p8RevisionPipeline` |
| **Génération / rejet hors-ordre** | **Partiel workers → v1 unifié** | `p8ConcurrencyGate` |

**Ne pas reconstruire** : détecteurs P6, couche P7, Workers, empreintes — P8 les orchestre.

---

## 2. Contrat livré

- `src/utils/sport/p8DependencyContract.js` — mutations, ancres, impact, « pourquoi oui / pourquoi non »
- `src/utils/sport/p8RevisionPipeline.js` — parcours correction historique → invalidation → recalcul → mémoire → publication
- `src/utils/sport/p8ConcurrencyGate.js` — générations, rejet périmé, freshest-wins

Chaîne verticale v1 :

`Correction enregistrée` → mutation structurée → impact (périodes + découvertes) → clone non destructif → recalcul → classification des révisions → mémoire `data_correction` → gate concurrence → publication

---

## 3. Tests discriminants (v1)

Fichier : `p8DependencyRevision.test.js`

| Id | Scénario | Résultat attendu |
|----|----------|------------------|
| A | Correction qui change une tendance | MUST_RECOMPUTE (même exerciseId) |
| B | Correction sans effet | INDEPENDENT (autre sujet / fenêtre) |
| C | Homonyme autre ID | INDEPENDENT |
| D | Implication P7 obsolète | révision + `p7Obsolete` ; pas d’épisode sportif fabriqué |
| E | Objectif | conseils recalculés ; faits sportifs non |
| F | Deux fins hors ordre | génération récente acceptée ; ancienne rejetée |
| G | Multi-horizons | seuls les horizons contenant la date |
| H | Sous-ensemble | whyRecompute / whyNot explicites |
| I | vs recalcul complet | `compareToFullRecompute` equivalent |
| J | Sources | snapshot d’entrée non muté |

---

## 4. Limites documentées (acceptées en v1)

1. Le recalcul « ciblé » s’appuie encore sur une fonction `recomputeDiscoveries` fournie (branchement produit progressif sur `buildPeriodDiscoveryBundle`, pas un second moteur).
2. Ancres volumétriques de fenêtre : une carte volume sans exerciseId dans une fenêtre touchée est invalidée (sécurité > optimisation).
3. Mutations programme / Garmin / identité : contrat prévu, parcours verticaux ultérieurs.
4. Pas de campagne Chrome ; pas de score d’objectif ; pas de refonte Visual Insight.

---

## 5. Condition de clôture P8 (explicite dès l’ouverture)

P8 pourra être **clôturée** lorsque **tous** les points suivants sont démontrés :

1. Parcours produit branché : une correction réelle de séance ancienne déclenche le pipeline (pas seulement les tests unitaires).
2. Au moins trois mutations additionnelles couvertes verticalement (ex. nouvelle séance, suppression, objectif) avec tests A–J étendus.
3. Branchement non destructif sur le cache / Workers existants (gate génération + fingerprint).
4. Mémoire : aucune fabrication d’épisode comportemental à partir d’une correction rétrospective (preuve test + cas produit).
5. Comparaison incrémental ≡ recalcul complet de référence sur un jeu de périodes représentatif.
6. Limites restantes listées ; Visual Insight et score d’objectif hors clôture si non nécessaires.
7. Non-régression P6/P7 (édition `p7` inchangée ; tests P7 verts).

**Règle d’arrêt :** ne pas ouvrir de sous-phases indéfinies — livraisons verticales utiles jusqu’à la condition ci-dessus, puis clôture explicite.

---

## 6. Prochaine livraison (sans bloquer v1)

1. Brancher `runHistoricalSessionCorrectionPass` sur le chemin de persistance séance (après écriture reps).
2. Invalider seulement les périodes `impact.periods` dans `useRecapTabMetrics` / worker.
3. Vertical « nouvelle séance » et « suppression ».
