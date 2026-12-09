# RAPPORT — Livraison 1F — Clôture convergence saisie / publications

**Date :** 9 décembre 2026  
**Édition code :** corrections L1E–L1F (`reconcileRepsTotalEdit`, persistance `supersededSetDetails`)  
**Fingerprint pack référence :** `ecc502e6` (archive 00:08)  
**Fingerprint rejeu L1F :** `57b08762` (écart `challengeKeys` 0 vs 1 — mêmes reps/setLogs/garminSleepDays)  
**URL produit :** `http://localhost:3001`  
**Playwright isolé :** `http://localhost:3016` (`VITE_AUTH_MODE=local`)  
**Commit Git :** aucun  
**Mission 3 :** **ouverte**  
**Verdict global :** **PARTIAL**

---

## 1. Révision du code et édition analytique

| Zone | Changement |
|---|---|
| `exerciseSetLogUtils.js` — `reconcileRepsTotalEdit` | Plus de redistribution proportionnelle. Total divergent → strip setLogs + archive `supersededSetDetails` (`manual_sets_invalidated_by_total_edit` / `autofill_sets_invalidated_by_total_edit`). |
| `syncExerciseSetLogTotalReps` | Délègue à `reconcileRepsTotalEdit` (Calendrier + Aujourd’hui). |
| `workoutSessionPersistence.js` / `useWorkoutData.js` / `workoutAggregateDefaults.js` | `supersededSetDetails` persisté. |
| Tests unitaires | `livraison1fManualTotalEdit.test.js` + MAJ L1E / correctionsAnalysesUx — **17 PASS**. |

Édition analytique rejouée : même clé d’édition que l’archive (`p8-open-v3` / `human-language-closure-v5.2`).

---

## 2. Bloc A — Résultats détaillés

| Scénario | Résultat | Preuve |
|---|---|---|
| A Création passée Cal (total 24) | **PASS** | reps=24, setCount=0, pas de 2×12 inventés |
| A Reload | **PASS** | reps=24 persistés |
| B Total 48→24 + strip prescription | **PASS** | `superseded.reason=autofill_sets_invalidated_by_total_edit`, previousSetsSum=48 |
| C ↓18 puis ↑30 | **PASS** | inline « Edit repetition count » |
| D Annulation | **PASS** | total inchangé |
| E Double save même total | **PASS** | pas de gonflement |
| F Deux exos / deux jours | **PASS** | clés distinctes, past inchangé |
| Croisé Today↔Cal | **FAIL** | jour « 9 » non cliqué (sélecteur DOM today cell) |
| Autofill sémantique | documenté | method `prescription` ≠ manual |

Artefact : `diagnostics/l1f-calendar-cross-ui-report.json`  
Playwright : `npx playwright test --config=playwright.l1f.config.js` — calendrier **PASS** (soft-fail croisé).

**Verdict Bloc A :** **PARTIAL** (A–F OK ; croisé UI non clôturé).

---

## 3. Redistribution manuelle — avant / après

### Avant (risque L1E / politique initiale)

`manual + total divergent` → redistribution proportionnelle silencieuse des séries.

### Après (L1F)

1. Sans log → total seul, aucune décomposition inventée.  
2. Somme séries = total → inchangé.  
3. Autofill / prescription / habit divergent → strip + `supersededSetDetails`.  
4. **Manuel divergent → même strip** ; **jamais** de redistribution inventée.  
5. Analyses : `readTrustedSessionSets` → `trusted=false` / `source=absent` après invalidation.

Exemples unitaires : `12/8/6 → 20`, `10×4 → 36` — total conservé, détail archivé non authoritative.

---

## 4. Preuves Aujourd’hui

Héritage L1E (non refait) : `diagnostics/l1e-autofill-today-ui-report.json` — 4×12 → 2×12, method=manual, reload OK.

L1F : sémantique autofill non modifié documentée dans le rapport calendrier (`autofillSemantics`).

---

## 5. Preuves Calendrier

UI **total-only** (pas de détail de séries dans le formulaire Calendrier).

| Preuve | Valeur |
|---|---|
| Création 2026-12-07 | reps=24, aucun setLog fabriqué |
| Édition inline | crayon « Edit repetition count » → `syncExerciseSetLogTotalReps` |
| Strip prescription | superseded persisté draft + snapshot |

---

## 6. Preuves croisées

Parcours 1 Today→Cal : **non exécuté jusqu’au bout** (`calendar day 9 not found` après Today).  
A–F Calendrier et Today L1E restent des preuves séparées, pas une convergence croisée complète.

---

## 7. Persistance et exports après reload

