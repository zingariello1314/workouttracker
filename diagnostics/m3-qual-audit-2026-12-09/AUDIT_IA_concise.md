# Rapport d’audit IA — P8 — Recalcul dynamique & dépendances

Mode : **concise** · Généré : 2026-12-09T18:48:34.127Z · Fuseau : Europe/Paris (réf. calendrier)

## 1. Identification du run

- Édition : `audit=normalized-export-v13;claim=assertion-population-v4;classification=modality-authority-v1;coherence=inter-horizon-v4;collectiveReturn=session-episode-ledger-v7;composition=metric-population-v2;consolidation=narrative-coherence-v4;duration=paired-density-v3;editorial=p8-open-v3;facts=shared-facts-v2;fingerprint=multi-source-v5;gtg=classic-exclusive-v1;hierarchy=graph-before-publish-v1;identity=discovery-occurrence-v1;matching=session-slot-v3;memory=publication-registry-v1;narrativeAuthority=thesis-composition-v2;observability=reasoning-trace-v3;p7=human-language-closure-v5.2;p8=recap-listener-closure-prep-v3;populations=canonical-populations-v2;program=structural-context-v4;programReasoning=variant-mix-direction-v3;review=collective-pass4-v13;scope=short-window-anchor-v1;selection=consultable-reserve-v2;sleep=association-prose-v5;stimulus=challenge-unknown-v1;streak=window-range-v1;temporal=calendar-paris-v1`
- Fingerprint snapshot : `52cff6af`
- Provenance export 8 périodes : `momentum.analysisEightPeriodExport.v1`
- DOM : non observé

## 2. Synthèse des huit horizons

- **today** · prio 6 · réserve 9 · accessible 15 · registre 15 · publié 15 · countGap 0 · reconciledStrict true · provenance computed_not_rendered
- **7d** · prio 11 · réserve 42 · accessible 53 · registre 53 · publié 53 · countGap 0 · reconciledStrict true · provenance published_rendered
- **30d** · prio 11 · réserve 79 · accessible 90 · registre 90 · publié 90 · countGap 0 · reconciledStrict true · provenance published_cache
- **3m** · prio 11 · réserve 105 · accessible 116 · registre 116 · publié 116 · countGap 0 · reconciledStrict true · provenance computed_not_rendered
- **6m** · prio 11 · réserve 111 · accessible 122 · registre 122 · publié 122 · countGap 0 · reconciledStrict true · provenance computed_not_rendered
- **1y** · prio 11 · réserve 115 · accessible 126 · registre 126 · publié 126 · countGap 0 · reconciledStrict true · provenance computed_not_rendered
- **2y** · prio 11 · réserve 111 · accessible 122 · registre 122 · publié 122 · countGap 0 · reconciledStrict true · provenance computed_not_rendered
- **all** · prio 11 · réserve 112 · accessible 123 · registre 123 · publié 123 · countGap 0 · reconciledStrict true · provenance computed_not_rendered

## 3. Analyses prioritaires (période courante)

### 1. Le 8 décembre 2026 porte une grande part de ces 7 jours

- id: `disc_th_concentration_now|dates:8 décembre 2026|fact:peak|8 décembre 2026|7d|aspect:default`
- kind: `disc_th_concentration_now`
- rôle: priority
- population: —
- limites: —

**Corps**

Le 8 décembre 2026 concentre 332 répétitions, soit 39,6 % des 838 répétitions de ces 7 jours. Les exercices de ce jour: 100 Pompes endurance (complémentaire), 48 Développé couché incliné aux haltères, 40 Pompes déclinées, 36 Curl assis dos calé. Cela décrit la répartition de cette fenêtre.

**Preuve affichée**

concentration

**Valeurs observées**

