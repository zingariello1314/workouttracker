/**
 * Visual Insight Engine — V0–V3 structurel.
 * PresentationPlanner → ChartPlanner → ChartValidator → ChartRenderer(spec)
 * Réutilise buildVisualInsightSpec / charts existants. Pas de 2e bibliothèque.
 */

import { buildVisualInsightSpec, attachVisualInsight } from './analysisVisualInsight';

export const VIE_SCHEMA = 'momentum.visualInsightEngine.v1';
export const VIE_STATUS = 'v0_v3_structural';

/**
 * V1 — décide si un graphique apporte quelque chose.
 */
export function planPresentation(discovery) {
  const kind = String(discovery?.kind || '');
  const m = discovery?.metrics || {};
  const thesis = m.leadThesis || discovery?.title || '';
  const hasSeries =
    Array.isArray(m.sessionTotals) ||
    Array.isArray(m.sessions) ||
    Array.isArray(m.composedEvidence?.observations);
  const hasVolumeDecomp =
    m.freqEffect != null ||
    m.contentEffect != null ||
    kind === 'span_volume_vs_frequency' ||
    kind === 'disc_composed_volume_decomp' ||
    String(kind).startsWith('ahp_');
  const hasConcentration =
    m.moveShareOfParentWindow != null || kind.includes('relative_concentration');
  const hasCalendar =
    kind === 'disc_volume_shape' || kind === 'disc_calendar_rhythm';

  let mode = 'text';
  let reason = 'graphique_non_necessaire';
  if (hasVolumeDecomp || hasConcentration || hasCalendar || hasSeries) {
    mode = 'text_plus_chart';
    reason = 'relation_ou_trajectoire_a_demontrer';
  }
  if (m.suppressVisual === true || m.visualKind === 'none') {
    mode = 'text';
    reason = 'visuel_supprime_explicite';
  }

  return {
    schema: VIE_SCHEMA,
    stage: 'PresentationPlanner',
    mode,
    reason,
    thesis: String(thesis).slice(0, 160),
    phenomenonKind: kind,
    wantsChart: mode === 'text_plus_chart' || mode === 'hybrid_deep'
  };
}

/**
 * V2 — choisit / construit le spec graphique (délègue aux builders existants).
 */
export function planChart(discovery, presentation = null) {
  const pres = presentation || planPresentation(discovery);
  if (!pres.wantsChart) {
    return {
      schema: VIE_SCHEMA,
      stage: 'ChartPlanner',
      spec: null,
      abstainReason: pres.reason
    };
  }
  const spec = buildVisualInsightSpec(discovery);
  return {
    schema: VIE_SCHEMA,
    stage: 'ChartPlanner',
    spec,
    abstainReason: spec ? null : 'aucun_builder_applicable',
    reusedBuilders: true
  };
}

/**
 * V3 — valide unités, populations, zéros inventés, continuité fictive.
 */
export function validateChartSpec(spec, discovery = null) {
  const issues = [];
  if (!spec) {
    return {
      schema: VIE_SCHEMA,
      stage: 'ChartValidator',
      ok: false,
      issues: [{ code: 'no_spec', severity: 'block', message: 'Spec absent' }],
      adaptedSpec: null
    };
  }

  const series = Array.isArray(spec.series) ? spec.series : [];
  if (!series.length) {
    issues.push({ code: 'empty_series', severity: 'block', message: 'Série vide' });
  }

  // Unités incompatibles sur un même axe
  const units = new Set(
    series
      .map((s) => s.unit || s.yUnit || spec.yUnit || null)
      .filter(Boolean)
  );
  if (units.size > 1 && !spec.dualAxis && !spec.normalized) {
    issues.push({
      code: 'incompatible_units',
      severity: 'block',
      message: `Unités mélangées: ${[...units].join(', ')}`
    });
  }

  // Zéros inventés pour valeurs manquantes
  for (const s of series) {
    const pts = Array.isArray(s.points) ? s.points : Array.isArray(s.data) ? s.data : [];
    for (const p of pts) {
      if (p && p.missing === true && (p.y === 0 || p.value === 0)) {
        issues.push({
          code: 'missing_as_zero',
          severity: 'block',
          message: 'Valeur manquante représentée comme zéro'
        });
        break;
      }
    }
  }

  // Continuité temporelle fictive
  if (spec.kind === 'trajectory_sessions' && spec.connectGaps === true && !spec.gapsDeclared) {
    issues.push({
      code: 'fictive_continuity',
      severity: 'adapt',
      message: 'Courbe reliant des observations espacées sans déclarer les trous'
    });
  }

  // Populations mélangées
  if (spec.populationA && spec.populationB && spec.populationA !== spec.populationB && !spec.populationsDeclared) {
    issues.push({
      code: 'mixed_populations',
      severity: 'block',
      message: 'Populations distinctes sur le même graphique'
    });
  }

  const blocking = issues.filter((i) => i.severity === 'block');
  let adaptedSpec = spec;
  if (issues.some((i) => i.code === 'fictive_continuity')) {
    adaptedSpec = { ...spec, connectGaps: false, gapsDeclared: true };
  }

  return {
    schema: VIE_SCHEMA,
    stage: 'ChartValidator',
    ok: blocking.length === 0,
    issues,
    adaptedSpec: blocking.length ? null : adaptedSpec
  };
}

