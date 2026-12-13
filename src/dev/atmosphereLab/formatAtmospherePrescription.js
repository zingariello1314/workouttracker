/**
 * Formatage des prescriptions Atmosphere — réutilise la sémantique Sport
 * (unités temps / reps / isométrie). SPORT-LAYOUT-05.
 */

import { parsePrescriptionFromSeries } from '../../utils/programPrescriptionNormalizer.js';
import { detectExerciseUnit } from '../../utils/exerciseCalculations.js';

/**
 * Parse « 4×12 », « 4×30 sec », « 4×1 min » en séries typées.
 * Les motifs temporels sont prioritaires pour éviter « 4 × 1 » sur Wall sit.
 */
export function parseSeriesToTypedSets(seriesText, repsStored) {
  const raw = String(seriesText || '').trim();
  const sets = [];

  const timeSets = raw.match(/(\d+)\s*[x×]\s*(\d+)\s*(sec|min|s)\b/i);
  if (timeSets) {
    const n = Math.min(12, parseInt(timeSets[1], 10) || 1);
    const val = parseInt(timeSets[2], 10) || 0;
    let unit = timeSets[3].toLowerCase();
    if (unit === 's') unit = 'sec';
    for (let i = 0; i < n; i += 1) {
      sets.push({ reps: val, unit, weight: null, done: false });
    }
    return sets;
  }

  const loneTime = raw.match(/^(\d+)\s*(sec|min|s)\b/i);
  if (loneTime) {
    let unit = loneTime[2].toLowerCase();
    if (unit === 's') unit = 'sec';
    sets.push({
      reps: parseInt(loneTime[1], 10) || 0,
      unit,
      weight: null,
      done: false
    });
    return sets;
  }

  const m = raw.match(/(\d+)\s*[x×]\s*(\d+(?:\s*-\s*\d+)?)/i);
  if (m) {
    const n = Math.min(12, parseInt(m[1], 10) || 1);
    const repsPart = m[2].replace(/\s/g, '');
    const reps = parseInt(repsPart, 10) || 0;
    // Si le texte contient encore une unité après le match (ex. « 4×1min » collé)
    const trailingUnit = raw.slice(m.index + m[0].length).match(/^\s*(sec|min|s)\b/i);
    let unit = '';
    if (trailingUnit) {
      unit = trailingUnit[1].toLowerCase();
      if (unit === 's') unit = 'sec';
    }
    for (let i = 0; i < n; i += 1) {
      sets.push({ reps, unit, weight: null, done: false });
    }
    return sets;
  }

  if (Number.isFinite(Number(repsStored)) && Number(repsStored) > 0) {
    sets.push({ reps: Number(repsStored), unit: '', weight: null, done: false });
    return sets;
  }

  if (raw) {
    sets.push({ reps: raw, unit: '', weight: null, done: false });
  } else {
    sets.push({ reps: '—', unit: '', weight: null, done: false });
  }
  return sets;
}

function formatUnitSuffix(unit) {
  if (!unit) return '';
  const u = String(unit).toLowerCase();
  if (u === 'sec' || u === 's') return ' s';
  if (u === 'min') return ' min';
  return '';
}

/**
 * Ligne compacte pour une ligne d'exercice (sans autofill / consultation).
 */
export function formatAtmospherePrescriptionLine(exercise) {
  if (!exercise) return '—';

  const seriesText = exercise.variant || exercise.series || '';
  const parsed = parsePrescriptionFromSeries(seriesText, {
    name: exercise.name,
    series: seriesText
  });

  if (parsed && !parsed.skip && parsed.displaySeries) {
    return parsed.displaySeries.replace(/×/g, ' × ');
  }

  const sets = Array.isArray(exercise.sets) ? exercise.sets : [];
  if (sets.length) {
    const unit = sets[0]?.unit || '';
    const unitInfo = detectExerciseUnit({
      name: exercise.name,
      series: seriesText || `${sets.length}×${sets[0]?.reps}${unit}`
    });
    const effectiveUnit =
      unit ||
      (unitInfo?.isTimeBased ? unitInfo.unit : '') ||
      '';

    const repsList = sets.map((s) => Number(s?.reps));
    const uniform =
      repsList.length > 0 &&
      repsList.every((r) => Number.isFinite(r) && r === repsList[0]);

    if (uniform && Number.isFinite(repsList[0])) {
      const suffix = formatUnitSuffix(effectiveUnit || sets[0]?.unit);
      if (sets.length === 1 && suffix) return `${repsList[0]}${suffix}`;
      return `${sets.length} × ${repsList[0]}${suffix}`;
    }

    if (unitInfo?.isTimeBased) {
      const best = Math.max(...repsList.filter(Number.isFinite), 0);
      const suffix = formatUnitSuffix(effectiveUnit || unitInfo.unit);
      return sets.length > 1
        ? `${sets.length} × ${best}${suffix}`
        : `${best}${suffix}`;
    }

    if (sets.length > 1) {
      return `${sets.length} séries (${repsList.filter(Number.isFinite).join('+')})`;
    }
    if (Number.isFinite(repsList[0])) {
      return `${repsList[0]}${formatUnitSuffix(effectiveUnit)}`;
    }
  }

  if (seriesText) return seriesText;
  return '—';
}
