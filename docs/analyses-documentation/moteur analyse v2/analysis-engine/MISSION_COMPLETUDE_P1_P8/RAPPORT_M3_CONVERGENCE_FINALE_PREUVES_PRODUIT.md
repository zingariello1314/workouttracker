# RAPPORT M3 — Convergence finale, preuves produit

**Date :** 2026-12-09  
**Nature :** fermeture ciblée des blocages restants (Mission 3 existante).  
**Aucun commit** effectué.  
**Données personnelles :** non modifiées (profils Playwright isolés + diagnostics RO).  
**Mission 3 globale :** toujours **ouverte** — pas de clôture administrative.

---

## 1. Révision du code et édition analytique

| Champ | Valeur |
|---|---|
| HEAD git | `495a8804` |
| `analysisEdition` | `audit=normalized-export-v13;…;editorial=p8-open-v3;…;consolidation=narrative-coherence-v4;…;p8=recap-listener-closure-prep-v3;…` (identique avant/après mutation — clé de **code**, pas de données) |
| Host E2E | `http://localhost:3016` (Playwright L1F) |

---

## 2. Fichiers réellement modifiés (cette convergence)

**Produit**
- `src/components/CalendarHeatmap.jsx` — grille mois/année utilisable même si Garmin pending ; `data-testid` `calendar-view-*`, `calendar-month-grid`, `calendar-year-grid`, `calendar-garmin-pending`
- `src/components/tabs/CalendarTab.jsx` — timeout 800 ms si `!dbReady` pour ne plus bloquer indéfiniment `garminDataLoaded`
- `src/components/sport/recap/views/RecapAnalyseView.jsx` — `data-testid` inspection / cartes réserve
- `src/utils/sport/narrativeCoherenceEngine.js` — maintiens `stable:` → `deepening_of_collective` + `groupingKind=collective_support_not_interchangeable` ; `collapsedInto` = `discovery.id`
- `src/utils/sport/p6Pipeline.js` — deepenings fused → `reserve` (pas `sources`)
- `src/utils/sport/p6Publication.js` — filet deepenings arrivés dans `sources`
- `src/utils/sport/evaluation/semanticEditionCompare.js` — export complet `unexplainedRows`

**Tests / diagnostics**
- `tests/e2e/l1f-calendar-cross-ui.spec.js` — croisé 2 sens, nav réelle
- `tests/e2e/l1f-ahp-p8-horizons-ui.spec.js` — AHP exacte + contenu P8 + horizons enrichis
- `src/utils/sport/__tests__/m3EquivalenceProofTransfer.test.js`
- `src/utils/sport/__tests__/m3C2DiscriminantAccessibility.test.js` (**nouveau**)
- `scripts/m3-ahp-pipeline-trace.mjs`, `m3-c2-sport-audit.mjs`, `m3-classify-34-diffs.mjs`, `m3-refresh-semantic-unexplained.mjs`

---

## 3. Cause du défaut Calendrier après Today

**Cause produit (pas seulement Playwright) :** après `Today → save → reload → Calendrier`, `garminDataLoaded` restait `false` (DB Garmin non prête / cache vide). L’UI **masquait toute la grille** interactive → aucun `calendar-day-*`, panneau jour impossible.

**Correction :** afficher la grille immédiatement ; bandeau soft « Enrichissement Garmin… » ; forcer `garminDataLoaded=true` après 800 ms si `!dbReady`.

---

## 4. Parcours croisés (deux sens)

Preuve : `diagnostics/l1f-calendar-cross-ui-report.json` — `verdictBlocA: PASS`.

### Today → Cal → Today
- Autofill 4×12 → retrait 2 séries → 24 reps manuelles → save → reload
- Nav Calendrier (bouton réel) → mois → `calendar-day-YYYY-MM-DD` → panneau
- Édition total 24→20 via crayon inline (`editedVia: inline-pencil`)
- Retour Today : 20 ; reload : 20 ; pas d’autofill 48
- Isolation profil `l1f_*` OK

### Cal → Today → Cal (sens inverse)
- Édition Calendrier → 18
- Nav Today (sélecteur nav, pas le pill jour « Today »)
- `todaySees18`, `noAutofill48OnOpen`, `calStill18` — tous **true**
- `pass.crossReverse: true`

---

## 5. Captures après reload / export

| Assertion | Valeur |
|---|---|
| `calendarSaved20` | true |
| `todaySees20` / `reloadSees20` | true |
| `noAutofill48` | true |
| Export `reps` (parcours 1) | `"20"` |
| Sens inverse | 18 partout, sans ré-autofill 48 |

