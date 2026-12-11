/**
 * Convergence qualité 10/12 — P0/P1 : durée partielle, 100h couverture,
 * accords, aujourd'hui historique, régularité inter-créneaux (sans fusion).
 */
import { describe, it, expect } from 'vitest';
import { describeActivityDuration } from '../recapPeriodVoice';
import { fixKnownGrammarInProse } from '../recapEditorialPolish';
import { detectRecapMilestones } from '../recapMilestoneEngine';
import { selectCollectively } from '../collectiveSelection';
import {
  assessHabitualLevelAcrossSlots,
  sessionTotalsForExerciseFromSnapshot,
  applyParallelTrajectoryComposition
} from '../parallelTrajectoryComposition';
describe('P0 — durée partielle ≠ séances longues', () => {
  it('describeActivityDuration signale les défis partiels', () => {
    const label = describeActivityDuration({
      minutes: 6,
      totalMinutes: 6,
      minutesMostlyChallenge: true,
      durationContract: { minutesMostlyChallenge: true }
    });
    expect(label).toMatch(/chronométrées sur les défis/i);
  });

  it('mécanisme volume_shape : défis partiels → pas « séances restent longues »', () => {
    // Miroir du branchement detectDiscoveries (concentrate) — fixture minimale.
    const p = {
      repsPerSession: 210,
      minutesMostlyChallenge: true,
      durationContract: { minutesMostlyChallenge: true }
    };
    const dur = describeActivityDuration(p);
    const durationUnknown = /aucune durée/i.test(dur);
    const durationPartialChallenge =
      p.durationContract?.minutesMostlyChallenge === true ||
      p.minutesMostlyChallenge === true ||
      /chronométrées sur les défis/i.test(dur);
    const concentrate =
      durationUnknown || durationPartialChallenge
        ? `Les journées actives restent chargées en répétitions (≈210 / journée). Ce qui change, c’est le nombre de journées, pas le volume moyen par journée active — ${
            durationPartialChallenge
              ? 'les minutes chronométrées sur les défis ne démontrent pas la durée de chaque séance'
              : 'aucune durée de séance comparable n’est enregistrée pour soutenir une affirmation sur la longueur'
          }`
        : `Les séances restent longues (${dur}). Ce qui change, c’est le nombre de journées, pas la durée de chacune`;
    expect(concentrate).not.toMatch(/séances restent longues/i);
    expect(concentrate).toMatch(/défis ne démontrent pas la durée/i);
  });
});

