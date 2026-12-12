# Q06 — Avant / après (textes complets)

Digest `a58e35de` · end 2026-12-11 · édition audit=normalized-export-v13;claim=assertion-population-v4;classification=modality-authority-v1;coherence=inter-horizon-v4;collectiveReturn=session-episode-ledger-v7;composition=metric-population-v2;consolidation=narrative-coherence-v4;duration=paired-density-v3;editorial=p8-open-v3;facts=shared-facts-v2;fingerprint=multi-source-v5;gtg=classic-exclusive-v1;hierarchy=graph-before-publish-v1;identity=discovery-occurrence-v1;matching=session-slot-v3;memory=publication-registry-v1;narrativeAuthority=thesis-composition-v2;observability=reasoning-trace-v3;p7=human-language-closure-v5.2;p8=recap-listener-closure-prep-v3;populations=canonical-populations-v2;program=structural-context-v4;programReasoning=variant-mix-direction-v3;review=collective-pass4-v13;scope=short-window-anchor-v1;selection=consultable-reserve-v2;sleep=association-prose-v5;stimulus=challenge-unknown-v1;streak=window-range-v1;temporal=calendar-paris-v1

## Correctifs appliqués

1. Fenêtre : `mayClaimGlobalProgress` forcé false hors séances sélectionnées.
2. Producteur : émission `disc_exercise_progress` dimensionnelle (Q05 load↑ reps stables) plafonnée.
3. F4 : préservation titre/corps des cartes `q06LoadDimensional` ; titre composé préfère la lecture charge.
4. Éditorial : +7 si thèse charge portée ; −14 si titre « volume stable » masque une hausse de charge.
5. Filtre post-rejeu : pas d’émission si libellé non résolu (`Exercice \d+` / id brut) — le premier rejeu listait encore `1323060471`.

### Avant (6m, défaut)

- Q05 calculait `load_up_reps_stable` pour Oiseaux / militaire.
- Aucune carte `disc_exercise_progress` portant cette thèse.
- Les titres F4 restaient « volume par séance stable » quand les reps étaient plates.

### Après (6m, vérifié)

- `Oiseaux : charge en hausse à répétitions stables` — réserve, IV 110.
- `Développé militaire unilatéral : charge en hausse à répétitions stables` — réserve, IV 103.
- Corps : prose Q05 + mention « Lecture dimensionnelle — pas une preuve automatique de progression sportive globale ».
- 3m : aucune carte Q06 load (gate hors fenêtre) — abstention correcte.

## Cartes Q06 load dimensionnelles après rejeu

### 6m — Oiseaux : charge en hausse à répétitions stables

- kind: `disc_exercise_progress`
- exerciseId: `305`
- reading: `load_up_reps_stable`

### 6m — Développé militaire unilatéral : charge en hausse à répétitions stables

- kind: `disc_exercise_progress`
- exerciseId: `303`
- reading: `load_up_reps_stable`

### 6m — Exercice 1323060471 : charge en hausse à répétitions stables

- kind: `disc_exercise_progress`
- exerciseId: `1323060471`
- reading: `load_up_reps_stable`

### 1y — Oiseaux : charge en hausse à répétitions stables

- kind: `disc_exercise_progress`
- exerciseId: `305`
- reading: `load_up_reps_stable`

### 1y — Développé militaire unilatéral : charge en hausse à répétitions stables

- kind: `disc_exercise_progress`
- exerciseId: `303`
- reading: `load_up_reps_stable`

### 1y — Exercice 1323060471 : charge en hausse à répétitions stables

- kind: `disc_exercise_progress`
- exerciseId: `1323060471`
- reading: `load_up_reps_stable`

### 2y — Oiseaux : charge en hausse à répétitions stables

- kind: `disc_exercise_progress`
- exerciseId: `305`
- reading: `load_up_reps_stable`

### 2y — Développé militaire unilatéral : charge en hausse à répétitions stables

- kind: `disc_exercise_progress`
- exerciseId: `303`
- reading: `load_up_reps_stable`

### 2y — Exercice 1323060471 : charge en hausse à répétitions stables

- kind: `disc_exercise_progress`
- exerciseId: `1323060471`
- reading: `load_up_reps_stable`

### all — Oiseaux : charge en hausse à répétitions stables

- kind: `disc_exercise_progress`
- exerciseId: `305`
- reading: `load_up_reps_stable`

### all — Développé militaire unilatéral : charge en hausse à répétitions stables

- kind: `disc_exercise_progress`
- exerciseId: `303`
- reading: `load_up_reps_stable`

### all — Exercice 1323060471 : charge en hausse à répétitions stables

- kind: `disc_exercise_progress`
- exerciseId: `1323060471`
- reading: `load_up_reps_stable`

## Focus 305/303/103/503 dans priorité+réserve

