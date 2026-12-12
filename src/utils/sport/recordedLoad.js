/**
 * Lecture de charge saisie — une absence n’est jamais 0 kg.
 */

export function readRecordedLoad(snapshot, date, exerciseId) {
  const absent = { recorded: false, value: null, unit: null, mode: null, provenance: 'absent' };
  const bag = snapshot?.exerciseWeights || null;
  const key = `${date}_${exerciseId}`;
  if (!bag) return absent;
  const raw = bag[key] ?? bag[`${date}_${String(exerciseId)}`];
  if (raw == null || raw === '') return absent;
  const perArm = snapshot?.exerciseWeightPerArm?.[key] === true;
  const inference = snapshot?.exerciseSetLogs?.[key]?.weightInference?.mode || null;
  const replicated = inference === 'replicated' || inference === 'habit';
  const mode = perArm ? 'per_arm' : 'total';
  if (typeof raw === 'object') {
    const value = Number(raw.kg ?? raw.value ?? raw.weight);
    // explicitZero : seulement si le producteur le marque ; sinon ≤0 = absent
    if (raw.explicitZero === true && (value === 0 || value == null)) {
      return {
        recorded: true,
        value: 0,
        unit: raw.unit || 'kg',
        mode: raw.mode || mode,
        provenance: replicated ? 'replicated' : raw.source || 'object',
        assistance: raw.assistance === true,
        explicitZero: true
      };
    }
    const known = Number.isFinite(value) && value > 0;
    return {
      recorded: known,
      value: known ? value : null,
      unit: known ? raw.unit || 'kg' : null,
      mode: known ? raw.mode || mode : null,
      provenance: replicated ? 'replicated' : raw.source || 'object',
      assistance: raw.assistance === true
    };
  }
  const parsed = typeof raw === 'number' ? raw : parseFloat(String(raw).trim().replace(',', '.'));
  if (!Number.isFinite(parsed) || parsed <= 0) return absent;
  return {
    recorded: true,
    value: parsed,
    unit: 'kg',
    mode,
    provenance: replicated ? 'replicated' : 'entered',
    assistance: false
  };
}
