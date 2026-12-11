# APE §13.3 — Cartographie familles → publication

État : **collecteurs historiques renforcés** (11 déc. 2026). Les faits sportifs sont indépendants des décisions ; les propositions restent supplémentaires.

| Famille | Faits | Module | Logique (révisée) | Consommateur | Test + | Test − | Exemple conclusion | Publication |
|---|---|---|---|---|---|---|---|---|
| Inadéquation programme/pratique | `PROGRAM_PRACTICE_MISMATCH` | `apeSilentObservations` | dominante ≥60 % et ≥3, n≥4 ; **concordance ponctuelle autorisée** | enrichment → pipeline | 5×5 dominant + 1×4×5 | 1 outlier seul | « Format dominant distinct du prescrit » | candidat `ape:` |
| Mécanismes de progression | `PROGRESSION_MECHANISM` | silent (réalisations) + proposal supplemental | sets/reps/volume depuis épisodes ; **indépendant accept/refuse** | enrichment | accept≡refuse | <3 séances | « Hausse de séries observée » | oui |
| Émergence / consolidation | `FORMAT_EMERGENCE` | `apeHistoricalEpisodes` | isolated / emerging / repeated / consolidated + abandon/retour | silent | repeated≥3 | isolated=1 | « Format consolidé puis abandonné » | oui |
| Spécialisation occurrences | `SLOT_SPECIALIZATION` | silent pratique par slot | divergence **pratique** ; flag planned vs progressive | enrichment | 2 slots ≠ | fingerprints = | « Occurrences divergées en pratique » | oui |
| Variabilité / coexistence | `FORMAT_VARIABILITY` | silent | dominante + shares + punctualOnly / coexistenceDurable | enrichment | 2 formats durables | 1 outlier | « Variantes ponctuelles seulement » | oui |
| Expérimentation | `EXPERIMENTATION` | `apeRevisionAndPlanningFacts` | stages proposed / accepted_not_realized / realized ; **accept_trial ≠ réalisation** | enrichment | accept sans séance | — | « Essai accepté non réalisé » | oui |
| Révision effective | `EFFECTIVE_REVISION` | journal P3.4 + décisions | durable traçable ; decisionAlone si pas de revisionId | enrichment | journal append | decision seule | « Révision structurelle enregistrée » | oui |
| Adoption après révision | `ADOPTION_AFTER_REVISION` | follow-ups + réalisations post-effectiveFrom | eligible / full / partial / missing≠échec | enrichment | post-rev rows | no data | « Adoption partielle 2/4 » | oui |
| Révision × contenu séance | `SESSION_CONTENT_INTERACTION` | séances réelles avant/après cut | redistribution / added_to_usual / abstain ; **pas impact cumulé seul** | enrichment | multi-exos | 1 exo | « Redistribution possible » | oui |
| Écarts persistants à la baisse | `PERSISTENT_BELOW` | silent | share≥50 % + récence ; ignore load-up | enrichment | below persistant | 2 bruts anciens | « Sous-prescription récent » | oui |
| Stratégies de progression | `PROGRESSION_STRATEGIES` | historiques observés + prefs explicites séparées | observed_behavior_not_preference | enrichment | hausse reps | pref only | « Comportement : +reps » | oui |
| Trajectoires de programmes | `PROGRAM_TRAJECTORIES` | journal révisions | richEnough si ≥2 ; 1 seule = insuffisant | enrichment | chaîne ≥2 | 0–1 | « Trajectoire multi-révisions » | partiel |
| Qualité de planification | `PLANNING_QUALITY` | gaps prévu/réalisé avant/après | abstention si preuve plan insuffisante ; **≠ qualité preuves** | enrichment | meanGap↓ | abstain | « Programme plus représentatif » | oui |

## §13.4 — Renforcement analyses existantes

| Analyse existante | Renforcement APE | Module | État |
|---|---|---|---|
| Trajectoires / progression | suppress « régression » reps si hausse résistance APE | `apeProgressionContext` → `volumeProgressionEngine` + coach | branché |
| Variation volume | impact dims séparées inchangé | `apeImpact` | unit |
| Résistance / charge | comparability + contexte APE | `apeComparability` + progression context | unit |
| Comparaisons séances | specialization pratique | silent | unit |
| Adhérence | mismatch dominant + below share/récence | silent | unit+pipeline |
| Exposition musculaire | ledger canonique inchangé | — | non dupliqué |
| Ressenti | anticipatif feelFavorable | `apeAnticipativeDecide` | unit |

## Huit périodes

`buildApeAnalyseEnrichment(period/window)` prêt. Capture DOM 8 horizons : **non exécutée** dans cette passe (voir restitution).