```json
[
  {
    "id": "totalReps",
    "value": 838,
    "unit": "reps"
  },
  {
    "id": "sharePct",
    "value": 39.6,
    "unit": "percent"
  },
  {
    "id": "peakReps",
    "value": 332,
    "unit": "reps"
  },
  {
    "id": "totalRepsSleep",
    "value": 838,
    "unit": "reps"
  },
  {
    "id": "peakReps",
    "value": 332,
    "unit": "reps"
  },
  {
    "id": "sharePct",
    "value": 39.6,
    "unit": "percent"
  },
  {
    "id": "windowReps",
    "value": 838,
    "unit": "reps"
  }
]
```

### 2. Le rythme de ces 7 jours reste lisible par rapport à ton habitude

- id: `disc_volume_shape|dates:2026-12-04,2026-12-06,2026-12-07|dates:2026-12-04,2026-12-06,2026-12-07,2026-12-08|aspect:default`
- kind: `disc_volume_shape`
- rôle: priority
- population: —
- limites: —

**Corps**

4 séances, 838 répétitions et 6 min chronométrées sur les défis (durée hors course partielle, distincte du volume global de répétitions), soit environ 210 répétitions par séance. Ton rythme hebdomadaire reste donc proche de ton niveau habituel de 3,8 séances/semaine. Les séances restent longues (6 min chronométrées sur les défis (durée hors course partielle, distincte du volume global de répétitions)). Ce qui change, c’est le nombre de journées, pas la durée de chacune. Ces 7 jours portent 13,2 % des 6 360 reps des 30 derniers jours: la semaine ne résume pas le mois.

**Preuve affichée**

—

**Valeurs observées**

```json
[
  {
    "id": "totalReps",
    "value": 838,
    "unit": "reps"
  },
  {
    "id": "activeDaysNow",
    "value": 4,
    "unit": "days"
  },
  {
    "id": "totalRepsSleep",
    "value": 838,
    "unit": "reps"
  }
]
```

### 3. Ta semaine concentre le volume derrière un petit nombre de nuits

- id: `disc_sleep_week|period:global|ep:na|aspect:default|t:ta semaine concentre le volume derrière un petit|e:70,9 % du volume · 50,0 % des nu`
- kind: `disc_sleep_week`
- rôle: priority
- population: —
- limites: association_not_causation

**Corps**

Les nuits d'au moins 7 h 30 précèdent 523 des 738 reps de la semaine, soit 70,9 % du volume, alors qu'elles représentent 50,0 % des nuits observées. Soit environ 174 reps par nuit suffisamment dormie, contre 215 après une nuit plus courte. Association descriptive observée: ce n’est pas une preuve que le sommeil cause le volume ou la performance.

**Preuve affichée**

70,9 % du volume · 50,0 % des nuits

**Valeurs observées**

```json
[
  {
    "id": "totalReps",
    "value": 738,
    "unit": "reps"
  },
  {
    "id": "volShare",
    "value": 70.9,
    "unit": "percent"
  },
  {
    "id": "nightShare",
    "value": 50,
    "unit": "percent"
  },
  {
    "id": "highReps",
    "value": 523,
    "unit": "reps"
  },
  {
    "id": "totalRepsSleep",
    "value": 738,
    "unit": "reps"
  }
]
```

### 4. Les biceps portent une part nette de ces 7 jours

- id: `disc_th_composition_now|period:global|fact:composition|biceps|7d|aspect:default`
- kind: `disc_th_composition_now`
- rôle: priority
- population: —
- limites: —

**Corps**

263 des 838 répétitions concernent biceps, soit 31,4 %. Derrière, pectoraux pèsent 190 répétitions. Ce chiffre décrit où va le volume de ces 7 jours.

**Preuve affichée**

composition

**Valeurs observées**

```json
[
  {
    "id": "totalReps",
    "value": 838,
    "unit": "reps"
  },
  {
    "id": "sharePct",
    "value": 31.38424821002387,
    "unit": "percent"
  },
  {
    "id": "totalRepsSleep",
    "value": 838,
    "unit": "reps"
  },
  {
    "id": "leadReps",
    "value": 263,
    "unit": "reps"
  },
  {
    "id": "windowReps",
    "value": 838,
    "unit": "reps"
  },
  {
    "id": "sharePct",
    "value": 31.38424821002387,
    "unit": "percent"
  },
  {
    "id": "secondReps",
    "value": 190,
    "unit": "reps"
  }
]
```