---

## 6. Statut `supersededSetDetails`

Présent après édition total-only / invalidation manuelle, ex. :
- `reason: autofill_sets_invalidated_by_total_edit` (scénarios A–F)
- `reason: manual_sets_invalidated_by_total_edit` (croisé : previousSetsSum 24 → newTotal 20, séries 12+12 archivées)
- Pas de redistribution inventée des séries

---

## 7. Trajectoire AHP résistance (`ahp_resistance_same_format`)

Preuve pipeline : `diagnostics/m3-convergence-finale/ahp-pipeline-trace.json`

| Étape | Résultat |
|---|---|
| Fait | rises 7→8 kg puis 8→9 kg, format 3×12, Curl marteau |
| Hypothèse | `ahp-v1-resistance-same-format` candidate |
| Verdict | `supported` / `publishable=true` / `progressionDimension=load` |
| Bundle `all` | présente |
| Sélection prioritaire | **non** (`ahpInSelected: []`) — drop `phenomenon_collapse` |
| Catalogue accessible | **oui** — `accessibleReserve`, disposition `demoted_priority` / `p6_reserve` |
| DOM | `data-kind="ahp_resistance_same_format"` |

---

## 8. Carte exacte ouverte + inspection

Preuve : `diagnostics/l1f-ahp-p8-horizons-ui-report.json` → `steps.inspection`

- **Carte :** `ahp|ahp_resistance_same_format|ahp-v1-resistance-same-format:q1|x`
- **Titre :** « Curl marteau: charge en hausse à format comparable »
- **Ouverture :** `openedVia: ahp_resistance_same_format-exact` (pas la carte retour d’absence)
- **Inspecteur :** `kindMatched` + `loadMatched`
- **Assertions observées :** loadBefore=7, loadAfter=8, delta=1 kg, format 3×12, dates 2026-07-23 → 2026-07-28, `progressionDimension: load`
- **Pourquoi retenu :** `p6_reserve` (complémentaire accessible, non prioritaire)

---

## 9. Priorités et réserves

- 11 cartes prioritaires DOM sur 6m (retour d’absence dominant en tête)
- AHP **volontairement** en réserve / Explorer (`demoted_priority`) — conforme, pas forcée en top 11
- Section `data-analyse-section="reserve"` + boutons Inspecter testidés

---

## 10–11. Mutation P8 — avant / après

| | Avant | Après |
|---|---|---|
| Source `keyB` (2026-07-28) | weight **8** | weight **9** |
| Texte AHP inspecté / DOM | « charge passe de **7 à 8** kg » | « charge passe de **7 à 9** kg » |
| Trace | — | `publish_final` → `insights_applied` → `status_ready` → `render_committed` |
| `analysisEdition` | inchangée (code) | inchangée |
| `sourceDataChanged` | — | **true** |
| Reload | — | `analysisStatus=ready` |

**Verdict contenu :** la mutation sportive **actualise** le texte publié (7→8 vs 7→9), pas seulement le cycle technique.

---

## 12. Huit horizons

| Critère | Statut |
|---|---|
| 8 contrôles `analysis-period-*` | PASS |
| `periodSelected` / ready | PASS |
| `cardCountDom` + `reserveCardCountDom` | présents |
| `sampleInspect` (id, kind, publicationId) | présents (échantillon) |
| Fingerprint / dataRevision UI | souvent **null** (limite d’exposition) |
| Retour 7d | contrôlé |

Preuve : `steps.eightHorizons` du rapport AHP/P8.

---

## 13–14. C-2 — huit enfants + accessibilité

Parent : `disc_format_consolidation|ex:1993865426|2026-12-07`  
Audit sportif : `diagnostics/m3-convergence-finale/c2-sport-audit.json`

| Enfant (mouvements) | Classification |
|---|---|
| Tractions, Hyperextension, Curls, etc. (8) | `collective_support_not_interchangeable` (8/8) |
| Preuves | `withProof=8/8` (conservé) |
| Sémantique | regroupement `stable:format_level` ≠ interchangeabilité des conclusions |

**Correction accessibilité :** `stable:` fused → `deepening_of_collective` dans réserve consultable (tests unitaires + discriminant Cas A/B **PASS**).  
Le snapshot `ANALYTICAL_AUDIT` M3 rejeu antérieur liste encore `source_retained` — **rejeu P6 recommandé** pour aligner l’audit live ; le chemin code est démontré.

