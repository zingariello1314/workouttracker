# Rapport d’audit IA — P8 — Recalcul dynamique & dépendances

Mode : **concise** · Généré : 2026-12-09T00:08:17.979Z · Fuseau : Europe/Paris (réf. calendrier)

## 1. Identification du run

- Édition : `audit=normalized-export-v13;claim=assertion-population-v4;classification=modality-authority-v1;coherence=inter-horizon-v4;collectiveReturn=session-episode-ledger-v7;composition=metric-population-v2;consolidation=narrative-coherence-v4;duration=paired-density-v3;editorial=p8-open-v3;facts=shared-facts-v2;fingerprint=multi-source-v5;gtg=classic-exclusive-v1;hierarchy=graph-before-publish-v1;identity=discovery-occurrence-v1;matching=session-slot-v3;memory=publication-registry-v1;narrativeAuthority=thesis-composition-v2;observability=reasoning-trace-v3;p7=human-language-closure-v5.2;p8=recap-listener-closure-prep-v3;populations=canonical-populations-v2;program=structural-context-v4;programReasoning=variant-mix-direction-v3;review=collective-pass4-v13;scope=short-window-anchor-v1;selection=consultable-reserve-v2;sleep=association-prose-v5;stimulus=challenge-unknown-v1;streak=window-range-v1;temporal=calendar-paris-v1`
- Fingerprint snapshot : `ecc502e6`
- Provenance export 8 périodes : `momentum.analysisEightPeriodExport.v1`
- DOM : non observé

## 2. Synthèse des huit horizons

- **today** · prio 6 · réserve 9 · accessible 15 · registre 15 · publié 15 · countGap 0 · reconciledStrict true · provenance computed_not_rendered
- **7d** · prio 11 · réserve 35 · accessible 46 · registre 46 · publié 46 · countGap 0 · reconciledStrict true · provenance published_rendered
- **30d** · prio 11 · réserve 79 · accessible 90 · registre 90 · publié 90 · countGap 0 · reconciledStrict true · provenance published_cache
- **3m** · prio 11 · réserve 92 · accessible 103 · registre 103 · publié 103 · countGap 0 · reconciledStrict true · provenance computed_not_rendered
- **6m** · prio 11 · réserve 100 · accessible 111 · registre 111 · publié 111 · countGap 0 · reconciledStrict true · provenance computed_not_rendered
- **1y** · prio 11 · réserve 104 · accessible 115 · registre 115 · publié 115 · countGap 0 · reconciledStrict true · provenance computed_not_rendered
- **2y** · prio 11 · réserve 100 · accessible 111 · registre 111 · publié 111 · countGap 0 · reconciledStrict true · provenance computed_not_rendered
- **all** · prio 11 · réserve 101 · accessible 112 · registre 112 · publié 112 · countGap 0 · reconciledStrict true · provenance computed_not_rendered

## 3. Analyses prioritaires (période courante)

### 1. Le 6 décembre 2026 porte une grande part de ces 7 jours

- id: `disc_th_concentration_now|dates:6 décembre 2026|fact:peak|6 décembre 2026|7d|aspect:default`
- kind: `disc_th_concentration_now`
- rôle: priority
- population: —
- limites: —

**Corps**

Le 6 décembre 2026 concentre 232 répétitions, soit 45,8 % des 506 répétitions de ces 7 jours. Les exercices de ce jour: 48 Développé couché incliné aux haltères, 40 Pompes inclinées, 36 Curl assis dos calé, 36 Curl marteau. Cela décrit la répartition de cette fenêtre.

**Preuve affichée**

concentration

**Valeurs observées**

```json
[
  {
    "id": "totalReps",
    "value": 506,
    "unit": "reps"
  },
  {
    "id": "sharePct",
    "value": 45.8,
    "unit": "percent"
  },
  {
    "id": "peakReps",
    "value": 232,
    "unit": "reps"
  },
  {
    "id": "totalRepsSleep",
    "value": 506,
    "unit": "reps"
  },
  {
    "id": "peakReps",
    "value": 232,
    "unit": "reps"
  },
  {
    "id": "sharePct",
    "value": 45.8,
    "unit": "percent"
  },
  {
    "id": "windowReps",
    "value": 506,
    "unit": "reps"
  }
]
```

### 2. Peu de journées portent le volume

- id: `disc_volume_shape|dates:2026-12-04,2026-12-06,2026-12-07|dates:2026-12-04,2026-12-06,2026-12-07|aspect:default`
- kind: `disc_volume_shape`
- rôle: priority
- population: —
- limites: —

