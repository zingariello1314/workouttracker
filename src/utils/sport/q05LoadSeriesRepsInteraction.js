/**
 * Q05 — Interactions charge × séries × répétitions.
 * Enrichit les trajectoires existantes ; ne produit pas de carte concurrente.
 * Pas de score universel de progression.
 */

import { loadsAreComparable, compareResistanceAtFormat } from './sessionDemandComparison';
import { readRecordedLoad } from './recordedLoad';

export const Q05_READING = Object.freeze({
  REPS_UP_LOAD_STABLE: 'reps_up_load_stable',
  LOAD_UP_REPS_STABLE: 'load_up_reps_stable',
  LOAD_UP_REPS_DOWN: 'load_up_reps_down',
  LOAD_DOWN_REPS_UP: 'load_down_reps_up',
  MORE_SETS_DOCUMENTED: 'more_sets_documented',
  FORMAT_PER_SET_CHANGE: 'format_per_set_change',
  FREQUENCY_NOT_CONTENT: 'frequency_not_content',
  ISOMETRIC_DURATION: 'isometric_duration',
  SHORT_HISTORY: 'short_history',
  DURABLE_DECLINE: 'durable_decline',
  NOT_COMPARABLE: 'not_comparable',
  INCONCLUSIVE: 'inconclusive',
  DESCRIPTIVE_ONLY: 'descriptive_only',
  LOAD_STABLE_REPS_STABLE: 'load_stable_reps_stable'
});

const REL_EPS = 0.08;

function dirOf(before, after, { relativeEps = REL_EPS, absEps = 0 } = {}) {
  if (before == null || after == null || !Number.isFinite(before) || !Number.isFinite(after)) {
    return 'unknown';
  }
  const delta = after - before;
  if (Math.abs(delta) <= absEps) return 'flat';
  const base = Math.max(Math.abs(before), 1e-9);
  if (Math.abs(delta) / base < relativeEps && Math.abs(delta) <= Math.max(absEps, base * relativeEps)) {
    return 'flat';
  }
  return delta > 0 ? 'up' : 'down';
}

function pointFromSession(session) {
  if (!session) return null;
  return {
    totalReps: session.totalReps ?? session.reps ?? null,
    setCount: session.setCount ?? null,
    perSet: session.perSet ?? session.repsPerSet ?? null,
    load: session.load || null,
    durationSec: session.durationSec ?? session.holdSeconds ?? null,
    setsAuthority: session.setsAuthority || session.authority || null,
    date: session.date || null
  };
}

/**
 * Classifie l’interaction entre deux points (séance ou agrégat early/late).
 */
