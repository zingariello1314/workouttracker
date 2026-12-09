# RAPPORT M3 — Évaluation indépendante et corrections qualitatives

**Date :** 2026-12-09  
**Révision dépôt :** `0411784e8ad84d7dd3e4b45ec0d41906fee742b6`  
**Commit Git :** aucun (non autorisé)  
**Mission 3 globale :** **non clôturée** — validation humaine finale requise.

---

## A — État initial

### A.1 Édition analytique (exports 18:41–18:48)

`editorial=p8-open-v3` · `p7=human-language-closure-v5.2` · `claim=assertion-population-v4` · audit `normalized-export-v13`

### A.2 Matrice des exports (ne pas fusionner les fingerprints)

| Export | Horodatage | Run / digest | nameMap | Garmin sleep | Cartes | Publication DOM |
|---|---|---|---:|---:|---:|---|
| Corpus qualitatif précédent | convergence finale | `8498d04b` | (corpus) | — | 764 | n/a (échantillon) |
| Dossier P7 huit périodes | 18:41:59 | run `run-mxgh3n44-dgz2dw` · digest **`52cff6af`** | 119 / `a51a5bdf` | 416 | 8 horizons | mixte (`published_rendered` 7d, `published_cache` 30d, `computed_not_rendered` ailleurs) |
| Audit analytique séparé | 18:46:36 | digest **`8e2da9fb`** | **0 / absent** | 416 | 767 claims/cartes | non observé |
| ZIP P6 complet | 18:48:34 | liveFingerprint **`52cff6af`** (LIVE_INPUTS) | 119 | 416 | 767 / 767 | schéma+intégrité OK |
| LIVE_INPUTS (dans ZIP) | 18:48 | digest **`52cff6af`** | 119 (champ `context.nameMap`, non sérialisé dans `sources`) | 416 | — | — |

**Écart critique :** l’audit séparé `8e2da9fb` n’est **pas** le même snapshot que P7/ZIP `52cff6af` (nameMapSize 0 vs 119). Les volumes sportifs sont proches ; les couvertures de sources diffèrent. Toute comparaison carte-à-carte cross-digest est interdite.

**Fichiers disponibles :** copies dans `diagnostics/m3-qual-audit-2026-12-09/` (sources : `Downloads/`).  
**Jeu C live :** uniquement **C-1** (pass). Ne pas présenter comme validation C-2.

### A.3 populationMetricChecks (P2)

Dans l’audit 18:46 / ZIP : `pass=0`, `fail=0`, `noncomparable=131`, `not_evaluated=636`, `recorded=767`.

Zéro fail ≠ 767 interprétations validées. Le contrôle couvre surtout la cohérence populationnelle `sum≈mean×n` quand les populations sont liées ; la majorité des cartes reste `not_evaluated` ou `noncomparable` par design (M31/M32). Des contrôles sémantiques supplémentaires (titre↔événement, format↔autorité des séries) restent hors de ce compteur.

---

## B — Audit des cas sportifs (P0)

Référence documentaire principale : ZIP + LIVE_INPUTS `52cff6af`. Chronologies : `diagnostics/m3-qual-audit-2026-12-09/case-chronologies.json`.

### B.1 Face pull (`306`)

| | Avant (audit 1y) | Après (rejeu LIVE) |
|---|---|---|
| Constat volume | 45 → 60 (+33 %) | conservé |
| Mécanisme | « format reste identique (3 × 15) » | **`more_sets_same_reps`** 3×15 → 4×15 |
| Titre | volume par séance en hausse | **un format plus volumineux se maintient** |
| Autorité | trusted-only (manuels 3×15) | **mixed** (manuels + prescription cohérente) |

**Cause :** `classifySetMechanism` ne comparait que `setsTrusted` (manuel). Les journaux 4×15 `prescription` (somme = total) étaient exclus → faux `stable_format`.

