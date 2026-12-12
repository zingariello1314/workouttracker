import { describe, expect, it } from 'vitest';
import {
  buildCanonicalChallenges,
  buildCanonicalGtg,
  buildCanonicalTodaySession,
  buildSportCalendarMonths,
  SPORT_INTENSITY_COLORS
} from './sportDataGateway';

const SAMPLE = {
  programs: [{ id: 'p1', name: 'Cycle test', active: true, schedule: {} }],
  exerciseDisplayNames: { '1': 'Tractions', '2': 'Dips' },
  checkedExercises: {
    '2026-12-10_1': true,
    '2026-12-11_2': true
  },
  reps: {
    '2026-12-10_1': '40',
    '2026-12-11_2': '30'
  },
  dailyVariations: {
    '2026-12-12': {
      additionalExercises: [
        {
          id: 'exceptional_2026-12-12_1',
          name: 'Face pulls',
          type: 'reps',
          series: 3,
          repsPerSeries: [12, 12, 12],
          completed: false
        }
      ]
    }
  },
  enduranceData: {
    challenges: [
      {
        id: 'c1',
        name: 'Course 5k',
        type: 'ponctuel',
        status: 'active',
        activityType: 'running',
        targetDate: '2099-01-01',
        targetValue: 5,
        unit: 'km',
        progress: 2
      },
      {
        id: 'c2',
        name: 'Pompes hebdo',
        type: 'recurrent',
        status: 'active',
        activityType: 'pushups',
        targetValue: 100,
        unit: 'reps',
        progress: 40,
        lastCompletedDate: null
      }
    ],
    gtg: {
      config: {
        selectedIds: ['pullups', 'pushups'],
        protocolByExercise: {},
        perExercise: {
          pullups: { repsPerSet: 3 },
          pushups: { repsPerSet: 5 }
        }
      },
      days: {}
    }
  }
};

describe('sportDataGateway A3.2', () => {
  it('expose les couleurs d’intensité Sport', () => {
    expect(SPORT_INTENSITY_COLORS[4].bg).toBe('#7f1d1d');
    expect(SPORT_INTENSITY_COLORS[0].bg).toBe('#000000');
  });

  it('construit des mois civils avec jours numérotés', () => {
    const months = buildSportCalendarMonths(SAMPLE, {
      monthCount: 1,
      anchor: new Date('2026-12-12T12:00:00')
    });
    expect(months).toHaveLength(1);
    expect(months[0].monthIndex).toBe(11);
    const days = months[0].cells.filter((c) => c.type === 'day');
    expect(days[0].dayNum).toBe(1);
    expect(days.some((d) => d.dateStr === '2026-12-10' && d.intensity.level > 0)).toBe(true);
  });

  it('séance canonique inclut exceptionnels', () => {
    const session = buildCanonicalTodaySession(SAMPLE, '2026-12-12');
    expect(session.source).toBe('canonical-readonly');
    expect(session.exercises.some((e) => e.exceptional && e.name === 'Face pulls')).toBe(true);
  });

  it('défis canoniques mappent types auto', () => {
    const list = buildCanonicalChallenges(SAMPLE, '2026-12-12');
    expect(list.length).toBeGreaterThanOrEqual(2);
    expect(list.every((c) => c.source === 'canonical-readonly')).toBe(true);
    expect(list.find((c) => c.id === 'c2')?.mode).toBe('auto');
  });

  it('GTG canonique liste les exercices sélectionnés', () => {
    const gtg = buildCanonicalGtg(SAMPLE, '2026-12-12');
    expect(gtg.source).toBe('canonical-readonly');
    expect(gtg.exercises.map((e) => e.id).sort()).toEqual(['pullups', 'pushups']);
  });
});
