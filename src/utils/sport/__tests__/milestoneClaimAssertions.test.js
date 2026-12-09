import { describe, expect, it } from 'vitest';
import { claimFromDiscovery } from '../analyticalClaim';

describe('milestone claim assertions (discriminant)', () => {
  it('disc_ms_km : seuil km, pas reps/0 silencieux', () => {
    const claim = claimFromDiscovery({
      kind: 'disc_ms_km',
      title: '10 km cumulés en course',
      body: 'Franchissement de 10 km cumulés.',
      evidence: '12.4 km',
      metrics: {
        type: 'CUMUL_KM',
        threshold: 10,
        thresholdUnit: 'km',
        value: 12.4,
        cumulKm: 12.4,
        unit: 'km'
      }
    });
    const a = claim.assertions[0];
    expect(a.operator).toBe('threshold_crossed');
    expect(a.value).toBe(12.4);
    expect(a.referenceValue).toBe(10);
    expect(a.unit).toBe('km');
    expect(a.unit).not.toBe('reps');
    expect(a.value).not.toBe(0);
    expect(a.observedValues.some((r) => r.id === 'threshold' && r.unit === 'km')).toBe(true);
    expect(claim.proof.units).toContain('km');
  });

  it('disc_ms_km sans preuve numérique → documentary_present, pas value=0/reps', () => {
    const claim = claimFromDiscovery({
      kind: 'disc_ms_km',
      title: '10 km cumulés en course',
      body: 'Mention documentaire sans cumul mesuré.',
      evidence: '',
      metrics: { type: 'CUMUL_KM', returnReps: null, priorAvg: null }
    });
    const a = claim.assertions[0];
    expect(a.operator).toBe('documentary_present');
    expect(a.value).toBeNull();
    expect(a.unit).toBe('km');
    expect(a.observedValues).toEqual([]);
    expect(claim.limitations).toContain('non_numeric_documentary_proof');
    expect(claim.limitations).toContain('numeric_proof_absent');
  });

  it('disc_ms_sessions : unité sessions, threshold pas hours', () => {
    const claim = claimFromDiscovery({
      kind: 'disc_ms_sessions',
      title: '100e séance enregistrée',
      body: 'La 100e séance est franchie.',
      evidence: '100 séances',
      metrics: {
        type: 'CUMUL_SESSIONS',
        threshold: 100,
        thresholdUnit: 'sessions',
        value: 100,
        sessionCount: 100,
        unit: 'sessions',
        returnReps: null,
        priorAvg: null
      }
    });
    const a = claim.assertions[0];
    expect(a.operator).toBe('threshold_crossed');
    expect(a.value).toBe(100);
    expect(a.unit).toBe('sessions');
    expect(a.observedValues.find((r) => r.id === 'threshold')?.unit).toBe('sessions');
    expect(a.observedValues.find((r) => r.id === 'threshold')?.unit).not.toBe('hours');
  });

  it('disc_ms_cumul : reps cumulées, pas hours sur le seuil', () => {
    const claim = claimFromDiscovery({
      kind: 'disc_ms_cumul',
      title: 'Tu as dépassé 10 000 répétitions cumulées',
      body: 'Cumul franchi.',
      evidence: '10200 reps',
      metrics: {
        type: 'CUMUL_REPS',
        threshold: 10000,
        thresholdUnit: 'reps',
        value: 10200,
        totalReps: 10200,
        unit: 'reps'
      }
    });
    const a = claim.assertions[0];
    expect(a.operator).toBe('threshold_crossed');
    expect(a.value).toBe(10200);
    expect(a.referenceValue).toBe(10000);
    expect(a.unit).toBe('reps');
    expect(a.observedValues.find((r) => r.id === 'threshold')?.unit).toBe('reps');
  });

  it('disc_ms_pr : value/référence numériques, pas 0 via null', () => {
    const claim = claimFromDiscovery({
      kind: 'disc_ms_pr',
      title: 'Meilleure série observée : 12 dips',
      body: 'Plafond observé 12 (précédent 10).',
      evidence: '10 → 12',
      metrics: {
        type: 'PR_REPS',
        value: 12,
        referenceValue: 10,
        repsNow: 12,
        repsThen: 10,
        unit: 'reps',
        returnReps: null,
        priorAvg: null
      }
    });
    const a = claim.assertions[0];
    expect(a.operator).toBe('increase');
    expect(a.value).toBe(12);
    expect(a.referenceValue).toBe(10);
    expect(a.unit).toBe('reps');
    expect(a.value).not.toBe(0);
    expect(a.referenceValue).not.toBe(0);
  });

  it('Number(null) ne fabrique plus value=0 sur une découverte générique', () => {
    const claim = claimFromDiscovery({
      kind: 'disc_volume_shape',
      title: 'Forme de volume',
      body: 'Observation sans chiffre principal.',
      evidence: 'n/a',
      metrics: { returnReps: null, priorAvg: null, level: null, value: null }
    });
    const a = claim.assertions[0];
    expect(a.value).toBeNull();
    expect(a.referenceValue).toBeNull();
  });
});
