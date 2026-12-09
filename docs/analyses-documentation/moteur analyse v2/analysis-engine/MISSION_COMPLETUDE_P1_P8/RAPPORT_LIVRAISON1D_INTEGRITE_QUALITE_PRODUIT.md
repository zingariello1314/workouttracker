# RAPPORT — Livraison 1D — Intégrité, qualité, rejeu

**Date :** 9 décembre 2026  
**Édition référence archive :** `p8-open-v3` / `human-language-closure-v5.2`  
**Fingerprint live :** `ecc502e6` (877 reps · 668 setLogs · 620 weights · garminSleepDays=414)  
**Archive :** `momentum-p6-complete-audit-2026-12-09T00-08-17-959Z.zip`  
**Copie isolée RO :** `diagnostics/l1d-audit-2026-12-09-ro/`  
**URL produit manuelle :** `http://localhost:3001` (**pas** `127.0.0.1:3001`)  
**Playwright isolé :** `http://localhost:3014` (`VITE_AUTH_MODE=local`)  
**Verdict :** **PARTIAL**  
**Commit Git :** aucun  
**Mission 3 :** **ouverte**

---

## 1. Snapshot de référence

| Champ | Valeur |
|---|---|
| Assemblé | 2026-12-09T00:08:17.959Z |
| Digest | `ecc502e6` |
| Cards / claims | 703 / 703 |
| `schemaValidation.ok` | true |
| `integrityValidation.ok` (archive) | **false** — 1× `card_claim_divergence` |

---

## 2. LIVE_INPUTS — rejeu lecture seule

Pack `momentum.liveReplayInputPack.v2` : 877 reps, 668 séries, 620 poids, programme, Garmin.

Fingerprints pack vs audit : mêmes compteurs et digest `ecc502e6`.  
`garminSleepDays=414` dans le fingerprint live ≠ absence Garmin dans un snapshot partiel.

**Bent-Arm / IDs cibles**

| Clé | reps | inference.method | sets |
|---|---:|---|---|
| `2026-11-08_805924395` | 60 | **prescription** | 15×4 |
| `2026-11-18_1250363242` | 40 | **prescription** | 10×4 |
| `2026-11-29_805924395` | 60 | **prescription** | 15×4 |

Statut : **`UNRESOLVED_AS_OF`**. Les trois entrées portent `inference.method=prescription`. Le succès E2E 1C (saisie `manual`) ne valide pas rétroactivement ces historiques. Identités 805924395 ≠ 1250363242 conservées.

---

## 3. P0 — Divergence `disc_pending_context`

### Cause

- `trainingDays` = 4 (calendrier)  
- `strengthDays` = 3 (reps > 0)  
- `repsPerSession` = 506/3 ≈ 168,7  

La carte annonçait **4 séances** + moyenne **≈169** (effectif 3). `disc_volume_shape` utilisait correctement 3 journées.

### Correction

`recapPeriodDetectDiscoveries.js` : effectif + moyenne = **strengthDays** ; mention calendrier si distinct ; population `strength_days`.

### Texte corrigé (producteur)

> Les 7 derniers jours représentent **3 journées de renforcement** (4 journées entraînées au calendrier, dont 3 avec répétitions de renforcement), **506** répétitions … soit environ **169** reps … par journée de renforcement.

Test : `livraison1dPendingContextIntegrity.test.js` **PASS**.

Ré-assemblage audit 703 cartes : **non exécuté**.

---

## 4. P0 — Métadonnées AHP résistance

### Archive (avant)

Claim `ahp_resistance_same_format` (6m/1y/2y/all) :
- `progressionDimension=set_count`
- `delta` unit **reps**, `totalReps=36`
- `sourceEvents=[]`

Texte correct : « 7 à 8 kg », format 3×12, 23→28 juillet.

### Cause

`verifyResistanceSameFormatHypothesis` spreadait le lead brut → `observedValuesOf` forçait unit=reps ; `setCount` capturait `progressionDimension`.