- Scénario A : reload → reps=24.  
- `supersededSetDetails` dans `SESSION_MAP_FIELDS`.  
- Export analytique : non rejoué sur profil isolé Playwright (hors périmètre mutation personnelle).

---

## 8. Nouvelles incohérences

**Aucune nouvelle incohérence de saisie** dans les parcours A–F.  
Garantie : divergence total/séries → strip explicite, pas d’observation inventée.

Historique : `diagnostics/l1f-76-historical-classification.json` — 76 patterns, pas 76 causes individuelles ; Hyperextension 7/12 cause démontrée ; 30/11 et Bent-Arm `UNRESOLVED_AS_OF` ; **pas de migration**.

---

## 9. Réassemblage P6 + validateur

**Source :** `diagnostics/l1d-audit-2026-12-09-ro/replay/LIVE_INPUTS.json` (pack 00:08, `ecc502e6`).  
**Archive intacte :** `diagnostics/l1d-audit-2026-12-09-ro/`.  
**Sortie :** `diagnostics/l1f-p6-reassembly/`  
**Script :** `scripts/l1f-reassemble-p6-audit.mjs`

| Métrique | Archive 00:08 | Rejeu L1F |
|---|---|---|
| Digest | `ecc502e6` | `57b08762` (challengeKeys) |
| Cards | 703 | **690** |
| Claims | 703 | **690** |
| `schemaValidation.ok` | true | **true** |
| `integrityValidation.ok` | **false** (1 divergence) | **true** |
| Divergences card/claim | 1 | **0** |
| Candidates | — | 1478 |

Texte `disc_pending_context` (7d) : « **3 journées de renforcement** » — aligné correction 1D (plus de moyenne sur 4 séances calendrier).

---

## 10. Jeux live A / B / C

| Jeu | Résultat | Détail |
|---|---|---|
| A | **PASS** | counters à 0 (faits / fusions / causes) |
| B | **PASS** | referenceHits=11 |
| C-1 | **PASS** | admissiblePreserved, 45/45 |
| C-2 | **FAIL** | `parent_absorbs_many_without_proofs` (8 absorbés, 0 withProof) |
| C global | **FAIL** | hérité de C-2 (pas de forçage PASS) |

Artefacts : `diagnostics/l1f-p6-reassembly/game-{A,B,C}.json`

---

## 11. Découverte AHP inspectable

Artefact : `diagnostics/l1f-ahp-p8-horizons-ui-report.json`

| Attendu | Obtenu |
|---|---|
| Horizon 6m sélectionné | **bloqueur** : bouton 6m introuvable ; période restée `today` |
| `cardCount` / `ahpTitles` | 0 / [] (état export) |
| `bodyHasCurl` | true |
| Inspecteur ouvert | **false** |
| `fingerprintDigest` | null |
| `progressionDimension=load` | non vérifié en UI |

**Verdict AHP UI :** non démontré (même classe de lacune que L1D). Claims unitaires L1D restent PASS hors UI.

---

## 12. P8 republication après mutation

Mutation 8→9 kg (profil isolé) :

- Trace : `cache_miss_recompute`, `clear_publishable`, `render_committed`
- `analysisStatus` au timeout : **`loading`**
- `done=false` — **republication non terminée**
- Après reload : `ready`, fingerprint toujours null

`render_committed` seul ≠ publication complète (confirmé).

---

## 13. Tableau des huit horizons

Via `momentumVerifyEightPeriodsDom` (`status=observed`) :

| Période | ready | cardCount | fingerprint | édition | inspection |
|---|---|---|---|---|---|
| today | true | null | null | null | non |
| 7d | true | null | null | null | non |
| 30d | true | null | null | null | non |
| 3m | true | null | null | null | non |
| 6m | true | null | null | null | non |
| 1y | true | null | null | null | non |
| 2y | true | null | null | null | non |
| all | true | null | null | null | non |

Chaîne `computed → ready → published → rendered → opened` : **ready API seulement**, pas compteurs DOM/export discriminants.

---

## 14. Comparaison avant/après cartes touchées

| Carte / thème | Avant (archive) | Après (rejeu) |
|---|---|---|
| Intégrité globale | 1 divergence | 0 |
| Volume cartes | 703 | 690 |
| `disc_pending_context` | 4 séances / moyenne incohérente | 3 journées de renforcement |
| AHP claim units (code) | corrigé L1D | inchangé (tests unitaires) |
| C-2 consolidation | FAIL preuves | FAIL toujours |

Comparaison fine titre-à-titre archive↔rejeu : non fiable (structure `cardRegistry` vs liste archive) — `archiveCompare.changedCount=0` non significatif.