### 5. Concentration relative au-delà du volume général

- id: `disc_composed_relative_concentration|pop:nested_window_same_exercises|ep:na|aspect:default`
- kind: `disc_composed_relative_concentration`
- rôle: priority
- population: —
- limites: —

**Corps**

Les 48 tractions australiennes — prise pronation ces 7 jours représentent environ 33,3 % de tout ton volume de 30 jours sur ce mouvement (144 reps). Les 48 développé couché incliné aux haltères ces 7 jours représentent environ 33,3 % de tout ton volume de 30 jours sur ce mouvement (144 reps). Les 40 pompes inclinées ces 7 jours représentent environ 33,3 % de tout ton volume de 30 jours sur ce mouvement (120 reps). Tractions australiennes — prise pronation, développé couché incliné aux haltères, pompes inclinées totalisent 136 répétitions sur 7 jours — environ 33,3 % de leur propre volume sur 30 jours (136 / 408 reps de ces mouvements sur 30 jours). Sur le même calendrier, 7 jours ne portent qu’environ 13,2 % du volume total de 30 jours (838 / 6 360 reps totales). Rapport des parts ≈2,53×: ces mouvements sont surreprésentés ici par rapport à leur historique, sans que les deux pourcentages partagent le même dénominateur — pas une preuve que tout le volume de 7 jours soit atypique. Lecture limitée à Tractions australiennes — prise pronation, développé couché incliné aux haltères, pompes inclinées — pas une généralisation à tout le volume de ces 7 jours.

**Preuve affichée**

Tractions australiennes — prise pronation 33,3 % · Développé couché incliné aux haltères 33,3 % · Pompes inclinées 33,3 %

**Valeurs observées**

```json
[
  {
    "id": "totalReps",
    "value": 838,
    "unit": "reps"
  },
  {
    "id": "ratio",
    "value": 2.529832935560859,
    "unit": "ratio"
  },
  {
    "id": "totalRepsSleep",
    "value": 838,
    "unit": "reps"
  },
  {
    "id": "reps:ex:502",
    "value": 48,
    "unit": "reps"
  },
  {
    "id": "monthReps:ex:502",
    "value": 144,
    "unit": "reps"
  },
  {
    "id": "sharePct:ex:502",
    "value": 33.33333333333333,
    "unit": "percent"
  },
  {
    "id": "reps:ex:1488780401",
    "value": 48,
    "unit": "reps"
  },
  {
    "id": "monthReps:ex:1488780401",
    "value": 144,
    "unit": "reps"
  },
  {
    "id": "sharePct:ex:1488780401",
    "value": 33.33333333333333,
    "unit": "percent"
  },
  {
    "id": "reps:ex:1974855961",
    "value": 40,
    "unit": "reps"
  },
  {
    "id": "monthReps:ex:1974855961",
    "value": 120,
    "unit": "reps"
  },
  {
    "id": "sharePct:ex:1974855961",
    "value": 33.33333333333333,
    "unit": "percent"
  }
]
```

### 6. Pompes pseudo-planche reviennent après une interruption

- id: `disc_structural_memory|ex:302|dates:2026-11-11,2026-11-18,2026-12-02|aspect:default`
- kind: `disc_structural_memory`
- rôle: priority
- population: —
- limites: program_variant_confounder

**Corps**

Pompes pseudo-planche compte 0 répétitions dans ces 7 jours. Le contexte des 30 jours place cette part à 17,9 % de ton tronc, contre 36 reps (4,4 % de ton tronc) sur les 30 jours d'avant. La comparaison longue n'est pas l'événement de la semaine. Ce n'est plus une séance isolée; répéter ce volume sur les prochaines séances dira s'il structure vraiment Le tronc. Prescriptions documentées du programme actuel — Pectoraux / Triceps / Épaules: 3×12; triceps- Épaules: 3×10. Une baisse de répétitions peut donc refléter le passage d’une variante à l’autre, sans démontrer un recul de capacité. Sans appariement séance↔créneau ni série de volumes par variante, les hypothèses restent ouvertes.