### Correction

Métriques explicites `loadBefore/loadAfter`, `deltaUnit=kg`, `progressionDimension=load`, dates sources. Renfort `analyticalClaim.js`.

### Claim attendu (test unitaire)

- `unit=kg`, `progressionDimension=load`
- `delta=1` unit **kg** ; `loadBefore=7`, `loadAfter=8`
- `sourceEvents` : 2026-07-23, 2026-07-28

Test : `livraison1dAhResistanceClaim.test.js` **PASS**.

### Texte carte (inchangé, claim réparé)

> **Curl marteau: charge en hausse à format comparable**  
> Sur un format documenté comparable (3×12), la charge passe de 7 à 8 kg (23 juillet 2026 → 28 juillet 2026). Le total de répétitions peut rester stable: l’information porte sur la résistance, pas sur une stagnation du volume. …

---

## 5. Validateur d’intégrité P6

| Étape | Résultat |
|---|---|
| Archive 09/12 | integrity **false**, 1 divergence |
| Producteur + claim unitaires | cohérents |
| Ré-assemblage audit 703 cartes | **non exécuté** |

---

## 6. Jeux C-1 / C-2

### C-1

46/46/46, `admissiblePreserved=true`, mais FAIL global hérité.  
**Correction :** statut **par cas** (`structuredEvalReports.js`) → C-1 `pass` si conforme.

### C-2

Parent `disc_format_consolidation|ex:1993865426|2026-12-07`, 8 enfants, `withProof=0`.  
**Correction :** `equivalence.proof` sur `source_retained` / `collapsed_into_parent` (`p6Publication.js`).

Rejeu live jeu C sur snapshot : **non ré-exécuté** ; verdict archive reste FAIL jusqu’à ré-assemblage.

---

## 7. Défauts rédactionnels

| Défaut | Cause | Correction |
|---|---|---|
| `11/12` → « 11 décembre » | `expandSlashDatesInProse` | Année ou repère `le/du/au` requis |
| « Biceps portent » | `compositionIdea` sans article | Titre `Les {muscle} portent…` |
| « Sur Les 30… » | `refLabel` capitalisé mid-phrase | `Les`→`les` en position médiane |
| « modèles … apparentées » | `certaintyPhrase` féminin | `gender: 'm'` pour modèles |
| Guard | faux négatifs | `editorialProseGuard` élargi |

Tests fractions : `recapProseMarks.test.js` **PASS**.

---

## 8. Qualité des complémentaires (archive 7j)

Échantillon : `diagnostics/l1d-secondary-quality-sample.json` (46 cartes 7j).

| Observation | Verdict |
|---|---|
| `disc_plan_data_insufficient` / ledger limits | Limites utiles en **secondaire** — ne pas les présenter comme découvertes de performance |
| `session_families_overview` (promoted) | Structure **prescrite** honnête — garder, ne pas confondre avec réalisations |
| `session_family_variant` « Deux modèles apparentés… » | Comparaison de prescriptions — place complémentaire autonome OK ; pas prioritaire vs réalisations |
| Sleep / structural_memory | Souvent redondants ou deeping — dispositions déjà démotées en partie |
| Trajectoires avec nouvelles dates | Certaines répètent le même phénomène (mémoire structurelle) sans nouvelle info |

Aucun quota arbitraire ajouté.

---

## 9. AHP navigateur

| Item | Résultat |
|---|---|
| Seed 7→8 kg / 3×12 (23 & 28 juil.) | OK (profil isolé) |
| Horizon 6m ready | **oui** (`analysisStatus=ready`, édition `p8-open-v3` / `p7=…v5.2`) |
| Carte AHP dans `insights` | **non** (`cardCount=0`, `ahpSample=[]`) |
| Mention Curl marteau DOM | **oui** (`bodyHasCurl=true`) |
| Inspection modal | non ouverte |
| Catalogue / décision éditoriale AHP | non démontrée sur fixture mince |

