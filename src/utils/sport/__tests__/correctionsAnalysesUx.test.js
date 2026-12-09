/**
 * Mission corrections analyses + UX — cas contrôlés (Bent-Arm, jargon, prescrit≠réalisé).
 */
import { describe, expect, it } from 'vitest';
import { detectRecapMilestones } from '../recapMilestoneEngine';
import { polishCardProse } from '../editorialProseGuard';
import { applyEditorialGate } from '../recapEditorialGate';
import { reasonAboutSessionFamily } from '../structuralProgramDiscoveries';
import { describeActivityDuration } from '../recapPeriodVoice';
import { applyExerciseSetLog, syncExerciseSetLogTotalReps } from '../../exerciseSetLogUtils';
import { SET_INFERENCE_METHOD } from '../exerciseSetInference';

function catalogDay(date, exercises, totalReps) {
  const reps = exercises.reduce((s, e) => s + (e.reps || 0), 0);
  return {
    date,
    totalReps: totalReps ?? Math.max(20, reps),
    minutes: 45,
    exercises
  };
}

describe('corrections analyses UX — retour Bent-Arm / homonymes', () => {
  it('n’affirme plus 21 jours d’absence quand le même geste est enregistré le 18 novembre', () => {
    const name = 'Bent-Arm Lateral Dumbbell Raise';
    const sundays = ['2026-10-12', '2026-10-19', '2026-10-26', '2026-11-02', '2026-11-08'];
    const catalog = [
      ...sundays.map((d) => catalogDay(d, [{ id: '805924395', name, reps: 60 }])),
      catalogDay('2026-11-18', [{ id: 'dup_wed_bent', name, reps: 60 }]),
      catalogDay('2026-11-29', [{ id: '805924395', name, reps: 60 }])
    ];
    const ms = detectRecapMilestones({
      catalog,
      window: { start: '2026-11-24', end: '2026-11-30' },
      voiceKey: 'week',
      snapshot: { reps: {}, checkedExercises: {} }
    });
    const ret = ms.find((m) => m.kind === 'disc_ms_return' && /Bent-Arm/i.test(`${m.title} ${m.exerciseName}`));
    // Gap réel mouvement = 11 j. (< 14) → pas de jalon d’interruption trompeur.
    expect(ret).toBeFalsy();
  });

  it('sans séance intermédiaire homonyme, un vrai écart id-scopé reste détectable', () => {
    const name = 'Bent-Arm Lateral Dumbbell Raise';
    const sundays = ['2026-10-12', '2026-10-19', '2026-10-26', '2026-11-02', '2026-11-08'];
    const catalog = [
      ...sundays.map((d) => catalogDay(d, [{ id: '805924395', name, reps: 60 }])),
      catalogDay('2026-11-29', [{ id: '805924395', name, reps: 60 }])
    ];
    const ms = detectRecapMilestones({
      catalog,
      window: { start: '2026-11-24', end: '2026-11-30' },
      voiceKey: 'week',
      snapshot: { reps: {}, checkedExercises: {} }
    });
    const ret = ms.find((m) => m.kind === 'disc_ms_return' && /Bent-Arm/i.test(`${m.title} ${m.exerciseName}`));
    expect(ret).toBeTruthy();
    expect(ret.gap).toBe(21);
    expect(ret.prevDate).toBe('2026-11-08');
  });
});

describe('corrections analyses UX — langage humain', () => {
  it('n’émet plus Δ ni « trajectoires parallèles » après polish', () => {
    const raw = {
      title: 'Hyperextension : 2 trajectoires parallèles (~4 séances)',
      body: 'première trajectoire : 192 répétitions (total fenêtre) (réf. antérieure 144, Δ+48).'
    };
    const polished = polishCardProse(raw);
    expect(polished.title).not.toMatch(/trajectoires parallèles/i);
    expect(polished.body).not.toMatch(/Δ/);
    expect(polished.body).not.toMatch(/réf\.\s*antérieure/i);
    expect(polished.body).not.toMatch(/total fenêtre/i);
  });

  it('le gate réécrit le jargon Δ restant', () => {
    const kept = applyEditorialGate(
      [
        {
          kind: 'disc_composed_parallel_trajectories',
          title: 'Hyperextension : lecture de rythme',
          body: 'Volume 192 (réf. antérieure 144, Δ+48) total fenêtre.'
        }
      ],
      { voiceKey: 'week' }
    );
    expect(kept).toHaveLength(1);
    expect(kept[0].body).not.toMatch(/Δ/);
    expect(kept[0].body).toMatch(/de plus|période antérieure|total sur la période/i);
  });
});

