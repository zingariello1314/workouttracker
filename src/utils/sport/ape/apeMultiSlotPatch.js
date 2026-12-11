/**
 * Patches multi-cibles avec signatures éventuellement distinctes.
 */

import { applyPrescriptionPatchToProgram } from './apePrescriptionPatch.js';

/**
 * @param {object} program
 * @param {Array<{ target: object, signature: object, userChosen?: boolean }>} slotPatches
 */
export function applyMultiSlotPrescriptionPatches(program, slotPatches = []) {
  if (!Array.isArray(slotPatches) || !slotPatches.length) {
    return { ok: false, reason: 'no_patches', program: null, changed: [] };
  }

  let current = program;
  const changed = [];
  const missing = [];

  for (const patch of slotPatches) {
    const target = patch.target;
    if (!target?.slotId || !target?.exerciseOccurrenceId) {
      missing.push({ patch, reason: 'bad_target' });
      continue;
    }
    const result = applyPrescriptionPatchToProgram(current, [target], patch.signature);
    if (!result.ok || !result.program) {
      return {
        ok: false,
        reason: result.reason || 'patch_failed',
        program: null,
        changed,
        missing: [...missing, ...(result.missing || [])],
        failedSlotId: target.slotId
      };
    }
    current = result.program;
    for (const row of result.changed || []) {
      changed.push({
        ...row,
        userChosen: Boolean(patch.userChosen),
        engineRecommended: patch.engineRecommended !== false && !patch.userChosen
      });
    }
  }

  return {
    ok: missing.length === 0,
    reason: missing.length ? 'partial' : 'patched',
    program: current,
    changed,
    missing
  };
}
