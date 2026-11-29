/**
 * P7 — arbitrage multi-conseils (spec §11.2 / §11.7).
 * Identifie conseils distincts, liens, incompatibilités ; priorise selon preuves
 * et contexte — sans quota fixe ni priorité universelle entre domaines.
 */

const DOMAIN_OF_TYPE = {
  continuity: 'adherence',
  progression: 'progression',
  recovery: 'recovery',
  coverage: 'coverage',
  nutrition: 'nutrition'
};

/** Paires de types potentiellement incompatibles si sur le même phénomène. */
const TENSION_PAIRS = [
  ['recovery', 'progression'],
  ['continuity', 'recovery']
];

function adviceKey(a) {
  return `${a?.type || 'x'}|${String(a?.code || a?.text || '').slice(0, 80)}`;
}

function samePhenomenon(a, b) {
  if (a?.phenomenonId && b?.phenomenonId && a.phenomenonId === b.phenomenonId) return true;
  if (a?.group && b?.group && a.group === b.group) return true;
  if (a?.sourceDiscoveryKind && a.sourceDiscoveryKind === b.sourceDiscoveryKind) return true;
  // Même famille de conseil + codes proches
  if (a?.type && a.type === b.type && a?.code && a.code === b.code) return true;
  return false;
}

function tensionBetween(a, b) {
  const da = DOMAIN_OF_TYPE[a?.type] || a?.type;
  const db = DOMAIN_OF_TYPE[b?.type] || b?.type;
  return TENSION_PAIRS.some(
    ([x, y]) => (da === x && db === y) || (da === y && db === x)
  );
}

function evidenceScore(item) {
  let s = 0;
  if (item.proofQuality === 'high') s += 3;
  else if (item.proofQuality === 'medium') s += 2;
  else s += 1;
  if (item.fromPriorityDiscovery) s += 1;
  if ((item.sportKnowledgeRefs || []).length) s += 1;
  if (item.conditions?.length) s += 0.5;
  return s;
}

/**
 * Collecte les orientations P7 depuis les découvertes enrichies.
 */
export function collectAdviceCandidates(discoveries = []) {
  const out = [];
  for (const d of discoveries || []) {
    const p7 = d?.metrics?.p7;
    if (!p7?.advice || p7.abstained) continue;
    out.push({
      id: `${d.id || d.kind}|${adviceKey(p7.advice)}`,
      type: p7.advice.type || 'continuity',
      text: p7.advice.text,
      code: p7.implication?.code || p7.advice.code || null,
      conditions: p7.advice.conditions || [],
      phenomenonId: d.phenomenonId || d.metrics?.phenomenonId || null,
      group: p7.focus?.group || p7.layers?.observedPractice?.group || null,
      sourceDiscoveryKind: d.kind,
      sourceTitle: d.title,
      fromPriorityDiscovery: d.lineage?.selection === 'priority' || d.p6Disposition === 'priority',
      proofQuality: p7.proofQuality || (p7.sportKnowledgeRefs?.length ? 'medium' : 'low'),
      sportKnowledgeRefs: p7.sportKnowledgeRefs || [],
      claimType: p7.claimType,
      recoveryKind: p7.recoveryKind || null
    });
  }
  return out;
}

/**
 * Arbitrage §11.2 : bilan cohérent, pas de félicitation + alerte contradictoires brutes.
 */