L’absence AHP en 7j archive reste cohérente (phénomène de juillet). Sur fixture isolée, la découverte AHP n’a pas été admise/publiée malgré le seed — à creuser (admission / standing / coverage) sans forcer en 7j.

---

## 10. Huit horizons navigateur

`momentumVerifyEightPeriodsDom` → `status=observed`, **8/8 `ready=true`**  
(today, 7d, 30d, 3m, 6m, 1y, 2y, all).

Compteurs carte / fingerprint par période : non renseignés dans le rapport DOM (champs null).  
Provenance `computed_not_rendered` de l’export archive **contredite** pour cette passe isolée (ready DOM).

Artefact : `diagnostics/l1d-ahp-horizons-ui-report.json`.

---

## 11. Preuve P8 après mutation

Mutation 8→9 kg sur `2026-07-28_204`.  
Trace : `render_committed`, `cache_miss_recompute`, `clear_publishable`.  
À timeout : `analysisStatus=loading` — **pas** de preuve DOM de republication complète.

`react_commit_not_dom_proof` **conservé**.

---

## 12. Bent-Arm

Voir §2 — **UNRESOLVED_AS_OF**.

---

## 13. Avant / après

| Carte | Avant | Après |
|---|---|---|
| `disc_pending_context` | 4 séances + mean 506/3 | 3 j. renforcement (+ calendrier 4) + mean 506/3 |
| `ahp_resistance_same_format` claim | delta reps / set_count / sourceEvents [] | delta kg / load / dates |
| Composition muscle | « Biceps portent… » | « Les biceps portent… » |
| Rythme vs 30j | « sur Les 30… » | « sur les 30… » |
| Modèles de séance | « sont apparentées » | « sont apparentés » |

---

## 14. Tests

| Test | Statut |
|---|---|
| `livraison1dPendingContextIntegrity` | PASS |
| `livraison1dAhResistanceClaim` | PASS |
| `recapProseMarks` (fractions) | PASS |
| Playwright L1D (`playwright.l1d.config.js`) | **PASS** (2.3 min) |
| Ré-assemblage audit + jeux live C | Non exécuté |
| Observation manuelle :3001 profil réel | Non exécutée (éviter mutation données perso) |

---

## 15. Performances / non-régressions

Pas de nouveau moteur. Acquis L1–1C conservés. Vitest ciblés OK. Playwright isolé ~2.3 min.

---

## 16. Artefacts

- `diagnostics/l1d-audit-2026-12-09-ro/`
- `diagnostics/livraison1d-integrity-notes.json`
- `diagnostics/l1d-ahp-horizons-ui-report.json`
- `diagnostics/l1d-secondary-quality-sample.json`
- `diagnostics/l1d-playwright-results.json`
- `tests/e2e/l1d-ahp-horizons-ui.spec.js`
- `playwright.l1d.config.js`

---

## 17. Verdict

**PARTIAL**

**Fait :** causes racines P0 corrigées au code + tests ; prose ciblée ; 8 horizons DOM ready sur profil isolé ; Bent-Arm documenté UNRESOLVED_AS_OF ; rapport complet.

**Manque pour GO :** ré-assemblage `integrityValidation.ok=true` ; rejeu jeu C live ; carte AHP réellement publiée + inspectée dans le UI ; P8 republication DOM au-delà de `render_committed` ; observation manuelle éventuelle sur `localhost:3001` sans mutation perso.

---

## 18. Conditions restantes Mission 3

1. Ré-assembler le dossier audit sur LIVE_INPUTS → integrity OK.  
2. Rejouer jeu C live → C-1/C-2 fiables.  
3. Démontrer AHP Curl marteau (texte + claim kg/load + inspection) sur horizon pertinent.  
4. P8 mutation → ready + texte/claim actualisés (pas seul React commit).  
5. Bent-Arm : laisser UNRESOLVED_AS_OF sauf preuve manuelle as-of.