export function classifyLoadSeriesRepsInteraction({
  before = null,
  after = null,
  setMechanism = null,
  volumeAttribution = null,
  unit = 'reps',
  sessionCount = null
} = {}) {
  const b = before || {};
  const a = after || {};

  if (sessionCount != null && sessionCount < 2) {
    return {
      schema: 'momentum.q05.loadSeriesReps.v1',
      available: false,
      primaryReading: Q05_READING.SHORT_HISTORY,
      mayClaimGlobalProgress: false,
      mayClaimGlobalRegression: false,
      dimensions: null,
      proseHint: null,
      reason: 'history_too_short',
      editorial: { replacesIndividual: false, autoPriorityBonus: false }
    };
  }

  if (unit === 'seconds' || unit === 'duration' || (b.durationSec != null && a.durationSec != null)) {
    const durDir = dirOf(b.durationSec, a.durationSec, { relativeEps: 0.1, absEps: 2 });
    return {
      schema: 'momentum.q05.loadSeriesReps.v1',
      available: true,
      primaryReading: Q05_READING.ISOMETRIC_DURATION,
      mayClaimGlobalProgress: durDir === 'up',
      mayClaimGlobalRegression: durDir === 'down',
      dimensions: {
        duration: durDir,
        beforeSec: b.durationSec,
        afterSec: a.durationSec
      },
      proseHint:
        durDir === 'up'
          ? `Tenue isométrique en hausse (${b.durationSec} s → ${a.durationSec} s) — lecture en durée, pas en répétitions.`
          : durDir === 'down'
            ? `Tenue isométrique en baisse (${b.durationSec} s → ${a.durationSec} s) — lecture en durée, pas en répétitions.`
            : `Tenue isométrique stable (~${a.durationSec} s).`,
      reason: 'isometric_unit',
      editorial: { replacesIndividual: false, autoPriorityBonus: false }
    };
  }

  // Fréquence vs contenu : note secondaire — ne masque pas une lecture charge×reps
  const attribKind = String(volumeAttribution?.kind || '');
  const frequencyNote = attribKind.startsWith('frequency_driven_')
    ? 'La variation de volume de fenêtre s’explique surtout par la fréquence, pas par le contenu de chaque séance.'
    : null;

  // Séries documentées manuellement : 3×15 → 4×15
  if (
    setMechanism?.available &&
    setMechanism.kind === 'more_sets_same_reps' &&
    (setMechanism.authority === 'manual' || setMechanism.authority === 'recorded')
  ) {
    const bb = setMechanism.before;
    const aa = setMechanism.after;
    return {
      schema: 'momentum.q05.loadSeriesReps.v1',
      available: true,
      primaryReading: Q05_READING.MORE_SETS_DOCUMENTED,
      mayClaimGlobalProgress: false,
      mayClaimGlobalRegression: false,
      dimensions: {
        sets: 'up',
        perSet: 'flat',
        authority: setMechanism.authority,
        before: bb,
        after: aa
      },
      proseHint:
        bb && aa
          ? `Passage documenté de ${bb.setCount}×${bb.perSet} à ${aa.setCount}×${aa.perSet} (séries manuelles) — distinct d’une hausse de répétitions par série.`
          : 'Ajout de séries à répétitions par série stables (preuve manuelle).',
      reason: 'manual_set_mechanism',
      editorial: { replacesIndividual: false, autoPriorityBonus: false }
    };
  }

  if (
    setMechanism?.available &&
    setMechanism.kind === 'more_sets_same_reps' &&
    (setMechanism.authority === 'documented_reconstructed' ||
      String(setMechanism.authority || '').includes('reconstructed'))
  ) {
    return {
      schema: 'momentum.q05.loadSeriesReps.v1',
      available: true,
      primaryReading: Q05_READING.DESCRIPTIVE_ONLY,
      mayClaimGlobalProgress: false,
      mayClaimGlobalRegression: false,
      dimensions: {
        sets: 'up_suspected',
        authority: setMechanism.authority
      },
      proseHint:
        'Une évolution 3→4 séries est suggérée par reconstruction — ne pas la présenter comme séries manuellement effectuées.',
      reason: 'reconstructed_set_mechanism',
      editorial: { replacesIndividual: false, autoPriorityBonus: false }
    };
  }

  if (
    setMechanism?.available &&
    (setMechanism.kind === 'same_sets_more_reps' || setMechanism.kind === 'same_sets_fewer_reps')
  ) {
    // Continuer : croiser avec la charge
  } else if (
    setMechanism?.available &&
    (setMechanism.kind === 'more_sets_more_reps' ||
      setMechanism.kind === 'fewer_sets_same_reps' ||
      setMechanism.kind === 'fewer_sets_more_reps')
  ) {
    // Format change — noter puis croiser charge
  }

  const repsDir = dirOf(b.totalReps, a.totalReps, { relativeEps: REL_EPS, absEps: 1 });
  const perSetDir = dirOf(b.perSet, a.perSet, { relativeEps: REL_EPS, absEps: 0.5 });
  const setsDir = dirOf(b.setCount, a.setCount, { relativeEps: 0, absEps: 0 });

  const loadCmp = loadsAreComparable(b.load, a.load);
  let loadDir = 'unknown';
  let resistance = null;
  if (!loadCmp.comparable) {
    if (b.load?.recorded || a.load?.recorded) {
      // Une seule face connue ou modes incompatibles
      return {
        schema: 'momentum.q05.loadSeriesReps.v1',
        available: true,
        primaryReading: Q05_READING.NOT_COMPARABLE,
        mayClaimGlobalProgress: false,
        mayClaimGlobalRegression: false,
        dimensions: {
          reps: repsDir,
          sets: setsDir,
          perSet: perSetDir,
          load: 'not_comparable',
          loadReason: loadCmp.reason
        },
        proseHint: proseForIncomparable(loadCmp.reason, repsDir),
        reason: loadCmp.reason,
        editorial: { replacesIndividual: false, autoPriorityBonus: false }
      };
    }
    // charges absentes des deux côtés → lecture reps/format seule
    loadDir = 'absent';
  } else {
    resistance = compareResistanceAtFormat(
      { reps: b.totalReps, setCount: b.setCount, load: b.load },
      { reps: a.totalReps, setCount: a.setCount, load: a.load }
    );
    loadDir = dirOf(b.load.value, a.load.value, { relativeEps: 0.05, absEps: 0.25 });
  }

  if (perSetDir !== 'flat' && perSetDir !== 'unknown' && setsDir === 'flat') {
    if (loadDir === 'absent' || loadDir === 'flat') {
      return {
        schema: 'momentum.q05.loadSeriesReps.v1',
        available: true,
        primaryReading: Q05_READING.FORMAT_PER_SET_CHANGE,
        mayClaimGlobalProgress: perSetDir === 'up' && loadDir === 'flat',
        mayClaimGlobalRegression: perSetDir === 'down' && loadDir === 'flat',
        dimensions: { perSet: perSetDir, sets: setsDir, load: loadDir, reps: repsDir },
        proseHint:
          perSetDir === 'up'
            ? `Répétitions par série en hausse${loadDir === 'flat' ? ' à charge comparable' : loadDir === 'absent' ? ' (charge non renseignée)' : ''} — distinct d’une simple hausse du total de séance.`
            : `Répétitions par série en baisse${loadDir === 'flat' ? ' à charge comparable' : ''}.`,
        reason: 'per_set_format',
        editorial: { replacesIndividual: false, autoPriorityBonus: false }
      };
    }
  }

  const reading = pickJointReading({ repsDir, loadDir, setsDir, perSetDir });
  let proseHint = proseForReading(reading, { b, a, repsDir, loadDir });

  // Si aucune lecture charge/reps exploitable mais attribution fréquentielle connue
  if (
    (!proseHint || reading === Q05_READING.INCONCLUSIVE || reading === Q05_READING.DESCRIPTIVE_ONLY) &&
    frequencyNote &&
    loadDir === 'absent'
  ) {
    return {
      schema: 'momentum.q05.loadSeriesReps.v1',
      available: true,
      primaryReading: Q05_READING.FREQUENCY_NOT_CONTENT,
      mayClaimGlobalProgress: false,
      mayClaimGlobalRegression: false,
      dimensions: { volumeAttribution: attribKind, reps: repsDir, load: loadDir },
      proseHint: frequencyNote,
      reason: 'frequency_attribution',
      editorial: { replacesIndividual: false, autoPriorityBonus: false }
    };
  }

  if (proseHint && frequencyNote && loadDir !== 'absent') {
    proseHint = `${proseHint} ${frequencyNote}`;
  }

  return {
    schema: 'momentum.q05.loadSeriesReps.v1',
    available: true,
    primaryReading: reading,
    mayClaimGlobalProgress:
      reading === Q05_READING.REPS_UP_LOAD_STABLE || reading === Q05_READING.LOAD_UP_REPS_STABLE,
    mayClaimGlobalRegression: reading === Q05_READING.DURABLE_DECLINE,
    dimensions: {
      reps: repsDir,
      load: loadDir,
      sets: setsDir,
      perSet: perSetDir,
      before: { totalReps: b.totalReps, load: b.load?.value ?? null, setCount: b.setCount, perSet: b.perSet },
      after: { totalReps: a.totalReps, load: a.load?.value ?? null, setCount: a.setCount, perSet: a.perSet },
      resistanceChange: resistance?.change || null,
      volumeAttribution: attribKind || null
    },
    proseHint,
    reason: reading,
    invariants: {
      unknownLoadNotZeroKg: true,
      noUniversalProgressScore: true,
      reconstructedNotManual: true,
      perHandNotTotalWithoutConversion: true
    },
    editorial: { replacesIndividual: false, autoPriorityBonus: false }
  };
}

