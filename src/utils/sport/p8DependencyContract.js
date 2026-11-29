/**
 * P8 — Contrat de dépendances analytiques.
 * Relie sources → faits → découvertes → implications → publications,
 * pour expliquer pourquoi un résultat est (ou n’est pas) recalculé.
 */

export const P8_DEPENDENCY_SCHEMA = 'momentum.p8DependencyImpact.v1';

export const MUTATION_KIND = Object.freeze({
  HISTORICAL_SESSION_CORRECTION: 'historical_session_correction',
  NEW_SESSION: 'new_session',
  SETS_OR_REPS_CORRECTION: 'sets_or_reps_correction',
  WEIGHT_CORRECTION: 'weight_correction',
  DELETE_OR_CANCEL: 'delete_or_cancel',
  PROGRAM_CHANGE: 'program_change',
  PLAN_SNAPSHOT: 'plan_snapshot',
  OBJECTIVE_CHANGE: 'objective_change',
  GARMIN_UPDATE: 'garmin_update',
  FEEDBACK: 'feedback',
  IDENTITY_RELINK: 'identity_relink',
  UNKNOWN: 'unknown'
});

/** Couches touchées — du plus bas (source) au plus haut (publication). */
export const DEPENDENCY_LAYER = Object.freeze({
  SOURCE: 'source',
  IDENTITY: 'identity',
  DATE: 'date',
  POPULATION: 'population',
  FACT: 'fact',
  METRIC: 'metric',
  COMPARISON: 'comparison',
  DISCOVERY: 'discovery',
  IMPLICATION: 'implication',
  ADVICE: 'advice',
  SCENARIO: 'scenario',
  VISUAL: 'visual',
  PUBLICATION: 'publication',
  MEMORY: 'memory'
});

export const IMPACT_DECISION = Object.freeze({
  MUST_RECOMPUTE: 'must_recompute',
  MAY_RECOMPUTE: 'may_recompute',
  INDEPENDENT: 'independent',
  SAFETY_BROADEN: 'safety_broaden'
});

/**
 * Parse une clé checked/reps `YYYY-MM-DD_exerciseId(_semaineA|B)?`.
 */
export function parseSportStorageKey(key) {
  const m = String(key || '').match(/^(\d{4}-\d{2}-\d{2})_(.+)$/);
  if (!m) return { ok: false, date: null, exerciseId: null, raw: key };
  let exerciseId = m[2].replace(/_(semaineA|semaineB)$/, '');
  return { ok: true, date: m[1], exerciseId, raw: String(key) };
}

/**
 * Fenêtre [start,end] contient-elle la date ?
 */
export function windowContainsDate(window, dateYmd) {
  if (!window?.end || !dateYmd) return false;
  // « Toujours » : start null = tout l’historique connu jusqu’à end (pas de plafond 3650).
  if (window.start == null) return dateYmd <= window.end;
  return dateYmd >= window.start && dateYmd <= window.end;
}

/**
 * Construit une mutation structurée à partir d’une correction de séance.
 * Ne muter pas les données sources — pure description.
 */
export function describeSessionCorrectionMutation({
  storageKey = null,
  exerciseId = null,
  date = null,
  beforeValue = null,
  afterValue = null,
  field = 'reps',
  recordedAt = null,
  mutationKind = MUTATION_KIND.HISTORICAL_SESSION_CORRECTION
} = {}) {
  const parsed = storageKey ? parseSportStorageKey(storageKey) : { ok: false };
  const ymd = date || parsed.date;
  const exId = exerciseId != null ? String(exerciseId) : parsed.exerciseId;
  const beforeN = beforeValue == null ? null : Number(beforeValue);
  const afterN = afterValue == null ? null : Number(afterValue);
  const delta =
    Number.isFinite(beforeN) && Number.isFinite(afterN) ? afterN - beforeN : null;
  return {
    schema: 'momentum.p8Mutation.v1',
    kind: mutationKind,
    field,
    storageKey: storageKey || (ymd && exId ? `${ymd}_${exId}` : null),
    date: ymd,
    exerciseId: exId,
    beforeValue: beforeN,
    afterValue: afterN,
    delta,
    isCorrection: true,
    isNewSession: false,
    recordedAt: recordedAt || new Date().toISOString(),
    provenance: {
      knowledgeKind: 'retrospective_data_correction',
      notSportEvolution: true
    }
  };
}

