/**
 * Impact arithmétique des patches APE sélectionnés.
 * Les répétitions, séries et durées restent séparées : aucune équivalence
 * physiologique ou charge d'entraînement n'est inventée.
 */

const DIMENSIONS = Object.freeze([
  { key: 'reps', output: 'reps', fields: ['total', 'totalReps', 'reps'] },
  { key: 'sets', output: 'sets', fields: ['sets', 'setCount'] },
  {
    key: 'durationSeconds',
    output: 'durationSeconds',
    fields: ['durationSeconds', 'totalDurationSeconds']
  }
]);

/**
 * @param {object[]|object} input Patches, ou { patches }.
 */
export function calculateApeImpact(input = []) {
  const patches = Array.isArray(input) ? input : input?.patches || input?.selectedPatches || [];
  const selected = (patches || []).filter((patch) => patch && patch.selected !== false);
  const aggregate = emptyAggregate();
  const byExercise = {};
  const bySession = {};

  for (const patch of selected) {
    const multiplier = positiveInteger(
      patch.sessionsPerCycle ?? patch.occurrencesPerCycle ?? patch.multiplier,
      1
    );
    const before = patch.beforeSignature || patch.before || patch.prescription || null;
    const after =
      patch.afterSignature || patch.after || patch.candidateSignature || patch.trialSignature || null;
    const exerciseKey = String(
      patch.exerciseOccurrenceId ?? patch.exerciseId ?? patch.target?.exerciseOccurrenceId ?? 'unknown'
    );
    const sessionKey = String(patch.sessionId ?? patch.slotId ?? patch.target?.slotId ?? 'unknown');

    accumulate(aggregate, before, after, multiplier);
    if (!byExercise[exerciseKey]) byExercise[exerciseKey] = emptyAggregate();
    if (!bySession[sessionKey]) bySession[sessionKey] = emptyAggregate();
    accumulate(byExercise[exerciseKey], before, after, multiplier);
    accumulate(bySession[sessionKey], before, after, multiplier);
  }

  return {
    selectedPatchCount: selected.length,
    dimensions: aggregate,
    byExercise,
    bySession,
    cycle: {
      selectedPatchCount: selected.length,
      dimensions: cloneAggregate(aggregate)
    },
    physiologyClaimed: false
  };
}

export const computeApeImpact = calculateApeImpact;
export const calculateCumulativeImpact = calculateApeImpact;

function emptyAggregate() {
  return {
    reps: emptyDimension(),
    sets: emptyDimension(),
    durationSeconds: emptyDimension()
  };
}

function emptyDimension() {
  return { before: 0, after: 0, delta: 0, comparablePatches: 0 };
}

function accumulate(aggregate, before, after, multiplier) {
  for (const dimension of DIMENSIONS) {
    const beforeValue = readMetric(before, dimension);
    const afterValue = readMetric(after, dimension);
    if (!Number.isFinite(beforeValue) || !Number.isFinite(afterValue)) continue;
    const bucket = aggregate[dimension.output];
    bucket.before += beforeValue * multiplier;
    bucket.after += afterValue * multiplier;
    bucket.delta += (afterValue - beforeValue) * multiplier;
    bucket.comparablePatches += 1;
  }
}

function readMetric(signature, dimension) {
  if (!signature || typeof signature !== 'object') return null;
  if (dimension.key === 'reps' && signature.volumeMode === 'duration') return null;
  for (const field of dimension.fields) {
    if (signature[field] == null || String(signature[field]).trim() === '') continue;
    const value = Number(signature[field]);
    if (Number.isFinite(value)) return value;
  }
  if (dimension.key === 'durationSeconds') {
    if (signature.durationMinutes == null || String(signature.durationMinutes).trim() === '') {
      return null;
    }
    const minutes = Number(signature.durationMinutes);
    if (Number.isFinite(minutes)) return minutes * 60;
  }
  return null;
}

function positiveInteger(value, fallback) {
  const n = Math.floor(Number(value));
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

function cloneAggregate(aggregate) {
  return Object.fromEntries(
    Object.entries(aggregate).map(([key, value]) => [key, { ...value }])
  );
}
