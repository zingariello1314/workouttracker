# APE — État (12 déc. 2026, mise à jour ~05:41)

Interruption ~04:30 ; reprises : [APE E-matrix / Diag V2 / UI-W1](7d8309d2-fe67-413d-9f05-e2fa14404aa4), [APE horizons + perf ON/OFF](4ba05500-e3ae-4ebe-93b8-4a94385410d6).  
**Aucun commit Git.** Aucune mutation du profil réel.

Verdict global : **GO poursuite / NO-GO clôture stricte** — reste surtout le **rejeu vertical** Playwright stable ; perf livrée mais conclusion faible (bruit Vite).

Chantier parallèle **Today integrity** : `diagnostics/today-integrity/` (orthogonal APE).

---

## 1. Ce qui a été fait (cette passe)

### 1.1 Recette verticale — contradiction levée (lot principal)

**Problème** : JSON vert avec `programTabHas4x6/4x5: false`, `effectiveFrom: null`, `applied_pending`, historique faible.

**Corrections produit + test :**

| Sujet | Action |
|---|---|
| Affichage Programme | Onglet `program` (pas `programs`) ; assertions ciblées `data-prog-ex-day/id/name/series` ; `ProgramDetailView` en **lazy** pour que la liste monte |
| Date d’effet | Contrat P3.4 **`applicableFrom`** (pas remplir artificiellement `effectiveFrom`) |
| `applied_pending` | Après commit → statut terminal **`applied`** via `finalizeApeMutationMemory` |
| Historique | Fingerprint **sha256** canonique (12 réalisations) avant/après mutation + reload |
| Post-save naturel | Nouveau test : brouillon → `saveExerciseChanges` → idle APE **sans** `evaluate` manuel |
| IDs | Digit-string sans collision avec zéros initiaux (`091001` ≠ `91001`) |
| IDB recette | Timeout 30s si `__P8_RECIPE_ENABLE__` |
| Pont recette | `writeExerciseDraftCell` / `updateTempExerciseData` / `patchSessionExerciseDraft` exposés sur `__P8_RECIPE__` |

**Preuve réussie (artefact)** — `diagnostics/ape-baseline/recette/APE-VERTICAL-RECETTE.json`  
Run ~03:03–03:07Z :

- Lundi DOM + stockage : **4×6** Tractions pronation  
- Vendredi : **4×5**  
- `applicableFrom` : **2026-12-12**  
- Proposition : **`applied`** (op `committed`)  
- Fingerprint historique stable : `742af531afe7886494791a00ec2ab8439096239a4f47ca1e0c35ff2ff9b9af6e`  
- Panel après reload : **0**  
- Capture : `ape-vertical-programme.png`

**Post-save naturel** — `APE-VERTICAL-NATURAL-SAVE.json` : proposition `active` après save idle.

> Note : un rejeu Playwright juste avant l’arrêt a été interrompu / flaky (goto / port). L’artefact JSON ci-dessus reste la preuve positive valide de la passe.

### 1.2 Non-régressions critiques

Fichier : `src/utils/sport/ape/__tests__/apeCriticalFixes.test.js`  
Relancé avec §13 : **26/26** (critical + 133 + 134).

Suite APE unitaire complète (artefact) : **168/168 passed**  
→ `diagnostics/ape-baseline/recette/ape-unit-results.json`

### 1.3 §13.3 résiduel + §13.4 avant/après

Sous-agent [§13 residual + §13.4](812bba12-0a62-44d3-adf3-81776a01ed80) : **18/18** (12 + 6).

- Preuves :  
  - `APE-SECTION-133-RESIDUAL-EVIDENCE.json`  
  - `APE-SECTION-134-BEFORE-AFTER.json`  
- Cartographie : `docs/momentum-assistant/APE_SECTION_13_MAP.md` (collecteurs non réécrits)

**Correctifs produit nécessaires aux démos §13.4 :**
- `loadWeight` lisait mal `load.weight` → stratégie résistance jamais détectée (`apeHistoricalEpisodes`, `apeSilentObservations`)
- Suppression de « régression » reps : désormais **locale** aux deux séances comparées (`explainLocalResistanceStep` / `explainTrendResistanceContext` dans `apeProgressionContext` → consommé par `recapProgramCoachAnalysis`)