/**
 * Extrait les ancres de dépendance d’une découverte / carte.
 */
export function extractDiscoveryDependencyAnchors(discovery) {
  const m = discovery?.metrics || {};
  const exerciseIds = new Set();
  const dates = new Set();
  const populations = new Set();
  const phenomenonIds = new Set();

  const pushEx = (v) => {
    if (v != null && v !== '') exerciseIds.add(String(v));
  };
  const pushDate = (v) => {
    if (v && /^\d{4}-\d{2}-\d{2}/.test(String(v))) dates.add(String(v).slice(0, 10));
  };

  pushEx(m.exerciseId);
  pushEx(m.storageId);
  pushEx(discovery?.exerciseId);
  (m.exerciseIds || []).forEach(pushEx);
  (m.participantIds || []).forEach(pushEx);
  (m.dates || []).forEach(pushDate);
  (m.sessions || []).forEach((s) => {
    if (typeof s === 'string') pushDate(s);
    else {
      pushDate(s?.date);
      pushEx(s?.exerciseId);
    }
  });
  if (m.window?.start) pushDate(m.window.start);
  if (m.window?.end) pushDate(m.window.end);
  if (discovery?.window?.start) pushDate(discovery.window.start);
  if (discovery?.window?.end) pushDate(discovery.window.end);

  // Fenêtres / références hors période principale (comparateurs, baselines, arcs).
  const refWindows = [];
  const pushWin = (w, role) => {
    if (w?.start && w?.end) refWindows.push({ start: w.start, end: w.end, role });
  };
  pushWin(m.prevWindow || m.previousWindow, 'previous_period');
  pushWin(m.comparisonWindow, 'comparison');
  pushWin(m.habitWindow || m.baselineWindow, 'personal_reference');
  pushWin(m.trajectoryWindow || m.arcWindow, 'trajectory_arc');
  pushWin(m.regularityWindow, 'regularity_reference');
  pushWin(m.exposureWindow, 'muscle_exposure');
  if (Array.isArray(m.comparisonWindows)) {
    m.comparisonWindows.forEach((w) => pushWin(w, 'comparison'));
  }
  for (const w of refWindows) {
    pushDate(w.start);
    pushDate(w.end);
  }

  if (m.populationId) populations.add(String(m.populationId));
  if (m.population) populations.add(String(m.population));
  if (discovery?.phenomenonId) phenomenonIds.add(String(discovery.phenomenonId));
  if (m.phenomenonId) phenomenonIds.add(String(m.phenomenonId));
  if (m.phenomenonKey) phenomenonIds.add(String(m.phenomenonKey));

  const p7Code = m.p7?.implication?.code || null;
  const hasVisual = Boolean(m.visualInsight);
  const kind = discovery?.kind || null;
  const contributesToAggregates = Boolean(
    /volume|decomp|family|composed|program_family|muscle_share|freq_content|concentration|comparable/i.test(
      String(kind || '')
    ) || discovery?.nature === 'trajectory' && !(m.exerciseId || m.storageId)
  );

  return {
    exerciseIds: [...exerciseIds],
    dates: [...dates],
    populations: [...populations],
    phenomenonIds: [...phenomenonIds],
    kind,
    id: discovery?.id || discovery?.publicationId || null,
    window: m.window || discovery?.window || null,
    referenceWindows: refWindows,
    contributesToAggregates,
    p7ImplicationCode: p7Code,
    hasP7: Boolean(m.p7?.implication?.text || p7Code),
    hasVisual,
    dependsOnObjective: Boolean(
      m.p7?.advice?.conditions?.includes?.('user_objective') ||
        m.dependsOnObjective ||
        discovery?.kind === 'disc_p7_objective_advice'
    )
  };
}

/**
 * Une découverte est-elle impactée par la mutation ?
 * Retourne décision + motif (pourquoi oui / pourquoi non).
 */