export function arbitrateAdvice(
  candidates = [],
  {
    userObjective = null,
    voiceKey = 'month',
    resumeObserved = false,
    healthConstraint = false,
    loadIntensifiedBefore = false,
    obsoleteAdviceCodes = null
  } = {}
) {
  if (!candidates.length) {
    return {
      ok: true,
      abstained: true,
      abstainReason: 'no_advice_candidates',
      published: [],
      linked: [],
      conflicts: [],
      relations: [],
      note: 'Aucune orientation P7 à arbitrer.'
    };
  }

  // Objectif : seulement s’il est réellement fourni (jamais inventé).
  const objective = userObjective && typeof userObjective === 'string' ? userObjective : null;
  const relations = [];

  // Dédupliquer les textes quasi identiques
  const unique = [];
  const seenText = new Set();
  for (const c of candidates) {
    const norm = String(c.text || '')
      .toLowerCase()
      .replace(/\s+/g, ' ')
      .slice(0, 120);
    if (seenText.has(norm)) continue;
    seenText.add(norm);
    unique.push(c);
  }

  const linked = [];
  const conflicts = [];
  for (let i = 0; i < unique.length; i += 1) {
    for (let j = i + 1; j < unique.length; j += 1) {
      const a = unique[i];
      const b = unique[j];
      if (samePhenomenon(a, b) && a.type === b.type) {
        linked.push({
          a: a.id,
          b: b.id,
          relation: 'same_phenomenon_same_type',
          keep: evidenceScore(a) >= evidenceScore(b) ? a.id : b.id
        });
      } else if (tensionBetween(a, b) && samePhenomenon(a, b)) {
        conflicts.push({
          a: a.id,
          b: b.id,
          relation: 'tension_same_subject',
          explanation:
            'Deux orientations tirent dans des sens différents sur le même sujet (ex. progression vs récupération). Les conditions de chaque conseil doivent être lues ensemble, sans priorité universelle.'
        });
      } else if (tensionBetween(a, b)) {
        conflicts.push({
          a: a.id,
          b: b.id,
          relation: 'tension_cross_subject',
          explanation:
            'Orientations de domaines en tension, mais phénomènes distincts — compatibles si contextualisées.'
        });
      }
    }
  }

  // Supprimer les doublons liés (garder le mieux scoré)
  const drop = new Set(linked.map((l) => (l.keep === l.a ? l.b : l.a)));
  let remaining = unique.filter((c) => !drop.has(c.id));

  // Si conflit fort même sujet : publier un bilan unifié plutôt que deux conseils bruts
  const hardConflicts = conflicts.filter((c) => c.relation === 'tension_same_subject');
  if (hardConflicts.length) {
    const ids = new Set(hardConflicts.flatMap((c) => [c.a, c.b]));
    const involved = remaining.filter((c) => ids.has(c.id));
    remaining = remaining.filter((c) => !ids.has(c.id));
    if (involved.length >= 2) {
      const sorted = [...involved].sort((a, b) => evidenceScore(b) - evidenceScore(a));
      remaining.push({
        id: `arb|${sorted.map((s) => s.id).join('+')}`,
        type: 'balanced',
        text: `Bilan : ${sorted[0].text} En parallèle, ${sorted[1].text} Les deux lectures coexistent sous leurs conditions ; aucune n’est élevée en certitude physiologique.`,
        code: 'arbitrated_tension',
        conditions: [
          ...new Set(sorted.flatMap((s) => s.conditions || [])),
          'arbitrage_multi_conseils'
        ],
        proofQuality: 'medium',
        sportKnowledgeRefs: sorted.flatMap((s) => s.sportKnowledgeRefs || []),
        arbitratedFrom: sorted.map((s) => s.id)
      });
    }
  }

  // Contextualisation comportementale v3 / intégration produit
  const obsolete = [];
  const obsoleteCodes = new Set(
    Array.isArray(obsoleteAdviceCodes) ? obsoleteAdviceCodes.map(String) : []
  );
  remaining = remaining.filter((c) => {
    const code = String(c.code || '');
    const text = String(c.text || '').toLowerCase();
    if (obsoleteCodes.has(code)) {
      obsolete.push({
        id: c.id,
        relation: 'obsolete',
        explanation: 'Code déclassé par la continuité d’épisode (mémoire analytique).'
      });
      relations.push({ id: c.id, kind: 'obsolete', reason: 'episode_memory' });
      return false;
    }
    // Ancienne alerte de prolongation obsolète après reprise documentée
    if (
      resumeObserved &&
      (code.includes('limit_interruption') ||
        code.includes('prevent_prolong') ||
        /prolong|poursuivre l.interruption|risque de prolongation/i.test(text))
    ) {
      obsolete.push({
        id: c.id,
        relation: 'obsolete',
        explanation: 'Reprise documentée : conseil de prolongation déclassé.'
      });
      relations.push({
        id: c.id,
        kind: 'obsolete',
        reason: 'resume_observed'
      });
      return false;
    }
    // Intensification + progression pure : tension conditionnelle
    if (
      healthConstraint &&
      (c.type === 'progression' || /intensif|augmenter le volume/i.test(text))
    ) {
      relations.push({
        id: c.id,
        kind: 'insufficiently_supported',
        reason: 'health_constraint_blocks_intensification'
      });
      return false;
    }
    if (loadIntensifiedBefore && c.type === 'progression' && !code.includes('sustainability')) {
      relations.push({
        id: c.id,
        kind: 'conditional',
        reason: 'load_already_intensified_examine_sustainability_first'
      });
      // Ne pas supprimer : marquer conditionnel en baissant le score plus bas
      c._conditionalLoad = true;
    }
    return true;
  });

  // Score de pertinence contextuelle (pas de priorité universelle de domaine)
  const scored = remaining
    .map((c) => {
      let score = evidenceScore(c);
      // Horizon court : régularité/continuité un peu plus utile ; long : progression
      if (voiceKey === 'week' || voiceKey === 'today') {
        if (c.type === 'continuity' || c.type === 'recovery') score += 0.8;
      } else if (voiceKey === 'month' || voiceKey === 'long') {
        if (c.type === 'progression') score += 0.5;
      }
      if (objective === 'hypertrophy' && c.type === 'progression') score += 0.6;
      if (objective === 'strength' && c.type === 'progression') score += 0.6;
      if (objective && c.type === 'nutrition') score += 0.3;
      if (c._conditionalLoad) score -= 1.2;
      if (resumeObserved && c.code === 'consolidate_resume') score += 1.0;
      return { ...c, arbitrationScore: score };
    })
    .sort((a, b) => b.arbitrationScore - a.arbitrationScore);

  // Pas de quota fixe : publier ce qui reste distinct et soutenu (plafond technique anti-spam 4)
  const published = scored.filter((c) => evidenceScore(c) >= 1.5).slice(0, 4);

  if (!published.length) {
    return {
      ok: true,
      abstained: true,
      abstainReason: 'advice_insufficiently_supported',
      published: [],
      linked,
      conflicts,
      relations,
      obsolete,
      objectiveKnown: Boolean(objective),
      note: 'Des orientations candidates existent mais aucune n’est suffisamment soutenue après arbitrage.'
    };
  }

  return {
    ok: true,
    abstained: false,
    abstainReason: null,
    published,
    linked,
    conflicts,
    relations,
    obsolete,
    objectiveKnown: Boolean(objective),
    note:
      hardConflicts.length > 0
        ? 'Arbitrage : bénéfice + point de vigilance unifiés lorsque des conseils s’opposaient sur le même sujet.'
        : obsolete.length
          ? 'Arbitrage contextuel : conseils obsolètes déclassés ; orientations distinctes conservées.'
          : 'Orientations distinctes retenues selon preuves et contexte de période.'
  };
}

