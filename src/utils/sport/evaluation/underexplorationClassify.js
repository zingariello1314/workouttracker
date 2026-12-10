/**
 * Classification partagée des lignes d’underexploration.
 * Un statut brut `never_tested` ne doit jamais devenir `executed_with_result`.
 */

export function classifyUnderexplorationRelation(row) {
  if (!row) return { status: 'missing', note: 'row absent' };
  const status = String(row.status || row.result || row.state || '').toLowerCase();
  const never =
    status === 'never_tested' ||
    /never_tested|not_called|unknown_not_instrumented/.test(status);
  if (never) {
    const reason = row.abstentionReason || row.reason || null;
    if (reason === 'no_producer_or_trigger_in_window') {
      return { status: 'mechanism_absent_or_trigger_not_reached', raw: row, reason };
    }
    return { status: 'not_instrumented_or_not_called', raw: row, reason };
  }
  const abstained = /abstain|skip|not_applicable|n\/a|insufficient/.test(status);
  const tested =
    row.tested === true ||
    row.executed === true ||
    status === 'tested_with_candidate' ||
    status === 'tested_with_result' ||
    status === 'executed' ||
    status === 'tested_with_abstention';
  if (tested && (abstained || status === 'tested_with_abstention')) {
    return { status: 'executed_with_abstention', raw: row };
  }
  if (tested) return { status: 'executed_with_result', raw: row };
  if (abstained) return { status: 'not_applicable_or_abstention', raw: row };
  if (row.triggerReached === false) return { status: 'trigger_not_reached', raw: row };
  if (row.missingData) return { status: 'missing_data', raw: row };
  return { status: 'indeterminate', raw: row };
}