**Preuve affichée**

3 séances · plateau · 0 % · mixed

**Valeurs observées**

```json
[
  {
    "id": "recentReps",
    "value": 108,
    "unit": "reps"
  },
  {
    "id": "windowTotalReps",
    "value": 108,
    "unit": "reps"
  },
  {
    "id": "prevWindowTotalReps",
    "value": 36,
    "unit": "reps"
  },
  {
    "id": "windowMeanPerSession",
    "value": 36,
    "unit": "reps"
  },
  {
    "id": "arcEarlyMean",
    "value": 36,
    "unit": "reps"
  },
  {
    "id": "arcLateMean",
    "value": 36,
    "unit": "reps"
  },
  {
    "id": "recentReps",
    "value": 108,
    "unit": "reps"
  },
  {
    "id": "prevReps",
    "value": 36,
    "unit": "reps"
  },
  {
    "id": "sessionCount",
    "value": 3,
    "unit": "sessions"
  },
  {
    "id": "nowShare",
    "value": 17.880794701986755,
    "unit": "ratio"
  },
  {
    "id": "thenShare",
    "value": 4.37956204379562,
    "unit": "ratio"
  },
  {
    "id": "sessionReps:2026-11-11",
    "value": 36,
    "unit": "reps"
  }
]
```

### 7. Ces 7 jours: moins de répétitions par journée entraînée que sur les 30 jours d'avant

- id: `disc_th_rhythm_trajectory|period:activity|fact:rate|7d|Les 30 jours d'avant|aspect:default`
- kind: `disc_th_rhythm_trajectory`
- rôle: priority
- population: —
- limites: —

**Corps**

Sur ces 7 jours, chaque journée de renforcement totalise environ 210 répétitions (4 journées), contre environ 370 sur les 30 jours d'avant (17 journées). C’est une comparaison de volume moyen par journée active — pas un total brut de périodes de longueurs différentes, ni une preuve que tu t’entraînes moins souvent.

**Preuve affichée**

rhythm

**Valeurs observées**

```json
[
  {
    "id": "vsPriorPct",
    "value": -43.360368956743,
    "unit": "percent"
  },
  {
    "id": "repsPerSessionNow",
    "value": 209.5,
    "unit": "reps"
  },
  {
    "id": "repsPerSessionThen",
    "value": 369.88235294117646,
    "unit": "reps"
  },
  {
    "id": "activeDaysNow",
    "value": 4,
    "unit": "days"
  },
  {
    "id": "activeDaysThen",
    "value": 17,
    "unit": "days"
  },
  {
    "id": "repsPerSessionNow",
    "value": 209.5,
    "unit": "reps"
  },
  {
    "id": "repsPerSessionThen",
    "value": 369.88235294117646,
    "unit": "reps"
  },
  {
    "id": "strengthDaysNow",
    "value": 4,
    "unit": "days"
  },
  {
    "id": "strengthDaysThen",
    "value": 17,
    "unit": "days"
  }
]
```

### 8. Ton programme s'organise en 3 familles de séances apparentées

- id: `session_families_overview|3`
- kind: `disc_session_family_structure`
- rôle: priority
- population: —
- limites: —

**Corps**

Le contenu réel des exercices — métadonnées musculaires de la banque, pas les intitulés libres des séances — fait apparaître 3 familles: famille 1 (dominante dos, biceps, pectoraux, tronc · composante aérobie; créneaux repères « Street Workout + Endurance fondamentale / Street Workout + Cardio »); famille 2 (dominante biceps, pectoraux, mollets, quadriceps · composante isométrique; créneaux repères « Biceps / Pectoraux / Jambes / Pecs - Biceps - Jambes »); famille 3 (dominante épaules, triceps, dos, pectoraux · composante isométrique; créneaux repères « Pectoraux / Triceps / Épaules / Triceps- Épaules »). Chaque famille partage un socle de mouvements, avec des variantes de volume ou de composition d'un créneau à l'autre. En pratique, une variation de répétitions sur un mouvement commun peut venir du passage entre deux variantes de la même famille, pas d'un changement de capacité. Les lectures d'adhérence, de reprise ou de progression doivent donc comparer des créneaux compatibles avant de conclure. Ressemblance ≠ identité: les volumes et les exercices exclusifs distinguent les variantes.