/**
 * Applique l’arbitrage : attache `metrics.p7Arbitration` et peut retirer les advice
 * redondants des cartes sources (sans supprimer les découvertes P6).
 */
export function applyAdviceArbitration(discoveries = [], opts = {}) {
  const candidates = collectAdviceCandidates(discoveries);
  const verdict = arbitrateAdvice(candidates, opts);
  const publishIds = new Set(
    (verdict.published || []).flatMap((p) => p.arbitratedFrom || [p.id])
  );

  const next = (discoveries || []).map((d) => {
    const p7 = d?.metrics?.p7;
    if (!p7?.advice) {
      return {
        ...d,
        metrics: {
          ...(d.metrics || {}),
          p7Arbitration: verdict
        }
      };
    }
    const key = `${d.id || d.kind}|${adviceKey(p7.advice)}`;
    const keep =
      verdict.abstained ||
      publishIds.has(key) ||
      (verdict.published || []).some((p) => (p.arbitratedFrom || []).includes(key));
    if (keep) {
      return {
        ...d,
        metrics: {
          ...(d.metrics || {}),
          p7: { ...p7, advicePublished: true },
          p7Arbitration: verdict
        }
      };
    }
    // Masquer l’orientation redondante, conserver implication / constat P6
    return {
      ...d,
      metrics: {
        ...(d.metrics || {}),
        p7: {
          ...p7,
          advice: null,
          adviceSuppressedByArbitration: true,
          advicePublished: false
        },
        p7Arbitration: verdict
      }
    };
  });

  return { discoveries: next, arbitration: verdict };
}
