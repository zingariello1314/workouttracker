# Matrice de complétude — Mission transversale P1–P8

**Date :** 2026-11-29  
**Réf. :** `Analyse spec complete (1).md` §§0–22 + Missions 1–3  
**Règle :** un fichier / schéma / test unitaire ne suffit pas — il faut un comportement produit démontré.

Légende état : **L** livré · **I** intégré pipeline · **T** testé · **O** observé produit · **P** partiel · **A** absent · **NV** non vérifié · **R** reporté

| Exigence | Spec / Mission | Composant | Appelé ? | État | Preuve | Écart | Décision |
|---|---|---|---|---|---|---|---|
| Socle P0/P1 vérité | M1 | faits / fenêtres / GTG | oui | L/I/T | suites P0/P1 | — | conserver |
| AnalyticalHypothesisPlanner | §4.8 / M3 | `p8AnalyticalHypothesisPlanner` | **oui** (`runAhpDiscoveryPass` dans `buildPeriodDiscoveryBundle`) | L/I/T | tests AHP + bundle.`ahp` | généralisation multi-verticals limitée | **implémenté maintenant** (vertical 1+q2) |
| Registre d’investigation | §3.3 | `bundle.ahp.investigations` | oui | L/I/T | tests registre | pas encore export console riche | approfondir ult. |
| Jeu A exactitude | M1/M2 | fixtures A | partiel | P/T | audits existants | pas de re-baseline | conserver + approfondir |
| Jeu B éditorial indépendant | M2 | corpus B | partiel | P | dossiers eval | pas d’aveugle humain | reporté (déclaré non effectué) |
| Jeu C collectif / temporalité | M2 | `knownAt` sims | partiel | P | P8 journal + mémoire | couverture partielle | approfondir |
| PhenomenonRegistry / ledgers | § mémoire | `analyticalMemory.js` | oui | L/I/P | upsert / exposure / feedback | feedback UI éditorial faible | approfondir |
| Exposition réelle (présenté ≠ lu) | §5.2 | ExposureLedger | partiel | P | `noteExposure` | détail ouvert peu branché | approfondir |
| Feedback éditorial facultatif | §5.3 | `noteFeedback` | API oui | P | unité | UI réaction analyse | approfondir |
| Édition stable 10 reloads | §5.4 | AnalysisEdition | partiel | P/NV | contrats P6 | pas de test 10× produit | non vérifié |
| Profondeur D3–D5 / mécanismes | §6 | `exploreVolumeChange`, composed evidence | oui | L/I/P | detect + AHP | pas tous les leviers systématiques | conserver + étendre |
| ComparisonPolicyRegistry | §6.2 | roadmap / policies | peu branché | P/A | — | seuils encore souvent locaux | approfondir |
| Catalogue détecteurs §19.4 | §6.3 | detectDiscoveries + P3x | oui | L/I/P | catalogue actif | familles sommeil / reprise inégales | conserver |
| Exhaustivité opérationnelle | §6.4 | diagnostics sous-exploration | partiel | P | exploration coverage | pas partout | approfondir |
| SessionWorkProfile multi-dim | §7 / P4 | SessionWorkProfile | oui | L/I/P | plannedVsPerformed | 4 issues pas toutes prouvées UI | approfondir |
| Programmes historiques | §8 / P3.x | plannedVsPerformedAssessment | oui | L/I/T | P3 tests | scénario 56 % spec non rejoué produit | conserver |
| P6 abondance / cohérence | P6 clôturée | applyP6 | oui | L/I/T | clôture P6 | relations supports/refines partielles | **ne pas rouvrir** ; compléter relations |
| P7 intelligence sportive | P7 clôturée | applyP7Layer | oui | L/I/T | v5.2 | registre scientifique incomplet | **ne pas rouvrir** |
| Journal durable as-of | §11.1 / P8 | sportEventJournal | **corrigé** | L/I/T | persist shape + metadata fields | rejeu as-of après reload à revalider navigateur | **implémenté maintenant** |
| Toujours = historique réel | §11.2 | `buildEightPeriodWindows` / comparisons | **corrigé** | L/I/T | start null + first-evidence | — | **implémenté maintenant** |
| L2/L3 recalcul | §11.4 | P8 calc level | L1 only | R | clôture P8 | pas mesuré rentable | écarter pour cette mission |
| Visual Insight V0–V5 | §22 | `buildVisualInsightSpec` + charts | partiel | P/I | 4 kinds charts | PresentationPlanner / ChartValidator incomplets | approfondir (priorité 4) |
| Sommeil / Garmin | §13 | sleep rhythm / correlation | oui | L/I/P | détecteurs sleep | causalités bien refusées | conserver |
| Console / inspecteurs AHP | §15 | AnalysisEngineConsole | partiel | P | exports existants | pas d’inspecteur hypothèses | approfondir |
| Perf AHP bornée | §14 | measure `ahpOrganizationShift` | oui | L/I | meta.computeCostMs | pas de bench histo large | mesurer plus tard |

## Décisions de cette passe (priorité exécutée)

1. **AHP branché** au pipeline découverte → P6 (priorité intelligence).
2. **Journal** : champ persisté + relecture `materialize` + metadata agrégat (priorité vérité).
3. **Toujours** : plus de plafond 3650 comme exclusion (priorité vérité).
4. **Non fait ici** : Visual Insight complet, jeu B aveugle, L2/L3, refonte ComparisonPolicyRegistry.
