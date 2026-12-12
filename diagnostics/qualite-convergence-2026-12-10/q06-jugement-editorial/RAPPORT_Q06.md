# Q06 — Jugement éditorial

Digest `a58e35de` · fin 2026-12-11 · 788 cartes référence Q05 · **aucun commit** · **pas de mutation IDB** · M3 inchangée.

## Méthode

1. Cartographie pipeline réel (9 étapes phénomène → UI).
2. Échantillon stratifié 63 cartes (8 horizons, priorités/réserves, familles).
3. Cas discriminants Dips / charge / Hyper / Tractions / Zottman.
4. Recherche de manques (pas seulement les cartes déjà choisies).
5. Correctifs **uniquement** sur défauts démontrés.
6. Rejeu instrumenté 8 horizons + tests unitaires.

## Défauts démontrés (avant correctifs)

| Défaut | Preuve |
|--------|--------|
| Q05 `load_up_reps_stable` en 6m (Oiseaux, militaire) sans carte | Trajectoire mayClaim=true ; aucun producteur n’émettait hors `|vsInitialPct|≥15` |
| `mayClaimGlobalProgress` vrai hors fenêtre (3m, 0 séances) | Sonde 3m trompeuse |
| Score éditorial ignorait `loadSeriesReps` | `editorialValueAdjustments` sans facteur charge |
| F4 « volume par séance stable » écrasait la thèse charge | Titre synthétique post-composition |

## Correctifs (principe généralisable, pas Oiseaux-spécifique)

1. **Window gate** — `exerciseTrajectoryAnalysis` : hors fenêtre → `mayClaimGlobalProgress=false`, `proseHint=null`.
2. **Producteur local** — `detectDiscoveries` : émission plafonnée `disc_exercise_progress` si lecture charge↑/reps↑ dimensionnelle in-window + nom résolu.
3. **F4** — préservation `q06LoadDimensional` ; titre composé préfère la lecture charge.
4. **Éditorial** — +7 si thèse charge portée ; −14 si titre volume-stable masque une hausse de charge démontrée ; −10 si non-comparable présenté comme progression.

Pas de nouvel orchestrateur. Pas de `autoPriorityBonus` artificiel Dips/Oiseaux.

## Résultats après rejeu

- **3m** : 0 carte Q06 load (abstention correcte — hors fenêtre).
- **6m / 1y / 2y / all** : cartes « Oiseaux / militaire : charge en hausse à répétitions stables » dans `all`, titres préservés, **accessibles en réserve**.
- Oiseaux 6m : IV 110, réserve rang 29 ; Curl concentration volume stable priorité IV 117 — **pas de swap forcé**.
- Dips / Hyper : priorités maintenues ; distinction moyens Dips dans le corps (Q04) ; titre → Q07.
- Zottman : abstention charge conservée.

## Évaluation qualitative (échantillon)

Sur l’échantillon et les cas discriminants, la sélection est **globalement défendable**. Le manque majeur démontré (hausse de charge silencieuse) est corrigé. Les titres maladroits et l’observabilité d’export restent hors Q06.

## Livrables

| Fichier | Statut |
|---------|--------|
| `EDITORIAL_PIPELINE_MAP.json` | produit |
| `SAMPLED_PRIORITY_RESERVE_REVIEW.json` | produit (63 cartes) |
| `MISSED_DISCOVERIES.json` | produit |
| `COMPETING_HYPOTHESES.json` | produit |
| `EDITORIAL_RANKING_CASES.json` | produit |
| `Q03_Q04_Q05_CONTRIBUTION_CHECKS.json` | produit |
| `BEFORE_AFTER_FULL_TEXTS.md` | produit |
| `NEGATIVE_AND_HOLDOUT_TESTS.json` | produit |
| `EIGHT_HORIZON_SUMMARY.json` | produit (rejeu exécuté) |
| `OPEN_ISSUES.json` | produit |
| `VERDICT_FINAL.md` | produit |
| `chatgpt-pack/` | produit |

## Fichiers code modifiés

- `src/utils/sport/exerciseTrajectoryAnalysis.js`
- `src/utils/sport/recapPeriodDetectDiscoveries.js`
- `src/utils/sport/recapEditorialSelection.js`
- `src/utils/sport/recapComposedNarration.js`
- `src/utils/sport/__tests__/q05LoadSeriesRepsInteraction.test.js`
- `src/utils/sport/__tests__/q06EditorialLoadDimensional.test.js` (nouveau)

## Tests

**Exécutés (vert)** : `q05LoadSeriesRepsInteraction`, `q06EditorialLoadDimensional`, `recapEditorialSelection.f5`, `postP6V38RankingFix`, `q04CycleRelationEngine`, rejeu `_q06_recipe_replay.mjs`.

**Non exécutés** : suite vitest complète du monorepo ; UI DOM visuelle.

## Verdict

**GO avec réserves** — prêt pour Q07 (titres/prose). Voir `VERDICT_FINAL.md`.
