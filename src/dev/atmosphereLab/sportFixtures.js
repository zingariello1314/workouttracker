/**
 * Fixtures sportives isolées A3 — aucun écriture sur le profil utilisateur.
 * Formes alignées sur les contrats Momentum (séance / calendrier / défis / GTG).
 */

function daysAgo(n) {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
}

export function createAtmosphereSportFixture(seed = 'a3-lab') {
  const today = daysAgo(0);
  const days = [];
  for (let i = 89; i >= 0; i -= 1) {
    const date = daysAgo(i);
    const active = i % 3 !== 0;
    const partial = active && i % 7 === 0;
    days.push({
      date,
      status: !active ? (i % 5 === 0 ? 'rest' : 'none') : partial ? 'partial' : 'done',
      reps: active ? 40 + ((i * 7) % 80) : 0,
      sets: active ? 8 + (i % 6) : 0,
      exercises: active ? 3 + (i % 4) : 0,
      gtgReps: i % 2 === 0 ? 20 + (i % 15) : 0
    });
  }

  const session = {
    date: today,
    programId: `${seed}-program`,
    programName: 'Force A (fixture)',
    status: 'draft',
    isRestDay: false,
    progress: { done: 1, total: 4 },
    exercises: [
      {
        id: 'ex-squat',
        name: 'Squat goblet',
        variant: 'maison',
        checked: true,
        autofill: false,
        sets: [
          { reps: 10, weight: 24, done: true },
          { reps: 10, weight: 24, done: true },
          { reps: 8, weight: 28, done: false }
        ]
      },
      {
        id: 'ex-pullup',
        name: 'Tractions',
        variant: 'poids du corps',
        checked: false,
        autofill: true,
        sets: [
          { reps: 6, weight: null, done: false },
          { reps: 5, weight: null, done: false },
          { reps: 5, weight: null, done: false }
        ]
      },
      {
        id: 'ex-plank',
        name: 'Gainage',
        variant: 'isométrie',
        checked: false,
        autofill: true,
        timed: true,
        sets: [
          { reps: 40, unit: 's', weight: null, done: false },
          { reps: 40, unit: 's', weight: null, done: false }
        ]
      },
      {
        id: 'ex-row',
        name: 'Row haltère',
        variant: 'par bras',
        checked: false,
        autofill: true,
        perArm: true,
        sets: [
          { reps: 12, weight: 16, done: false },
          { reps: 12, weight: 16, done: false }
        ]
      }
    ]
  };

  const challenges = [
    {
      id: 'ch-streak',
      type: 'streak',
      title: 'Assiduité 5 jours',
      unit: 'jours',
      target: 5,
      progress: 3,
      mode: 'auto',
      status: 'active'
    },
    {
      id: 'ch-volume',
      type: 'volume_reps',
      title: '500 reps renforcement',
      unit: 'reps',
      target: 500,
      progress: 312,
      mode: 'auto',
      status: 'active'
    },
    {
      id: 'ch-manual',
      type: 'manual_check',
      title: 'Mobilité du soir',
      unit: 'sessions',
      target: 3,
      progress: 1,
      mode: 'manual',
      status: 'active'
    },
    {
      id: 'ch-done',
      type: 'weekly',
      title: '3 séances / semaine',
      unit: 'séances',
      target: 3,
      progress: 3,
      mode: 'auto',
      status: 'completed'
    }
  ];

  const gtg = {
    date: today,
    exercises: [
      {
        id: 'gtg-pushup',
        label: 'Pompes',
        plannedSlots: 6,
        doneSlots: 2,
        plannedReps: 48,
        doneReps: 16,
        nextWindow: '14:30'
      },
      {
        id: 'gtg-hang',
        label: 'Suspension',
        plannedSlots: 4,
        doneSlots: 1,
        plannedReps: 80,
        doneReps: 20,
        unit: 's',
        nextWindow: '16:00'
      }
    ]
  };

  return {
    seed,
    source: 'fixture',
    mutable: true,
    days,
    session,
    challenges,
    gtg,
    auth: { sessionAuthorized: true, canMutate: true }
  };
}

/** Agrège une fenêtre pour heatmap / stats — pure, sans IndexedDB */
export function aggregateFixturePeriod(days, { window = 'rolling-90', metric = 'reps' } = {}) {
  const list = Array.isArray(days) ? days : [];
  const slice =
    window === 'calendar-month'
      ? list.filter((d) => d.date.slice(0, 7) === daysAgo(0).slice(0, 7))
      : window === 'rolling-30'
        ? list.slice(-30)
        : list.slice(-90);

  const values = slice.map((d) => {
    if (metric === 'sets') return d.sets || 0;
    if (metric === 'exercises') return d.exercises || 0;
    if (metric === 'gtg') return d.gtgReps || 0;
    if (metric === 'activity') return d.status === 'done' || d.status === 'partial' ? 1 : 0;
    return d.reps || 0;
  });
  const max = Math.max(1, ...values);
  return {
    window,
    metric,
    days: slice.map((d, i) => ({
      ...d,
      value: values[i],
      intensity: values[i] / max
    })),
    stats: {
      activeDays: slice.filter((d) => d.status === 'done' || d.status === 'partial').length,
      totalReps: slice.reduce((a, d) => a + (d.reps || 0), 0),
      totalSets: slice.reduce((a, d) => a + (d.sets || 0), 0),
      gtgReps: slice.reduce((a, d) => a + (d.gtgReps || 0), 0)
    }
  };
}