---

## 15. Tests exécutés / échoués / non exécutés

**Exécutés PASS**

- Vitest L1F/L1E/correctionsAnalysesUx (17)
- Playwright Calendrier A–F
- Playwright AHP/P8/horizons (assertions soft seed+eight)
- Rejeu P6 8 horizons + audit + jeux A/B/C-1

**Échoués / incomplets**

- Croisé Today↔Cal (DOM jour courant)
- AHP inspecteur + 6m UI
- P8 jusqu’à `ready` post-mutation
- Jeu C-2
- Digest exact `ecc502e6`

**Non exécutés**

- Parcours croisé 2 (ordre inverse)
- Export fichier utilisateur sur profil isolé
- Mutation charge via contrôles Today (vs `updateData`)
- Mission 3 recette humaine indépendante

---

## 16. Mesures de performance

| Opération | Durée |
|---|---|
| Rejeu P6 8 horizons | ~90–112 s total |
| Horizon all (rejeu) | ~14 s |
| Playwright Calendrier A–F+cross | ~3,4 min |
| Playwright AHP/P8 | ~5,9 min |

Pas de recalcul analytique branché sur chaque frappe de séries (inchangé).

---

## 17. Régressions vérifiées

- Autofill + coche rapides : conservés (pas de force `manual` globale)
- Calendrier total-only : fonctionne
- Isolation profils Playwright : OK
- Identifiants Bent-Arm / Hyperextension historiques : non migrés
- GTG / défis / P6 mémoire / inspection v1.1 : non cassés volontairement
- Clôtures admin P6/P7/P8 L1 : non rouvertes

---

## 18. Limites non levées

1. Croisé Today↔Cal non démontré.  
2. AHP non inspectable dans le navigateur (sélecteur période / carte / inspecteur).  
3. P8 reste en `loading` après mutation ; fingerprint non discriminant.  
4. Huit horizons : `ready` sans compteurs/éditions/inspections.  
5. Digest rejeu ≠ `ecc502e6` (`challengeKeys`).  
6. Jeu C-2 : preuves d’équivalence d’absorption toujours insuffisantes.  
7. Mission 3 globale ouverte.

---

## 19. Verdicts par bloc

| Bloc | Verdict | Motif |
|---|---|---|
| **A** Saisie | **PARTIAL** | A–F Cal + politique manuelle OK ; croisé KO |
| **B** Publications | **PARTIAL** | Intégrité audit **true**, A/B/C-1 OK ; C-2 FAIL ; digest |
| **C** Preuve produit | **NO-GO** | AHP non ouvert, P8 non terminé, horizons incomplets |

---

## 20. Verdict global

# **PARTIAL**

Conditions GO globales **non** réunies (Bloc C manquant ; croisé A incomplet ; C-2 ouvert).

---

## 21. Conditions restantes pour la Mission 3

1. Recette croisée Today↔Cal jusqu’à reload + export.  
2. Carte AHP Curl marteau ouverte + inspecteur (`load` / kg / dates) sur profil documenté.  
3. Mutation → `analysisStatus=ready` + nouvelle édition/fingerprint stables après reload.  
4. Huit horizons : bornes, compteurs priorité/réserve, DOM, inspection, export.  
5. C-2 : preuves d’équivalence réelles ou abstention explicite.  
6. Alignement fingerprint pack (challenges) si rejeu « bit-exact » exigé.  
7. **Validation humaine** Mission 3 indépendante — non substituable par cette livraison.

---

## Artefacts (chemins relatifs)

- `diagnostics/l1f-calendar-cross-ui-report.json`
- `diagnostics/l1f-ahp-p8-horizons-ui-report.json`
- `diagnostics/l1f-76-historical-classification.json`
- `diagnostics/l1f-p6-reassembly/REASSEMBLY_SUMMARY.json`
- `diagnostics/l1f-p6-reassembly/ANALYTICAL_AUDIT.json`
- `diagnostics/l1f-p6-reassembly/ANALYTICAL_AUDIT.validation.json`
- `diagnostics/l1f-p6-reassembly/game-A.json` / `game-B.json` / `game-C.json`
- `diagnostics/l1f-p6-reassembly-run.log`
- `diagnostics/l1d-audit-2026-12-09-ro/` (archive RO intacte)
- `playwright.l1f.config.js`
- `tests/e2e/l1f-calendar-cross-ui.spec.js`
- `tests/e2e/l1f-ahp-p8-horizons-ui.spec.js`
- `scripts/l1f-reassemble-p6-audit.mjs`
- `src/utils/sport/__tests__/livraison1fManualTotalEdit.test.js`