- **30d** [selected] Dips: volume par séance stable (`disc_exercise_progress`, mayClaim=false)
- **30d** [selected] Dips (ligne vue jusqu’au 30 novembre 2026): un niveau plus haut se répète (`disc_format_consolidation`, mayClaim=false)
- **30d** [selected] Dips (ligne vue jusqu’au 4 décembre 2026): un niveau plus haut se répète (`disc_format_consolidation`, mayClaim=false)
- **3m** [selected] Dips: volume par séance stable (`disc_exercise_progress`, mayClaim=false)
- **3m** [selected] Dips (ligne vue jusqu’au 30 novembre 2026): un niveau plus haut se répète (`disc_format_consolidation`, mayClaim=false)
- **3m** [selected] Dips (ligne vue jusqu’au 4 décembre 2026): un niveau plus haut se répète (`disc_format_consolidation`, mayClaim=false)
- **6m** [selected] Oiseaux: charge en hausse à répétitions stables (`disc_exercise_progress`, mayClaim=true)
- **6m** [selected] Développé militaire unilatéral: charge en hausse à répétitions stables (`disc_exercise_progress`, mayClaim=true)
- **6m** [selected] Meilleure série observée: 12 dips (`disc_ms_pr`, mayClaim=false)
- **6m** [selected] Dips: fréquence et volume par séance évoluent ensemble (`disc_exercise_progress`, mayClaim=false)
- **6m** [selected] Dips (ligne vue jusqu’au 30 novembre 2026): un niveau plus haut se répète (`disc_format_consolidation`, mayClaim=false)
- **6m** [selected] Dips (ligne vue jusqu’au 4 décembre 2026): un niveau plus haut se répète (`disc_format_consolidation`, mayClaim=false)
- **1y** [selected] Dips: moins de répétitions par séance (`disc_emergence`, mayClaim=false)
- **1y** [selected] Dips: volume par séance en hausse (`disc_emergence`, mayClaim=false)
- **1y** [selected] Oiseaux: charge en hausse à répétitions stables (`disc_exercise_progress`, mayClaim=true)
- **1y** [selected] Développé militaire unilatéral: charge en hausse à répétitions stables (`disc_exercise_progress`, mayClaim=true)
- **1y** [selected] Meilleure série observée: 12 dips (`disc_ms_pr`, mayClaim=false)
- **1y** [selected] Dips: volume par séance stable (`disc_exercise_progress`, mayClaim=false)
- **1y** [selected] Dips (ligne vue jusqu’au 30 novembre 2026): un niveau plus haut se répète (`disc_format_consolidation`, mayClaim=false)
- **1y** [selected] Dips (ligne vue jusqu’au 4 décembre 2026): un niveau plus haut se répète (`disc_format_consolidation`, mayClaim=false)
- **2y** [selected] Dips: moins de répétitions par séance (`disc_emergence`, mayClaim=false)
- **2y** [selected] Dips: volume par séance en hausse (`disc_emergence`, mayClaim=false)
- **2y** [selected] Oiseaux: charge en hausse à répétitions stables (`disc_exercise_progress`, mayClaim=true)
- **2y** [selected] Développé militaire unilatéral: charge en hausse à répétitions stables (`disc_exercise_progress`, mayClaim=true)
- **2y** [selected] Meilleure série observée: 12 dips (`disc_ms_pr`, mayClaim=false)
- **2y** [selected] Dips: volume par séance stable (`disc_exercise_progress`, mayClaim=false)
- **2y** [selected] Dips (ligne vue jusqu’au 30 novembre 2026): un niveau plus haut se répète (`disc_format_consolidation`, mayClaim=false)
- **2y** [selected] Dips (ligne vue jusqu’au 4 décembre 2026): un niveau plus haut se répète (`disc_format_consolidation`, mayClaim=false)
- **all** [selected] Dips: moins de répétitions par séance (`disc_emergence`, mayClaim=false)
- **all** [selected] Dips: volume par séance en hausse (`disc_emergence`, mayClaim=false)
- **all** [selected] Oiseaux: charge en hausse à répétitions stables (`disc_exercise_progress`, mayClaim=true)
- **all** [selected] Développé militaire unilatéral: charge en hausse à répétitions stables (`disc_exercise_progress`, mayClaim=true)
- **all** [selected] Meilleure série observée: 12 dips (`disc_ms_pr`, mayClaim=false)
- **all** [selected] Dips: volume par séance stable (`disc_exercise_progress`, mayClaim=false)
- **all** [selected] Dips (ligne vue jusqu’au 30 novembre 2026): un niveau plus haut se répète (`disc_format_consolidation`, mayClaim=false)
- **all** [selected] Dips (ligne vue jusqu’au 4 décembre 2026): un niveau plus haut se répète (`disc_format_consolidation`, mayClaim=false)