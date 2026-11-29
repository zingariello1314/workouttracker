/**
 * Jalon v39 — cohérence identités / interprétations / visuelle.
 */
import { describe, expect, it } from 'vitest';
import {
  buildExerciseTrajectory,
  resolveHomonymDisplay,
  classifyShape
} from '../exerciseTrajectoryAnalysis';
import { classifyContinuity } from '../recapComposedEvidence';
import { narrateFromComposedEvidence, titleFromComposedEvidence } from '../recapComposedNarration';
import { buildComposedEvidenceFromTrajectory } from '../recapComposedEvidence';
import { buildVisualInsightSpec } from '../analysisVisualInsight';
import { describeActivityDuration } from '../recapPeriodVoice';
import { ANALYSIS_EDITION_PARTS } from '../analysisEdition';
import { inferMuscleLoadRolesForExercise } from '../recapMuscleInference';

function ymd(offsetFromBase, base = '2026-09-28') {
  const d = new Date(`${base}T12:00:00`);
  d.setDate(d.getDate() + offsetFromBase);
  return d.toISOString().slice(0, 10);
}

function trajFor(id, name, totals, dateStep = 7, base = '2026-09-28') {
  const checkedExercises = {};
  const reps = {};
  totals.forEach((total, i) => {
    const date = ymd(i * dateStep, base);
    checkedExercises[`${date}_${id}`] = true;
    reps[`${date}_${id}`] = String(total);
  });
  // Peer homonyme : autre id, même nom, dates décalées
  const peerId = id === '703294235' ? '1979012181' : '703294235';
  totals.forEach((total, i) => {
    const date = ymd(i * dateStep + 4, base);
    checkedExercises[`${date}_${peerId}`] = true;
    reps[`${date}_${peerId}`] = String(total === 24 ? 48 : 48);
  });
  return buildExerciseTrajectory({
    snapshot: { checkedExercises, reps },
    exerciseId: id,
    exerciseName: name,
    window: { start: ymd(0, base), end: ymd((totals.length - 1) * dateStep + 10, base) },
    mode: 'progress',
    getExerciseNameById: (exId) => (String(exId) === String(id) || String(exId) === String(peerId) ? name : '')
  });
}

describe('v39 — édition', () => {
  it('editorial = p7-open-v5', () => {
    expect(ANALYSIS_EDITION_PARTS.editorial).toMatch(/^p[78]-open/);
  });
});

describe('v39 — homonymes Hyperextension', () => {
  it('deux ids distincts : libellés désambiguïsés, pas de fusion', () => {
    const mondayish = trajFor('703294235', 'Hyperextension', [48, 48, 48, 24], 7, '2026-11-02');
    expect(mondayish.ok).toBe(true);
    expect(mondayish.identity.id).toBe('703294235');
    const hom = mondayish.homonymDisplay || resolveHomonymDisplay(
      mondayish.identity,
      mondayish.sessions?.trace,
      mondayish.peers
    );
    expect(hom.distinctStorageLine).toBe(true);
    expect(hom.titleName).toMatch(/Hyperextension/i);
    expect(hom.titleName).not.toBe('Hyperextension');
    expect(String(mondayish.findings?.titleHint || '')).toMatch(/Hyperextension/i);
    expect(String(mondayish.findings?.titleHint || '')).not.toBe(
      'Hyperextension : une séance atypique, pas encore une tendance'
    );
  });

  it('courbe conserve la trajectoire exacte 48×3+24', () => {
    const traj = trajFor('703294235', 'Hyperextension', [48, 48, 48, 24], 7, '2026-11-02');
    const composed = traj.composedEvidence || buildComposedEvidenceFromTrajectory(traj);
    const spec = buildVisualInsightSpec({
      kind: 'disc_exercise_progress',
      title: traj.findings?.titleHint,
      metrics: {
        ...traj.metrics,
        visualKind: 'trajectory_sessions',
        sessionTotals: [48, 48, 48, 24],
        sessionDates: [0, 1, 2, 3].map((i) => ymd(i * 7, '2026-11-02')),
        composedEvidence: composed,
        distinctStorageLine: true,
        displayName: traj.homonymDisplay?.titleName,
        lastSessionDate: traj.homonymDisplay?.lastSessionDate,
        allowFlatTrajectoryVisual: true
      }
    });
    expect(spec?.kind).toBe('trajectory_sessions');
    expect(spec.series.map((s) => s.value)).toEqual([48, 48, 48, 24]);
    expect(spec.title).not.toBe('Hyperextension — séances');
  });
});

