# RAPPORT — Livraison 1 — Enrichissement analytique intégré

**Date :** 8 décembre 2026  
**Édition de travail :** `human-language-closure-v5.2` / `p8-open-v3` (inchangées)  
**Verdict :** **PARTIAL**  
**Commit Git :** aucun (sans autorisation)

---

## Synthèse

Livraison ciblée sur le raccordement des capacités déjà présentes (identités, gap≠span, séries/résistance, AHP, inspection), sans second moteur.  
Étapes **A–C démontrées par tests** ; **D–E partiellement** (contexte programme branché quand la prescription est déjà sur les metrics membres ; pas de rejeu personnel Hyperextension/collectif neuf participants sur profil réel) ; **F partiel** (E2E synthétique 4×15/4×10 + non-régression horizons/UX ; pas de rejeu backup 30/11 ni campagne navigateur isolée complète).

---

## A — Modifications réelles

| Fichier | Rôle | Avant | Après | Cause | Producteurs | Compatibilité |
|---|---|---|---|---|---|---|
| `src/utils/sport/movementIdentity.js` | Portée d’assertion | `identityRoles` seul | `ASSERTION_SCOPE`, `KINSHIP_CONFIDENCE`, `resolveAssertionScope`, `attachAssertionScope` | Distinguer occurrence / mouvement documenté / homonyme non confirmé / famille | milestones, claims, parallèles | Ajout pur |
| `src/utils/sport/recapMilestoneEngine.js` | Retours | Intervalle name-timeline | + `attachAssertionScope` + prose homonyme non confirmée | Bent-Arm / parenté | `disc_ms_return` | Identités storage intactes |
| `src/utils/sport/analyticalExploration.js` | Collectif | `spanDays` ambigu | `episodeSpanDays`, `regroupingThresholdDays`, `participantGapMin/Max` + prose | Confusion 28 vs 14 | collective return | Alias `spanDays` conservé |
| `src/utils/sport/phenomenonComposition.js` | Composition L2 | weeksLabel sur span | Médiane des gaps individuels ; `spanBit` distinct ; stats gap≠span | Même cause | `composeCollectiveReturnReading` | Compat |
| `src/utils/sport/recapPeriodDetectDiscoveries.js` | Publication collectif | metrics sans gap/span | Transfert `episodeSpanDays` / gaps / objet `collective` | Export fidèle | `disc_collective_return` | Compat |
| `src/utils/sport/ahpStructuralFacts.js` | **Nouveau** | — | Faits résistance + format volume constant depuis profils trusted | Brancher sans 2ᵉ moteur | AHP | Isolé |
| `src/utils/sport/p8AnalyticalHypothesisPlanner.js` | AHP | format/org/… | Famille `resistance_same_format` (formulate/verify/card) | Charge ↑ format stable | AHP pass | Séparation analytique/éditoriale |
| `src/utils/sport/recapPeriodDiscoveries.js` | Pipeline | AHP sans résistance | `buildAhpStructuralFacts` → `formatShiftFacts` / `resistanceFacts` | Déclenchement hors Δ volume | période | Coût borné |
| `src/utils/sport/analyticalClaim.js` | Claims | scope calendaire | + `assertionScope` / kinship / siblings | Traçabilité P6 | claims | Compat |
| `src/utils/sport/analysisPeriodExport.js` | Inspection | schéma plat | `INSPECTION_SCHEMA_VERSION=momentum.inspection.v1.1` + champs identité/timing/sets/résistance/plan/sk/disponibilité/texte | Fidélité preuves | export | Compatible |
| `src/utils/sport/parallelTrajectoryComposition.js` | Parallèles | proximité seule | Prescription commune si présente sur metrics ; garde-fous sk.* ; assertionScope | Hyperextension / programme | parallel traj | Abstention si pas de Rx |
| `src/utils/sport/__tests__/livraison1EnrichissementAnalytique.test.js` | Preuves | — | 16 tests Livraison 1 | Recettes | — | — |

**Non créé :** second référentiel d’identité, second moteur de séries, duplication `ComparisonPolicyRegistry`, encyclopédie biomécanique, dépendance LLM/Trinity, cartes artificielles.

---

## B — Assertions et identités

**Contrat**

- `occurrence` — un storage / emplacement.
- `movement_documented` — multi-storage + `originalId` ou bank key unique ; **related=true, merged=false**.
- `movement_same_name_unconfirmed` — multi-storage + même nom / family key sans preuve forte ; **equivalenceEstablished=false**.
- `family` — ensemble apparenté explicite.
- Les noms orientent l’investigation ; ce n’est pas une preuve d’équivalence complète.

**Tests**