describe('P0 — 100h : couverture durée', () => {
  it('qualifie le jalon quand la majorité des séances n’ont pas de minutes', () => {
    const catalog = [];
    for (let i = 0; i < 120; i += 1) {
      const day = 1 + (i % 28);
      const month = 1 + Math.floor(i / 28);
      const date = `2025-${String(Math.min(month, 12)).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      catalog.push({
        date,
        totalReps: 100,
        minutes: i % 5 === 0 ? 55 : 0,
        exercises: [{ id: '1', name: 'Pompes', reps: 100 }]
      });
    }
    const ms = detectRecapMilestones({
      snapshot: { reps: {} },
      window: { start: '2025-01-01', end: '2026-12-10' },
      catalog,
      voiceKey: 'year'
    });
    const hours = ms.filter((m) => m.kind === 'disc_ms_hours');
    expect(hours.length).toBeGreaterThan(0);
    const sample = hours[hours.length - 1];
    expect(sample.body).not.toMatch(/cumulé séance après séance/i);
    expect(
      sample.metrics?.durationCoverageOk === true || /couverture|chronométrées/i.test(sample.body)
    ).toBe(true);
    if (sample.metrics?.durationCoverageOk === false) {
      expect(sample.title).toMatch(/seuil .* non démontré|couverture partielle|cumul chronométré partiel/i);
      expect(sample.title).not.toMatch(/^100 heures d'entraînement cumulées$/i);
      expect(sample.metrics?.operator).toBe('documentary_present');
    }
  });
});

describe('P0 — accords et tics prose', () => {
  it('corrige Hyperextension pèsent / totalisent', () => {
    expect(fixKnownGrammarInProse('Hyperextension pèsent désormais 192 reps')).toMatch(
      /Hyperextension pèse désormais/
    );
    expect(fixKnownGrammarInProse('Hyperextension totalisent 48 reps')).toMatch(
      /Hyperextension totalise/
    );
  });

  it('retire le tic de projection « répéter ce volume… »', () => {
    const t = fixKnownGrammarInProse(
      "C’est nouveau ; répéter ce volume sur les prochaines séances dira s’il structure vraiment la jambes."
    );
    expect(t).not.toMatch(/répéter ce volume sur les prochaines/i);
    expect(t).toMatch(/encore trop tôt|habitude/i);
  });
});

describe('P0 — aujourd’hui : contexte historique hors priorité', () => {
  it('démote les titres « contexte des 30 derniers jours »', () => {
    const rows = [
      {
        discovery: {
          kind: 'disc_structural_memory',
          title: "Hyperextension : contexte des 30 derniers jours (hors événement d'aujourd'hui)",
          body: 'contexte',
          informativeValue: 90,
          weights: { importance: 0.9 }
        },
        informativeValue: 90
      },
      {
        discovery: {
          kind: 'disc_rest_day',
          title: 'Repos prévu',
          body: 'aujourd’hui',
          informativeValue: 50,
          weights: { importance: 0.98 }
        },
        informativeValue: 50
      }
    ];
    const sel = selectCollectively(rows, { voiceKey: 'today', priorityBudget: 11 });
    const priTitles = (sel.priority || []).map((r) => r.discovery?.title || r.title).join(' ');
    expect(priTitles).not.toMatch(/contexte des 30/i);
    expect((sel.reserve || []).some((r) => /contexte des 30/i.test(r.discovery?.title || ''))).toBe(
      true
    );
  });
});

describe('P1 — régularité inter-créneaux sans fusion', () => {
  it('détecte 7×48 + 1×24 comme stabilité + exception', () => {
    const habitual = assessHabitualLevelAcrossSlots([
      {
        subject: 'ex:703294235',
        sessions: [
          { date: '2026-11-09', reps: 48 },
          { date: '2026-11-16', reps: 48 },
          { date: '2026-11-23', reps: 24 },
          { date: '2026-11-30', reps: 48 }
        ]
      },
      {
        subject: 'ex:1979012181',
        sessions: [
          { date: '2026-11-06', reps: 48 },
          { date: '2026-11-13', reps: 48 },
          { date: '2026-11-20', reps: 48 },
          { date: '2026-11-27', reps: 48 }
        ]
      }
    ]);
    expect(habitual.isStableWithExceptions).toBe(true);
    expect(habitual.modalLevel).toBe(48);
    expect(habitual.exceptionCount).toBe(1);
    expect(habitual.modalCount).toBe(7);
  });

  it('lit les totaux par séance depuis le snapshot sans fusionner les IDs', () => {
    const snapshot = {
      reps: {
        '2026-11-09_703294235': 48,
        '2026-11-23_703294235': 24,
        '2026-11-06_1979012181': 48,
        '2026-11-13_1979012181': 48
      }
    };
    const mon = sessionTotalsForExerciseFromSnapshot(snapshot, '703294235', {
      start: '2026-11-01',
      end: '2026-11-30'
    });
    const fri = sessionTotalsForExerciseFromSnapshot(snapshot, '1979012181', {
      start: '2026-11-01',
      end: '2026-11-30'
    });
    expect(mon.map((s) => s.reps)).toEqual([48, 24]);
    expect(fri.map((s) => s.reps)).toEqual([48, 48]);
  });

  it('compose une thèse de niveau habituel pour titres différents, IDs distincts', () => {
    const snapshot = {
      reps: {
        '2026-11-09_703294235': 48,
        '2026-11-16_703294235': 48,
        '2026-11-23_703294235': 24,
        '2026-11-30_703294235': 48,
        '2026-11-06_1979012181': 48,
        '2026-11-13_1979012181': 48,
        '2026-11-20_1979012181': 48,
        '2026-11-27_1979012181': 48
      }
    };
    const rows = [
      {
        discovery: {
          kind: 'disc_structural_memory',
          title: 'Hyperextension: 4 séances sur ces 30 jours',
          body: 'structure',
          nature: 'trajectory',
          family: 'structural_memory',
          informativeValue: 80,
          metrics: {
            exerciseId: '1979012181',
            name: 'Hyperextension',
            dates: ['2026-11-06', '2026-11-13', '2026-11-20', '2026-11-27'],
            totalReps: 192,
            sessionCount: 4
          }
        },
        informativeValue: 80
      },
      {
        discovery: {
          kind: 'disc_format_consolidation',
          title: 'Hyperextension : format 4×12 consolidé',
          body: 'format',
          nature: 'trajectory',
          family: 'format_consolidation',
          informativeValue: 78,
          metrics: {
            exerciseId: '703294235',
            name: 'Hyperextension',
            dates: ['2026-11-09', '2026-11-16', '2026-11-23', '2026-11-30'],
            totalReps: 168,
            sessionCount: 4
          }
        },
        informativeValue: 78
      }
    ];
    const applied = applyParallelTrajectoryComposition(rows, {
      voiceKey: 'month',
      window: { start: '2026-11-01', end: '2026-11-30' },
      snapshot
    });
    expect(applied.composedCount).toBeGreaterThanOrEqual(1);
    const composed = applied.rows.find(
      (r) => r.discovery?.kind === 'disc_composed_parallel_trajectories'
    );
    expect(composed).toBeTruthy();
    expect(composed.discovery.title).toMatch(/niveau habituel 48|exception/i);
    expect(composed.discovery.body).toMatch(/48|exception/i);
    expect(composed.discovery.metrics?.habitualLevel?.thesis).toBe('stable_with_exceptions');
    expect(composed.discovery.metrics?.merged).not.toBe(true);
    expect(composed.discovery.body).toMatch(/au total|créneaux/i);
    expect(composed.discovery.body).not.toMatch(/répétitions réalisées \(\d+ auparavant/i);
    const ovs = composed.discovery.metrics?.observedValues || [];
    const ids = ovs.map((v) => v.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ovs.some((v) => v.id === 'habitualModalLevel' && v.value === 48)).toBe(true);
    expect(ovs.some((v) => /^slotMeanPerSession:/.test(v.id))).toBe(true);
    expect(ovs.some((v) => /^recentReps:/.test(v.id))).toBe(false);
  });

  it('n’affirme pas une stabilité sur deux créneaux si une occurrence n’est pas chiffrée', () => {
    const snapshot = {
      reps: {
        '2026-11-27_501': 20,
        '2026-12-04_501': 20,
        '2026-12-07_501': 20
      }
    };
    const rows = [
      {
        discovery: {
          kind: 'disc_format_consolidation',
          title: 'Tractions pronation : niveau stable',
          body: 'a',
          informativeValue: 70,
          metrics: {
            exerciseId: '501',
            name: 'Tractions pronation',
            dates: ['2026-11-27', '2026-12-04', '2026-12-07'],
            totalReps: 60,
            sessionCount: 3,
            windowMeanPerSession: 20
          }
        },
        informativeValue: 70
      },
      {
        discovery: {
          kind: 'disc_structural_memory',
          title: 'Tractions pronation: contexte',
          body: 'b',
          informativeValue: 68,
          metrics: {
            exerciseId: '101',
            name: 'Tractions pronation',
            dates: [],
            sessionCount: null
          }
        },
        informativeValue: 68
      }
    ];
    const applied = applyParallelTrajectoryComposition(rows, {
      voiceKey: 'month',
      window: { start: '2026-11-01', end: '2026-12-10' },
      snapshot
    });
    const composed = applied.rows.find(
      (r) => r.discovery?.kind === 'disc_composed_parallel_trajectories'
    );
    expect(composed).toBeTruthy();
    expect(composed.discovery.title).not.toMatch(/sur les deux créneaux/i);
    expect(composed.discovery.title).toMatch(/occurrence documentée|à comparer/i);
    expect(composed.discovery.body).toMatch(/pas de volume|non chiffr|aucune stabilité commune/i);
  });
});

describe('P0 — classification underexploration', () => {
  it('ne transforme pas never_tested en executed_with_result', async () => {
    const { classifyUnderexplorationRelation } = await import(
      '../evaluation/underexplorationClassify.js'
    );
    const row = {
      relation: 'prescribed_x_realized',
      status: 'never_tested',
      abstentionReason: 'no_producer_or_trigger_in_window'
    };
    expect(classifyUnderexplorationRelation(row).status).toBe(
      'mechanism_absent_or_trigger_not_reached'
    );
    expect(classifyUnderexplorationRelation(row).status).not.toBe('executed_with_result');
  });
});

describe('Vague 2C — fidélité narration ↔ observedValues', () => {
  it('FAIL si total de fenêtre du texte ≠ slotWindowTotal (528 vs 384, 48 vs 360)', async () => {
    const { validateNarrativeAgainstObservedValues } = await import(
      '../evaluation/claimAssertionIdentity.js'
    );
    const bad = validateNarrativeAgainstObservedValues({
      title: 'Dips : deux occurrences',
      body:
        'occurrence du vendredi : total de fenêtre 528 répétitions sur 8 séances ; occurrence du lundi : total de fenêtre 48 répétitions sur 11 séances.',
      observedValues: [
        { id: 'slotWindowTotal:ex:503', value: 384, unit: 'reps_window_total' },
        { id: 'slotWindowTotal:ex:103', value: 360, unit: 'reps_window_total' }
      ]
    });
    expect(bad.ok).toBe(false);
    expect(bad.status).toBe('fail');
    expect(bad.findings.some((f) => f.kind === 'window_total_text_vs_observedValues')).toBe(true);
  });

  it('FAIL 612 vs 975 et 1187 vs 1151', async () => {
    const { validateNarrativeAgainstObservedValues } = await import(
      '../evaluation/claimAssertionIdentity.js'
    );
    expect(
      validateNarrativeAgainstObservedValues({
        body: 'occurrence : total de fenêtre 975 répétitions',
        observedValues: [{ id: 'slotWindowTotal:ex:503', value: 612 }]
      }).ok
    ).toBe(false);
    expect(
      validateNarrativeAgainstObservedValues({
        body: 'occurrence : total de fenêtre 1151 répétitions',
        observedValues: [{ id: 'slotWindowTotal:ex:103', value: 1187 }]
      }).ok
    ).toBe(false);
  });

  it('PASS vérifié quand le texte reprend les slotWindowTotal', async () => {
    const { validateNarrativeAgainstObservedValues } = await import(
      '../evaluation/claimAssertionIdentity.js'
    );
    const ok = validateNarrativeAgainstObservedValues({
      body:
        'occurrence du vendredi : total de fenêtre 384 répétitions ; occurrence du lundi : total de fenêtre 360 répétitions.',
      observedValues: [
        { id: 'slotWindowTotal:ex:503', value: 384 },
        { id: 'slotWindowTotal:ex:103', value: 360 }
      ]
    });
    expect(ok.ok).toBe(true);
    expect(ok.status).toBe('pass_verified');
  });

  it('FAIL wording « deux emplacements » si parallelCount > 2', async () => {
    const { validateNarrativeAgainstObservedValues } = await import(
      '../evaluation/claimAssertionIdentity.js'
    );
    const bad = validateNarrativeAgainstObservedValues({
      body: 'Les deux emplacements restent des historiques distincts.',
      observedValues: [{ id: 'parallelCount', value: 3 }]
    });
    expect(bad.ok).toBe(false);
    expect(bad.findings[0].kind).toBe('two_occurrence_wording_with_n_gt_2');
  });

  it('composition publie les totaux de séances, pas le fingerprint recentReps', () => {
    const snapshot = {
      reps: {
        // vendredi — 2×48 = 96
        '2026-11-07_503': 48,
        '2026-11-14_503': 48,
        // lundi — 3×40 = 120
        '2026-11-03_103': 40,
        '2026-11-10_103': 40,
        '2026-11-17_103': 40
      }
    };
    const rows = [
      {
        discovery: {
          kind: 'disc_structural_memory',
          title: 'Dips A',
          body: 'a',
          informativeValue: 80,
          metrics: {
            exerciseId: '503',
            name: 'Dips',
            dates: ['2026-11-07', '2026-11-14'],
            // fingerprint trompeur (style Vague 2B)
            recentReps: 528,
            prevReps: 447,
            totalReps: 528,
            sessionCount: 2
          }
        },
        informativeValue: 80
      },
      {
        discovery: {
          kind: 'disc_format_consolidation',
          title: 'Dips B',
          body: 'b',
          informativeValue: 78,
          metrics: {
            exerciseId: '103',
            name: 'Dips',
            dates: ['2026-11-03', '2026-11-10', '2026-11-17'],
            recentReps: 48,
            prevReps: 42,
            totalReps: 48,
            sessionCount: 3
          }
        },
        informativeValue: 78
      }
    ];
    const applied = applyParallelTrajectoryComposition(rows, {
      voiceKey: 'quarter',
      window: { start: '2026-09-10', end: '2026-12-10' },
      snapshot
    });
    const composed = applied.rows.find(
      (r) => r.discovery?.kind === 'disc_composed_parallel_trajectories'
    );
    expect(composed).toBeTruthy();
    const body = composed.discovery.body || '';
    expect(body).not.toMatch(/total de fenêtre 528/);
    expect(body).not.toMatch(/total de fenêtre 48/);
    expect(body).toMatch(/total de fenêtre 96|96 répétitions/);
    expect(body).toMatch(/total de fenêtre 120|120 répétitions/);
    expect(body).not.toMatch(/Chacun progresse par rapport à sa propre période antérieure/);
    const ovs = composed.discovery.metrics?.observedValues || [];
    expect(ovs.some((v) => v.id === 'slotWindowTotal:ex:503' && v.value === 96)).toBe(true);
    expect(ovs.some((v) => v.id === 'slotWindowTotal:ex:103' && v.value === 120)).toBe(true);
    expect(composed.discovery.metrics?.narrativeAuthority).toBe('slot_session_totals');
  });

  it('3 occurrences : pas de « deux emplacements » ni paires globales implicites', () => {
    const snapshot = {
      reps: {
        '2026-06-02_1': 36,
        '2026-07-02_1': 36,
        '2026-08-02_1': 36,
        '2026-09-02_1': 36,
        '2026-10-02_1': 36,
        '2026-11-02_1': 36,
        '2026-06-03_2': 36,
        '2026-07-03_2': 36,
        '2026-08-03_2': 36,
        '2026-09-03_2': 36,
        '2026-10-03_2': 36,
        '2026-11-03_2': 36,
        '2026-06-04_3': 36,
        '2026-07-04_3': 36,
        '2026-08-04_3': 36,
        '2026-09-04_3': 36,
        '2026-10-04_3': 36,
        '2026-11-04_3': 36,
        '2026-11-11_3': 36,
        '2026-11-18_3': 36,
        '2026-11-25_3': 36,
        '2026-12-02_3': 36,
        '2026-12-08_3': 36
      }
    };
    const mk = (id, dates, iv) => ({
      discovery: {
        kind: 'disc_structural_memory',
        title: `Curl marteau ${id}`,
        body: 'x',
        informativeValue: iv,
        metrics: {
          exerciseId: id,
          name: 'Curl marteau',
          dates,
          sessionCount: dates.length,
          totalReps: dates.length * 36
        }
      },
      informativeValue: iv
    });
    const applied = applyParallelTrajectoryComposition(
      [
        mk('1', ['2026-06-02', '2026-07-02', '2026-08-02', '2026-09-02', '2026-10-02', '2026-11-02'], 80),
        mk('2', ['2026-06-03', '2026-07-03', '2026-08-03', '2026-09-03', '2026-10-03', '2026-11-03'], 78),
        mk(
          '3',
          [
            '2026-06-04',
            '2026-07-04',
            '2026-08-04',
            '2026-09-04',
            '2026-10-04',
            '2026-11-04',
            '2026-11-11',
            '2026-11-18',
            '2026-11-25',
            '2026-12-02',
            '2026-12-08'
          ],
          76
        )
      ],
      {
        voiceKey: 'half',
        window: { start: '2026-06-11', end: '2026-12-10' },
        snapshot
      }
    );
    const composed = applied.rows.find(
      (r) => r.discovery?.kind === 'disc_composed_parallel_trajectories'
    );
    expect(composed).toBeTruthy();
    expect(composed.discovery.metrics?.observedValues?.find((v) => v.id === 'parallelCount')?.value).toBe(
      3
    );
    expect(composed.discovery.body).not.toMatch(/Les deux emplacements restent/);
    expect(composed.discovery.body).toMatch(/3 occurrences|ces 3 occurrences/i);
    expect(composed.discovery.body).toMatch(/sous-comparaisons|aucune équivalence/i);
    // Portée temporelle : obs commence avant publication
    expect(composed.discovery.body).toMatch(/Fenêtre d’observation|contexte historique/i);
  });
});
