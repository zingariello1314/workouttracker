# Matrice R / A / E — couverture individuelle

Commandes :

```bash
npx vitest run src/utils/sport/ape/__tests__
npx vitest run src/utils/sport/ape/__tests__ src/utils/sport/__tests__/todayWeekNav.test.js
# Régénérer l'échantillon Diagnostic V2 (données synthétiques, aucun profil réel)
APE_WRITE_DIAG_SAMPLE=1 npx vitest run src/utils/sport/ape/__tests__/apeE01E28Matrix.test.js
# Recette navigateur isolée (port libre au choix)
APE_E2E_PORT=3027 npx playwright test -c playwright.ape.config.js -g "UI-W1"
```

Compteurs exacts (12 déc. 2026) : suite APE **168/168 passed, 13 fichiers** (`diagnostics/ape-baseline/recette/ape-unit-results.json`) ; suites touchées stockage/Aujourd’hui/calendrier/P3.4/Analyse : voir `touched-suites-results.json` (340/341, 1 échec **préexistant** hors APE : `trainingRelationEngine`, fichier non modifié).

Légende périmètre : U = unitaire · I = intégration code (persistance simulée en mémoire) · B = navigateur · — = non exécuté.

> Le cahier E01–E28 n'existe pas en tant que fichier numéroté dans le dépôt : les identifiants E01–E28 ci-dessous sont **la matrice contractuelle telle que reconstruite depuis la demande de clôture** (ordre de priorité). Chaque test porte son identifiant dans son titre (`E07 — …`) : `grep "E07"` dans le JSON de résultats donne scénario → test → résultat.

## Matrice E01–E28 (fichier `src/utils/sport/ape/__tests__/apeE01E28Matrix.test.js`)

| ID | Scénario | Test (flux paramétré) | Résultat | Périmètre | Limite honnête |
|---|---|---|---|---|---|
| E01 / E01b | Saisie libre : total seul ≠ 5×5 inventé ; séries détaillées consolident | « saisie libre, charges mixtes, autofill » | PASS | U (workoutData → décision) | Pas de frappe UI |
| E02 | Charges mixtes (0/5/10/15 kg) non concordantes | idem | PASS | U | |
| E03 / E03b | Autofill non coché exclu ; autofill reconstruit (confiance < 1) exclu | idem | PASS | U | **Correctif moteur** : `unconfirmed_structure` ajouté à `hardExcludeEvidence` |
| E04 | Post-save naturel : idle, mémoire seule, programme/coches intacts ; annulation | « post-sauvegarde naturelle » | PASS | U/I + B (`déclenchement naturel post-save`, spec existante) | B isolé 1 parcours |
| E05 | Refuser : suppression même base, réouverture si nouvelle preuve | « refuser / différer / verrouiller » | PASS | U | |
| E06 | Différer : statut `deferred`, aucune opération | idem | PASS | U | |
| E07 | Verrou : plus de proposition, `locked` dans skipped | idem | PASS | U | |
| E08 | Essai ponctuel : override du jour, programme non écrit ; échec override = pas de décision | « essai ponctuel » | PASS | I | UI du panneau non rejouée |
| E09 | Lundi seul (vendredi intact) | « destinations, A/B, emprunt, multi-sélection » | PASS | I (commit + relecture durable) | |
| E10 | Multi-destinations, formats distincts par slot (5×5 / 4×6) | idem | PASS | I | |
| E11 | Variante A seule, B et autres jours préservés | idem | PASS | I | |
| E12 | Emprunt/override de jour : provenance persistée requise ; combinée = ambiguë | idem | PASS | U | |
| E13 | Multi-sélection (0 / 1 / 2 cibles) | idem | PASS | U | |
| E14 | Obsolescence : superseded / declined / empreinte changée refusés sans écriture ; invalidation | « obsolescence » | PASS | I | |
| E15 | Double clic : une seule acceptation aboutit, l'autre refusée (`operation_pending_or_uncertain`) ; rejeu séquentiel refusé | « concurrence » | PASS | I | Garde = opération pending en mémoire ; pas de mutex inter-onglets |
| E16 | Échecs de persistance réels : écriture programme rejetée → `failed` ; relecture durable stale → `uncertain` (écriture locale OK mais non visible) ; journal P3.4 KO → `uncertain` ; mémoire finale KO → `persist_uncertain` ; mémoire pending KO → aucune écriture programme | « échecs de persistance » | PASS | I | IndexedDB simulé en mémoire (pas de panne IDB réelle) |
| E17 | Réconciliation : incertain bloque le rejeu ; finalisation committed enregistrée | « réconciliation » | PASS | I | **PARTIEL** : pas d'API de réconciliation automatique ; test = finalisation manuelle de l'opération |
| E18 | Undo : retour à la prescription précédente, programme identique (hors `meta` dérivé) | « annulation » | PASS | I | **PARTIEL** : pas de bouton/API undo dédié ; undo = nouvelle révision inverse |
| E19 | Import/export/restore : aller-retour JSON de la mémoire ; ancien export sans clé APE | « import / export / restore » | PASS | U/I | Pas d'import fichier UI |
| E20 | Futur projeté / jour entamé non coché jamais preuve ; `effectiveFrom` futur propagé | « projections futures » | PASS | U | |
| E21 | Préservation des champs non ciblés (nom, notes, repos, autres slots ; entrée non mutée) | « préservation » | PASS | U | `meta` (setCount/volumeMode) recalculé sur le slot ciblé = voulu |
| E22 | Identité ambiguë exclue | « moteur sous contrainte » | PASS | U | |
| E23 | Plan historique non reconstructible exclu | idem | PASS | U | |
| E24 | Travail max/GTG/complément ne consolide pas | idem | PASS | U | |
| E25 | Une seule déviation → observation silencieuse | idem | PASS | U | |
| E26 | Trois 5×5 concordants → proposition | idem | PASS | U | |
| E27 | Retour explicite au plan suspend la révision | idem | PASS | U | |
| E28 | Charges ajoutées identiques restent comparables | idem | PASS | U | |