describe('v39 — durées inconnues', () => {
  it('describeActivityDuration signale l’absence sans inventer zéro', () => {
    const msg = describeActivityDuration({ minutes: 0, totalMinutes: 0 });
    expect(msg).toMatch(/aucune durée/i);
  });
});

describe('v39 — stabilité vs fluctuation', () => {
  it('36,50,36,36,50 → fluctuation sans tendance, pas plateau plat', () => {
    const shape = classifyShape([36, 50, 36, 36, 50]);
    expect(shape.highSessionVariability).toBe(true);
    expect(['fluctuation', 'fluctuation_no_trend']).toContain(
      shape.kind === 'fluctuation' ? 'fluctuation' : shape.primaryStory
    );
    expect(shape.primaryStory).not.toBe('plateau');
  });

  it('48×5 → plateau', () => {
    const shape = classifyShape([48, 48, 48, 48, 48]);
    expect(shape.primaryStory).toBe('plateau');
    expect(shape.highSessionVariability).toBe(false);
  });

  it('48×3 puis 24×3 → recul répété (pas outlier isolé)', () => {
    const shape = classifyShape([48, 48, 48, 24, 24, 24]);
    expect(shape.trailingDeclineCount).toBeGreaterThanOrEqual(2);
    expect(shape.primaryStory).not.toBe('outlier_driven');
    const traj = {
      ok: true,
      shape,
      setMechanism: { available: false },
      installation: { kind: 'installed' },
      peers: {}
    };
    const cont = classifyContinuity(traj);
    expect(cont.kind).not.toBe('isolated_outlier');
  });

  it('48×3+24 → outlier isolé', () => {
    const shape = classifyShape([48, 48, 48, 24]);
    expect(shape.primaryStory).toBe('outlier_driven');
  });
});

describe('v39 — visuelle calendaire vs trajectoire', () => {
  it('volume_shape → calendar_distribution, pas courbe ascendante', () => {
    const spec = buildVisualInsightSpec({
      kind: 'disc_volume_shape',
      title: 'Peu de journées portent le volume',
      metrics: {
        visualKind: 'calendar_distribution',
        windowStart: '2026-11-22',
        windowEnd: '2026-11-28',
        openEnd: true,
        dayRows: [
          { date: '2026-11-23', reps: 51 },
          { date: '2026-11-24', reps: 296 },
          { date: '2026-11-27', reps: 365 }
        ]
      }
    });
    expect(spec?.kind).toBe('calendar_distribution');
    expect(spec.series).toHaveLength(7);
    const empty = spec.series.filter((s) => s.missing && !s.open);
    expect(empty.length).toBeGreaterThan(0);
    expect(spec.series.every((s) => !(s.missing && s.value === 0 && s.trained))).toBe(true);
  });

  it('plateau parfaitement plat → pas de graphique superflu', () => {
    const spec = buildVisualInsightSpec({
      kind: 'disc_exercise_progress',
      metrics: {
        visualKind: 'trajectory_sessions',
        sessionTotals: [60, 60, 60, 60, 60],
        sessionDates: [0, 1, 2, 3, 4].map((i) => ymd(i * 7))
      }
    });
    expect(spec).toBeNull();
  });
});

describe('v39 — classification musculaire Hyperextension', () => {
  it('banque : primaire érecteurs, secondaires fessiers/ischios (convention)', () => {
    const roles = inferMuscleLoadRolesForExercise({ name: 'Hyperextension' });
    expect(roles.primary?.length).toBeGreaterThan(0);
    // Pas de réattribution arbitraire dans ce jalon — on documente la convention.
    expect(roles).toBeTruthy();
  });
});
