# Rapport — Mission transversale de complétude P1–P8 (passe 1)

**Date :** 2026-11-29  
**Commit :** aucun (autorisation non donnée)  
**Clôtures préservées :** P6 · P7 (`human-language-closure-v5.2`) · P8 L1  

---

## A — Matrice

Voir `MATRICE_COMPLETUDE_V1.md`. Aide à la décision, pas un audit encyclopédique.

---

## B — Développements réalisés

| Chantier | Composant | Fonction | Comportement nouveau | Chemin produit |
|---|---|---|---|---|
| AHP pipeline | `p8AnalyticalHypothesisPlanner.js` | `runAhpDiscoveryPass` | Questions vérifiées → cartes ou rejet documenté | `buildPeriodDiscoveryBundle` → pool → P6 |
| AHP q2 | idem | `formulateStableTotalRedistributionQuestion` | Volume stable + redistribution | même chemin |
| Registre | `bundle.ahp.investigations` | `buildInvestigationRecord` | Pourquoi accepté / rejeté / indéterminé | retour bundle période |
| Journal durable | `workoutAggregateDefaults` + `useWorkoutData` + metadata | `projectPersistedWorkout` / `materialize` | `sportEventJournal` survit save incrémentale + reload | IDB workouts |
| Toujours | `p8RecapInvalidation` + `p8DependencyContract` + comparisons | `buildEightPeriodWindows` / `windowContainsDate` | `all.start = null` ; pas d’exclusion à 3650 j. | invalidation + mesures |
| Roadmap | `p8HypothesisPlannerRoadmap` | statut | `pipeline_integrated` | console / exports |

Non-régression : suites AHP, P8 tranche 3, persist shape, vérité Toujours — **30 tests verts**.

---

## C — AnalyticalHypothesisPlanner

Parcours démontré :

**Phénomènes** (fréquence↓ + volume/séance↑, éventuellement redistribution)  
→ **question** formulée (`q1` ou `q2-stable-redistribution`)  
→ **vérification** sur faits fenêtres `period` vs `prevSameLength`  
→ **décision** accepted / rejected / indeterminate / no_run  
→ **carte** `ahp_organization_shift` ou `ahp_stable_total_redistribution` si publishable  
→ **pool** découvertes → admission P6 → sélection / présentation existantes  
→ **registre** `bundle.ahp.investigations` même si non publié

Cas couverts par tests :

| Cas | Résultat |
|---|---|
| Confirmé sur faits | accepted + discovery |
| Rejeté (faits insuffisants) | rejected, pas de carte |
| Redondant détecteur (`span_volume_vs_frequency`) | rejected `redondant_detecteur_existant` |
| Interprétations concurrentes sans programme | indeterminate |
| Redistribution volume total stable | accepted `ahp_stable_total_redistribution` |
| Pipeline pass | investigations + carte |

Le planner **ne valide pas** par plausibilité : sans faits / couverture, pas de publication.

---

## D — Comparaison indépendante A/B/C

| Jeu | Statut cette passe |
|---|---|
| A (exactitude) | Non rejoué en totalité ; correctifs vérité journal / Toujours ciblés |
| B (qualité éditoriale indépendante) | **Non effectué** (pas de préférence humaine fabriquée) |
| C (collectif / temporalité) | Partiel via tests Toujours + registre AHP ; sims `knownAt` existantes P8 non étendues |

Découvertes nouvelles côté AHP : mécanisme d’organisation / redistribution distinct de la seule décomposition fréquence×volume **lorsque** le détecteur classique n’a pas déjà publié l’équivalent.

---

## E — Mémoire et temporalité

- Mémoire analytique existante (`analyticalMemory`) **conservée**, non dupliquée.
- Journal : cause racine identifiée — champ absent du schéma persisté / de la relecture explicite / des metadata agrégat → **corrigé**.
- Rejeu as-of navigateur après correction→save→reload : **à revalider** sur recette Playwright (non relancée ici).
- Exposition « présenté ≠ lu » et feedback éditorial UI : **non étendus** dans cette passe.

---

## F — Visual Insight Engine

| Élément | État |
|---|---|
| Charts réutilisés | volume_freq_content, relative_concentration, trajectory_sessions, calendar_distribution |
| Planners branchés | `buildVisualInsightSpec` (heuristique par kind) |
| PresentationPlanner / ChartValidator | absents / incomplets |
| Preuves → séance | partiel via ids existants |
| Limite | V0–V5 **non achevé** ; reporté priorité 4 |

---

## G — Performance

- AHP mesuré dans le timer récap (`ahpOrganizationShift`) ; `meta.computeCostMs` dans le registre.
- Pas de bench multi-tailles d’historique dans cette passe — **aucune perf prétendue**.
- L2/L3 : non développés (coût/bénéfice non mesuré).

---

## H — Limites et reste à faire

**Fait (substantiel) :** AHP réellement dans le pipeline ; journal persistable ; Toujours sans plafond exclusif 3650.

**Pas terminé (Mission 3 globale) :**

1. Visual Insight V0–V5 (planners + validation + navigation preuves systématique).
2. Jeu B aveugle / corpus éditorial indépendant.
3. ComparisonPolicyRegistry réellement consommé par classes.
4. Feedback éditorial UI + preuve 10 reloads édition stable.
5. Revalidation navigateur journal as-of post-fix.
6. Généralisation AHP au-delà du vertical organisation / redistribution.
7. Relations collectives P6 (`supports` / `refines` / …) généralisées.
8. L2/L3 si mesures le justifient.

**Critère supérieur :** Momentum propose désormais des questions analytiques vérifiées dans le même chemin que les analyses utilisateur — ce n’est plus un module orphelin de tests.

---

## Critères 1–12 (lecture honnête)

| # | | Verdict passe 1 |
|---|---|---|
| 1 | Nouvelles découvertes | Oui (AHP kinds) si signaux + non redondant |
| 2 | Questions + vérification | Oui |
| 3 | Mécanismes concurrents | Partiel (indétermination + q2) |
| 4 | Continuités / sens | Partiel (mémoire existante) |
| 5 | Mémoire structurée | Existante, non étendue |
| 6 | Évite répétition artificielle | Oui (redondance détecteur) |
| 7 | Conclusions admissibles intactes | Préservé (P6) |
| 8 | Relations entre découvertes | Partiel / inchangé |
| 9 | Implications P7 | Préservé, non rouvert |
| 10 | Preuves textuelles/graphiques | Texte AHP ; VIE partiel |
| 11 | Réévaluation si faits changent | P8 L1 + deps AHP listées |
| 12 | Reproductible / non destructif | Oui ; pas de commit ; pas de wipe données |
