# Rapport synthétique d’évaluation P6

Assemblé : 2026-12-09T00:08:17.959Z
Édition live : `audit=normalized-export-v13;claim=assertion-population-v4;classification=modality-authority-v1;coherence=inter-horizon-v4;collectiveReturn=session-episode-ledger-v7;composition=metric-population-v2;consolidation=narrative-coherence-v4;duration=paired-density-v3;editorial=p8-open-v3;facts=shared-facts-v2;fingerprint=multi-source-v5;gtg=classic-exclusive-v1;hierarchy=graph-before-publish-v1;identity=discovery-occurrence-v1;matching=session-slot-v3;memory=publication-registry-v1;narrativeAuthority=thesis-composition-v2;observability=reasoning-trace-v3;p7=human-language-closure-v5.2;p8=recap-listener-closure-prep-v3;populations=canonical-populations-v2;program=structural-context-v4;programReasoning=variant-mix-direction-v3;review=collective-pass4-v13;scope=short-window-anchor-v1;selection=consultable-reserve-v2;sleep=association-prose-v5;stimulus=challenge-unknown-v1;streak=window-range-v1;temporal=calendar-paris-v1`
Fingerprint live : `{"version":5,"repKeys":877,"checkedKeys":883,"weightKeys":620,"setLogKeys":668,"durationKeys":0,"gtgSyncDays":6,"challengeKeys":1,"programId":"default-program","garminSleepDays":414,"nameMapSize":119,"nameMapDigest":"a51a5bdf","totalReps":37395,"digest":"ecc502e6","firstRepKey":"2026-01-05_101","lastRepKey":"2026-12-07_703294235","sources":{"weightsField":"exerciseWeights","setLogsField":"exerciseSetLogs","gtgField":"enduranceData.gtg","programField":"context.activeProgram","garminField":"garmin.dailyMetrics","nameMapField":"context.nameMap"}}`

## Artefacts
- `AUDIT_IA.md` — **included** (assembled) — Markdown autonome pour évaluateur extérieur
- `AUDIT_IA_concise.md` — **included** (assembled)
- `ANALYTICAL_AUDIT.json` — **included** (assembled) — schema+integrity · cards=703 · claims=703 · candidates=1495 · schemaOk=true · integrityOk=false
- `ANALYTICAL_AUDIT.validation.json` — **included** (assembled)
- `ANALYTICAL_REASONING_TRACE.json` — **included** (assembled) — schema momentum.analyticalReasoningTrace.v1 · conclusions=887
- `eight-periods/eight-periods.json` — **included** (live_export)
- `eight-periods/analyses-report.md` — **included** (live_export)
- `comparisons/7d_vs_30d.json` — **included** (live_export)
- `comparisons/6m_vs_1y.json` — **included** (live_export)
- `comparisons/1y_vs_2y.json` — **included** (live_export)
- `comparisons/2y_vs_all.json` — **included** (live_export)
- `evaluation/p6-replay.json` — **missing** — absent. Lancer: set P4_REPLAY=1&& npx vitest run src/utils/sport/__tests__/p6Mission5BisReplay.test.js puis coller artifacts/analysis-eval/browser-bridge/eval-archive-inject.json via le bouton « Charger artefacts rejeu ».
- `evaluation/p6-replay-v3-baseline.json` — **missing** — baseline v3 absente du bridge — fichier local artifacts/analysis-eval/baselines/…
- `evaluation/comparison-v3-v4.json` — **missing** — comparaison v3/v4 absente — générée par le rejeu Mission 5 bis
- `evaluation/qualitative-blind-pack.json` — **missing** — paquet qualitatif aveugle absent
- `evaluation/qualitative-blind-key.json` — **missing** — clé absente
- `evaluation/game-A.json` — **included** (localStorage)
- `evaluation/game-B.json` — **included** (localStorage) — aucune comparaison humaine à l’aveugle dans cet artefact
- `evaluation/game-C.json` — **included** (localStorage)
- `evaluation/live/game-A.json` — **included** (live_insights_snapshot) — calculé à l’export depuis les insights de la session ; ce n’est pas un rejeu vitest
- `evaluation/live/game-B.json` — **included** (live_insights_snapshot) — aucune comparaison humaine à l’aveugle n’a été effectuée
- `evaluation/live/game-C.json` — **included** (live_insights_snapshot)
- `evaluation/live/games-by-period.json` — **missing** — jeux par horizon absents — disponibles après rejeu Mission 5 bis
- `replay/LIVE_INPUTS.json` — **included** (live_snapshot_read_only) — digest=ecc502e6 · reproductibilité=reproductible_si_sources_completes · séparés des résultats observés
- `evaluation/dom-eight-periods.json` — **missing** — DOM NON_OBSERVÉ — lancer « Vérifier les 8 périodes (DOM) » puis ré-exporter le dossier complet (réutilise __momentumLastDomVerify)
- `evaluation/publication-reconciliation.json` — **included** (live_export)
- `evaluation/selection-dispositions.json` — **included** (live_export)

## Avertissements
- ANALYTICAL_AUDIT integrity: card_claim_divergence:disc_pending_context|period:global|ep:na|aspect:default|t:en attendant la séance, ta semaine récente a déj|e:4 séances · 506 reps
- evaluation/p6-replay.json: indisponible
- evaluation/p6-replay-v3-baseline.json: indisponible
- evaluation/comparison-v3-v4.json: indisponible
- evaluation/qualitative-blind-pack.json: indisponible
- evaluation/qualitative-blind-key.json: indisponible
- evaluation/live/games-by-period.json: indisponible
- evaluation/dom-eight-periods.json: indisponible

## Synthèse live A/B/C
- A : PASS
- B : PASS (aveugle humain : non)
- C : FAIL

> Aucune comparaison humaine à l’aveugle n’a été réalisée dans cet export.

## Synthèse archivée (si présente)
# Synthèse d’évaluation P6 (jeux A/B/C)

Exécuté : 2026-12-06T20:03:55.780Z
Édition : `audit=normalized-export-v13;claim=assertion-population-v4;classification=modality-authority-v1;coherence=inter-horizon-v4;collectiveReturn=session-episode-ledger-v7;composition=metric-population-v2;consolidation=narrative-coherence-v4;duration=paired-density-v3;editorial=p8-open-v3;facts=shared-facts-v2;fingerprint=multi-source-v5;gtg=classic-exclusive-v1;hierarchy=graph-before-publish-v1;identity=discovery-occurrence-v1;matching=session-slot-v3;memory=publication-registry-v1;narrativeAuthority=thesis-composition-v2;observability=reasoning-trace-v3;p7=human-language-closure-v5.2;p8=recap-listener-closure-prep-v3;populations=canonical-populations-v2;program=structural-context-v4;programReasoning=variant-mix-direction-v3;review=collective-pass4-v13;scope=short-window-anchor-v1;selection=consultable-reserve-v2;sleep=association-prose-v5;stimulus=challenge-unknown-v1;streak=window-range-v1;temporal=calendar-paris-v1`

- Jeu A : PASS
- Jeu B : PASS (références synthétiques ; aveugle humain : non)
- Jeu C : FAIL

> Aucune comparaison humaine à l’aveugle n’a été réalisée dans cette exécution.


## Rejeu
Absent du navigateur. Générer hors UI : `P4_REPLAY=1 npx vitest run src/utils/sport/__tests__/p4IdentityReplay.test.js` → `artifacts/analysis-eval/replays/`.

## DOM
Toute preuve DOM absente est marquée non vérifiée. Aucune validation DOM n’est fabriquée.

## Comparaison humaine à l’aveugle
**Non effectuée** dans cet assemblage.