- Occurrence seule → `occurrence`.
- Même `originalId` → `movement_documented` sans fusion.
- Homonymes sans originalId → `movement_same_name_unconfirmed`.
- `claimFromDiscovery` propage `assertionScope`.
- Interdit respecté : aucune réécriture des clés `reps`.

---

## C — Séries et résistance

### 1. Résistance ↑ format comparable (curl marteau)

- `compareResistanceAtFormat` → `load_up_same_format` (3×12, 7→8 kg).
- AHP `resistance_same_format` → `SUPPORTED` / publiable.
- Texte : charge en hausse à format comparable ; **pas** force max ni hypertrophie.
- Garde-fou `sk.load_increase_comparable_format` référencé.
- Abstention : `coverageOk=false` → `UNTESTABLE`.
- Redondance : `SUPPORTED` + `EQUIVALENT_EXISTING` (pas de fausse carte).

### 2. Format changé volume constant (5×20 → 4×25)

- `buildAhpStructuralFacts` / profils trusted → `formatShiftFacts.source=trusted_session_profiles`.
- Totaux stables (~100), séries 5→4, reps/série ↑.
- Pass AHP reçoit les faits format (famille `format_redistribution`).
- Densité / adaptation physiologique : **non affirmées**.

---

## D — Hyperextension

| Élément | Statut |
|---|---|
| Analyse initiale de référence | Conservée comme référence qualitative (pas réécrite ici) |
| Données individuelles 168/192 | Non rejouées sur profil personnel (interdit mutation / isolation) |
| Contexte programme | Branché **si** `prescription`/`series` déjà présentes sur metrics membres → prose « même prescription documentée… pas automatiquement séance écourtée » |
| Comparaisons autorisées | Trajectoires parallèles restent non fusionnées (`merged=false`) |
| Analyse enrichie complète | **PARTIAL** — mécanisme prêt ; démonstration chiffrée Hyperextension réelle non livrée sans fixture snapshot plan |
| Hypothèses indéterminées | Cause d’un écart séance (écourtée vs variabilité) : **indéterminée** sans événement documenté |
| Inspection | Schéma v1.1 capable d’exporter `planContext` / `assertionScope` / `sportKnowledgeRefs` |

**Ne pas inventer une séance écourtée** — respecté.

---

## E — Réinstallation collective

### Cause exacte de l’ancienne contradiction 28 / 14

| Notion | Valeur cas 9 mouvements le même jour | Sens |
|---|---|---|
| `gapDays` participant | 28 | Interruption individuelle (ex. 14 oct → 11 nov) |
| `episodeSpanDays` | **0** (une seule date de reprise) | Étalement des dates de retour du groupe |
| Seuil de regroupement | **14** | Fenêtre pour juger « sameWindow », **pas** une durée sportive |
| Ancien `gapMin/gapMax=14` | Confusion éditoriale possible si on lisait le seuil / span comme gaps | **Non** les interruptions individuelles |

**Non-régression :** 9 participants gap 28 / span 0 / seuil 14 — tests verts ; prose « interruptions individuelles… » distincte de « dates de reprise s’étalent… ».

### Occurrences dimanche / mercredi

Cadre analytique : absence d’un **créneau** ≠ abandon du **mouvement** (`assertionScope` + prose milestones).  
Rejeu des occurrences dimanche 8 nov vs mercredi 11 nov sur données personnelles : **non exécuté** ici (isolation).

### Enrichissement

- Composition : médiane des gaps pour le libellé « semaines d’interruption individuelle ».
- Metrics discovery → export `collectiveTiming`.

---

## F — AHP et P6

| Item | Résultat |
|---|---|
| Familles activées | `resistance_same_format` (nouvelle) ; `format_redistribution` mieux alimentée |
| Faits consommés | `collectResistanceProgressions` via profils ; format volume-constant trusted |
| Soutenues | Résistance ↑ format stable ; format ≠ volume |
| Refusées / non concluantes | Couverture absente → `UNTESTABLE` |
| Redondantes | `EQUIVALENT_EXISTING` sans carte nouvelle |
| Anciennes conclusions | Conservées (pas de 2ᵉ filière cartes AHP) |
| sk.* | Garde-fous / refs sur résistance, format, parallèles — pas de catalogue scientifique élargi |

---

## G — Export JSON

| Item | Valeur |
|---|---|
| Version | `momentum.inspection.v1.1` |
| Ajoutés | `assertionIdentity`, `collectiveTiming`, `setMechanism`, `resistance`, `planContext`, `sportKnowledgeRefs`, `fieldAvailability`, `publishedText`, `schemaVersion` |
| Réutilisés | claim, metrics, proofs, hypotheses, limitations, hierarchy… |
| Auparavant perdues | gap vs span ; scope ; texte publié distinct |
| Fidélité | Test serializeConclusion (collectif 28/0) |
| Compatibilité | Champs absents → `null` / `fieldAvailability` explicite |
| Perf sérialisation | Négligeable (objet plat, pas de dump profil) |