**Corps**

3 séances, 506 répétitions et aucune durée de séance de renforcement enregistrée sur cette fenêtre (d’autres durées peuvent exister hors de cette population), soit environ 169 répétitions par séance. Sur les journées déjà écoulées, le rythme annualisé (3 séances/semaine) est sous ton habitude de 3,8 — comparaison provisoire tant que la fenêtre n’est pas clôturée. Ces 7 jours portent 8,4 % des 6 028 reps des 30 derniers jours: la semaine ne résume pas le mois.

**Preuve affichée**

—

**Valeurs observées**

```json
[
  {
    "id": "totalReps",
    "value": 506,
    "unit": "reps"
  },
  {
    "id": "activeDaysNow",
    "value": 3,
    "unit": "days"
  },
  {
    "id": "totalRepsSleep",
    "value": 506,
    "unit": "reps"
  }
]
```

### 3. Une nuit plus longue que ton niveau récent

- id: `disc_sleep_night|period:global|ep:na|aspect:default|t:une nuit plus longue que ton niveau récent|e:2026-12-06 · 9 h 08 vs 7 h 36 · `
- kind: `disc_sleep_night`
- rôle: priority
- population: —
- limites: association_not_causation

**Corps**

La nuit du 6 décembre 2026, tu as dormi 9 h 08, contre 7 h 36 de moyenne sur tes 7 dernières nuits. L'écart est de 92 minutes. L'architecture: 27 min de sommeil profond, 1 h 32 de REM, 7 h 09 de sommeil léger. Association descriptive observée: ce n’est pas une preuve que le sommeil cause le volume ou la performance.

**Preuve affichée**

2026-12-06 · 9 h 08 vs 7 h 36 · 7 nuits

**Valeurs observées**

```json
[
  {
    "id": "sleepHours",
    "value": 9.13,
    "unit": "hours"
  }
]
```

### 4. Biceps portent une part nette de ces 7 jours

- id: `disc_th_composition_now|period:global|fact:composition|biceps|7d|aspect:default`
- kind: `disc_th_composition_now`
- rôle: priority
- population: —
- limites: —

**Corps**

151 des 506 répétitions concernent biceps, soit 29,8 %. Derrière, dos pèsent 143 répétitions. Ce chiffre décrit où va le volume de ces 7 jours.

**Preuve affichée**

composition

**Valeurs observées**

