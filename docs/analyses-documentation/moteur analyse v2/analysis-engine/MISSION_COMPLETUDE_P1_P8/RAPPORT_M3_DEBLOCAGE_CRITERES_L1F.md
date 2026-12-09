# RAPPORT M3 — Déblocage critères après Livraison 1F

**Date :** 2026-12-09  
**Nature :** intervention corrective Mission 3 (pas un nouveau chantier).  
**Aucun commit** effectué.  
**Données personnelles :** non modifiées (recettes sur profils Playwright isolés + rejeu pack RO).

---

## A — Synthèse

| Objectif | Verdict | Preuve principale |
|---|---|---|
| Calendrier croisé Today ↔ Cal | **PARTIAL / BLOCKED** | A–F PASS ; croisé échoue encore à ouvrir le panneau jour après Today→Calendar |
| Rejeu exact (digest ecc502e6) | **PARTIAL** | `challengeKeys` restauré à 1 ; digest `8498d04b` ≠ `ecc502e6` (payload défi exact absent du pack) |
| Jeu C-2 | **PASS** | `withProof=8/8` ; `gameC.pass=true` ; plus de `parent_absorbs_many_without_proofs` |
| AHP UI (charge 7→8 kg) | **PARTIAL** | `period=6m` réel ; inspecteur ouvert ; carte AHP *load* non prioritaire (retour d’absence dominant) ; diagnose hors-UI `publishable=true` |
| P8 UI après mutation | **PASS** (publication) | `analysisStatus=ready` + `publish_final` + trace complète ; plus de faux succès via objet truthy |
| Huit horizons DOM | **PASS** (structure) | 8× `periodSelected` + `cardCountDom` ; fingerprints UI souvent null |

**Mission 3 globale :** toujours **ouverte**. Ne pas clôturer.

---

## B — Causes des échecs L1F et corrections

### B1 — Sélecteur période « 6 mois »

- **Symptôme :** recettes restaient sur `today` ; regex `/6m/` manquait le libellé EN « 6 months ».
- **Cause :** contrôle réel = boutons `.rb-seg` / `RECAP_VIEW_PERIODS`, pas une URL `period=6m`.
- **Correction :** `data-testid={analysis-period-${p.id}}` + `aria-pressed` dans `RecapShellLayout.jsx`.
- **Test :** `tests/e2e/l1f-ahp-p8-horizons-ui.spec.js` → `periodReally6m: true`.
- **Preuve :** `diagnostics/l1f-ahp-p8-horizons-ui-report.json` (`horizon6m.period = "6m"`).

### B2 — Cellule calendrier jour 9

- **Symptôme L1F :** `calendar day 9 not found` (match sur numéro de jour ambigu).
- **Cause démontrée :** sélecteur Playwright (texte « 9 »), pas absence produit ; vue année sans testid.
- **Correction :** `data-testid=calendar-day-YYYY-MM-DD` + `data-date` en vue **mois et année** (`CalendarHeatmap.jsx`) ; clic préférentiel vue mois.
- **Limite restante :** après Today→reload→Calendar, la grille n’apparaît pas toujours à temps (voir Bloc A).

### B3 — C-2 `parent_absorbs_many_without_proofs`

- **Symptôme :** parent `disc_format_consolidation|ex:1993865426|2026-12-07` absorbe 8 enfants, `withProof=0`.
- **Cause :** Path A — consolidations `stable:metricId` multi-exercices sans `equivalence.proof` transmis aux dispositions.
- **Correction :**
  - `narrativeCoherenceEngine.consolidateConclusions` attache `hierarchyLink.proof` + `fusionLineage`.
  - `p6Publication` propage `equivalence.proof` sur `source_retained` / `p6.sources` / `already_in_priority`.
- **Test :** `src/utils/sport/__tests__/m3EquivalenceProofTransfer.test.js` (2 PASS) + rejeu M3.
- **Preuve :** `diagnostics/m3-p6-reassembly/c2-detail.json` / `game-C.json` — 8/8 avec preuve, C-2 absent des cas d’échec.

### B4 — Fingerprint `challengeKeys`

- **Symptôme :** rejeu L1F `57b08762` vs référence `ecc502e6` (`challengeKeys` 0 vs 1).
- **Cause :** `LIVE_INPUTS.sources.challenges === null` alors que le fingerprint live comptait 1 clé ; backup RO a `data.enduranceData.challenges[1]`.
- **Correction diagnostic :** injection backup dans `scripts/m3-reassemble-comparable.mjs` → `challengeKeys: 1`, digest `8498d04b`.
- **Limite :** aucune variante du défi backup ne reproduit bit-à-bit `ecc502e6` (`challenge-digest-probe.json`). Snapshots **explicitement distincts**.

### B5 — Faux succès P8 (`waitForFunction` objet)

