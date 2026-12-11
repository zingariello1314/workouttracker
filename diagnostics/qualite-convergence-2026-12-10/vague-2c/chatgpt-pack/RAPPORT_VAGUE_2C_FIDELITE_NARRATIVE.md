# Vague 2C — Fidélité narrative (textes ↔ claims ↔ observedValues ↔ horizons)

**Fingerprint** : `a58e35de` (confirmé)  
**Cartes / claims** : 805 / 805  
**Parallèles** : 52 — census **52 PASS / 0 FAIL**  
**schemaOk** : true · **integrityOk** : true  
**Rejeu** : `instrumented_recompute`, ~238 s Node (vs ~366 s Vague 2B ; coût instrumentation, pas fluidité UI)  
**Mission 3** : non rouverte, non signée · **Commit** : aucun

---

## Verdicts dimensionnels

| Dimension | Verdict | Preuve |
|---|---|---|
| Intégrité structurelle | **GO** | `integrityOk=true`, 0 divergence card↔claim structurelle |
| Fidélité texte ↔ claim / OV | **GO** | Dips 3m/6m/1y alignés ; `validateNarrativeAgainstObservedValues` pass_verified ; census 52/52 |
| Exactitude des populations | **GO** | `slotWindowTotal` = somme des séances d’occurrence ; label `occurrence_session_sum` |
| Validité temporelle | **GO** | Hyper 7d / Curl 3m·6m : prose distingue observation vs période affichée |
| Généralisation multi-occurrences | **GO** | Curl marteau 6m (3) + Pompes déclinées (4) : plus de « deux emplacements » |
| Narration | **PARTIAL** | Prose plus fidèle ; Hyper encore répétée sur 7 horizons ; jargon technique réduit mais inspection reste technique |
| Préservation des conclusions | **GO** | Habituel Hyper / Tractions / stabilité Dips 30d conservés ; totaux Dips corrigés sans suppression de thèse |
| Non-régression | **GO** | Tests Vague 1/2B + 6 nouveaux 2C (17/17) ; integrity/schema inchangés |
| Rendu navigateur | **PARTIAL** | Non automatisé dans cette passe |
| Performance du rejeu | **GO** | ~238 s < 2B ~366 s ; coût Node diagnostique documenté |

**GO global narrative** : **oui** — aucune narration parallèle ne publie plus une somme incompatible avec son claim/OV.

---

## Cause racine (Dips)

| Chiffre texte 2B | Source | OV / vérité |
|---|---|---|
| 528, 48, 975, 1151, 447, 42 | `trajectories[].recentReps` ← fingerprint / `extractWindowTotalReps` | — |
| 384, 360, 612, 660, 1187, 1087 | — | `slotPopulations.windowTotalReps` = somme `sessionTotals` snapshot |

Le corps appelait « total de fenêtre » sur la métrique fingerprint ; les OV publiaient la somme des séances d’occurrence. D’où 528≠384, 48≠360 (48 = mean/fingerprint), « non chiffré » alors que 660 existait, 1151≠1187.

**Correctif** (`parallelTrajectoryComposition.js`) :
- `trajBits` / `exactTotalsBit` / `proximityBit` / `meanReps` narratifs ← `slotPopulations` uniquement
- `narrativeAuthority: 'slot_session_totals'`
- Plus de deltas fingerprint dans le corps
- Progression : `provenAllRising` (early/late mean par créneau), pas `allRising` fingerprint
- Multi-occ : wording selon `occurrenceCount` ; `pairBit` s’abstient si n>2
- Temporel : `publicationWindow` / `historicalContext` / `temporalScopeBit` si obs < publication

---

## Avant / après (extraits)

### Dips 3m
- **Avant** : 528 / 48 reps « total de fenêtre » · OV 384 / 360  
- **Après** : 384 / 360 · écart ~7 % · `pass_verified`

### Dips 6m
- **Avant** : 975 + lundi « non chiffré » · OV 612 / 660  
- **Après** : 612 / 660

### Dips 1y / 2y / all
- **Avant** : 1151 / 1087 · écart ~6 %  
- **Après** : 1187 / 1087 · écart ~9 %

### Curl marteau 6m
- **Avant** : « deux emplacements » + « six paires » avec 3 occurrences (6+11+22)  
- **Après** : 3 occurrences, abstention de paires globales, fenêtre d’observation vs affichée

### Hyperextension 7d
- 18 séances (2026-09-28 → 2026-12-07) explicitement hors période affichée (2026-12-04 → 2026-12-10) comme contexte historique

Textes intégraux : `BEFORE_AFTER_FULL_TEXTS.json`.

---

## Census 52 parallèles

Fichier : `PARALLEL_CARDS_CENSUS.json`  
Contrôles : titre/corps, narration↔OV, identités, séances, totaux, moyennes, habituel, exceptions, multi-occ wording, portée temporelle, progression injustifiée, fuite fingerprint.

**Résultat : 52 PASS.**

---

## Validation sémantique discriminante

`populationMetricChecks` v2 :
- `verified` : 17 (triple lié ou totaux narratifs vérifiés)
- `absence_of_detected_conflict` : 49 (≠ exactitude démontrée)
- `not_evaluated` : 739
- `fail` : 0
- Export rows plafonné à **800** (documenté) ; `recorded=805`

Tests négatifs : 528 vs 384, 360 vs 48, 612 vs 975, 1187 vs 1151, wording 2 vs 3 — **FAIL attendu**.

---

## Prose (P1)

`PROSE_AUDIT_REQUALIFIED.json` : `personal_threshold_overclaim` sur abstention sommeil requalifié `negation_or_abstention` (`realDefect=false`) via `editorialProseGuard`.

---

## Pack livrable

`diagnostics/qualite-convergence-2026-12-10/vague-2c/` (+ `chatgpt-pack/`) :

- `RAPPORT_VAGUE_2C_FIDELITE_NARRATIVE.md`
- `ROOT_CAUSE_CODE_AUDIT.json`
- `PARALLEL_CARDS_CENSUS.json`
- `NARRATIVE_CLAIM_VALUE_CHECKS.json`
- `TEMPORAL_SCOPE_CHECKS.json`
- `MULTI_OCCURRENCE_CHECKS.json`
- `PROSE_AUDIT_REQUALIFIED.json`
- `EIGHT_HORIZON_REPLAY_SUMMARY.json`
- `BEFORE_AFTER_FULL_TEXTS.json`
- `OPEN_ISSUES.json`
- `ANALYTICAL_AUDIT.json` / validation / eight-period-export

---

## Limites

- Rendu navigateur non vérifié automatiquement.
- Hyperextension : même thèse sur plusieurs horizons (portée corrigée ; différenciation éditoriale partielle).
- La majorité des 805 cartes restent `not_evaluated` pour le triple numérique (hors parallèles à totaux cités).
