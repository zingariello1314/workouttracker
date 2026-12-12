import { describe, expect, it, afterAll } from 'vitest';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  buildApeProgressionContext,
  enrichProgressionInsightsWithApe,
  shouldSuppressRepRegression,
  explainLocalResistanceStep,
  explainTrendResistanceContext,
  APE_FACT_FAMILIES
} from '../index.js';
import { computeProgressionInsights } from '../../volumeProgressionEngine.js';

const EX = 91001;
const OTHER = 91002;

function program(extra = []) {
  return {
    id: 'ape-s134',
    schedule: {
      lundi: { exercises: [{ id: EX, series: '4×5' }, ...extra] },
      vendredi: { exercises: [{ id: EX, series: '4×5' }] }
    }
  };
}

/** sessions: [date, sets, repsPerSet, weightKg|null, slotId] */
function wd(sessions, id = EX, base = null) {
  const data = base || { checkedExercises: {}, reps: {}, exerciseSetLogs: {} };
  for (const [date, sets, reps, weight, slot = 'slot:lundi|main'] of sessions) {
    const key = `${date}_${id}`;
    data.checkedExercises[key] = true;
    data.reps[key] = sets * reps;
    data.exerciseSetLogs[key] = {
      sets: Array.from({ length: sets }, () => ({
        reps,
        ...(weight != null ? { weight, weightMode: 'added' } : {})
      })),
      sourceSlotId: slot
    };
  }
  return data;
}

const evidence = {};
const rec = (name, v) => {
  evidence[name] = v;
};

