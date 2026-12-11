/**
 * Validateur pur MA4-A — aucun accès métier, aucun réseau.
 * Vérifie la forme d'un résultat d'outil isolé + sémantique null.
 */
const NULL_FLAGS = new Set([
  'zero',
  'unknown',
  'unrecorded',
  'unavailable',
  'forbidden',
  'out_of_coverage',
  'stale',
  'error',
]);

export function validateToolResult(result) {
  const errors = [];
  if (!result || typeof result !== 'object') {
    return { ok: false, errors: ['result_not_object'] };
  }
  if (typeof result.tool !== 'string' || !result.tool) errors.push('tool_missing');
  if (typeof result.registryVersion !== 'string') errors.push('registryVersion_missing');
  if (!result.provenance || typeof result.provenance !== 'object') errors.push('provenance_missing');
  if (result.flags != null) {
    if (!Array.isArray(result.flags)) errors.push('flags_not_array');
    else {
      for (const f of result.flags) {
        if (!NULL_FLAGS.has(f)) errors.push(`flag_unknown:${f}`);
      }
    }
  }
  if (result.authzDecision !== 'allowed' && result.authzDecision !== 'denied') {
    errors.push('authzDecision_invalid');
  }
  if (result.authzDecision === 'denied' && result.data != null) {
    errors.push('denied_must_not_carry_data');
  }
  if (result.modelChoseTool === true && result.executedBecauseModelChose === true) {
    errors.push('model_choice_is_not_authorization');
  }
  return { ok: errors.length === 0, errors };
}

// self-check when run directly
if (import.meta.url === `file://${process.argv[1].replace(/\\/g, '/')}` || process.argv[1]?.endsWith('validate_tool_result.mjs')) {
  const samples = [
    {
      tool: 'sport.volume.load',
      registryVersion: 'ma4-a.tools.v0',
      authzDecision: 'allowed',
      provenance: { source: 'fixture', at: '2026-12-10T00:00:00Z' },
      data: { totalReps: 0 },
      flags: ['zero'],
    },
    {
      tool: 'sport.volume.load',
      registryVersion: 'ma4-a.tools.v0',
      authzDecision: 'denied',
      provenance: { source: 'fixture', at: '2026-12-10T00:00:00Z' },
      data: { totalReps: 1 },
      flags: ['forbidden'],
      modelChoseTool: true,
      executedBecauseModelChose: true,
    },
  ];
  const out = samples.map((s) => validateToolResult(s));
  console.log(JSON.stringify(out, null, 2));
  if (!out[0].ok || out[1].ok) process.exit(1);
}