export function assessDiscoveryImpact(mutation, discovery, { periodWindow = null } = {}) {
  const anchors = extractDiscoveryDependencyAnchors(discovery);
  const reasons = [];
  let hit = false;

  if (mutation?.exerciseId && anchors.exerciseIds.includes(String(mutation.exerciseId))) {
    hit = true;
    reasons.push({
      layer: DEPENDENCY_LAYER.IDENTITY,
      detail: `même exerciseId ${mutation.exerciseId}`
    });
  }

  if (mutation?.date) {
    if (anchors.dates.includes(mutation.date)) {
      hit = true;
      reasons.push({ layer: DEPENDENCY_LAYER.DATE, detail: `date ancrée ${mutation.date}` });
    }
    // Références / comparateurs hors fenêtre principale.
    for (const rw of anchors.referenceWindows || []) {
      if (windowContainsDate(rw, mutation.date)) {
        hit = true;
        reasons.push({
          layer: DEPENDENCY_LAYER.COMPARISON,
          detail: `référence ${rw.role} [${rw.start}→${rw.end}] contient ${mutation.date}`
        });
      }
    }
    const win = anchors.window || periodWindow;
    if (windowContainsDate(win, mutation.date)) {
      // Agrégats : exerciseId distinct peut quand même contribuer (volume journée / période).
      const aggregateWindow =
        anchors.contributesToAggregates ||
        /volume|decomp|family|composed|program_family|muscle_share|freq_content|concentration/i.test(
          String(discovery?.kind || '')
        ) ||
        (discovery?.nature === 'trajectory' && anchors.exerciseIds.length === 0);
      const otherSubject =
        anchors.exerciseIds.length > 0 &&
        mutation.exerciseId &&
        !anchors.exerciseIds.includes(String(mutation.exerciseId));
      if (otherSubject && aggregateWindow) {
        hit = true;
        reasons.push({
          layer: DEPENDENCY_LAYER.METRIC,
          detail: `agrégat de fenêtre — exerciseId distinct mais contribution possible (${mutation.exerciseId})`
        });
      } else if (otherSubject && !aggregateWindow) {
        if (!hit) {
          reasons.push({
            layer: DEPENDENCY_LAYER.IDENTITY,
            detail: `fenêtre commune mais sujet distinct non agrégé (${anchors.exerciseIds.join(',')})`
          });
        }
      } else if (aggregateWindow || anchors.exerciseIds.length === 0) {
        hit = true;
        reasons.push({
          layer: DEPENDENCY_LAYER.METRIC,
          detail: `fenêtre [${win?.start}→${win?.end}] contient ${mutation.date}`
        });
      } else if (!hit) {
        reasons.push({
          layer: DEPENDENCY_LAYER.DATE,
          detail: `fenêtre contient la date sans ancre d’identité partagée`
        });
      }
    }
  }

  if (mutation?.kind === MUTATION_KIND.OBJECTIVE_CHANGE) {
    if (anchors.dependsOnObjective || anchors.hasP7) {
      hit = true;
      reasons.push({
        layer: DEPENDENCY_LAYER.ADVICE,
        detail: 'conseil / implication potentiellement liée à l’objectif'
      });
    } else {
      return {
        decision: IMPACT_DECISION.INDEPENDENT,
        reasons: [
          {
            layer: DEPENDENCY_LAYER.FACT,
            detail: 'faits sportifs indépendants de l’objectif utilisateur'
          }
        ],
        anchors,
        layers: []
      };
    }
  }

  if (mutation?.kind === MUTATION_KIND.FEEDBACK) {
    return {
      decision: IMPACT_DECISION.INDEPENDENT,
      reasons: [
        {
          layer: DEPENDENCY_LAYER.PUBLICATION,
          detail: 'feedback éditorial — ne recalcule pas les faits'
        }
      ],
      anchors,
      layers: []
    };
  }

  if (!hit) {
    return {
      decision: IMPACT_DECISION.INDEPENDENT,
      reasons:
        reasons.length > 0
          ? reasons
          : [
              {
                layer: DEPENDENCY_LAYER.DISCOVERY,
                detail: 'aucune ancre partagée (exercice, date, fenêtre volumétrique)'
              }
            ],
      anchors,
      layers: []
    };
  }

  const layers = [
    DEPENDENCY_LAYER.FACT,
    DEPENDENCY_LAYER.METRIC,
    DEPENDENCY_LAYER.DISCOVERY
  ];
  if (anchors.hasP7) layers.push(DEPENDENCY_LAYER.IMPLICATION);
  if (anchors.hasVisual) layers.push(DEPENDENCY_LAYER.VISUAL);
  layers.push(DEPENDENCY_LAYER.PUBLICATION, DEPENDENCY_LAYER.MEMORY);

  return {
    decision: IMPACT_DECISION.MUST_RECOMPUTE,
    reasons,
    anchors,
    layers
  };
}