describe('corrections analyses UX — comparaison de modèles', () => {
  it('ne titre plus sur les seuls noms de créneaux et distingue prescription', () => {
    const reasoned = reasonAboutSessionFamily(
      {
        left: { name: 'Street Workout + Endurance fondamentale', plannedReps: 300, plannedSets: 20 },
        right: { name: 'Street Workout + Cardio', plannedReps: 280, plannedSets: 18 },
        sharedMoves: ['name:Tractions', 'name:Dips', 'name:Pompes'],
        onlyLeft: [],
        onlyRight: [],
        redistribution: [
          { move: 'Tractions', leftReps: 40, rightReps: 50, leftSeries: '4×10', rightSeries: '5×10' }
        ],
        sharedVolume: { left: 200, right: 180 },
        complementarity: 'socle_commun_avec_variantes'
      },
      { certainty: 'high' },
      { voiceKey: 'week' }
    );
    expect(reasoned.title).toMatch(/mêmes exercices|formats différents|quasi/i);
    expect(reasoned.body).toMatch(/prescriptions, pas des réalisations|format prescrit/i);
    expect(reasoned.body).not.toMatch(/ajoute /);
  });
});

describe('corrections analyses UX — durées partielles défis', () => {
  it('signale une durée de défis partielle sans conclure à des séances longues', () => {
    const label = describeActivityDuration({
      minutes: 7,
      totalMinutes: 7,
      minutesMostlyChallenge: true,
      durationContract: { minutesMostlyChallenge: true }
    });
    expect(label).toMatch(/chronométrées sur les défis/i);
    expect(label).toMatch(/partielle/i);
  });
});

describe('corrections analyses UX — prescrit ≠ réalisé', () => {
  it('persiste 40 reps réalisées alors que la prescription est 4×15 (sans inventer de séries)', () => {
    const storageKey = '2026-11-29_805924395';
    const exercise = { id: 805924395, name: 'Bent-Arm Lateral Dumbbell Raise', series: '4x15' };
    const data = syncExerciseSetLogTotalReps(
      {
        reps: { [storageKey]: 40 },
        checkedExercises: { [storageKey]: true },
        exerciseSetLogs: {}
      },
      storageKey,
      exercise,
      40
    );
    // Contrat L1E : total-only → pas de décomposition inventée ; prescription ≠ réalisé.
    expect(Number(data.reps?.[storageKey])).toBe(40);
    expect(data.exerciseSetLogs?.[storageKey]).toBeUndefined();
    expect(40).not.toBe(60);
  });

  it('met à jour 40 → 60 sur un log manuel : total gagne, pas de redistribution silencieuse', () => {
    const storageKey = '2026-11-29_805924395';
    const exercise = { id: 805924395, series: '4x10' };
    let data = applyExerciseSetLog(
      { reps: {}, checkedExercises: { [storageKey]: true }, exerciseSetLogs: {} },
      storageKey,
      [{ reps: 10 }, { reps: 10 }, { reps: 10 }, { reps: 10 }],
      {
        inferenceMeta: {
          method: SET_INFERENCE_METHOD.MANUAL,
          confidence: 1,
          actualTotal: 40,
          setCount: 4
        }
      }
    );
    data = syncExerciseSetLogTotalReps(data, storageKey, exercise, 60);
    expect(Number(data.reps?.[storageKey])).toBe(60);
    expect(data.exerciseSetLogs?.[storageKey]).toBeUndefined();
    expect(data.supersededSetDetails?.[storageKey]?.previousSetsSum).toBe(40);
  });
});