### Correctifs moteur issus de la matrice (comportements réels trouvés)

1. **Autofill reconstruit** (coché, `inference.confidence < 1`) n'était pas exclu → `hardExcludeEvidence` exclut `structureProof=reconstructed` (`apeComparability.js`).
2. **Fenêtre de 4 preuves évincée par des lignes exclues** (total seul / reconstruit plus récents) → la fenêtre compte désormais des preuves *non exclues* (`takeDecisionWindow`), le candidat ne vient plus d'une ligne exclue (`apeReactiveDecide.js`).
3. **Export V2** : `evidenceAudit` ligne à ligne (valeurs, charges, inclusion + raison, fenêtre), pseudonymisation **profonde** (ids dans clés/phenomenonId), `before` des propositions renseigné (`beforeSignature` posé à l'évaluation).

## Réactifs (R01–R36)

| ID | Test | Résultat | Périmètre |
|---|---|---|---|
| R01–R14 | `apeReactiveDecide` (R01–R09, R11–R14 nommés) | PASS | U |
| R10, R15–R36 | `apeSpecCoverage` (un `it` par ID) | PASS | U |
| R* UI | `ape-vertical-recette` | PASS (11 déc.) | B isolé, 1 parcours |

## Anticipatifs (A01–A14)

| ID | Test | Résultat | Périmètre |
|---|---|---|---|
| A01, A02, A07, A08 | `apeReactiveDecide` | PASS | U |
| A03–A06, A09–A14 | `apeSpecCoverage` | PASS | U |
| A* essai UI | `commitApeAcceptedTrial` (E08) | PASS | I ; B — |

## Diagnostic V2 / Analyse / Trinity

| Capacité | État |
|---|---|
| Échantillon réel d'export | `diagnostics/ape-baseline/recette/APE-DIAGNOSTIC-V2-SAMPLE.json` (pipeline réel evaluate → commit → export ; données synthétiques) |
| Console diag | `TodayDiagConsole.jsx` « Export APE » lit `window.__MOMENTUM_APE_DIAG_SNAPSHOT__` alimenté par `useWorkoutExercises.js` après évaluation idle — câblage **vérifié par lecture de code**, pas par clic dans la console |
| Analyse | `recapInterpretationPipeline` (2 sites) → `buildApeAnalyseEnrichment` ; candidats `source: 'ape'` ; suites `recapInterpretation*` PASS |
| Trinity | Aucun import APE / écriture programme dans `src/modules/intelligence` (test statique) ; `getAdaptationFacts` sur mémoire gelée sans mutation ; Trinity ne consomme **pas** encore les faits APE (contrat prêt, pas de consommateur) |
| 13 familles sur 8 horizons (DOM) | NON EXÉCUTÉ |

## UI-W1 navigation hebdomadaire

Voir `diagnostics/ape-baseline/recette/UI-W1-WEEK-NAV.json` et `UI-W1-week-nav.png` (spec `tests/e2e/ape-vertical-recette.spec.js`, groupe « UI-W1 »).

## Non-régression Aujourd’hui

| Point | État |
|---|---|
| Autofill / saisie libre | non modifié côté UI ; moteur exclut désormais l'autofill reconstruit comme preuve |
| Post-save idle | fusion mémoire seule (E04) |
| Week-nav | `todayWeekNav` PASS + recette UI-W1 |