```json
[
  {
    "id": "totalReps",
    "value": 506,
    "unit": "reps"
  },
  {
    "id": "sharePct",
    "value": 29.841897233201582,
    "unit": "percent"
  },
  {
    "id": "totalRepsSleep",
    "value": 506,
    "unit": "reps"
  },
  {
    "id": "leadReps",
    "value": 151,
    "unit": "reps"
  },
  {
    "id": "windowReps",
    "value": 506,
    "unit": "reps"
  },
  {
    "id": "sharePct",
    "value": 29.841897233201582,
    "unit": "percent"
  },
  {
    "id": "secondReps",
    "value": 143,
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

Les 48 tractions australiennes — prise pronation ces 7 jours représentent environ 33,3 % de tout ton volume de 30 jours sur ce mouvement (144 reps). Les 48 développé couché incliné aux haltères ces 7 jours représentent environ 33,3 % de tout ton volume de 30 jours sur ce mouvement (144 reps). Les 40 pompes inclinées ces 7 jours représentent environ 33,3 % de tout ton volume de 30 jours sur ce mouvement (120 reps). Tractions australiennes — prise pronation, développé couché incliné aux haltères, pompes inclinées totalisent 136 répétitions sur 7 jours — environ 33,3 % de leur propre volume sur 30 jours (136 / 408 reps de ces mouvements sur 30 jours). Sur le même calendrier, 7 jours ne portent qu’environ 8,4 % du volume total de 30 jours (506 / 6 028 reps totales). Rapport des parts ≈3,97×: ces mouvements sont surreprésentés ici par rapport à leur historique, sans que les deux pourcentages partagent le même dénominateur — pas une preuve que tout le volume de 7 jours soit atypique. Lecture limitée à Tractions australiennes — prise pronation, développé couché incliné aux haltères, pompes inclinées — pas une généralisation à tout le volume de ces 7 jours.

**Preuve affichée**

Tractions australiennes — prise pronation 33,3 % · Développé couché incliné aux haltères 33,3 % · Pompes inclinées 33,3 %

**Valeurs observées**

```json
[
  {
    "id": "totalReps",
    "value": 506,
    "unit": "reps"
  },
  {
    "id": "ratio",
    "value": 3.971014492753623,
    "unit": "ratio"
  },
  {
    "id": "totalRepsSleep",
    "value": 506,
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

Pompes pseudo-planche compte 0 répétitions dans ces 7 jours. Le contexte des 30 jours place cette part à 17,9 % de ton tronc, contre 36 reps (4,4 % de ton tronc) sur les 30 jours d'avant. La comparaison longue n'est pas l'événement de la semaine. Ce n'est plus une séance isolée; répéter ce volume sur les prochaines séances dira s'il structure vraiment la tronc. Prescriptions documentées du programme actuel — Pectoraux / Triceps / Épaules: 3×12; triceps- Épaules: 3×10. Une baisse de répétitions peut donc refléter le passage d’une variante à l’autre, sans démontrer un recul de capacité. Sans appariement séance↔créneau ni série de volumes par variante, les hypothèses restent ouvertes.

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

### 7. Ces 7 jours: moins de répétitions par journée entraînée que sur Les 30 jours d'avant

- id: `disc_th_rhythm_trajectory|period:activity|fact:rate|7d|Les 30 jours d'avant|aspect:default`
- kind: `disc_th_rhythm_trajectory`
- rôle: priority
- population: —
- limites: —

**Corps**

Sur ces 7 jours, chaque journée de renforcement totalise environ 169 répétitions (3 journées), contre environ 370 sur Les 30 jours d'avant (17 journées). C’est une comparaison de volume moyen par journée active — pas un total brut de périodes de longueurs différentes, ni une preuve que tu t’entraînes moins souvent.

**Preuve affichée**

rhythm

**Valeurs observées**

```json
[
  {
    "id": "vsPriorPct",
    "value": -54.39991518235793,
    "unit": "percent"
  },
  {
    "id": "repsPerSessionNow",
    "value": 168.66666666666666,
    "unit": "reps"
  },
  {
    "id": "repsPerSessionThen",
    "value": 369.88235294117646,
    "unit": "reps"
  },
  {
    "id": "activeDaysNow",
    "value": 3,
    "unit": "days"
  },
  {
    "id": "activeDaysThen",
    "value": 17,
    "unit": "days"
  },
  {
    "id": "repsPerSessionNow",
    "value": 168.66666666666666,
    "unit": "reps"
  },
  {
    "id": "repsPerSessionThen",
    "value": 369.88235294117646,
    "unit": "reps"
  },
  {
    "id": "strengthDaysNow",
    "value": 3,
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

Sur deux fenêtres comparables de 3+ jours d’activité (26 novembre 2026→2 décembre 2026 puis 3 décembre 2026→9 décembre 2026), les jours d’exposition primaire aux triceps passent de 6 à 1 (soit 5 de moins). Les reps mono associées vont de 338 à 0 (soit 338 de moins). Il s’agit de jours enregistrés avec exposition, pas d’une preuve de hausse ou baisse de stimulation musculaire.

**Preuve affichée**

triceps 6→1 j · mono 338→0 · cmp=solid

**Valeurs observées**

```json
[
  {
    "id": "daysW",
    "value": 1,
    "unit": "days"
  },
  {
    "id": "daysC",
    "value": 6,
    "unit": "days"
  },
  {
    "id": "deltaDays",
    "value": -5,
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

Deux modèles de séance du programme sont apparentées: ils partagent 8 mouvements documentés (identifiants / libellés d’exercices), indépendamment des noms libres « Street Workout + Endurance fondamentale » et « Street Workout + Cardio ». Le modèle « Street Workout + Endurance fondamentale » comporte en plus tractions australiennes prise large pronation, pompes inclinees; le modèle « Street Workout + Cardio » comporte en plus tractions australiennes prise pronation. Le volume prescrit diffère: 384 répétitions prévues sur le premier modèle contre 359 sur le second (32 vs 32 séries). Ce sont des prescriptions, pas des réalisations. Sur le socle commun, la prescription n'est pas identique: tractions australiennes — prise serrée supination (3×15 → 3×10); pompes déclinées (3×12 → 5×10). Les deux modèles conservent une structure apparentée tout en redistribuant le travail prévu. Sur les mouvements communs seuls, le volume prescrit se répartit environ 50,1 % / 50 % entre les deux modèles. Cette lecture décrit la structure programmée actuelle, pas encore sa réalisation sur la période. Les noms de créneaux restent des repères secondaires.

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
4. `disc_sleep_architecture|period:global|ep:na|aspect:default|t:la continuité du sommeil accompagne tes journées|e:8 h 48 vs 7 h 48 de sommeil · 1 ` — La continuité du sommeil accompagne tes journées à fort volume (disc_sleep_architecture)
5. `disc_stimulus_mix|period:activity|ep:na|aspect:default` — La structure du travail de ces 7 jours se lit dans les parts classifiables (disc_stimulus_mix)
6. `disc_steps_level|period:global|ep:na|aspect:default|t:les pas de ces 7 jours sont au-dessus de ton niv|e:8 496 vs 5 757 pas` — Les pas de ces 7 jours sont au-dessus de ton niveau des 30 jours d'avant (disc_steps_level)
7. `disc_exercise_base|period:global|ep:na|aspect:default|t:le socle hebdomadaire n’est pas le même que ce q|e:Hyperextension 48 · Tractions au` — Le socle hebdomadaire n’est pas le même que ce qui structure une séance (disc_exercise_base)
8. `disc_th_repertoire_journey|ex:complementary_endurance_pushups|fact:exit|pompes endurance (complémentaire)|7d|aspect:default` — Pompes endurance (complémentaire): aucune répétition enregistrée sur cette fenêtre (disc_th_repertoire_journey)
9. `disc_th_pushPull_journey|period:activity|fact:pushPull|7d|pull|aspect:default` — Le haut du corps travaille surtout en tirage (disc_th_pushPull_journey)
10. `disc_program_family_volume_decomposition|period:global|ep:na|aspect:default|t:la baisse de volume se lit dans la composition d|e:Principales contributions
Pector` — La baisse de volume se lit dans la composition des familles de séances (disc_program_family_volume_decomposition)
11. `disc_program_practice|dates:2026-12-08|dates:2026-12-08|aspect:default` — Le programme prouvé et la séance réalisée ne se confondent pas (disc_program_practice)
12. `disc_ratio_structure|period:global|ep:na|aspect:default|t:la structure de ces 7 jours se lit dans les rati|e:poussée/tirage 29,2 % / 61,4 % ·` — La structure de ces 7 jours se lit dans les ratios, pas seulement dans le total (disc_ratio_structure)
13. `disc_repertoire|period:global|ep:na|aspect:default|t:tes mouvements de référence commencent à dispose|e:Tractions australiennes — prise ` — Tes mouvements de référence commencent à disposer d’un historique assez fourni (disc_repertoire)
14. `disc_format_consolidation|ex:503|gap:2026-12-04|null|higher_level_consolidation` — Dips: un niveau plus haut se répète (disc_format_consolidation)
15. `disc_muscle_movement_structure|period:global|win:2026-12-03:2026-12-09|aspect:default` — Volume mono: dominante tirage (disc_muscle_movement_structure)
16. `disc_freq_continuity|period:global|ep:na|aspect:default|t:ces 7 jours s'inscrivent dans une pratique déjà |e:19/30 j. · 3/7 j.` — Ces 7 jours s'inscrivent dans une pratique déjà documentée (disc_freq_continuity)
17. `disc_quarter_profile|period:global|ep:na|aspect:default|t:ton entraînement actuel n'est pas seulement plus|e:trimestre 15 243 reps` — Ton entraînement actuel n'est pas seulement plus ou moins volumineux: il devient identifiable par son profil (disc_quarter_profile)
18. `disc_vs_habit|ex:703294235|dates:2026-09-28,2026-10-12,2026-10-19,2026-10-26,2026-11-02,2026-11-09,2026-11-16,2026-11-23,2026-11-30,2026-12-07|aspect:default` — Hyperextension: ces 7 jours sont en retrait de ton niveau habituel (disc_vs_habit)
19. `session_work_comparison|dates:2026-12-04,2026-12-06|dates:2026-12-04,2026-12-06|aspect:default` — Deux séances de la fenêtre n’ont pas la même nature de travail (session_work_comparison)
20. `disc_family_fade|name:tractions australiennes — prise large pronation|dates:2026-10-12,2026-10-19,2026-10-26,2026-11-02|aspect:default` — Tractions australiennes — prise large pronation s'efface de ta tirage (disc_family_fade)
21. `disc_kcal_profile|period:global|ep:na|aspect:default|t:les kcal actives journalières ne mesurent pas la|e:2 352 kcal · aucune durée de séa` — Les kcal actives journalières ne mesurent pas la séance (disc_kcal_profile)
22. `disc_muscle_reorient|period:global|ep:na|aspect:default|t:la part attribuée aux dos de ces 7 jours ressort|e:dos 143 sur la période, 785 sur ` — La part attribuée aux dos de ces 7 jours ressort face aux 30 derniers jours (disc_muscle_reorient)
23. `disc_muscle_now|period:global|ep:na|aspect:default|t:les biceps portent 29,8 % du volume de ces 7 jou|e:4 groupes · 479 reps attribuées ` — Les biceps portent 29,8 % du volume de ces 7 jours (disc_muscle_now)
24. `disc_muscle_share_shift|grp:biceps|ep:na|aspect:default` — La part attribuée aux biceps a augmenté plus vite que le volume global (disc_muscle_share_shift)
25. `disc_no_running|period:global|ep:na|aspect:default|t:aucune course n’est enregistrée ces 7 jours|e:0 km course enregistrée` — Aucune course n’est enregistrée ces 7 jours (disc_no_running)
26. `disc_format_consolidation|ex:1993865426|gap:2026-12-07|null|historical_maintenance` — Le répertoire tient le même niveau (disc_repertoire_stability)
27. `disc_plan_data_insufficient|period:global|ep:na|aspect:default|t:suivi de plan : preuve historique indisponible|e:aucun jour de plan figé · 0 jour` — Suivi de plan: preuve historique indisponible (disc_plan_data_insufficient)
28. `disc_muscle_ledger_limits|period:global|win:2026-12-03:2026-12-09|aspect:default` — Limites du compte musculaire sur cette fenêtre (disc_muscle_ledger_limits)
29. `disc_program_revision_journal_limit|period:global|ep:na|aspect:default|t:historique de révisions de programme indisponibl|e:journal_absent` — Historique de révisions de programme indisponible (disc_program_revision_journal_limit)
30. `disc_sleep_volume_abstain|period:global|ep:na|aspect:default|t:sommeil et volume : données historiques insuffis|e:nHigh=10 · nLow=4 · sample=recen` — Sommeil et volume: données historiques insuffisantes pour conclure sur 7 jours (disc_sleep_volume_abstain)
31. `disc_sleep_assoc|period:global|ep:na|aspect:default|t:autour de 7 h 30, les journées fortes et les jou|e:11/12 ≥ 300 · 5/11 < 250` — Autour de 7 h 30, les journées fortes et les journées courtes ne se répartissent pas pareil (disc_sleep_assoc)
32. `disc_sleep_family|period:global|ep:na|aspect:default|t:après une nuit courte, poussée et tirage ne cons|e:poussée 65,0 % · tirage 102,9 %` — Après une nuit courte, poussée et tirage ne conservent pas le même volume relatif (disc_sleep_family)
33. `disc_sleep_zones|period:global|ep:na|aspect:default|t:cette semaine sépare deux zones de sommeil|e:≥ 8 h n=17 · < 7 h 30 n=6` — Cette semaine sépare deux zones de sommeil (disc_sleep_zones)
34. `disc_sleep_quarter|period:global|ep:na|aspect:default|t:les journées à fort volume suivent plus souvent |e:11/12 journées ≥ 300 reps après ` — Les journées à fort volume suivent plus souvent de longues nuits (disc_sleep_quarter)
35. `disc_sleep_rhythm_obs|period:global|ep:na|aspect:default|t:observation : le 3 décembre 2026, coucher à 6 h |e:1 nuit` — Observation: le 3 décembre 2026, coucher à 6 h 38, lever à 13 h 12, soit environ 6 h 34 (disc_sleep_rhythm_obs)

## 5. Anomalies

### Lexical / éditorial (2 findings)
- [technical_leak] Le haut du corps travaille surtout en tirage — pushPull
- [overclaim] Sommeil et volume: données historiques insuffisantes pour conclure sur 7 jours — Un petit échantillon asymétrique ne démontre pas un seuil individuel fiable

## 6. Découvertes manquées / sous-exploration

- occasions non exploitées : 0
- indemonstrables : 1
- relations non élevées : 0
- réexplorations pass4 : 0

## 7. Résultats A/B/C

_Jeux A/B/C par période non fournis à cet assemblage._

## 8. Comparaison d’édition

_Comparer sur le même fingerprint ; non fourni ici._

---
_Ce Markdown est autonome. Les preuves détaillées restent dans ANALYTICAL_AUDIT.json._