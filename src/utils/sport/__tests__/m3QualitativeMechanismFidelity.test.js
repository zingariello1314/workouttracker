import { describe, it, expect } from 'vitest';
import {
  buildExerciseTrajectory,
  classifyShape,
  readTrustedSessionSets
} from '../exerciseTrajectoryAnalysis';
import { SET_INFERENCE_METHOD } from '../exerciseSetInference';
import { titleFromComposedEvidence } from '../recapComposedNarration';
import {
  buildComposedEvidenceFromTrajectory,
  classifyContinuity
} from '../recapComposedEvidence';

function snapFromSessions(exerciseId, sessions) {
  const checkedExercises = {};
  const reps = {};
  const exerciseSetLogs = {};
  sessions.forEach((s) => {
    const key = `${s.date}_${exerciseId}`;
    checkedExercises[key] = true;
    reps[key] = String(s.total);
    if (s.sets) {
      exerciseSetLogs[key] = {
        sets: s.sets.map((r) => ({ reps: r })),
        ...(s.method
          ? { inference: { method: s.method } }
          : {})
      };
    }
  });
  return { checkedExercises, reps, exerciseSetLogs };
}

describe('M3 qual — niveaux A–D et mécanismes de format', () => {
  it('Face pull-like : 3×15 manuel puis 4×15 prescription → more_sets_same_reps (pas stable_format)', () => {
    const sessions = [
      { date: '2026-07-16', total: 45, sets: [15, 15, 15] },
      { date: '2026-07-30', total: 45, sets: [15, 15, 15] },
      { date: '2026-08-20', total: 45, sets: [15, 15, 15], method: SET_INFERENCE_METHOD.PRESCRIPTION },
      { date: '2026-08-27', total: 45, sets: [15, 15, 15], method: SET_INFERENCE_METHOD.PRESCRIPTION },
      { date: '2026-09-30', total: 60, sets: [15, 15, 15, 15], method: SET_INFERENCE_METHOD.PRESCRIPTION },
      { date: '2026-10-14', total: 60, sets: [15, 15, 15, 15], method: SET_INFERENCE_METHOD.PRESCRIPTION },
      { date: '2026-11-11', total: 60, sets: [15, 15, 15, 15], method: SET_INFERENCE_METHOD.PRESCRIPTION },
      { date: '2026-12-02', total: 60, sets: [15, 15, 15, 15], method: SET_INFERENCE_METHOD.PRESCRIPTION }
    ];
    const traj = buildExerciseTrajectory({
      snapshot: snapFromSessions(306, sessions),
      exerciseId: 306,
      exerciseName: 'Face pull',
      window: { start: '2026-06-01', end: '2026-12-08' },
      mode: 'progress'
    });
    expect(traj.ok).toBe(true);
    expect(traj.setMechanism.available).toBe(true);
    expect(traj.setMechanism.kind).toBe('more_sets_same_reps');
    expect(traj.setMechanism.authority).not.toBe('recorded');
    expect(traj.setMechanism.stance).not.toBe('established');

    const composed = buildComposedEvidenceFromTrajectory(traj);
    const title = titleFromComposedEvidence(composed, { name: 'Face pull' });
    expect(title).not.toMatch(/format reste identique/i);
    expect(String(title || '')).toMatch(
      /série supplémentaire|format plus volumineux|volume par séance en hausse|volume en hausse/i
    );
    expect(String(title || '')).toMatch(/série supplémentaire/i);
  });

  it('Face pull LIVE-like : 15/07 et 22/07 contradictoires exclus du format ; totaux conservés', () => {
    const sessions = [
      { date: '2026-07-15', total: 15, sets: [15, 15, 15] }, // D : 45≠15
      { date: '2026-07-16', total: 45, sets: [15, 15, 15] },
      { date: '2026-07-22', total: 60, sets: [15, 15, 15] }, // D : 45≠60
      { date: '2026-07-30', total: 45, sets: [15, 15, 15] },
      {
        date: '2026-09-30',
        total: 60,
        sets: [15, 15, 15, 15],
        method: SET_INFERENCE_METHOD.PRESCRIPTION
      },
      {
        date: '2026-12-02',
        total: 60,
        sets: [15, 15, 15, 15],
        method: SET_INFERENCE_METHOD.PRESCRIPTION
      }
    ];
    const snap = snapFromSessions(306, sessions);
    snap.exerciseSetLogs['2026-09-30_306'].inference = {
      method: SET_INFERENCE_METHOD.PRESCRIPTION,
      confidence: 0.92
    };
    snap.exerciseSetLogs['2026-12-02_306'].inference = {
      method: SET_INFERENCE_METHOD.PRESCRIPTION,
      confidence: 0.92
    };
    const d15 = readTrustedSessionSets(snap, '2026-07-15', '306', 15);
    const d22 = readTrustedSessionSets(snap, '2026-07-22', '306', 60);
    expect(d15.contradiction).toBe(true);
    expect(d15.documented).toBe(false);
    expect(d22.contradiction).toBe(true);
    expect(d22.documented).toBe(false);

    const traj = buildExerciseTrajectory({
      snapshot: snap,
      exerciseId: 306,
      exerciseName: 'Face pull',
      window: { start: '2026-07-01', end: '2026-12-08' },
      mode: 'progress'
    });
    expect(traj.setMechanism.kind).toBe('more_sets_same_reps');
    expect(traj.setMechanism.authority).not.toBe('manual');
    const sampleDates = [
      ...(traj.setMechanism.before?.sample || []),
      ...(traj.setMechanism.after?.sample || [])
    ].map((s) => s.date);
    expect(sampleDates).not.toContain('2026-07-15');
    expect(sampleDates).not.toContain('2026-07-22');
    // Totaux toujours dans la trajectoire volume
    expect(traj.sessions?.trace?.some((s) => s.date === '2026-07-15' && s.totalReps === 15)).toBe(
      true
    );
    expect(traj.sessions?.trace?.some((s) => s.date === '2026-07-22' && s.totalReps === 60)).toBe(
      true
    );
  });

  it('confidence prescription 0.92 ≠ preuve manuelle', () => {
    const snap = snapFromSessions(304, [
      {
        date: '2026-09-30',
        total: 60,
        sets: [15, 15, 15, 15],
        method: SET_INFERENCE_METHOD.PRESCRIPTION
      }
    ]);
    snap.exerciseSetLogs['2026-09-30_304'].inference = {
      method: SET_INFERENCE_METHOD.PRESCRIPTION,
      confidence: 0.92
    };
    const r = readTrustedSessionSets(snap, '2026-09-30', '304', 60);
    expect(r.documented).toBe(true);
    expect(r.trusted).toBe(false);
    expect(r.authority).toBe('documented_reconstructed');
    expect(r.inferenceConfidence).toBe(0.92);
  });

  it('Élévations latérales : 3×5 atypique ne doit pas masquer 3×15 → 4×15', () => {
    const sessions = [
      { date: '2026-07-15', total: 15, sets: [5, 5, 5] },
      { date: '2026-07-16', total: 45, sets: [15, 15, 15] },
      { date: '2026-07-30', total: 45, sets: [15, 15, 15] },
      { date: '2026-08-20', total: 45, sets: [15, 15, 15], method: SET_INFERENCE_METHOD.PRESCRIPTION },
      { date: '2026-09-30', total: 60, sets: [15, 15, 15, 15], method: SET_INFERENCE_METHOD.PRESCRIPTION },
      { date: '2026-11-11', total: 60, sets: [15, 15, 15, 15], method: SET_INFERENCE_METHOD.PRESCRIPTION },
      { date: '2026-12-02', total: 60, sets: [15, 15, 15, 15], method: SET_INFERENCE_METHOD.PRESCRIPTION }
    ];
    const traj = buildExerciseTrajectory({
      snapshot: snapFromSessions(304, sessions),
      exerciseId: 304,
      exerciseName: 'Élévations latérales',
      window: { start: '2026-06-01', end: '2026-12-08' },
      mode: 'progress'
    });
    expect(traj.setMechanism.kind).toBe('more_sets_same_reps');
    expect(traj.setMechanism.before.perSet).toBeGreaterThanOrEqual(12);
  });

  it('séries contradictoires (D) : total lisible, structure non exploitable', () => {
    const snapshot = snapFromSessions(1, [
      { date: '2026-12-07', total: 24, sets: [12, 12, 12, 12], method: SET_INFERENCE_METHOD.PRESCRIPTION }
    ]);
    const r = readTrustedSessionSets(snapshot, '2026-12-07', '1', 24);
    expect(r.contradiction).toBe(true);
    expect(r.trusted).toBe(false);
    expect(r.documented).toBe(false);
  });

  it('Hyperextension-like : plateau 48 avec deux 24 récents → exceptions, pas déclin de niveau', () => {
    const vals = [48, 48, 48, 48, 48, 48, 48, 24, 48, 24];
    const shape = classifyShape(
      vals,
      vals.map((totalReps, i) => ({ date: `2026-09-${String(10 + i).padStart(2, '0')}`, totalReps }))
    );
    expect(shape.primaryStory).toBe('repeated_recent_exceptions');
    expect(shape.path).toBe('repeated_recent_exceptions');

    const sessions = vals.map((total, i) => ({
      date: `2026-0${Math.min(9, 9 + Math.floor(i / 5))}-${String(10 + (i % 20)).padStart(2, '0')}`,
      total,
      sets: total === 48 ? [12, 12, 12, 12] : [12, 12],
      method: SET_INFERENCE_METHOD.PRESCRIPTION
    }));
    // dates must be unique & sorted — rebuild carefully
    const dated = [
      { date: '2026-09-28', total: 48, sets: [12, 12, 12, 12], method: SET_INFERENCE_METHOD.PRESCRIPTION },
      { date: '2026-10-12', total: 48, sets: [12, 12, 12, 12], method: SET_INFERENCE_METHOD.PRESCRIPTION },
      { date: '2026-10-19', total: 48, sets: [12, 12, 12, 12], method: SET_INFERENCE_METHOD.PRESCRIPTION },
      { date: '2026-10-26', total: 48, sets: [12, 12, 12, 12], method: SET_INFERENCE_METHOD.PRESCRIPTION },
      { date: '2026-11-02', total: 48, sets: [12, 12, 12, 12], method: SET_INFERENCE_METHOD.PRESCRIPTION },
      { date: '2026-11-09', total: 48, sets: [12, 12, 12, 12], method: SET_INFERENCE_METHOD.PRESCRIPTION },
      { date: '2026-11-16', total: 48, sets: [12, 12, 12, 12], method: SET_INFERENCE_METHOD.PRESCRIPTION },
      { date: '2026-11-23', total: 24, sets: [12, 12], method: SET_INFERENCE_METHOD.HABIT },
      { date: '2026-11-30', total: 48, sets: [12, 12, 12, 12], method: SET_INFERENCE_METHOD.PRESCRIPTION },
      { date: '2026-12-07', total: 24, sets: [12, 12], method: SET_INFERENCE_METHOD.HABIT }
    ];
    const traj = buildExerciseTrajectory({
      snapshot: snapFromSessions('703294235', dated),
      exerciseId: '703294235',
      exerciseName: 'Hyperextension',
      window: { start: '2026-09-01', end: '2026-12-08' },
      mode: 'progress'
    });
    expect(traj.shape.primaryStory).toBe('repeated_recent_exceptions');
    expect(traj.shape.recentExceptionMean).toBe(24);
    expect(traj.shape.lateMean).toBe(32);
    expect(traj.findings.titleHint).toMatch(/sous le niveau habituel/i);
    expect(traj.findings.titleHint).not.toMatch(/moins de répétitions par séance/i);
    const mainText = String(traj.findings.main?.text || '');
    expect(mainText).toMatch(/niveau habituel/i);
    expect(mainText).toMatch(/≈24|s’établissent à ≈24/);
    expect(mainText).not.toMatch(/descendent vers ≈32/);
    expect(mainText).toMatch(/moyenne des .*≈32|mélange encore/);
    expect(mainText).not.toMatch(/sans tendance early/i);
    expect(String(traj.findings.mechanism?.text || '')).not.toMatch(/Tu fais moins de séries|moins de séries \(environ 4/i);
  });

  it('emergence mode : thèse exceptions dans le corps (pas seulement le titre)', () => {
    const dated = [
      { date: '2026-09-28', total: 48, sets: [12, 12, 12, 12], method: SET_INFERENCE_METHOD.PRESCRIPTION },
      { date: '2026-10-12', total: 48, sets: [12, 12, 12, 12], method: SET_INFERENCE_METHOD.PRESCRIPTION },
      { date: '2026-10-19', total: 48, sets: [12, 12, 12, 12], method: SET_INFERENCE_METHOD.PRESCRIPTION },
      { date: '2026-10-26', total: 48, sets: [12, 12, 12, 12], method: SET_INFERENCE_METHOD.PRESCRIPTION },
      { date: '2026-11-02', total: 48, sets: [12, 12, 12, 12], method: SET_INFERENCE_METHOD.PRESCRIPTION },
      { date: '2026-11-09', total: 48, sets: [12, 12, 12, 12], method: SET_INFERENCE_METHOD.PRESCRIPTION },
      { date: '2026-11-16', total: 48, sets: [12, 12, 12, 12], method: SET_INFERENCE_METHOD.PRESCRIPTION },
      { date: '2026-11-23', total: 24, sets: [12, 12], method: SET_INFERENCE_METHOD.HABIT },
      { date: '2026-11-30', total: 48, sets: [12, 12, 12, 12], method: SET_INFERENCE_METHOD.PRESCRIPTION },
      { date: '2026-12-07', total: 24, sets: [12, 12], method: SET_INFERENCE_METHOD.HABIT }
    ];
    const traj = buildExerciseTrajectory({
      snapshot: snapFromSessions('703294235', dated),
      exerciseId: '703294235',
      exerciseName: 'Hyperextension',
      window: { start: '2026-09-01', end: '2026-12-08' },
      mode: 'emergence'
    });
    expect(traj.shape.primaryStory).toBe('repeated_recent_exceptions');
    expect(traj.findings.titleHint).toMatch(/sous le niveau habituel/i);
    const mainText = String(traj.findings.main?.text || '');
    expect(mainText).toMatch(/niveau habituel/i);
    expect(mainText).toMatch(/48/);
    expect(mainText).toMatch(/≈24|s’établissent à ≈24/);
    expect(mainText).not.toMatch(/descendent vers ≈32/);
    expect(mainText).not.toMatch(/sans tendance early/i);
    const cont = classifyContinuity(traj);
    expect(cont.kind).toBe('repeated_recent_exceptions');
  });

  it('une seule exception terminale → outlier, pas repeated_recent_exceptions', () => {
    const vals = [48, 48, 48, 48, 48, 48, 48, 48, 48, 24];
    const shape = classifyShape(
      vals,
      vals.map((totalReps, i) => ({ date: `2026-10-${String(i + 1).padStart(2, '0')}`, totalReps }))
    );
    expect(shape.primaryStory).toBe('outlier_driven');
    expect(shape.primaryStory).not.toBe('repeated_recent_exceptions');
  });

  it('baisse soutenue documentée reste net_decline', () => {
    const vals = [48, 48, 48, 40, 36, 32, 28, 24, 24, 20];
    const shape = classifyShape(
      vals,
      vals.map((totalReps, i) => ({ date: `2026-10-${String(i + 1).padStart(2, '0')}`, totalReps }))
    );
    expect(shape.primaryStory).toBe('net_decline');
  });

  it('deux occurrences Hyperextension restent indépendantes (vendredi stable)', () => {
    const friday = [
      { date: '2026-10-02', total: 48, sets: [12, 12, 12, 12], method: SET_INFERENCE_METHOD.PRESCRIPTION },
      { date: '2026-10-16', total: 48, sets: [12, 12, 12, 12], method: SET_INFERENCE_METHOD.PRESCRIPTION },
      { date: '2026-10-30', total: 48, sets: [12, 12, 12, 12], method: SET_INFERENCE_METHOD.PRESCRIPTION },
      { date: '2026-11-13', total: 48, sets: [12, 12, 12, 12], method: SET_INFERENCE_METHOD.PRESCRIPTION },
      { date: '2026-11-27', total: 48, sets: [12, 12, 12, 12], method: SET_INFERENCE_METHOD.PRESCRIPTION },
      { date: '2026-12-04', total: 48, sets: [12, 12, 12, 12], method: SET_INFERENCE_METHOD.PRESCRIPTION }
    ];
    const traj = buildExerciseTrajectory({
      snapshot: snapFromSessions('1979012181', friday),
      exerciseId: '1979012181',
      exerciseName: 'Hyperextension',
      window: { start: '2026-09-01', end: '2026-12-08' },
      mode: 'progress'
    });
    expect(traj.shape.primaryStory).not.toBe('net_decline');
    expect(traj.shape.primaryStory).not.toBe('repeated_recent_exceptions');
  });
});