describe('§13.4 exemples avant/après via apeProgressionContext', () => {
  it('1) hausse de résistance + baisse de reps : pas de régression publiée', () => {
    const data = wd([
      ['2026-10-06', 4, 5, 40],
      ['2026-10-13', 4, 5, 40],
      ['2026-10-20', 4, 5, 40],
      ['2026-10-27', 4, 3, 50]
    ]);
    const ctx = buildApeProgressionContext(data, { program: program() });
    const insightsRaw = computeProgressionInsights(data, null, null, { apeContext: false });
    const insightsApe = computeProgressionInsights(data, null, null, { program: program() });
    const reg = insightsRaw.find((i) => i.progressionType === 'regression');
    expect(reg).toBeUndefined(); // le moteur lui-même lit une hausse de charge
    // Régression candidate (ex. lecture naïve volume↓ reps↓) → APE la réinterprète
    const forced = {
      progressionType: 'regression',
      exerciseId: String(EX),
      prevStorageKey: `2026-10-20_${EX}`,
      currStorageKey: `2026-10-27_${EX}`
    };
    expect(explainLocalResistanceStep(forced, ctx).resistanceUpRepsDown).toBe(true);
    expect(shouldSuppressRepRegression(forced, ctx)).toBe(true);
    expect(enrichProgressionInsightsWithApe([forced], ctx)).toHaveLength(0);
    rec('resistance_up_reps_down', {
      before: 'baisse de reps 20→12 lue comme régression candidate',
      after: 'supprimée : charge 40→50 kg entre les deux mêmes séances',
      engineInsightTypes: insightsApe.map((i) => i.progressionType),
      step: explainLocalResistanceStep(forced, ctx).reason
    });
  });

  it('2) vraie baisse à conditions comparables : conclusion de régression conservée malgré une hausse de résistance antérieure', () => {
    const data = wd([
      ['2026-09-15', 4, 8, 30],
      ['2026-09-22', 4, 6, 40], // hausse de résistance ANCIENNE (non liée)
      ['2026-10-06', 4, 5, 40],
      ['2026-10-13', 4, 5, 40],
      ['2026-10-20', 4, 5, 40],
      ['2026-10-27', 3, 3, 40] // même charge, vrai déclin
    ]);
    const ctx = buildApeProgressionContext(data, { program: program() });
    // contexte global contient bien un fait « resistance » pour cet exercice (le piège de l'ancienne règle)
    const related = ctx.byOccurrence.get(String(EX)) || [];
    const dims = related.flatMap((f) => (f.measures?.strategies || []).map((s) => s.dimension));
    expect(dims).toContain('resistance');

    const insights = computeProgressionInsights(data, null, null, { program: program() });
    const reg = insights.find((i) => i.progressionType === 'regression');
    expect(reg).toBeDefined();
    expect(shouldSuppressRepRegression(reg, ctx)).toBe(false);
    expect(explainLocalResistanceStep(reg, ctx).reason).toBe('no_local_resistance_increase');
    rec('true_decline_comparable', {
      published: reg.progressionType,
      explanation: reg.explanation,
      unrelatedEarlierResistanceFact: true,
      localStepReason: explainLocalResistanceStep(reg, ctx).reason
    });
  });

  it('2b) contexte localisé : une hausse de charge sur un AUTRE exercice ne masque rien', () => {
    let data = wd([
      ['2026-10-06', 4, 5, 40],
      ['2026-10-13', 4, 5, 40],
      ['2026-10-20', 4, 5, 40],
      ['2026-10-27', 3, 3, 40]
    ]);
    data = wd(
      [
        ['2026-10-06', 3, 8, 20],
        ['2026-10-13', 3, 6, 30],
        ['2026-10-20', 3, 6, 40],
        ['2026-10-27', 3, 4, 50]
      ],
      OTHER,
      data
    );
    const ctx = buildApeProgressionContext(data, {
      program: program([{ id: OTHER, series: '3×8' }])
    });
    const forced = {
      progressionType: 'regression',
      exerciseId: String(EX),
      prevStorageKey: `2026-10-20_${EX}`,
      currStorageKey: `2026-10-27_${EX}`
    };
    expect(shouldSuppressRepRegression(forced, ctx)).toBe(false);
    expect(
      shouldSuppressRepRegression(
        { ...forced, exerciseId: String(OTHER), prevStorageKey: `2026-10-20_${OTHER}`, currStorageKey: `2026-10-27_${OTHER}` },
        ctx
      )
    ).toBe(true);
    expect(explainTrendResistanceContext(EX, ctx, 4).resistanceUpRepsDown).toBe(false);
    expect(explainTrendResistanceContext(OTHER, ctx, 4).resistanceUpRepsDown).toBe(true);
  });

  it('3) variation ponctuelle sans tendance : aucun fait d’inadéquation/écart persistant', () => {
    const data = wd([
      ['2026-10-06', 4, 5, null],
      ['2026-10-13', 4, 5, null],
      ['2026-10-20', 3, 4, null], // one-off
      ['2026-10-27', 4, 5, null],
      ['2026-11-03', 4, 5, null]
    ]);
    const ctx = buildApeProgressionContext(data, { program: program() });
    const fam = ctx.facts.map((f) => f.family);
    expect(fam).not.toContain(APE_FACT_FAMILIES.PROGRAM_PRACTICE_MISMATCH);
    expect(fam).not.toContain(APE_FACT_FAMILIES.PERSISTENT_BELOW);
    const variab = ctx.facts.find((f) => f.family === APE_FACT_FAMILIES.FORMAT_VARIABILITY);
    expect(variab?.measures.punctualOnly).toBe(true);
    expect(explainTrendResistanceContext(EX, ctx, 5).resistanceUpRepsDown).toBe(false);
    rec('one_off_variation', {
      families: [...new Set(fam)],
      punctualOnly: variab?.measures.punctualOnly,
      noTrendConclusion: true
    });
  });

  it('4) spécialisation entre occurrences (créneaux) localisée à l’exercice', () => {
    const data = wd([
      ['2026-10-05', 5, 3, 60, 'slot:lundi|main'],
      ['2026-10-12', 5, 3, 60, 'slot:lundi|main'],
      ['2026-10-09', 3, 12, 40, 'slot:vendredi|main'],
      ['2026-10-16', 3, 12, 40, 'slot:vendredi|main']
    ]);
    const ctx = buildApeProgressionContext(data, { program: program() });
    const spec = (ctx.byOccurrence.get(String(EX)) || []).find(
      (f) => f.family === APE_FACT_FAMILIES.SLOT_SPECIALIZATION
    );
    expect(spec).toBeDefined();
    expect(spec.measures.bySlot.map((s) => s.slotId).sort()).toEqual([
      'slot:lundi|main',
      'slot:vendredi|main'
    ]);
    expect(spec.measures.progressiveSpecialization).toBe(true);
    expect(ctx.byOccurrence.get(String(OTHER))).toBeUndefined();
    rec('specialization_between_occurrences', {
      occurrence: EX,
      bySlot: spec.measures.bySlot,
      limitations: spec.limitations
    });
  });

  it('5) nouveau format consolidé localisé (exercice + horizon)', () => {
    const data = wd([
      ['2026-10-06', 4, 5, null],
      ['2026-10-13', 5, 5, null],
      ['2026-10-20', 5, 5, null],
      ['2026-10-27', 5, 5, null],
      ['2026-11-03', 5, 5, null],
      ['2026-11-10', 5, 5, null]
    ]);
    const win = { start: '2026-10-01', end: '2026-11-30' };
    const ctx = buildApeProgressionContext(data, { program: program(), window: win });
    const em = (ctx.byOccurrence.get(String(EX)) || []).filter(
      (f) => f.family === APE_FACT_FAMILIES.FORMAT_EMERGENCE
    );
    expect(em.length).toBeGreaterThanOrEqual(1);
    expect(em.some((f) => f.measures?.maturity === 'consolidated')).toBe(true);
    expect(em[0].window).toEqual(win);
    rec('new_consolidated_format', {
      occurrence: EX,
      window: win,
      maturities: em.map((f) => f.measures?.maturity),
      formatAfter: em.find((f) => f.measures?.maturity === 'consolidated')?.formatAfter?.fingerprint
    });
  });

  afterAll(() => {
    const dir = join(process.cwd(), 'diagnostics', 'ape-baseline', 'recette');
    mkdirSync(dir, { recursive: true });
    writeFileSync(
      join(dir, 'APE-SECTION-134-BEFORE-AFTER.json'),
      JSON.stringify(
        { section: '13.4', generatedBy: 'apeSection134ProgressionContext.test.js', examples: evidence },
        null,
        2
      )
    );
  });
});
