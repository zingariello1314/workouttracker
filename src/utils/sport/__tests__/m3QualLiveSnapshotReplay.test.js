import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import { buildExerciseTrajectory } from '../exerciseTrajectoryAnalysis';
import { buildComposedEvidenceFromTrajectory } from '../recapComposedEvidence';
import { titleFromComposedEvidence, narrateFromComposedEvidence } from '../recapComposedNarration';

const LIVE = path.resolve('diagnostics/m3-qual-audit-2026-12-09/replay/LIVE_INPUTS.json');

function loadLive() {
  if (!fs.existsSync(LIVE)) return null;
  const live = JSON.parse(fs.readFileSync(LIVE, 'utf8'));
  return {
    digest: live.fingerprints?.digest || null,
    snapshot: {
      reps: live.sources?.reps || {},
      checkedExercises: live.sources?.checkedExercises || {},
      exerciseSetLogs: live.sources?.exerciseSetLogs || {},
      exerciseWeights: live.sources?.exerciseWeights || {},
      enduranceData: live.sources?.enduranceData || null
    }
  };
}

describe('M3 qual — rejeu snapshot live 52cff6af (copie isolée)', () => {
  const pack = loadLive();
  if (!pack) {
    it.skip('LIVE_INPUTS absent', () => {});
    return;
  }

  it('fingerprint live présent', () => {
    expect(pack.digest).toBe('52cff6af');
  });

  it('Face pull 306 : volume ↑ via format 3×15→4×15 documenté, pas « format identique »', () => {
    const traj = buildExerciseTrajectory({
      snapshot: pack.snapshot,
      exerciseId: '306',
      exerciseName: 'Face pull',
      window: { start: '2025-12-09', end: '2026-12-08' },
      mode: 'progress'
    });
    expect(traj.ok).toBe(true);
    expect(traj.setMechanism.kind).toBe('more_sets_same_reps');
    const composed = buildComposedEvidenceFromTrajectory(traj);
    const title = titleFromComposedEvidence(composed, { name: 'Face pull' });
    const narrated = narrateFromComposedEvidence(composed, {
      title: title || 'Face pull',
      metrics: { name: 'Face pull' }
    });
    const blob = `${title}\n${narrated?.body || ''}`;
    expect(blob).not.toMatch(/format reste identique/i);
    expect(blob).toMatch(/série supplémentaire|structures|format/i);
    expect(traj.setMechanism.before.setCount).toBeLessThan(traj.setMechanism.after.setCount);
    expect(traj.setMechanism.authority).not.toBe('manual');
    expect(String(title || '')).toMatch(/série supplémentaire/i);
  });

  it('Élévations latérales 304 : mécanisme séries, pas réduction au seul 3×5', () => {
    const traj = buildExerciseTrajectory({
      snapshot: pack.snapshot,
      exerciseId: '304',
      exerciseName: 'Élévations latérales',
      window: { start: '2025-12-09', end: '2026-12-08' },
      mode: 'progress'
    });
    expect(traj.setMechanism.kind).toBe('more_sets_same_reps');
    expect(Number(traj.setMechanism.before.perSet)).toBeGreaterThanOrEqual(12);
  });

  it('Hyperextension lundi 703294235 : exceptions récentes, pas déclin de niveau', () => {
    const traj = buildExerciseTrajectory({
      snapshot: pack.snapshot,
      exerciseId: '703294235',
      exerciseName: 'Hyperextension',
      window: { start: '2026-09-09', end: '2026-12-08' },
      mode: 'progress'
    });
    expect(traj.shape.primaryStory).toBe('repeated_recent_exceptions');
    expect(String(traj.findings?.titleHint || '')).toMatch(/sous le niveau habituel/i);
  });

  it('Hyperextension vendredi 1979012181 : stable, non fusionné avec le lundi', () => {
    const traj = buildExerciseTrajectory({
      snapshot: pack.snapshot,
      exerciseId: '1979012181',
      exerciseName: 'Hyperextension',
      window: { start: '2026-09-09', end: '2026-12-08' },
      mode: 'progress'
    });
    expect(traj.shape.primaryStory).not.toBe('net_decline');
    expect(traj.shape.primaryStory).not.toBe('repeated_recent_exceptions');
  });

  it('écrit le paquet after-correction pour restitution externe', () => {
    const cases = [
      { id: '306', name: 'Face pull', window: { start: '2025-12-09', end: '2026-12-08' } },
      { id: '304', name: 'Élévations latérales', window: { start: '2025-12-09', end: '2026-12-08' } },
      {
        id: '703294235',
        name: 'Hyperextension',
        window: { start: '2026-09-09', end: '2026-12-08' }
      },
      {
        id: '1979012181',
        name: 'Hyperextension',
        window: { start: '2026-09-09', end: '2026-12-08' }
      }
    ];
    const out = {};
    for (const c of cases) {
      const traj = buildExerciseTrajectory({
        snapshot: pack.snapshot,
        exerciseId: c.id,
        exerciseName: c.name,
        window: c.window,
        mode: 'progress'
      });
      const composed = buildComposedEvidenceFromTrajectory(traj);
      const title = titleFromComposedEvidence(composed, { name: c.name });
      const narr = narrateFromComposedEvidence(composed, {
        title: title || c.name,
        metrics: { name: c.name }
      });
      out[c.id] = {
        name: c.name,
        shape: traj.shape?.primaryStory,
        earlyMean: traj.shape?.earlyMean,
        lateMean: traj.shape?.lateMean,
        mech: traj.setMechanism?.kind,
        authority: traj.setMechanism?.authority,
        before: traj.setMechanism?.before,
        after: traj.setMechanism?.after,
        titleHint: traj.findings?.titleHint,
        composedTitle: title,
        body: narr?.body || null
      };
    }
    const dest = path.resolve('diagnostics/m3-qual-audit-2026-12-09/after-correction-cases.json');
    fs.writeFileSync(dest, JSON.stringify({ digest: pack.digest, cases: out }, null, 2));
    expect(fs.existsSync(dest)).toBe(true);
  });
});
