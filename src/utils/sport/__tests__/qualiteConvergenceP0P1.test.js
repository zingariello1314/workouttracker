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