function pickJointReading({ repsDir, loadDir, setsDir, perSetDir }) {
  if (loadDir === 'absent') {
    if (repsDir === 'up') return Q05_READING.DESCRIPTIVE_ONLY;
    if (repsDir === 'down') return Q05_READING.DESCRIPTIVE_ONLY;
    return Q05_READING.INCONCLUSIVE;
  }
  if (repsDir === 'up' && loadDir === 'flat') return Q05_READING.REPS_UP_LOAD_STABLE;
  if (repsDir === 'flat' && loadDir === 'up') return Q05_READING.LOAD_UP_REPS_STABLE;
  if (repsDir === 'down' && loadDir === 'up') return Q05_READING.LOAD_UP_REPS_DOWN;
  if (repsDir === 'up' && loadDir === 'down') return Q05_READING.LOAD_DOWN_REPS_UP;
  if (repsDir === 'down' && (loadDir === 'flat' || loadDir === 'down')) {
    return Q05_READING.DURABLE_DECLINE;
  }
  if (repsDir === 'flat' && loadDir === 'flat') return Q05_READING.LOAD_STABLE_REPS_STABLE;
  if (setsDir === 'up' && perSetDir === 'flat') return Q05_READING.MORE_SETS_DOCUMENTED;
  return Q05_READING.INCONCLUSIVE;
}