/**
 * Renderer contract : le composant React existant consomme le spec validé.
 */
export function renderChartContract(validated) {
  if (!validated?.ok || !validated.adaptedSpec) {
    return {
      schema: VIE_SCHEMA,
      stage: 'ChartRenderer',
      render: false,
      reason: validated?.issues?.[0]?.code || 'validation_failed'
    };
  }
  return {
    schema: VIE_SCHEMA,
    stage: 'ChartRenderer',
    render: true,
    spec: validated.adaptedSpec,
    component: 'AnalysisVisualInsight'
  };
}

/**
 * Pipeline complet pour une découverte.
 */
export function runVisualInsightPipeline(discovery) {
  const presentation = planPresentation(discovery);
  const chartPlan = planChart(discovery, presentation);
  const validation = validateChartSpec(chartPlan.spec, discovery);
  const render = renderChartContract(validation);
  return {
    schema: VIE_SCHEMA,
    status: VIE_STATUS,
    presentation,
    chartPlan: { ...chartPlan, spec: chartPlan.spec ? { kind: chartPlan.spec.kind } : null },
    validation: {
      ok: validation.ok,
      issues: validation.issues
    },
    render,
    spec: render.render ? render.spec : null
  };
}

/**
 * Attache le parcours VIE aux métriques (en plus de visualInsight legacy).
 */
export function attachVisualInsightEngine(discovery) {
  const withLegacy = attachVisualInsight(discovery);
  const pipeline = runVisualInsightPipeline(withLegacy);
  if (!pipeline.spec) {
    return {
      ...withLegacy,
      metrics: {
        ...(withLegacy.metrics || {}),
        visualInsightEngine: {
          status: pipeline.status,
          presentation: pipeline.presentation,
          validation: pipeline.validation,
          render: false
        }
      }
    };
  }
  return {
    ...withLegacy,
    metrics: {
      ...(withLegacy.metrics || {}),
      visualInsight: pipeline.spec,
      visualKind: pipeline.spec.kind,
      visualInsightEngine: {
        status: pipeline.status,
        presentation: pipeline.presentation,
        validation: pipeline.validation,
        render: true,
        proofLinks: extractProofLinks(pipeline.spec)
      }
    }
  };
}

/**
 * Lien graphique → observation source (ids existants, pas un 2e historique).
 */
export function extractProofLinks(spec) {
  if (!spec) return [];
  const links = [];
  const series = Array.isArray(spec.series) ? spec.series : [];
  for (const s of series) {
    const pts = Array.isArray(s.points) ? s.points : Array.isArray(s.data) ? s.data : [];
    for (const p of pts) {
      if (!p || typeof p !== 'object') continue;
      const date = p.date || p.ymd || p.x || null;
      const exerciseId = p.exerciseId || p.id || spec.exerciseId || null;
      if (date || exerciseId) {
        links.push({
          date: date ? String(date).slice(0, 10) : null,
          exerciseId: exerciseId != null ? String(exerciseId) : null,
          storageKey:
            date && exerciseId ? `${String(date).slice(0, 10)}_${exerciseId}` : null,
          value: p.y ?? p.value ?? p.reps ?? null
        });
      }
    }
  }
  return links.slice(0, 40);
}

/**
 * Navigue d’un point graphique vers la clé de séance (contrat UI).
 */
export function resolveChartPointToSessionKey(point, spec = null) {
  if (!point) return null;
  const date = point.date || point.ymd || null;
  const exerciseId = point.exerciseId || spec?.exerciseId || null;
  if (!date || exerciseId == null) return null;
  return {
    sessionDay: String(date).slice(0, 10),
    exerciseId: String(exerciseId),
    storageKey: `${String(date).slice(0, 10)}_${exerciseId}`,
    navigate: 'existing_session_detail'
  };
}
