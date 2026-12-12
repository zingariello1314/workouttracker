# APE — Restitution §22.2 (12 déc. 2026)

Roadmap **V0.4**. Verdict d’ensemble : **GO poursuite / NO-GO clôture** — lot vertical + correctifs critiques + §13 unitaires + horizons + matrice E démontrés ; UI-W1 et perf comparative encore partiels / à rejouer.

## Compteurs de tests (exacts)

| Suite | Commande | Résultat |
|---|---|---|
| APE critical + §13.3/13.4 | `npx vitest run …apeCriticalFixes …apeSection133Residual …apeSection134ProgressionContext` | **26/26 passed** |
| Matrice E01–E28 + unit APE | voir `APE_RAE_MATRIX.md` / `ape-unit-results.json` | **168/168** annoncé (sous-agent) |
| APE vertical browser | `npx playwright test --config=playwright.ape.config.js` | **2/2 passed** (vertical + natural-save) |
| UI-W1 | `npx playwright test --config=playwright.uiw1.config.js` | **partiel** — extrait hors suite APE ; centrage à revalider après fix CSS `wk-pills` |

## Recette verticale — contradiction levée

Artefact : `diagnostics/ape-baseline/recette/APE-VERTICAL-RECETTE.json` (run 12 déc. 03:03–03:07Z).

| Assertion | Avant (11 déc.) | Maintenant |
|---|---|---|
| `programTabHas4x6` / recherche générique | false | **DOM ciblé** `data-prog-ex-*` lundi=`4×6`, vendredi=`4×5`, nom=`Tractions pronation` |
| `effectiveFrom` | null | contrat P3.4 **`applicableFrom`=`2026-12-12`** (+ UI date + 1ʳᵉ occurrence estimée `2026-12-14`) |
| `proposalStatuses` | `applied_pending` | **`applied`** après commit (op `committed`) |
| Historique | 12 clés échantillonnées | **fingerprint sha256** identique avant/après mutation + reload (`742af531…`) |
| `failures` vs assertions false | vide malgré false | toute assertion métier non satisfaite **fait échouer** le scénario |
| Panel après reload | — | `panelAfterReloadCount: 0` (pas de re-proposition « active ») |

Capture Programme : `diagnostics/ape-baseline/recette/ape-vertical-programme.png`.

### Causes corrigées (pas masquées)

1. **Sélecteur / onglet** : `programs` → `program` ; liste bloquée par Suspense sur `ProgramDetailView` → détail **lazy**, `ProgramTab` importé de façon à rendre `data-program-view` sans attendre le chunk détail.
2. **Date d’effet** : champ canonique `applicableFrom` (pas `effectiveFrom` legacy) ; démontré stockage + reload + 1ʳᵉ occurrence UI.
3. **`applied_pending`** : terminal post-commit via `finalizeApeMutationMemory` → `applied`.
4. **Post-save naturel** : brouillon `updateTempExerciseData` → `saveExerciseChanges` → idle APE **sans** `evaluateApeAfterConfirmedSave` manuel — `APE-VERTICAL-NATURAL-SAVE.json`.

## Correctifs critiques sécurisés

| Sujet | Preuve |
|---|---|
| Identités digit-string / opaque / zéros initiaux | `apeCriticalFixes` — pas de fusion `091001`↔`91001` |
| Agrégat `programRevisionLog` + `apeDecisionMemory` | `projectPersistedWorkout` / defaults |
| `applicableFrom` journal | prepare bundle + résolution historique |
| Snapshot / idle merge | mémoire seule post-idle (déjà) ; getDataSnapshot recette |

## §13.3 / §13.4

- Preuves : `APE-SECTION-133-RESIDUAL-EVIDENCE.json`, `APE-SECTION-134-BEFORE-AFTER.json`.
- Dominance ≥60 % / ≥3 / n≥4 : contextualisée (silent / décision), pas autorisation universelle de mutation.
- §13.4 : hausse résistance + baisse reps ; vraie régression comparable ; variation ponctuelle ; spécialisation slots ; format consolidé.

## Huit horizons

Index : `diagnostics/ape-baseline/recette/horizons/INDEX.json` — Aujourd’hui…Toujours, **13 familles vues** (`familiesMissingOverall: []`), pas 13 cartes à chaque période.

## Perf comparative

Mesures d’**isolation du coût APE** (pas baseline historique) sous `diagnostics/ape-baseline/recette/perf/` — à compléter si captures cold/warm incomplètes.

## Diag V2

Échantillon : `diagnostics/ape-baseline/recette/APE-DIAGNOSTIC-V2-SAMPLE.json` (synthétique, pas de profil réel).

## Matrice E01–E28

`docs/momentum-assistant/APE_RAE_MATRIX.md` — chaque E associé à un test + PASS ; nuances PARTIEL documentées (E17 réconciliation auto, E18 undo API).

## Verdicts par lot

| Lot | Verdict |
|---|---|
| 1 Socle / IDs / agrégat | **GO** |
| 2 Décision / idle / post-save naturel | **GO** (vertical + natural) |
| 3 UI Today/Programme + P3.4 + applied | **GO** (DOM ciblé + applicableFrom + fingerprint) |
| 4 Analyse §13.3/13.4 + 8 horizons | **GO partiel** (unit + fixtures OK ; consommation DOM Analyse non rejouée ici) |
| 5 Diag V2 / perf / E01–E28 / UI-W1 | **GO partiel** (diag+E OK ; UI-W1 CSS centrage corrigé à rejouer ; perf isolation) |
| **Global** | **GO poursuite / NO-GO clôture** |

## Correctifs techniques de la passe (12 déc.)

1. Assertions verticales strictes + fingerprint historique.
2. `finalizeApeMutationMemory` → statut `applied`.
3. Coercion IDs sans collision zéros initiaux.
4. Pont recette draft/save pour déclenchement naturel.
5. ProgramDetailView lazy ; timeout IDB recette 30s.
6. Bandeau semaine : `wk-pills` forcé shrink (`width:0`/`max-width`) pour centrage scrollable.