**Correction :** niveaux B (manuel) / C (documenté cohérent) ; stance `probable` si reconstruits ; narration ne revendique plus un format stable contradictoire.

**Non-régression :** volume total inchangé ; pas d’invention de séries ; contradiction (D) toujours exclue.

### B.2 Élévations latérales (`304`)

Chronologie : 15/07 **3×5** (15) → 16/07 **3×15** (45) → dès 30/09 **4×15** (60, prescription).

| Avant | Après |
|---|---|
| Hausse de volume sans structure (ou structure biaisée) | **3×15 → 4×15** ; le 3×5 n’est plus le format « early » médian |

### B.3 Hyperextension lundi (`703294235`) vs vendredi (`1979012181`)

- Lundi : plateau ~48 avec **24** les 23/11 et 7/12 (7/12 : total 24 vs séries 4×12 → **D contradiction** ; vérité utilisateur 24 reps confirmée).
- Vendredi : 48 stables — **occurrences non fusionnées**.

| Avant | Après |
|---|---|
| « moins de répétitions par séance » (48→32) | **« plusieurs séances récentes sous le niveau habituel »** (`repeated_recent_exceptions`) |
| Lecture de déclin de niveau | Constat d’exceptions ; niveau habituel ~48 ; pas de nouveau palier démontré |

### B.4 Pompes pseudo-planche (7d)

Avant : titre « reviennent après une interruption » + corps « 0 répétitions dans ces 7 jours ».  
Cause : trajectoire calculée sur fenêtre **30j** (structural), titre de retour réutilisé sur **7d**.  
Correction : si `weekReps≤0`, titre forcé « suivi hors de ces 7 jours » (invariant titre↔période).

### B.5 Curl concentration

Avant : « (7 séances chacune) » vs corps 7 et 6.  
Correction : si les effectifs diffèrent, le titre cite **« (7 et 6 séances) »** au lieu de la moyenne arrondie.

### B.6 Chemin provenance (invariant)

`reps` → `exerciseSetLogs` → `readTrustedSessionSets` (A/B/C/D) → `sessionFromLifetimeRow` → `classifySetMechanism` → decomposition / claims → composition → publication.

- **A** total seul · **B** manuel/legacy · **C** reconstruit cohérent · **D** contradiction → structure non preuve.

---

## C — Intelligence analytique

**Mieux reconnu :** hausse de volume via **série supplémentaire** (Face pull / Élévations) ; exceptions vs déclin (Hyperextension lundi) ; indépendance des créneaux.

**Hypothèses rejetées :** « format stable 3×15 » sur Face pull ; « nouveau niveau ~32 » pour Hyperextension lundi.

**Conservé :** Curl marteau AHP résistance ; consolidations collectives ; volumes totaux ; vendredi Hyperextension stable.

**session_x_cycle = never_tested :** absence de producteur/trigger sur la fenêtre week — pas une preuve d’absence de phénomène ; pas de producteur ajouté (objectif = diagnostic, pas remplir la matrice).

---

## D — Hiérarchie éditoriale

Sur 7d (ZIP) : priorité encore dominée par concentration du jour, sommeil, ratios musculaires. Les correctifs P0 améliorent la **qualité** des cartes concernées ; un reclassement éditorial global n’a **pas** été imposé (pas de quota, pas de pénalité anti-stats). Recommandation ouverte pour revue humaine : valoriser mécanismes (format, exceptions, prévu/réalisé) quand leur IVM dépasse les portraits de répartition génériques.

Différenciation d’horizons : non forcée artificiellement ; 1y/2y/all restent proches si l’historique utile est <1 an.

---

## E — Exemples avant / après

Artefacts :  
- `diagnostics/m3-qual-audit-2026-12-09/before-correction-cases.json`  
- `diagnostics/m3-qual-audit-2026-12-09/after-correction-cases.json`

