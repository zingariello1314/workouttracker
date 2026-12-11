# Matrice R / A / E — couverture individuelle

Commandes :

```bash
npx vitest run src/utils/sport/ape/__tests__
npx vitest run src/utils/sport/ape/__tests__ src/utils/sport/__tests__/todayWeekNav.test.js
```

Compteurs exacts (11 déc. 2026) : suite APE seule **96/96 passed** (`diagnostics/ape-baseline/recette/ape-unit-results.json`) ; navigateur vertical **1/1** (`playwright.ape.config.js`). Ancien en-tête « 24 tests » / « ≈95 » : **obsolète**.

Légende périmètre : U = unitaire · I = intégration code · B = navigateur · — = non exécuté

## Réactifs (R01–R36) — extrait statut

| ID | Attendu | Fixture / test | Résultat | Preuve | Périmètre | Limite |
|---|---|---|---|---|---|---|
| R10 | dernière déviation structurée candidate | `apeSpecCoverage` | PASS | test | U | |
| R15–R19 | charge / preuve / structure | `apeSpecCoverage` | PASS | test | U | |
| R20–R36 | suite couverture SPEC | `apeSpecCoverage` | PASS (groupe) | test | U | détail ID→ligne dans fichier test |
| R* UI | mutation réelle | `ape-vertical-recette` | PASS | JSON + PNG | B isolé | 1 parcours vertical |

## Anticipatifs (A01–A14)

| ID | Attendu | Test | Résultat | Périmètre |
|---|---|---|---|---|
| A03–A06 | raccourcis / consécutivité | `apeSpecCoverage` | PASS | U |
| A09–A14 | locks / goals / difficulty | `apeSpecCoverage` | PASS | U |
| A* essai UI | variation quotidienne | `commitApeAcceptedTrial` + panneau | PASS U / I code | B — |

## Structures / E (échantillon 28 E)

| ID | Attendu | Test | Résultat | Périmètre |
|---|---|---|---|---|
| E-struct ABC/ABAB/PPL | cibles sans noms de jours | `apeSpecCoverage` | PASS | U |
| E-AB variants | semaineA/B distincts | `apeSpecCoverage` | PASS | U |
| E-edit 4×6 lundi seul | draft + multi-slot | `apeProposalDraftAndGlobal` | PASS | U |
| E-durable verify | committed iff IDB match | `apeApplyAndAnalyse` | PASS | U |
| E-global arb | réactif > anticipatif | `apeProposalDraftAndGlobal` | PASS | U |
| E-browser vertical | 4×5→edit 4×6 lundi→Programme→reload+P3.4 | `ape-vertical-recette` | PASS | B isolé port 3013 |
| E01–E28 reste | matrice complète | — | NON EXÉCUTÉ | hors parcours vertical |
| E-8 périodes | replay horizons | map §13 | PARTIEL | I pipeline ; B — |
| E-week-nav | 7–13 vs 8–14 | `todayWeekNav` | PASS | U ; capture B — |

## Analyse

| Capacité | État |
|---|---|
| 13 familles cartographiées | `APE_SECTION_13_MAP.md` |
| Silent observations | `apeSilentObservations` |
| Pipeline injection | `recapInterpretationPipeline` |
| Dom 8 périodes | NON EXÉCUTÉ |

## Non-régression Aujourd’hui

| Point | État |
|---|---|
| Autofill / saisie libre | non modifié intentionnellement |
| Post-save idle | branché ; fusion mémoire seule |
| Week-nav | GO code + tests ISO |