**Preuve affichée**

lundi+vendredi · mardi+samedi · mercredi+dimanche

**Valeurs observées**

```json
[
  {
    "id": "familyCount",
    "value": 3,
    "unit": "count"
  },
  {
    "id": "relatedSlots",
    "value": 6,
    "unit": "count"
  }
]
```

### 9. Triceps: moins de jours d’exposition qu’en période précédente

- id: `disc_muscle_exposure_shift|grp:triceps|win:2026-12-03:2026-12-09|aspect:default`
- kind: `disc_muscle_exposure_shift`
- rôle: priority
- population: —
- limites: —

**Corps**

Sur deux fenêtres comparables de 4+ jours d’activité (26 novembre 2026→2 décembre 2026 puis 3 décembre 2026→9 décembre 2026), les jours d’exposition primaire aux triceps passent de 6 à 2 (soit 4 de moins). Les reps mono associées vont de 338 à 0 (soit 338 de moins). Il s’agit de jours enregistrés avec exposition, pas d’une preuve de hausse ou baisse de stimulation musculaire.

**Preuve affichée**

triceps 6→2 j · mono 338→0 · cmp=solid

**Valeurs observées**

```json
[
  {
    "id": "daysW",
    "value": 2,
    "unit": "days"
  },
  {
    "id": "daysC",
    "value": 6,
    "unit": "days"
  },
  {
    "id": "deltaDays",
    "value": -4,
    "unit": "days"
  },
  {
    "id": "monoRepsW",
    "value": 0,
    "unit": "reps"
  },
  {
    "id": "monoRepsC",
    "value": 338,
    "unit": "reps"
  }
]
```

### 10. Deux modèles de séance apparentés redistribuent un socle commun

- id: `session_family|sessionFamily:1|lundi|vendredi`
- kind: `disc_session_family_variant`
- rôle: priority
- population: —
- limites: —

**Corps**

Deux modèles de séance du programme sont apparentés: ils partagent 8 mouvements documentés (identifiants / libellés d’exercices), indépendamment des noms libres « Street Workout + Endurance fondamentale » et « Street Workout + Cardio ». Le modèle « Street Workout + Endurance fondamentale » comporte en plus tractions australiennes prise large pronation, pompes inclinees; le modèle « Street Workout + Cardio » comporte en plus tractions australiennes prise pronation. Le volume prescrit diffère: 384 répétitions prévues sur le premier modèle contre 359 sur le second (32 vs 32 séries). Ce sont des prescriptions, pas des réalisations. Sur le socle commun, la prescription n'est pas identique: tractions australiennes — prise serrée supination (3×15 → 3×10); pompes déclinées (3×12 → 5×10). Les deux modèles conservent une structure apparentée tout en redistribuant le travail prévu. Sur les mouvements communs seuls, le volume prescrit se répartit environ 50,1 % / 50 % entre les deux modèles. Cette lecture décrit la structure programmée actuelle, pas encore sa réalisation sur la période. Les noms de créneaux restent des repères secondaires.

**Preuve affichée**

lundi/vendredi · socle commun avec variantes

**Valeurs observées**

```json
[
  {
    "id": "sharedMoves",
    "value": 8,
    "unit": "count"
  },
  {
    "id": "sharedMoves",
    "value": 8,
    "unit": "count"
  },
  {
    "id": "plannedRepsLeft",
    "value": 384,
    "unit": "reps"
  },
  {
    "id": "plannedRepsRight",
    "value": 359,
    "unit": "reps"
  },
  {
    "id": "onlyLeft",
    "value": 2,
    "unit": "count"
  },
  {
    "id": "onlyRight",
    "value": 1,
    "unit": "count"
  },
  {
    "id": "redistributions",
    "value": 2,
    "unit": "count"
  }
]
```