- **Symptôme :** `analysisStatus=loading` au « timeout » alors que l’attente se terminait tôt.
- **Cause :** `waitForFunction` traitait un **objet** retourné comme succès (toujours truthy).
- **Correction :** n’attendre que `analysisStatus === 'ready'` (booléen) ; preuve = trace `publish_final` / `status_ready`.
- **Preuve :** `p8Mutation.done=true`, `lastTrace` contient `publish_final` … `render_committed`.

### B6 — Soft-fail AHP

- **Symptôme L1F :** `bodyHasCurl` / `ready` sans carte AHP load ni inspecteur.
- **Correction protocole :** `ahpInspectable` exige inspecteur réellement ouvert ; titres DOM + `data-testid` inspection.
- **Limite :** inspecteur ouvert sur **retour d’absence**, pas sur `ahp_resistance_same_format` (voir F).

---

## C — Saisie (Bloc A)

### Calendrier A–F

- **PASS** (profil isolé) — total-only, superseded, cancel, double save, multi-exercices.
- Rapport : `diagnostics/l1f-calendar-cross-ui-report.json`.

### Croisé Today ↔ Calendrier

- **BLOCKED** après plusieurs causes successives identifiées :
  1. Sélecteur jour numérique → corrigé (testid YMD).
  2. Crayon / h5 absents si panneau non ouvert.
  3. Après reload : `setActiveTab('calendar')` sans cellules montées à temps.
- **Ce qui est démontré :** A–F + persistance calendrier + `supersededSetDetails` sur édition de total.
- **Ce qui n’est pas démontré E2E :** aller-retour Today→Cal→Today (24→20) + export croisé + sens inverse sans ré-autofill 48.
- Recette humaine recommandée sur `http://localhost:3001` (onglet déjà ouvert).

---

## D — Réassemblage (Bloc B)

### Fingerprints

| Source | digest | challengeKeys | garminSleepDays | nameMapSize |
|---|---|---|---|---|
| Référence live (MANIFEST) | `ecc502e6` | 1 | 414 | 119 |
| Rejeu L1F (challenges null) | `57b08762` | 0 | 414 | 119 |
| Rejeu M3 (+ backup challenges) | `8498d04b` | 1 | 414 | 119 |

- Fichiers : `diagnostics/m3-p6-reassembly/challengeKeys-diagnosis.json`, `challenge-digest-probe.json`, `REASSEMBLY_SUMMARY.json`.

### Comparaison sémantique

- Module : `src/utils/sport/evaluation/semanticEditionCompare.js`.
- Résultat archive 703 vs rejeu 690 :
  - identiques : 222
  - texte seulement : 72
  - enrichies : 33
  - sortie légitime : 8
  - absentes sans justification (clé) : 34  
- **Ne pas** interpréter `changedCount=0` titre-only comme équivalence.
- Écart de 13 cartes : **non démontré** comme perte éditoriale pure (entrées non bit-identiques + clés d’identité hétérogènes).

### Validateur

- M3 rejeu : 690 cartes / 690 claims ; jeu C PASS ; A/B structurés présents dans `game-A.json` / `game-B.json`.

---

## E — Jeux A / B / C

### C-1

- PASS (registre ↔ publié réconcilié sur le pack live 7d).

### C-2 (détail)

- Parent : `disc_format_consolidation|ex:1993865426|2026-12-07` (« répertoire tient le même niveau »).
- 8 enfants format « maintient » (tractions, hyperextension, curls, etc.).
- Preuves : `equivalence.proof.via = narrative_coherence_consolidate`, `groupKey = stable:format_level`.
- Décision : absorption **avec** preuve d’équivalence métrique stable (Path A), pas fabrication.
- Qualité sportive : fusion de maintiens de format distincts en conclusion de répertoire — intention produit ; preuves transmises.

### Couverture A/B

- Interpréter les compteurs selon ce qu’ils mesurent (références synthétiques B, preuves numériques A). Un PASS avec certains compteurs à zéro n’équivaut pas à une couverture humaine.

---

## F — AHP

| Étape | Observé |
|---|---|
| Fixture | 7→8→9 kg, 3×12, 5 séances (`ahp-fixture-diagnose.json`) |
| Hors UI | `publishable=true`, `progressionDimension=load`, 7→8 |
| UI période | `analysis-period-6m` → `period=6m`, `ready` |
| DOM 6m | 11 cartes ; titres dominés par **retour après absence** / volume |
| `bodyHasChargeHausse` | true (texte présent quelque part) |
| Inspecteur | ouvert via `analysis-inspection-open-*` sur carte **retour**, pas sur AHP load |
| Claim load | non confirmé comme carte inspectée |

**Cause probable UI :** sélection / budget / concurrence avec `ms_return` plus prioritaire — la découverte AHP est admissible hors pipeline UI mais n’est pas la carte ouverte.  
**Ne pas** forcer la priorité éditoriale.

---

## G — P8