**Écarts §13 encore ouverts (honnêtes) :**
- Progression par **durée** / **fréquence** non démontrée (pas de collecteur fréquence ; durée hors set logs)
- `PROGRESSION_MECHANISM` liste encore sets/reps/volume seulement (résistance → `PROGRESSION_STRATEGIES`)
- Trajectoires : pas d’id programme par révision exposé
- Flag `loadUpRepsDown` non alimenté (n’influence plus la suppression)

### 1.4 Huit horizons — **exécutés** (sous-agent 05:41)

`diagnostics/ape-baseline/recette/horizons/` + `scripts/ape-horizons-recette.mjs` :

- 8 JSON d’horizon + `INDEX.json`, `leak-checks.json`, `NONREGRESSION-SUMMARY.json`  
- Non-régression vitest APE (+ P3.4) : **193/193**  
- `RICH_LEGACY_DUAL_FIELDS` atteint les **13** familles ; `RICH` sans `session_content_interaction` (lit encore `effectiveFrom`/`at` vs P3.4 `applicableFrom`/`recordedAt`)  
- Anomalies moteur **documentées, non corrigées** : porte de publication absente (abstentions publiées), Toujours plafonné ~84 j/exo, faits décision/révision hors borne fenêtre, fuites futures sans bornage harnais

### 1.5 Matrice E01–E28 — **PASS** (sous-agent 05:26)

`docs/momentum-assistant/APE_RAE_MATRIX.md` + `apeE01E28Matrix.test.js` (44 tests paramétrés).  
- **E01–E28 PASS** ; **E17 / E18 PARTIEL** (pas d’API réconciliation auto / undo dédié — finalisation / révision inverse).  
- Correctifs moteur trouvés par les tests : exclusion autofill reconstruit (`apeComparability.js`) ; fenêtre de 4 sans preuves exclues (`apeReactiveDecide.js`).  
- Suite APE unitaire : **168/168** ; APE + `todayWeekNav` : **174/174** (artefacts recette).  
- Suites touchées : **340/341** — seul échec préexistant `trainingRelationEngine` / `recapInterpretationPipeline` (hors diff APE).

### 1.6 Diag V2 — **échantillon livré**

`diagnostics/ape-baseline/recette/APE-DIAGNOSTIC-V2-SAMPLE.json` (chaîne réelle, persistance mémoire).  
Export enrichi : `apeDiagnosticExport.js` (audit preuves, pseudo, valeur « avant »).  
Console « Export APE » / enrichissement Analyse : vérifiés par code ; Trinity prêt sans consommateur APE.

### 1.7 Perf APE on/off — **campagne livrée, conclusion faible** (sous-agent 05:41)

`diagnostics/ape-baseline/recette/perf/APE-COST-ISOLATION.json` + 3 runs ON / 3 OFF (port **3014** ; 3013 occupé).  
Specs : `tests/e2e/ape-perf-isolation.spec.js`, `playwright.ape-perf.config.js`.

- Calcul post-save APE ~**45 ms** moy. (14–218 ms, 18 exec) ; publication synchrone sous 0,5 ms  
- Interactions ON vs OFF : **pas de différence détectable** au-delà du bruit (≠ « pas de coût »)  
- Limites : Vite **dev**, Long Tasks non-APE déjà élevés, n=3/mode, cold = post-login/seed, échecs archivés `failed-attempts/` / `superseded/`  
- **Pas** une baseline historique pré-APE

### 1.8 UI-W1 — **PASS** (sous-agent, port 3027)

- Correctif produit : recentrage quand la largeur change, jamais après save (`SemaineModule.jsx`) + shrink CSS / snap.  
- Spec réparée : `tests/e2e/ui-w1-week-nav.spec.js` ; port configurable (`APE_E2E_PORT`, etc.).  
- Mesures : centrages à **0 px** ; clic semaine future ne quitte pas la courante ; post-save **0** scroll.  
- Captures : `UI-W1-week-nav.png`, `UI-W1-week-nav-page.png` ; JSON `UI-W1-WEEK-NAV.json`.

### 1.9 Docs

- `docs/momentum-assistant/APE_RESTITUTION_22_2.md` mis à jour (12 déc.)  
- Ce fichier = état d’interruption

---

## 2. Fichiers code touchés (principaux)