### 11. Scénario: continuité de pratique si le rythme tient

- id: `p7|disc_p7_practice_projection|proj.practice_continuity`
- kind: `disc_p7_practice_projection`
- rôle: priority
- population: —
- limites: —

**Corps**

Si tu maintiens environ 3,8 séances enregistrées par semaine pendant 21 jours, le scénario arithmétique donne ≈11,4 journées entraînées — sous l’hypothèse que le rythme et la couverture d’enregistrement restent comparables. Hypothèses: maintien d’environ 3,8 séances/semaine; couverture d’enregistrement comparable. Scénario déterministe sous hypothèse de maintien du rythme. Pas de fourchette statistique artificielle.

**Preuve affichée**

horizon 21 j · ≈11,4 journées

**Valeurs observées**

```json
[
  {
    "id": "expectedSessions",
    "value": 11.4,
    "unit": "days"
  },
  {
    "id": "horizonDays",
    "value": 21,
    "unit": "days"
  },
  {
    "id": "meanPerWeek",
    "value": 3.8,
    "unit": "sessions/week"
  }
]
```


## 4. Analyses complémentaires

1. `disc_structural_memory|ex:1979012181|dates:2026-11-13,2026-11-20,2026-11-27,2026-12-04|aspect:default` — Hyperextension: 4 séances sur ces 30 jours (disc_structural_memory)
2. `collective_return|return_episode|2026-10-30|p:4baf2bd8|n:9|confirmation` — La reprise collective se poursuit cette semaine (disc_collective_return)
3. `p7|disc_p7_recovery_context|x` — Exposition musculaire: rythme en évolution (disc_p7_recovery_context)
4. `disc_sleep_architecture|period:global|ep:na|aspect:default|t:la continuité du sommeil accompagne tes journées|e:8 h 48 vs 8 h 06 de sommeil · 1 ` — La continuité du sommeil accompagne tes journées à fort volume (disc_sleep_architecture)
5. `disc_stimulus_mix|period:activity|ep:na|aspect:default` — La structure du travail de ces 7 jours se lit dans les parts classifiables (disc_stimulus_mix)
6. `disc_steps_level|period:global|ep:na|aspect:default|t:les pas de ces 7 jours sont au-dessus de ton niv|e:8 496 vs 5 757 pas` — Les pas de ces 7 jours sont au-dessus de ton niveau des 30 jours d'avant (disc_steps_level)
7. `disc_rhythm_streak|period:global|fact:rhythm|streak|3|aspect:default` — 3 jours de renforcement consécutifs (disc_rhythm_streak)
8. `disc_calendar_rhythm|dates:2026-12-04,2026-12-06,2026-12-07|dates:2026-12-04,2026-12-06,2026-12-07,2026-12-08|aspect:default` — Un bloc dépasse le niveau de séance de ces 7 jours (disc_calendar_rhythm)
9. `disc_exercise_base|period:global|ep:na|aspect:default|t:le socle hebdomadaire n’est pas le même que ce q|e:Pompes endurance (complémentaire` — Le socle hebdomadaire n’est pas le même que ce qui structure une séance (disc_exercise_base)
10. `disc_th_repertoire_journey|ex:106|fact:exit|relevés de genoux à la barre|7d|aspect:default` — Relevés de genoux à la barre: aucune répétition enregistrée sur cette fenêtre (disc_th_repertoire_journey)
11. `disc_program_family_volume_decomposition|period:global|ep:na|aspect:default|t:la baisse de volume se lit dans la composition d|e:Principales contributions
Pector` — La baisse de volume se lit dans la composition des familles de séances (disc_program_family_volume_decomposition)
12. `disc_program_practice|dates:2026-12-08|dates:2026-12-08|aspect:default` — Le programme prouvé et la séance réalisée ne se confondent pas (disc_program_practice)
13. `disc_ratio_structure|period:global|ep:na|aspect:default|t:la structure de ces 7 jours se lit dans les rati|e:poussée/tirage 39,0 % / 50,6 % ·` — La structure de ces 7 jours se lit dans les ratios, pas seulement dans le total (disc_ratio_structure)
14. `disc_anchor|period:global|ep:na|aspect:default|t:ces 7 jours deviennent un nouveau point d'ancrag|e:838 / 6 360 · 13,2 %` — Ces 7 jours deviennent un nouveau point d'ancrage dans ton historique (disc_anchor)
15. `disc_repertoire|period:global|ep:na|aspect:default|t:tes mouvements de référence commencent à dispose|e:Tractions australiennes — prise ` — Tes mouvements de référence commencent à disposer d’un historique assez fourni (disc_repertoire)
16. `disc_format_consolidation|ex:503|gap:2026-12-04|null|higher_level_consolidation` — Dips: un niveau plus haut se répète (disc_format_consolidation)
17. `disc_muscle_movement_structure|period:global|win:2026-12-03:2026-12-09|aspect:default` — Volume mono: dominante tirage (disc_muscle_movement_structure)
18. `disc_freq_continuity|period:global|ep:na|aspect:default|t:ces 7 jours s'inscrivent dans une pratique déjà |e:20/30 j. · 4/7 j.` — Ces 7 jours s'inscrivent dans une pratique déjà documentée (disc_freq_continuity)
19. `disc_quarter_profile|period:global|ep:na|aspect:default|t:ton entraînement actuel n'est pas seulement plus|e:trimestre 15 575 reps` — Ton entraînement actuel n'est pas seulement plus ou moins volumineux: il devient identifiable par son profil (disc_quarter_profile)
20. `disc_vs_habit|ex:703294235|dates:2026-09-28,2026-10-12,2026-10-19,2026-10-26,2026-11-02,2026-11-09,2026-11-16,2026-11-23,2026-11-30,2026-12-07|aspect:default` — Hyperextension: ces 7 jours sont en retrait de ton niveau habituel (disc_vs_habit)
21. `session_work_comparison|dates:2026-12-04,2026-12-06|dates:2026-12-04,2026-12-06|aspect:default` — Deux séances de la fenêtre n’ont pas la même nature de travail (session_work_comparison)
22. `disc_family_fade|name:tractions australiennes — prise large pronation|dates:2026-10-12,2026-10-19,2026-10-26,2026-11-02|aspect:default` — Tractions australiennes — prise large pronation s'efface de ta tirage (disc_family_fade)
23. `disc_kcal_profile|period:global|ep:na|aspect:default|t:les kcal actives journalières ne mesurent pas la|e:4 128 kcal · 6 min chronométrées` — Les kcal actives journalières ne mesurent pas la séance (disc_kcal_profile)
24. `disc_muscle_reorient|period:global|ep:na|aspect:default|t:la part attribuée aux biceps de ces 7 jours ress|e:biceps 263 sur la période, 1 044` — La part attribuée aux biceps de ces 7 jours ressort face aux 30 derniers jours (disc_muscle_reorient)
25. `unusual_session_decomposition|period:global|d:2026-12-08|aspect:default` — La séance du 8 décembre 2026 s’écarte du profil habituel de la fenêtre (unusual_session_decomposition)
26. `disc_muscle_now|period:global|ep:na|aspect:default|t:les biceps portent 31,4 % du volume de ces 7 jou|e:4 groupes · 802 reps attribuées ` — Les biceps portent 31,4 % du volume de ces 7 jours (disc_muscle_now)
27. `disc_push_pull|period:activity|ep:na|aspect:default` — La poussée domine nettement le tirage de ces 7 jours (disc_push_pull)
28. `disc_muscle_share_shift|grp:biceps|ep:na|aspect:default` — La part attribuée aux biceps a augmenté plus vite que le volume global (disc_muscle_share_shift)
29. `disc_no_running|period:global|ep:na|aspect:default|t:aucune course n’est enregistrée ces 7 jours|e:0 km course enregistrée` — Aucune course n’est enregistrée ces 7 jours (disc_no_running)
30. `disc_format_consolidation|ex:202|gap:2026-12-08|null|stabilized_after_drop` — Pompes déclinées: un niveau plus bas se stabilise (disc_format_consolidation)
31. `disc_format_consolidation|ex:1993865426|gap:2026-12-07|null|historical_maintenance` — Le répertoire tient le même niveau (disc_repertoire_stability)
32. `disc_format_consolidation|ex:204|ret:2026-01-13>2026-06-02|resumed_former_level` — Curl marteau (dernière apparition le 8 décembre 2026): un ancien niveau est retrouvé (disc_format_consolidation)
33. `disc_plan_data_insufficient|period:global|ep:na|aspect:default|t:suivi de plan : preuve historique indisponible|e:aucun jour de plan figé · 0 jour` — Suivi de plan: preuve historique indisponible (disc_plan_data_insufficient)
34. `disc_muscle_ledger_limits|period:global|win:2026-12-03:2026-12-09|aspect:default` — Limites du compte musculaire sur cette fenêtre (disc_muscle_ledger_limits)
35. `disc_program_revision_journal_limit|period:global|ep:na|aspect:default|t:historique de révisions de programme indisponibl|e:journal_absent` — Historique de révisions de programme indisponible (disc_program_revision_journal_limit)
36. `disc_sleep_night|period:global|ep:na|aspect:default|t:une nuit plus longue que ton niveau récent|e:2026-12-08 · 9 h 01 vs 7 h 48 · ` — Une nuit plus longue que ton niveau récent (disc_sleep_night)
37. `disc_sleep_volume_abstain|period:global|ep:na|aspect:default|t:sommeil et volume : données historiques insuffis|e:nHigh=10 · nLow=4 · sample=recen` — Sommeil et volume: données historiques insuffisantes pour conclure sur 7 jours (disc_sleep_volume_abstain)
38. `disc_sleep_assoc|period:global|ep:na|aspect:default|t:autour de 7 h 30, les journées fortes et les jou|e:11/12 ≥ 300 · 5/13 < 250` — Autour de 7 h 30, les journées fortes et les journées courtes ne se répartissent pas pareil (disc_sleep_assoc)
39. `disc_sleep_family|period:global|ep:na|aspect:default|t:après une nuit courte, poussée et tirage ne cons|e:poussée 68,2 % · tirage 111,4 %` — Après une nuit courte, poussée et tirage ne conservent pas le même volume relatif (disc_sleep_family)
40. `disc_sleep_zones|period:global|ep:na|aspect:default|t:cette semaine sépare deux zones de sommeil|e:≥ 8 h n=19 · < 7 h 30 n=6` — Cette semaine sépare deux zones de sommeil (disc_sleep_zones)
41. `disc_sleep_quarter|period:global|ep:na|aspect:default|t:les journées à fort volume suivent plus souvent |e:11/12 journées ≥ 300 reps après ` — Les journées à fort volume suivent plus souvent de longues nuits (disc_sleep_quarter)
42. `disc_sleep_rhythm_obs|period:global|ep:na|aspect:default|t:observation : le 3 décembre 2026, coucher à 6 h |e:1 nuit` — Observation: le 3 décembre 2026, coucher à 6 h 38, lever à 13 h 12, soit environ 6 h 34 (disc_sleep_rhythm_obs)

## 5. Anomalies

### Lexical / éditorial (2 findings)
- [technical_leak] 3 jours de renforcement consécutifs — streak
- [overclaim] Sommeil et volume: données historiques insuffisantes pour conclure sur 7 jours — Un petit échantillon asymétrique ne démontre pas un seuil individuel fiable

## 6. Découvertes manquées / sous-exploration

- occasions non exploitées : 0
- indemonstrables : 1
- relations non élevées : 0
- réexplorations pass4 : 2

## 7. Résultats A/B/C

_Jeux A/B/C par période non fournis à cet assemblage._

## 8. Comparaison d’édition

_Comparer sur le même fingerprint ; non fourni ici._

---
_Ce Markdown est autonome. Les preuves détaillées restent dans ANALYTICAL_AUDIT.json._