Cas déjà bons conservés (tests) : trajectoires 3×12→4×12 manuelles ; vendredi Hyperextension plateau.

---

## F — Tests

| Suite | Résultat |
|---|---|
| `m3QualitativeMechanismFidelity.test.js` | PASS |
| `m3QualLiveSnapshotReplay.test.js` (LIVE `52cff6af`) | PASS (11 tests croisés) |
| `exerciseTrajectoryAnalysis.test.js` | PASS (non-régression) |
| Playwright UI / AHP / Aujourd’hui↔Cal | **non rejoués** (hors surface modifiée) |
| Rejeu P6 complet 767 cartes | **non exécuté** (copie isolée + tests ciblés uniquement) |

---

## G — Verdicts (séparés)

| # | Axe | Statut |
|---|---|---|
| 1 | Intégrité technique (exports OK) | **GO** (schéma/intégrité ZIP) |
| 2 | Exactitude factuelle (cas P0) | **AMÉLIORÉ** sur Face pull / Élévations / Hyperextension / temporalité 7d / Curl counts |
| 3 | Qualité des mécanismes | **AMÉLIORÉ** (B/C/D + more_sets) |
| 4 | Profondeur analytique | **PARTIEL** (investigation multi-hypothèses non généralisée partout) |
| 5 | Qualité éditoriale | **PARTIEL** (titres corrigés ; hiérarchie globale ouverte) |
| 6 | Différenciation temporelle | **PARTIEL** (invariant 7d ; pas de refonte multi-horizons) |
| 7 | Couverture des découvertes | **INCHANGÉ** (pas d’objectif « plus de cartes ») |
| 8 | Validation documentaire | **FAITE** (ce rapport + pack diagnostic) |
| 9 | Validation indépendante automatisée | **PARTIELLE** (tests + corpus ; pas un juge externe) |
| 10 | Validation humaine | **OUVERTE** |

**Mission 3 : ne pas clôturer globalement.**

---

## H — Paquet pour ChatGPT / revue humaine

Répertoire : `diagnostics/m3-qual-audit-2026-12-09/`

| Fichier | Rôle |
|---|---|
| `export-fingerprint-matrix.md` | matrice digests |
| `case-chronologies.json` | faits sources P0 |
| `before-correction-cases.json` | textes audit |
| `after-correction-cases.json` | textes post-correctif LIVE |
| `ANALYTICAL_AUDIT.validation.json` | 767/767 OK |
| `evaluation/live/game-C.json` | C-1 only |
| `reasoning/underexploration-report.json` | session_x_cycle never_tested |
| `AUDIT_IA_concise.md` | priorités 8 horizons |
| `chatgpt-review-pack.md` | index de lecture critique |

### Hypothèses encore ouvertes

- Rejeu UI publication 8 horizons après correctifs.
- Recalibrage éditorial des 11 priorités.
- Étendre les contrôles `populationMetricChecks` aux contrats titre↔événement / format↔autorité.
- Qualité rédactionnelle L1/L2/L3 résiduelle (« Hyperextension pèsent », accords).

### Défauts non résolus dans cette passe

- Pas de rejeu P6 complet post-correctif (767 cartes).
- Pas d’évaluateur humain.
- P1 investigation exhaustive multi-mécanismes : seulement le chemin format/exceptions prioritaire.
- Historique contradictoire (autofill) **non réécrit** (conforme à la consigne).

---

## Correctifs code (mécanismes réutilisables, non ad hoc noms)

- `exerciseTrajectoryAnalysis.js` — niveaux B/C/D, `classifySetMechanism` sur documentés, `repeated_recent_exceptions`
- `recapComposedEvidence.js` — `authority` dans decomposition
- `recapComposedNarration.js` — titres / suppression faux « format identique »
- `recapPeriodDetectDiscoveries.js` — invariant retour hors fenêtre 7d
- `parallelTrajectoryComposition.js` — effectifs distincts dans le titre