---

## 15. Classification des 34 différences éditoriales

Preuve : `diagnostics/m3-convergence-finale/edition-34-diffs-dossier.json`  
Source complète : `diagnostics/m3-p6-reassembly/semantic-unexplained.json` (34/34)

| Classe | N |
|---|---|
| Même conclusion sous une autre clé | **24** |
| Perte ou incomparabilité non tranchée | **10** |
| Perte injustifiée **démontrée** | **0** |

Aucune équivalence inventée pour réduire le compteur.

---

## 16. Snapshots et digest

- Labels : `archive-l1d-ecc502e6` vs `m3-rejeu`
- Digest archive exact **non** reproduit depuis `LIVE_INPUTS` (déjà documenté L1F / M3 déblocage)
- Snapshots **explicitement distincts** — comparaison strictement bit-identique non revendiquée

---

## 17. Tests exécutés / échoués / bloqués / non exécutés

| Test | Résultat |
|---|---|
| `l1f-calendar-cross-ui.spec.js` | **PASS** (A–F + cross + crossReverse) |
| `l1f-ahp-p8-horizons-ui.spec.js` | **PASS** (Playwright) ; objectifs AHP inspect + P8 contenu **GO** sur preuves rapport |
| `m3EquivalenceProofTransfer.test.js` | **PASS** (2) |
| `m3C2DiscriminantAccessibility.test.js` | **PASS** (2) |
| `m3-ahp-pipeline-trace.mjs` | OK |
| `m3-refresh-semantic-unexplained` + classify 34 | OK |
| Rejeu P6 complet post-deepening | **non exécuté** (audit live C-2 encore ancien) |
| Commit git | **non effectué** (autorisation requise) |

---

## 18. Performance et non-régression

- E2E calendrier ~5,1 min ; AHP/P8/horizons ~2,4 min — fluides, sans timeout panneau
- Autofill, total-only, superseded, isolation profils : conservés
- P6 intégrité / jeu C preuves : non régressés sur les tests ciblés
- Pas de nouveau moteur / producteur / migration destructive

---

## 19. Verdicts indépendants A–F

| Bloc | Verdict | Motif |
|---|---|---|
| **A** Saisie Today↔Cal | **GO** | Deux sens E2E, reload, export, superseded |
| **B** AHP | **GO** | Carte exacte ouverte + inspecteur (7→8 kg, load, 3×12) |
| **C** Publication | **GO** | Source 8→9 + texte DOM 7→8→7→9 + `publish_final` |
| **D** Consolidation | **PARTIAL** | Sens sportif 8/8 + deepenings prouvés en unit ; audit rejeu live non rejoué |
| **E** Éditions | **GO** | 34 cas classés sur preuves ; 10 incomparables assumés |
| **F** Huit horizons | **GO** (structure) / **PARTIAL** (fingerprints UI souvent null) | Navigation + compteurs + échantillon inspect |

---

## 20. Verdict global

# **PARTIAL**

Acquis majeurs (A, B, C, E) en GO. Restent : rejeu P6 pour matérialiser les deepenings C-2 dans `ANALYTICAL_AUDIT`, et exposition fingerprint/révision sur les huit horizons.

**Mission 3 non clôturée.**

---

## 21. Conditions restantes pour la recette humaine Mission 3

1. Rejouer `scripts/m3-reassemble-comparable.mjs` après les changements deepening → confirmer enfants C-2 en `accessibleReserve` sur données réelles.
2. Recette humaine éditoriale : juger si les 10 cas « incomparables » sont acceptables compte tenu des snapshots distincts.
3. Vérifier en UI personnelle (sans profil isolé) l’Explorer réserve AHP + panneaux Calendrier après session Today réelle.
4. Évaluation éditoriale indépendante prévue par la spécification — **hors périmètre de cette convergence technique**.

---

## Annexes diagnostics

- `diagnostics/l1f-calendar-cross-ui-report.json`
- `diagnostics/l1f-ahp-p8-horizons-ui-report.json`
- `diagnostics/m3-convergence-finale/ahp-pipeline-trace.json`
- `diagnostics/m3-convergence-finale/c2-sport-audit.json`
- `diagnostics/m3-convergence-finale/edition-34-diffs-dossier.json`
- `diagnostics/m3-p6-reassembly/semantic-unexplained.json`
- `diagnostics/m3-p6-reassembly/ahp-fixture-diagnose.json`