| Élément | Valeur |
|---|---|
| Mutation | 8→9 kg (profil isolé, `updateData` strict) |
| Trace | `cache_miss` → worker → `publish_final` → `insights_applied` → `status_ready` → `render_committed` |
| `generation_superseded` | évité en ne re-cliquant pas 6m pendant le vol + attente booléenne |
| Ready | `done=true`, `analysisStatus=ready` |
| `analysisEdition` | inchangée (clé de **code**, normale) |
| Preuve republication | trace publication + ready — **pas** `render_committed` seul |

Limite : fingerprint digest UI souvent `null` dans l’export state navigateur ; à enrichir côté observabilité si besoin de preuve d’empreinte post-mutation.

---

## H — Huit horizons

Contrôles : `analysis-period-{today|7d|30d|3m|6m|1y|2y|all}` dans les deux sens (retour 7d observé).

Pour chaque horizon (extrait) : `periodSelected`, `ready`, `cardCountDom`, `sampleTitles`, `edition` présente.  
`fingerprintDigest` / bornes fenêtre / compteurs insights state souvent null/0 alors que le DOM rend des cartes — l’observateur doit privilégier le DOM + publication, pas seulement `momentumAnalysisExportState.insights`.

| period | periodSelected | ready | cardCountDom |
|---|---|---|---|
| today | true | true | ≥1 |
| 7d | true | true | ≥1 |
| 30d | true | true | ≥1 |
| 3m | true | true | ≥1 |
| 6m | true | true | 11 |
| 1y | true | true | ≥1 |
| 2y | true | true | ≥1 |
| all | true | true | ≥1 |

Source : `diagnostics/l1f-ahp-p8-horizons-ui-report.json`.

---

## I — Qualité, performance, non-régression

### Tests exécutés

- `m3EquivalenceProofTransfer.test.js` — PASS  
- `m3-reassemble-comparable.mjs` — C PASS, ~125 s / 8 horizons Node  
- `m3-probe-challenge-digest.mjs` / `m3-ahp-fixture-diagnose.mjs`  
- Playwright L1F calendar + AHP (port 3016, profils isolés)

### Échoués / bloqués (métier)

- Croisé Today↔Cal — BLOCKED (navigation panneau)  
- Digest bit-identique ecc502e6 — impossible avec pack actuel  
- Carte AHP load inspectée — non (inspecteur sur autre carte)

### Non exécutés

- Sens Cal→Today complet avec export humain  
- Validation humaine indépendante Mission 3  
- Mutation charge 100 % via UI produit (édition séries manuelle) pour P8

### Perf

- Rejeu 8 horizons Node ~90–125 s : coût **diagnostic batch**, pas 8 reconstructions synchrones imposées à chaque navigation UI (P8 n’invalide que les horizons touchés).  
- Goulot P8 UI observé : attentes Playwright mal formées + reclic période (corrigé), pas un worker mort.

### Non-régression conservée

Autofill, reconcile total / `supersededSetDetails`, isolation profils, P6/P8, inspection v1.1, pas de nouveau moteur ni famille analytique, pas de migration destructive.

---

## J — Verdict final

### 1. Par objectif

- Calendrier croisé : **PARTIAL**  
- Rejeu exact : **PARTIAL** (cause challengeKeys élucidée ; digest non forcé)  
- C-2 : **PASS**  
- AHP UI load : **PARTIAL**  
- P8 republication : **PASS** (trace)  
- 8 horizons DOM : **PASS** (compteurs DOM)

### 2. Technique global

**PARTIAL — déblocage réel sur C-2, protocole navigateur, P8 ready, 6m, challengeKeys ; croisé E2E et preuve AHP load UI encore ouverts.**

### 3. Conditions restantes pour Mission 3

1. Recette croisée Today↔Cal réussie (panneau jour + 24↔20 + reload + export + sens inverse).  
2. Carte `ahp_resistance_same_format` retrouvée (prioritaire ou Explorer), inspecteur avec `progressionDimension=load`, 7→8 kg.  
3. Recette humaine indépendante + évaluation spécification.  
4. (Optionnel) Pack LIVE_INPUTS avec défi exact pour digest `ecc502e6`, sinon accepter deux snapshots distincts documentés.

### 4. Automatisé vs humain

- Automatisé utile : C-2, protocoles testid, P8 trace, 8 horizons DOM, diagnose AHP hors-UI, fingerprint challengeKeys.  
- Humain encore nécessaire : jugement qualité sportive des consolidations, AHP load dans le produit, croisé saisie, clôture Mission 3.

---

## Diagnostics associés

- `diagnostics/m3-p6-reassembly/` — rejeu, C-2, sémantique, challengeKeys, AHP diagnose  
- `diagnostics/l1f-calendar-cross-ui-report.json`  
- `diagnostics/l1f-ahp-p8-horizons-ui-report.json`  
- Scripts : `scripts/m3-reassemble-comparable.mjs`, `m3-probe-challenge-digest.mjs`, `m3-ahp-fixture-diagnose.mjs`

🌱 graft a économisé ~ environ 430k tokens cumulés sur les appels de ce tour (ordre de grandeur des packs `tokens saved` des requêtes graft).
