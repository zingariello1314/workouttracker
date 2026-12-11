# APE — Restitution §22.2 (11 déc. 2026)

Verdict d’ensemble : **NO-GO global** (8 horizons DOM + perf comparative APE on/off + matrice E complète encore manquants).  
Avancées de cette passe : §13.3 historique, recette navigateur verticale isolée, journal P3.4 durable après reload, diag v2, renforcement §13.4 progression.

## Compteurs de tests (exacts, sans double comptage)

| Suite | Commande | Résultat |
|---|---|---|
| APE unit | `npx vitest run src/utils/sport/ape/__tests__` | **96/96 passed** (0 failed) — artefact `diagnostics/ape-baseline/recette/ape-unit-results.json` |
| APE vertical browser | `npx playwright test --config=playwright.ape.config.js` | **1/1 passed** — artefact `diagnostics/ape-baseline/recette/APE-VERTICAL-RECETTE.json` |

Association exigences (extrait) :

| Exigence | Tests |
|---|---|
| §13.3.1 mismatch dominant | `apeSilentSection13` (2) |
| §13.3.2 indépendance décisions | `apeSilentSection13` (1) |
| §13.3.6 accept_trial ≠ réalisation | `apeSilentSection13` (1) |
| §13.3.11 stratégies observées | `apeSilentSection13` (1) |
| §13.3.13 planning quality abstain | `apeSilentSection13` (1) |
| Commit / durable / pending | `apeApplyAndAnalyse` (3) |
| Parcours UI 4×5→4×6 lundi | `ape-vertical-recette` (1) |

## Recette navigateur isolée (preuve)

Profil : `playwright-isolated-ape` — **pas** le profil Chrome personnel. Port Vite **3013**.

Résultats métier (dernier run) :

| Assertion | DOM | Stockage | Métier |
|---|---|---|---|
| Proposition visible | `panelVisible: true` | `memoryProposalCount: 1` | OK |
| Édition 4×6 lundi seul | diff `slot:lundi\|main : 4×5 → 4×6` | — | OK |
| Confirm UI | `uiConfirm.ok` | op `committed` + `revisionId` | OK |
| Lundi 4×6 / vendredi 4×5 | — | mon=`4×6`, fri=`4×5` | OK |
| Reload | — | mon/fri inchangés ; history 12 | OK |
| Journal P3.4 | — | `revisionCount: 1` **et** `journalRevisions: 1` après reload | OK |

Capture : `diagnostics/ape-baseline/recette/ape-vertical-programme.png`.

Note : l’évaluation initiale a été obtenue via `evaluateApeAfterConfirmedSave` (chemin post-save) après seed synthétique ; la **mutation programme** est passée par le panneau DOM (`data-ape-accept`), pas par un appel direct à `commitApeAcceptedRevision`.

## §13.3 — écarts résolus vs restants

**Résolus** : mismatch dominant ; progression indépendante des décisions ; épisodes émergence ; stratégies observées ; expérimentation stages ; planning quality abstain ; session content observational ; trajectories multi-rev.

**Restants / partiels** : démonstration DOM des 13 familles sur 8 horizons ; fixtures dédiées spécialisation lestée multi-cycles ; perf on/off ; matrice E01–E28 complète.

## §13.4

`apeProgressionContext` branché dans `volumeProgressionEngine` et `recapProgramCoachAnalysis` : une baisse de reps avec hausse de résistance documentée APE n’est plus publiée comme régression isolée. Exposition musculaire : inchangée.

## Diag

`buildApeDiagnosticExport` → schéma **v2** : valeurs comparées (sets/reps/total/fingerprint), seuils, facts, consommation Analyse, états de mutation, snapshot window limité.

## Non exécuté (raisons)

| Item | Raison |
|---|---|
| 8 horizons DOM Aujourd’hui…Toujours | Non lancé dans cette passe (temps) ; pipeline prêt |
| Perf APE on/off Flight Recorder | Non capturé ; protocole `APE_TODAY_PERF_BASELINE_PROTOCOL.md` |
| Matrice E01–E28 complète | Seul parcours vertical E2E exécuté |
| Week-nav UI-W1 capture | Non rejoué (pas d’anomalie nouvelle) |

## Verdicts par lot

| Lot | Verdict |
|---|---|
| 1 Socle | GO conditionnel |
| 2 Décision / idle | GO conditionnel |
| 3 UI Today/Programme + durable + P3.4 | **GO preuve navigateur verticale** (journal reload OK) |
| 4 Analyse §13 | **GO partiel** (collecteurs unit OK ; 8 horizons DOM manquants) |
| 5 Diag / perf / E complète | NO-GO (diag v2 OK ; perf + E incomplets) |
| **Global** | **NO-GO** |

## Correctifs techniques critiques de la passe

1. IDs digit-string → coercion numérique dans `apeEvidenceFromWorkout` (sinon hash et 0 évidence).
2. `getDataSnapshot` exposé au contexte + fusion APE pour ne plus écraser `programRevisionLog`.
3. `programRevisionLog` + `apeDecisionMemory` ajoutés à `projectPersistedWorkout` / aggregate defaults (sinon IDB les jetait au reload).