/**
 * Horizons / périodes touchés par une date de mutation.
 * Inclut les horizons dont la fenêtre principale OU une fenêtre de comparaison
 * (previous / habit / baseline fournie dans periodWindows[period].comparisons) contient la date.
 */
export function affectedPeriodsForDate(dateYmd, periodsOrder, periodWindows = {}) {
  if (!dateYmd) {
    return {
      periods: [...(periodsOrder || [])],
      decision: IMPACT_DECISION.SAFETY_BROADEN,
      reason: 'date absente — élargissement de sécurité'
    };
  }
  const hit = [];
  const skipped = [];
  for (const period of periodsOrder || []) {
    const win = periodWindows[period];
    if (!win?.start || !win?.end) {
      hit.push(period);
      continue;
    }
    if (windowContainsDate(win, dateYmd)) {
      hit.push(period);
      continue;
    }
    // previous / habit / comparisons explicites — pas baseline/longTerm global
    // (sinon today/7d seraient toujours invalidés par toute date ≤90 j.).
    const comps = [
      win.previous,
      win.habit,
      win.comparison,
      ...(Array.isArray(win.comparisons) ? win.comparisons : [])
    ].filter(Boolean);
    const viaComp = comps.find((c) => windowContainsDate(c, dateYmd));
    if (viaComp) {
      hit.push(period);
      continue;
    }
    skipped.push({ period, reason: `fenêtre [${win.start}→${win.end}] hors ${dateYmd}` });
  }
  return {
    periods: hit,
    skipped,
    decision: IMPACT_DECISION.MUST_RECOMPUTE,
    reason: `date ${dateYmd} ∈ ${hit.length} horizon(s) (principal ou comparateur)`
  };
}

/**
 * Dossier d’impact complet — répond « pourquoi recalculer / pourquoi pas ».
 */
export function buildDependencyImpactReport({
  mutation,
  discoveries = [],
  periodsOrder = [],
  periodWindows = {},
  incompleteAnchors = false
} = {}) {
  const periodImpact = affectedPeriodsForDate(mutation?.date, periodsOrder, periodWindows);
  const perDiscovery = (discoveries || []).map((d) => {
    const impact = assessDiscoveryImpact(mutation, d, {
      periodWindow: d?.metrics?.window || d?.window || null
    });
    return {
      id: d?.id || d?.kind,
      kind: d?.kind,
      title: d?.title || null,
      ...impact
    };
  });

  const recompute = perDiscovery.filter((x) => x.decision === IMPACT_DECISION.MUST_RECOMPUTE);
  const independent = perDiscovery.filter((x) => x.decision === IMPACT_DECISION.INDEPENDENT);

  let safetyBroaden = incompleteAnchors || !mutation?.date;
  if (safetyBroaden) {
    return {
      schema: P8_DEPENDENCY_SCHEMA,
      mutation,
      decision: IMPACT_DECISION.SAFETY_BROADEN,
      reason:
        'dépendances incomplètes ou date absente — justesse prioritaire : élargir le recalcul',
      periods: periodImpact.periods.length
        ? periodImpact.periods
        : [...(periodsOrder || [])],
      periodsSkipped: periodImpact.skipped || [],
      recomputeDiscoveries: recompute,
      independentDiscoveries: independent,
      whyRecompute: recompute.map((r) => ({
        id: r.id,
        reasons: r.reasons
      })),
      whyNot: independent.map((r) => ({
        id: r.id,
        reasons: r.reasons
      }))
    };
  }

  return {
    schema: P8_DEPENDENCY_SCHEMA,
    mutation,
    decision: IMPACT_DECISION.MUST_RECOMPUTE,
    reason: periodImpact.reason,
    periods: periodImpact.periods,
    periodsSkipped: periodImpact.skipped || [],
    recomputeDiscoveries: recompute,
    independentDiscoveries: independent,
    whyRecompute: recompute.map((r) => ({ id: r.id, reasons: r.reasons })),
    whyNot: independent.map((r) => ({ id: r.id, reasons: r.reasons }))
  };
}