function proseForIncomparable(reason, repsDir) {
  if (reason === 'per_arm_vs_total') {
    return 'Charge par main et charge totale ne sont pas comparables sans conversion justifiée — abstention sur la progression de charge.';
  }
  if (reason === 'load_unknown') {
    return 'Charge non renseignée (≠ 0 kg) — les répétitions peuvent être décrites, pas une progression de charge.';
  }
  if (reason === 'reconstructed_load') {
    return 'Charge reconstruite ou répliquée — ne pas la traiter comme saisie manuelle comparable.';
  }
  if (reason === 'variant_change') {
    return 'Variante d’exercice différente — pas de progression commune fabriquée.';
  }
  if (repsDir === 'up' || repsDir === 'down') {
    return `Répétitions ${repsDir === 'up' ? 'en hausse' : 'en baisse'}, mais la charge n’est pas comparable (${reason}).`;
  }
  return `Comparaison de charge impossible (${reason}).`;
}

function proseForReading(reading, { b, a, repsDir, loadDir }) {
  const r0 = b.totalReps;
  const r1 = a.totalReps;
  const w0 = b.load?.value;
  const w1 = a.load?.value;
  switch (reading) {
    case Q05_READING.REPS_UP_LOAD_STABLE:
      return `Répétitions en hausse (${r0} → ${r1}) à charge comparable${w0 != null ? ` (${w0} kg)` : ''} — pas une preuve automatique de force maximale.`;
    case Q05_READING.LOAD_UP_REPS_STABLE:
      return `Charge en hausse (${w0} → ${w1} kg) à volume de répétitions stable (${r1}) — format/modalité comparables.`;
    case Q05_READING.LOAD_UP_REPS_DOWN:
      return `Charge en hausse (${w0} → ${w1} kg) et répétitions en baisse (${r0} → ${r1}) : sens global indéterminé — les deux changements restent distincts.`;
    case Q05_READING.LOAD_DOWN_REPS_UP:
      return `Répétitions en hausse (${r0} → ${r1}) tandis que la charge baisse (${w0} → ${w1} kg) — décrire les deux axes ; vérifier si le format ou le programme a changé.`;
    case Q05_READING.DURABLE_DECLINE:
      return `Répétitions en baisse (${r0} → ${r1})${loadDir === 'down' ? ` avec charge également en baisse (${w0} → ${w1} kg)` : loadDir === 'flat' ? ' à charge comparable' : ''}.`;
    case Q05_READING.LOAD_STABLE_REPS_STABLE:
      return `Charge et répétitions stables.`;
    case Q05_READING.MORE_SETS_DOCUMENTED:
      return `Le nombre de séries évolue tandis que les répétitions par série restent stables — distinct d’une hausse de charge.`;
    case Q05_READING.DESCRIPTIVE_ONLY:
      return repsDir === 'up'
        ? `Répétitions en hausse (${r0} → ${r1}) sans charge comparable renseignée — description seule, pas de progression de charge.`
        : repsDir === 'down'
          ? `Répétitions en baisse (${r0} → ${r1}) sans charge comparable renseignée.`
          : null;
    default:
      return null;
  }
}

