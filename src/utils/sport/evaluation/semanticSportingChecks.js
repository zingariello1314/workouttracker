/**
 * Contrôles sémantiques sportifs ciblés (légers) — complément à populationMetricChecks.
 * Ne transforme pas toutes les cartes en équations.
 *
 * Statuts :
 * - pass / fail : règle applicable et exécutée
 * - not_applicable : contrat de la règle hors sujet pour cette carte
 * - missing_fields : applicable en principe, champs nécessaires absents
 * - skip : legacy — éviter ; préférer not_applicable / missing_fields
 *
 * Les champs sont résolus depuis metrics plats, metricFacts, volume, composedEvidence
 * et claim.proof — sans inventer de valeurs absentes des preuves.
 */

function num(v) {
  // Inconnu ≠ zéro : null/undefined/'' ne doivent jamais devenir 0.
  if (v == null || v === '') return null;
  if (typeof v === 'boolean') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function hasExplicitNumeric(container, key) {
  if (!container || typeof container !== 'object') return false;
  if (!Object.prototype.hasOwnProperty.call(container, key)) return false;
  return num(container[key]) != null;
}

function textOf(card) {
  return `${card?.title || ''}\n${card?.body || ''}`;
}

function row(id, status, extra = {}) {
  return { id, status, ...extra };
}

function factValue(node) {
  if (node == null) return null;
  if (typeof node === 'object' && node.value != null) return num(node.value);
  return num(node);
}

function proofValue(card, ids = []) {
  const observed =
    card?.claim?.proof?.observedValues ||
    card?.metrics?.observedValues ||
    card?.observedValues ||
    [];
  for (const id of ids) {
    const hit = observed.find((v) => v?.id === id || v?.id === `metric:${id}`);
    const n = num(hit?.value);
    if (n != null) return n;
  }
  return null;
}

/**
 * Résout un scalaire depuis les preuves déjà présentes (pas de second inventaire).
 * Présence explicite requise — un champ absent ne devient jamais 0.
 */
function resolveMetric(card, keys = []) {
  const m = card?.metrics || {};
  const facts = m.metricFacts || {};
  const volume = m.volume || {};
  const ce = m.composedEvidence || {};
  for (const key of keys) {
    if (hasExplicitNumeric(m, key)) return num(m[key]);
    const fromFact = factValue(facts[key]);
    if (fromFact != null) return fromFact;
    if (hasExplicitNumeric(volume, key)) return num(volume[key]);
    if (key === 'meanPerSession' || key === 'windowMeanPerSession') {
      if (hasExplicitNumeric(volume, 'meanPerSession')) return num(volume.meanPerSession);
    }
    if (key === 'sessionCount' || key === 'windowSessionCount') {
      if (hasExplicitNumeric(volume, 'windowSessionCount')) return num(volume.windowSessionCount);
      if (hasExplicitNumeric(volume, 'sessionCount')) return num(volume.sessionCount);
    }
    if (key === 'windowTotalReps' || key === 'recentReps' || key === 'totalReps') {
      if (hasExplicitNumeric(volume, 'windowTotal')) return num(volume.windowTotal);
      if (hasExplicitNumeric(volume, 'totalReps')) return num(volume.totalReps);
    }
    // arcLateMean / arcEarlyMean : autres populations — ne pas les utiliser
    // pour l’équation fenêtre mean×n (évite faux positifs / faux zéros).
    if (key === 'arcLateMean') {
      const v = num(m.shape?.lateMean ?? ce.primaryPhenomenon?.lateMean ?? ce.shape?.lateMean);
      if (v != null) return v;
    }
    if (key === 'arcEarlyMean') {
      const v = num(m.shape?.earlyMean ?? ce.primaryPhenomenon?.earlyMean ?? ce.shape?.earlyMean);
      if (v != null) return v;
    }
    const fromProof = proofValue(card, [key]);
    if (fromProof != null) return fromProof;
  }
  return null;
}

function resolveSetAuthority(card) {
  const m = card?.metrics || {};
  return (
    m.setMechanism?.authority ||
    m.composedEvidence?.decomposition?.authority ||
    m.analyticalReading?.setAuthority ||
    null
  );
}

function resolveSetGranularity(card) {
  const m = card?.metrics || {};
  return (
    m.setMechanism?.granularity ||
    m.trajectorySetGranularity ||
    m.composedEvidence?.decomposition?.granularity ||
    null
  );
}

function resolveSetKind(card) {
  const m = card?.metrics || {};
  return (
    m.trajectorySetMechanism ||
    m.setMechanism?.kind ||
    m.composedEvidence?.decomposition?.kind ||
    null
  );
}

function resolveComparatorMissing(card) {
  const m = card?.metrics || {};
  if (m.comparatorMissing === true || m.comparatorMissing === false) return m.comparatorMissing;
  // Preuve de comparateur déjà présente → pas manquant
  const hasComparator =
    resolveMetric(card, ['prevReps', 'prevWindowTotalReps', 'arcEarlyMean']) != null ||
    m.composedEvidence?.windows?.comparison != null ||
    m.trajectoryReferenceLevels?.arcEarlyMean != null;
  if (hasComparator) return false;
  // Progression affirmée sans aucune ancre → manquant
  return null;
}

function resolveKinshipConfidence(card) {
  return (
    card?.claim?.kinshipConfidence ||
    card?.metrics?.kinshipConfidence ||
    card?.metrics?.composedEvidence?.kinshipConfidence ||
    null
  );
}

function resolveWeightModes(card) {
  const m = card?.metrics || {};
  const modes = m.weightModes || m.composedEvidence?.weightModes || null;
  if (Array.isArray(modes) && modes.length) return modes;
  return null;
}

/**
 * @param {object} card
 * @returns {{ id: string, status: string, reason?: string, detail?: object }[]}
 */
export function runSemanticSportingChecksOnCard(card) {
  const out = [];
  const m = card?.metrics || {};
  const title = String(card?.title || '');
  const body = String(card?.body || '');
  const blob = textOf(card);
  const kind = String(card?.kind || m.kind || '');

  // 1 — retour annoncé sans reps dans la fenêtre
  {
    const windowReps = resolveMetric(card, [
      'windowTotalReps',
      'totalReps',
      'recentReps',
      'windowReps'
    ]);
    const claimsReturn = /revien(t|nent) après/i.test(title);
    const claimsFollow = /suivi hors de (ces|cette)/i.test(title);
    if (!claimsReturn && !claimsFollow) {
      out.push(row('return_title_without_window_event', 'not_applicable', { reason: 'title_not_return_or_followup' }));
    } else if (windowReps == null) {
      out.push(
        row('return_title_without_window_event', 'missing_fields', {
          reason: 'window_reps_field_absent',
          detail: { title }
        })
      );
    } else if (claimsReturn && windowReps <= 0) {
      out.push(
        row('return_title_without_window_event', 'fail', {
          reason: 'title_claims_return_but_window_reps_zero',
          detail: { windowReps, title }
        })
      );
    } else if (claimsFollow && windowReps <= 0) {
      out.push(row('historical_followup_title', 'pass', { detail: { windowReps } }));
    } else {
      out.push(row('return_title_without_window_event', 'pass', { detail: { windowReps } }));
    }
  }

  // 2 — effectifs titre vs metrics (Curl-like « chacune »)
  {
    const titleCounts = [...title.matchAll(/(\d+)\s+séances?/gi)].map((x) => Number(x[1]));
    const metricSessions = [num(m.sessionCount), num(m.sessions), num(m.meanSessions)].filter(
      (n) => n != null
    );
    if (!/chacune/i.test(title) || titleCounts.length < 1) {
      out.push(row('session_count_chacune_mismatch', 'not_applicable', { reason: 'no_chacune_claim' }));
    } else if (metricSessions.length < 2) {
      out.push(
        row('session_count_chacune_mismatch', 'missing_fields', {
          reason: 'need_two_session_metrics',
          detail: { titleCounts, metricSessions }
        })
      );
    } else {
      const distinct = new Set(metricSessions.map((n) => Math.round(n)));
      out.push(
        distinct.size > 1
          ? row('session_count_chacune_mismatch', 'fail', {
              reason: 'title_says_each_but_counts_differ',
              detail: { titleCounts, metricSessions }
            })
          : row('session_count_chacune_mismatch', 'pass')
      );
    }
  }

  // 3 — format annoncé comme manuel alors qu’autorité reconstruite
  {
    const auth = resolveSetAuthority(card);
    const claimsManual = /séries?\s+saisie|manuellement confirm|format (explicitement )?manuel/i.test(blob);
    if (!claimsManual) {
      out.push(row('reconstructed_presented_as_manual', 'not_applicable', { reason: 'no_manual_claim' }));
    } else if (!auth) {
      out.push(
        row('reconstructed_presented_as_manual', 'missing_fields', {
          reason: 'authority_field_absent',
          detail: { claimsManual: true }
        })
      );
    } else if (auth !== 'manual') {
      out.push(
        row('reconstructed_presented_as_manual', 'fail', {
          reason: 'prose_claims_manual_but_authority_not_manual',
          detail: { auth }
        })
      );
    } else {
      out.push(row('reconstructed_presented_as_manual', 'pass', { detail: { auth } }));
    }
  }

  // 4 — format stable affirmé alors que mécanisme more_sets
  {
    const mech = resolveSetKind(card);
    const claimsStable = /format reste identique/i.test(blob);
    if (!claimsStable && mech !== 'more_sets_same_reps') {
      out.push(row('format_stable_vs_more_sets', 'not_applicable', { reason: 'no_stable_or_more_sets_signal' }));
    } else if (claimsStable && !mech) {
      out.push(
        row('format_stable_vs_more_sets', 'missing_fields', {
          reason: 'mechanism_field_absent_with_stable_claim'
        })
      );
    } else if (mech === 'more_sets_same_reps' && claimsStable) {
      out.push(
        row('format_stable_vs_more_sets', 'fail', {
          reason: 'stable_format_prose_with_more_sets_mechanism',
          detail: { mech }
        })
      );
    } else if (mech === 'more_sets_same_reps') {
      out.push(row('format_stable_vs_more_sets', 'pass', { detail: { mech, claimsStable: false } }));
    } else {
      out.push(row('format_stable_vs_more_sets', 'not_applicable', { reason: 'stable_without_more_sets_mech' }));
    }
  }

  // 5 — moyenne × effectif (population fenêtre uniquement — pas arcLateMean)
  {
    const mean = resolveMetric(card, ['meanPerSession', 'windowMeanPerSession']);
    const n = resolveMetric(card, ['sessionCount', 'windowSessionCount']);
    const total = resolveMetric(card, ['windowTotalReps', 'recentReps', 'totalReps']);
    if (m.populationComparable === false) {
      out.push(
        row('mean_times_n_vs_total', 'incomparable', {
          reason: 'population_noncomparable',
          detail: { mean, n, total }
        })
      );
    } else if (mean == null || n == null || n <= 0 || total == null) {
      const equationClaim =
        /\d+\s*répétitions/i.test(blob) &&
        /(séances?|moyenne|par séance|volume)/i.test(blob);
      out.push(
        row(
          'mean_times_n_vs_total',
          equationClaim ? 'missing_fields' : 'not_applicable',
          {
            reason: equationClaim ? 'mean_n_or_total_absent' : 'no_volume_equation_context',
            detail: { mean, n, total }
          }
        )
      );
    } else {
      const expected = mean * n;
      const tol = Math.max(2, Math.abs(expected) * 0.08);
      out.push(
        Math.abs(expected - total) > tol
          ? row('mean_times_n_vs_total', 'fail', {
              reason: 'mean_x_n_diverges_from_total',
              detail: { mean, n, total, expected }
            })
          : row('mean_times_n_vs_total', 'pass', { detail: { mean, n, total } })
      );
    }
  }

  // 6 — mécanisme structurel avec contradiction D / totals_only
  {
    const mech = resolveSetKind(card);
    const setAuth = resolveSetAuthority(card);
    const granularity = resolveSetGranularity(card);
    const claimsFormat = mech === 'more_sets_same_reps' || /série supplémentaire|format.*×/i.test(blob);
    if (!claimsFormat) {
      out.push(row('format_claim_without_admissible_sets', 'not_applicable', { reason: 'no_format_claim' }));
    } else if (setAuth == null && granularity == null) {
      out.push(
        row('format_claim_without_admissible_sets', 'missing_fields', {
          reason: 'authority_or_granularity_absent'
        })
      );
    } else if (setAuth === 'contradiction' || granularity === 'totals_only') {
      out.push(
        row('format_claim_without_admissible_sets', 'fail', {
          reason: 'structural_format_claimed_on_contradiction_or_totals_only',
          detail: { mech, setAuth, granularity }
        })
      );
    } else {
      out.push(
        row('format_claim_without_admissible_sets', 'pass', {
          detail: { mech, setAuth, granularity }
        })
      );
    }
  }

  // 7 — comparaison de charge sans modalité compatible
  {
    const weightModes = resolveWeightModes(card);
    const claimsResistance = /charge|résistance|kg|plus lourd|plus léger/i.test(blob);
    if (!claimsResistance) {
      out.push(row('incompatible_weight_modes', 'not_applicable', { reason: 'no_resistance_claim' }));
    } else if (!Array.isArray(weightModes) || weightModes.length < 2) {
      out.push(
        row('incompatible_weight_modes', 'missing_fields', {
          reason: 'weight_modes_array_absent',
          detail: { weightModes }
        })
      );
    } else if (
      new Set(weightModes.filter(Boolean)).size > 1 &&
      !/modalit|normalis|par main|total/i.test(blob)
    ) {
      out.push(
        row('incompatible_weight_modes', 'fail', {
          reason: 'resistance_compared_across_incompatible_weight_modes',
          detail: { weightModes }
        })
      );
    } else {
      out.push(row('incompatible_weight_modes', 'pass', { detail: { weightModes } }));
    }
  }

  // 8 — progression sans comparateur
  {
    const claimsProgress = /progress|plus (haut|fort|lourd)|monte|augmente|baisse|diminue/i.test(title);
    const comparatorMissing = resolveComparatorMissing(card);
    if (!claimsProgress) {
      out.push(row('progression_without_comparator', 'not_applicable', { reason: 'title_not_directional' }));
    } else if (comparatorMissing == null) {
      out.push(
        row('progression_without_comparator', 'missing_fields', {
          reason: 'comparatorMissing_flag_absent'
        })
      );
    } else if (comparatorMissing === true) {
      out.push(
        row('progression_without_comparator', 'fail', {
          reason: 'progression_announced_but_comparator_missing',
          detail: { title }
        })
      );
    } else {
      out.push(row('progression_without_comparator', 'pass'));
    }
  }

  // 9 — exceptions présentées comme tendance durable
  {
    const story = m.trajectoryPrimaryStory || m.composedEvidence?.primaryPhenomenon?.primaryStory;
    const claimsDurableDecline =
      /recul confirmé|nouveau niveau|palier (plus )?bas|tendance (à la )?baisse install/i.test(blob);
    const isExceptions = story === 'repeated_recent_exceptions' || /sous le niveau habituel/i.test(title);
    if (!isExceptions && !claimsDurableDecline) {
      out.push(row('exceptions_as_durable_trend', 'not_applicable', { reason: 'not_exceptions_card' }));
    } else if (isExceptions && claimsDurableDecline && !/sans (démontrer|conclure)|pas .*palier|exceptions/i.test(blob)) {
      out.push(
        row('exceptions_as_durable_trend', 'fail', {
          reason: 'exceptions_story_with_durable_trend_prose',
          detail: { story, title }
        })
      );
    } else if (isExceptions) {
      out.push(row('exceptions_as_durable_trend', 'pass', { detail: { story } }));
    } else {
      out.push(row('exceptions_as_durable_trend', 'not_applicable', { reason: 'durable_without_exceptions_story' }));
    }
  }

  // 10 — confusion occurrence / mouvement (homonymes)
  {
    const kin = resolveKinshipConfidence(card);
    const assertsSame =
      /même mouvement|même exercice|fusionn/i.test(blob) &&
      /occurrence|stockage|ligne/i.test(blob) === false;
    const homonymContext =
      /curl concentration|deux occurrences|homonym|même nom/i.test(title) ||
      Boolean(m.distinctStorageLine) ||
      (Array.isArray(m.homonymPeerIds) && m.homonymPeerIds.length > 0);
    if (kin === 'name_document_only' && assertsSame) {
      out.push(
        row('occurrence_movement_confusion', 'fail', {
          reason: 'name_only_kinship_asserted_as_same_movement',
          detail: { kin }
        })
      );
    } else if (kin == null && !homonymContext) {
      out.push(row('occurrence_movement_confusion', 'not_applicable', { reason: 'no_kinship_context' }));
    } else if (kin == null) {
      out.push(
        row('occurrence_movement_confusion', 'missing_fields', { reason: 'kinshipConfidence_absent' })
      );
    } else {
      out.push(row('occurrence_movement_confusion', 'pass', { detail: { kin } }));
    }
  }

  return out;
}

/**
 * Agrège la couverture par règle (pas seulement pass/fail/skip).
 */
export function summarizeSemanticCoverage(rows = []) {
  const byRule = {};
  for (const r of rows) {
    const id = r.id || 'unknown';
    if (!byRule[id]) {
      byRule[id] = {
        applicable: 0,
        executed: 0,
        pass: 0,
        fail: 0,
        not_applicable: 0,
        missing_fields: 0,
        incomparable: 0,
        skip: 0
      };
    }
    const b = byRule[id];
    if (r.status === 'pass' || r.status === 'fail') {
      b.applicable += 1;
      b.executed += 1;
      b[r.status] += 1;
    } else if (r.status === 'missing_fields') {
      b.applicable += 1;
      b.missing_fields += 1;
    } else if (r.status === 'incomparable') {
      b.incomparable += 1;
    } else if (r.status === 'not_applicable') {
      b.not_applicable += 1;
    } else {
      b.skip += 1;
    }
  }
  return byRule;
}

/**
 * @param {object[]} cards
 */
export function runSemanticSportingChecks(cards = []) {
  const rows = [];
  let pass = 0;
  let fail = 0;
  let skip = 0;
  let not_applicable = 0;
  let missing_fields = 0;
  let incomparable = 0;
  for (const card of cards || []) {
    const checks = runSemanticSportingChecksOnCard(card);
    for (const c of checks) {
      rows.push({
        cardId: card.id || card.cardId || null,
        period: card.horizon || card.period || null,
        title: card.title || null,
        ...c
      });
      if (c.status === 'pass') pass += 1;
      else if (c.status === 'fail') fail += 1;
      else if (c.status === 'not_applicable') not_applicable += 1;
      else if (c.status === 'missing_fields') missing_fields += 1;
      else if (c.status === 'incomparable') incomparable += 1;
      else skip += 1;
    }
  }
  const coverageByRule = summarizeSemanticCoverage(rows);
  return {
    schema: 'momentum.semanticSportingChecks.v2',
    counts: {
      pass,
      fail,
      skip,
      not_applicable,
      missing_fields,
      incomparable,
      cards: (cards || []).length,
      rows: rows.length,
      executed: pass + fail,
      applicable: pass + fail + missing_fields
    },
    coverageByRule,
    fails: rows.filter((r) => r.status === 'fail').slice(0, 80),
    rows: rows.slice(0, 800)
  };
}