| Zone | Fichiers |
|---|---|
| Recette E2E | `tests/e2e/ape-vertical-recette.spec.js`, `tests/e2e/ui-w1-week-nav.spec.js`, `playwright.ape.config.js`, `playwright.uiw1.config.js` |
| Programme UI | `src/components/tabs/ProgramTab.jsx`, `src/App.jsx` (ProgramTab import) |
| APE / IDs | `src/utils/sport/ape/apeEvidenceFromWorkout.js`, `apeConfirmMutation.js` (déjà), tests `__tests__/apeCriticalFixes*.js` |
| Draft post-save | `src/context/WorkoutContext.jsx` (pont `__P8_RECIPE__`) |
| IDB timeout | `src/utils/sessionSaveTimeout.js` |
| Semaine UI-W1 | `src/components/tabs/TodayTab/components/SemaineModule.css`, `src/utils/sport/todayWeekNav.js` |
| §13 tests/preuves | `apeSection133Residual.test.js`, `apeSection134ProgressionContext.test.js` |
| §13.4 produit | `apeProgressionContext.js`, `apeHistoricalEpisodes.js`, `apeSilentObservations.js`, `recapProgramCoachAnalysis.js` |

Revalidation post-sous-agent : **18/18** §13.3/§13.4 (04:33).

---

## 3. Ce qu’il reste à faire

### Priorité A — rejouer / verrouiller les preuves vertes

1. **Rejouer** `npx playwright test --config=playwright.ape.config.js` → confirmer **2/2** stables (vertical + natural-save).  
2. Si flaky : libérer ports 3013/3015, un seul Vite à la fois.

### Priorité B — UI-W1

**Fait (PASS port 3027).** Rejeu optionnel si conflit de ports / flaky :  
`APE_E2E_PORT=3027 npx playwright test --config=playwright.ape.config.js` ou config uiw1 selon le spec.

### Priorité C — perf comparative

**Campagne faite.** Optionnel seulement : rejouer en build prod / plus de runs si l’on veut une mesure de coût fin (hors clôture minimale).

### Priorité D — lacunes §13 / horizons (si clôture stricte)

3. Alignement P3.4 `applicableFrom`/`recordedAt` vs lecteurs `effectiveFrom`/`at` (bloque 13e famille sur fixtures canoniques).  
4. Porte de publication (ne pas publier les abstentions comme cartes).  
5. Durée / fréquence ; id programme trajectoires — si le produit les porte.  
6. Échec préexistant `recapInterpretationPipeline` / `trainingRelationEngine` (hors APE).

### Priorité E — restitution finale / clôture

7. Actualiser `APE_RESTITUTION_22_2.md` (UI-W1 GO, E17/E18 partiels, horizons + perf faiblesse bruit Vite).  
8. Distinguer test réussi / partiellement testé / intégralement démontré.  
9. Verdict final par lot.

### Priorité F — hors scope immédiat

- Ne **pas** recommencer le socle APE / collecteurs §13 déjà verts.  
- Pas de commit tant que tu ne le demandes pas.  
- Pas de touch au profil réel.

---

## 4. Commandes utiles pour reprendre

```bash
# Unitaire APE
npx vitest run src/utils/sport/ape/__tests__

# Recette verticale isolée (3013)
npx playwright test --config=playwright.ape.config.js

# UI-W1 (3015)
npx playwright test --config=playwright.uiw1.config.js
```

Artefacts : `diagnostics/ape-baseline/recette/`

---

## 5. Synthèse honnête

| Lot | État à l’interruption |
|---|---|
| Recette verticale (DOM/P3.4/applied/fingerprint/natural) | **Démontré** (JSON 03:07Z) — à **rejouer** pour stabilité |
| Correctifs IDs / agrégat / applied | **GO** (168 unit + critical) |
| §13.3 / §13.4 | **GO unit + preuves JSON** |
| 8 horizons | **Exécutés** (anomalies moteur documentées, non patchées) |
| E01–E28 | **PASS** (E17/E18 partiels documentés) |
| Diag V2 | **Échantillon + export enrichi** |
| Perf on/off | **Livré** — « pas de diff détectable » / bruit Vite (pas baseline) |
| UI-W1 | **PASS** (0 px, post-save stable) |
| Today integrity (hors APE) | **Livré** — `diagnostics/today-integrity/` |
| **Clôture produit APE** | **NO-GO** — GO poursuite (rejeu vertical + restitution) |