/**
 * Construit l’interaction Q05 pour une trajectoire (early/late + charges lues).
 */
export function enrichTrajectoryWithLoadSeriesReps({
  snapshot,
  exerciseId,
  sessions = [],
  setMechanism = null,
  volumeAttribution = null,
  unit = 'reps'
} = {}) {
  const id = String(exerciseId || '');
  const list = (sessions || [])
    .map((s) => {
      const date = s.date;
      const load = s.load || (snapshot && date ? readRecordedLoad(snapshot, date, id) : null);
      return {
        ...s,
        load,
        totalReps: s.totalReps ?? s.reps ?? null,
        setCount: s.setCount ?? null,
        perSet: s.perSet ?? (s.setCount && s.totalReps ? s.totalReps / s.setCount : null)
      };
    })
    .filter((s) => s.date)
    .sort((x, y) => String(x.date).localeCompare(String(y.date)));

  if (list.length < 2) {
    return classifyLoadSeriesRepsInteraction({ sessionCount: list.length, setMechanism, volumeAttribution, unit });
  }

  // Préférer les échantillons setMechanism before/after si dispo
  let before;
  let after;
  if (setMechanism?.available && setMechanism.before?.sample?.length && setMechanism.after?.sample?.length) {
    const early = setMechanism.before.sample;
    const late = setMechanism.after.sample;
    before = aggregatePoints(early.map((row) => findSession(list, row.date) || row));
    after = aggregatePoints(late.map((row) => findSession(list, row.date) || row));
  } else {
    const mid = Math.floor(list.length / 2);
    before = aggregatePoints(list.slice(0, Math.max(1, mid)));
    after = aggregatePoints(list.slice(Math.max(1, mid)));
  }

  return classifyLoadSeriesRepsInteraction({
    before,
    after,
    setMechanism,
    volumeAttribution,
    unit,
    sessionCount: list.length
  });
}

function findSession(list, date) {
  return list.find((s) => s.date === date) || null;
}

function aggregatePoints(rows) {
  const pts = (rows || []).map((r) => pointFromSession(r)).filter(Boolean);
  if (!pts.length) return null;
  const reps = pts.map((p) => p.totalReps).filter((n) => Number.isFinite(n));
  const sets = pts.map((p) => p.setCount).filter((n) => Number.isFinite(n));
  const per = pts.map((p) => p.perSet).filter((n) => Number.isFinite(n));
  const loads = pts.map((p) => p.load).filter((l) => l?.recorded && l.value != null);
  const durs = pts.map((p) => p.durationSec).filter((n) => Number.isFinite(n));
  const mean = (arr) => (arr.length ? arr.reduce((s, n) => s + n, 0) / arr.length : null);
  let load = null;
  if (loads.length) {
    const modes = [...new Set(loads.map((l) => l.mode || 'total'))];
    if (modes.length > 1) {
      // Modes mélangés dans la même moitié → pas de moyenne inventée
      load = { recorded: false, value: null, unit: null, mode: null, provenance: 'mixed_modes' };
    } else {
      const sample = loads[loads.length - 1];
      load = {
        recorded: true,
        value: mean(loads.map((l) => l.value)),
        unit: sample.unit || 'kg',
        mode: sample.mode || 'total',
        provenance: sample.provenance || 'entered',
        assistance: sample.assistance === true
      };
    }
  } else {
    load = { recorded: false, value: null, unit: null, mode: null, provenance: 'absent' };
  }
  return {
    totalReps: mean(reps) != null ? Math.round(mean(reps) * 10) / 10 : null,
    setCount: mean(sets) != null ? Math.round(mean(sets) * 10) / 10 : null,
    perSet: mean(per) != null ? Math.round(mean(per) * 10) / 10 : null,
    load,
    durationSec: mean(durs) != null ? Math.round(mean(durs)) : null,
    date: pts[pts.length - 1]?.date || null
  };
}

export { readRecordedLoad, pointFromSession };