---

## H — Correctifs UX (ouverts → cette livraison)

| Item | Résultat |
|---|---|
| E2E 4×15 / 4×10 synthétique | **OK** — `applyExerciseSetLog` manuel 4×10 ; sync total 40 ; prescription `4×15` distincte ; export bundle cohérent |
| Problème historique 40/60 | **Non tranché as-of** — le chemin actuel ne reproduit pas la confusion prescrit/réalisé ; cause temporelle possible non rejouée |
| Rejeu backup 30/11 | **Non exécuté** (outil/isolation) — limite déclarée |
| Campagne 8 horizons | **Partiel** — tests `EIGHT_PERIODS` P8 tranche 3 verts ; pas de snapshot UI navigateur dédié Livraison 1 |
| Cartes secondaires | Non auditées exhaustivement ici |
| Limites | Navigateur isolé complet, backup replay, Hyperextension chiffrée réelle |

---

## I — Qualité et performance

| Type | Résultat |
|---|---|
| Unitaires Livraison 1 | **16/16** `livraison1EnrichissementAnalytique.test.js` |
| UX corrections | **OK** (fichier existant) |
| P8 8 horizons (contrat) | **OK** `p8Tranche3ClosurePrep` |
| Composition collectif | Smoke ~7 ms (9 participants) |
| Navigateur | Non rejoué cette livraison |
| Données personnelles | **Non mutées** |
| Évaluation humaine indépendante | **Non** |

---

## J — Restitution pour ChatGPT

1. **Édition de travail :** `human-language-closure-v5.2` / `p8-open-v3`.
2. **Modules modifiés :** `movementIdentity.js`, `recapMilestoneEngine.js`, `analyticalExploration.js`, `phenomenonComposition.js`, `recapPeriodDetectDiscoveries.js`, `ahpStructuralFacts.js` (nouveau), `p8AnalyticalHypothesisPlanner.js`, `recapPeriodDiscoveries.js`, `analyticalClaim.js`, `analysisPeriodExport.js`, `parallelTrajectoryComposition.js`, tests `livraison1EnrichissementAnalytique.test.js`.
3. **Résultats techniques :** assertionScope ; gap≠span ; AHP résistance ; inspection v1.1 ; prescription parallèle conditionnelle ; E2E 4×10≠4×15.
4. **Avant/après références :**
   - Collectif : avant — risque de lire 14 (seuil/span) comme durée d’interruption ; après — gaps individuels 28 explicites, span 0, seuil 14 nommé.
   - Hyperextension : avant — parallèles sans contexte Rx ; après — si Rx commune documentée sur metrics, prose programme + abstention « séance écourtée ».
5. **Découvertes nouvelles :** `ahp_resistance_same_format` ; faits format volume-constant depuis trusted sets.
6. **Exports / garanties :** `momentum.inspection.v1.1` ; `collectiveTiming` ; `fieldAvailability`.
7. **Tests :** 16 Livraison1 + non-régression UX/P8.
8. **Perf :** explore collectif ~7 ms ; pas de scan O(n²) global ajouté.
9. **Limites :** pas de replay backup 30/11 ; pas de campagne navigateur complète ; Hyperextension chiffrée réelle / neuf dimanche-mercredi non rejoués sur données perso ; 40/60 historique non as-of.
10. **Verdict :** **PARTIAL**.
11. **Prochaine priorité :** fixture isolée Hyperextension + snapshots plan éligibles (paires lundi–vendredi) et rejeu backup 30/11 en copie isolée — avant élargissement sk.* ou L2/L3 recalcul.

---

## Conditions de réussite — lecture honnête

| Critère | Statut |
|---|---|
| Mieux relier exercices / occurrences | **Oui** (contrat + milestones) |
| Ne pas confondre homonymes | **Oui** (tests) |
| Format ≠ volume | **Oui** (AHP/faits) |
| Résistance sans ↑ reps | **Oui** |
| Contextualiser programme | **Partiel** (si Rx sur metrics) |
| Exception ≠ régression | **Partiel** (garde-fous sk / prose) |
| Collectifs + intervalles corrects | **Oui** (tests 9 participants) |
| sk.* outils pas remplissage | **Oui** (refs ciblées) |
| Analyses riches préservées | **Oui** (pas d’appauvrissement forcé) |
| Preuves dans exports | **Oui** (v1.1) |
| Pas de mutation perso / fluidité | **Oui** |

**Critère supérieur :** Momentum peut désormais reconnaître et expliquer une hausse de charge à format constant et un changement de format à volume constant, avec preuves exportables — ce qu’il manquait de raccorder. La contextualisation programme profonde Hyperextension et le rejeu backup restent ouverts → **PARTIAL**, pas GO.
