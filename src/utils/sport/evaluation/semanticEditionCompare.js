/**
 * Comparaison sémantique d’éditions analytiques (pas seulement les titres).
 * Classifie chaque conclusion : identique / texte seul / enrichie / remplacée /
 * hors périmètre / invalide / absente sans justification.
 */

function asCardList(auditOrInsights) {
  if (!auditOrInsights) return [];
  if (Array.isArray(auditOrInsights)) return auditOrInsights;
  const reg = auditOrInsights.cardRegistry;
  if (reg && typeof reg === 'object' && !Array.isArray(reg)) {
    return Object.values(reg);
  }
  if (Array.isArray(reg)) return reg;
  const insights = auditOrInsights.insights || auditOrInsights;
  return [
    ...(insights?.shortTerm || []),
    ...(insights?.mediumTerm || []),
    ...(insights?.longTerm || []),
    ...(insights?.accessibleReserve || []),
    ...(insights?.priorityCards || []),
    ...(insights?.cards || [])
  ];
}

function stableKey(card) {
  if (!card || typeof card !== 'object') return null;
  return (
    card.phenomenonId ||
    card.claimId ||
    card.phenomenonClaimId ||
    card.occurrenceId ||
    card.publicationId ||
    card.id ||
    null
  );
}

function thesisText(card) {
  return `${card?.title || ''}\n${card?.body || ''}`.trim();
}

function claimIdentity(card) {
  return card?.claimId || card?.claim?.id || card?.phenomenonClaimId || null;
}

function classifyPair(before, after) {
  if (before && !after) {
    if (before.disposition === 'blocked' || before.collapsedInto) {
      return 'conclusion_sortie_legitimement';
    }
    return 'conclusion_absente_sans_justification';
  }
  if (!before && after) {
    return 'conclusion_enrichie';
  }
  const samePhenom =
    before.phenomenonId && after.phenomenonId && before.phenomenonId === after.phenomenonId;
  const sameClaim = claimIdentity(before) && claimIdentity(before) === claimIdentity(after);
  const sameKind = before.kind && before.kind === after.kind;
  const textBefore = thesisText(before);
  const textAfter = thesisText(after);
  const sameText = textBefore === textAfter;
  const samePeriod = (before.period || null) === (after.period || null);
  const sameDisposition = (before.disposition || null) === (after.disposition || null);

  if ((samePhenom || sameClaim || sameKind) && sameText && samePeriod && sameDisposition) {
    return 'conclusion_identique';
  }
  if ((samePhenom || sameClaim) && !sameText && sameKind) {
    return 'texte_seulement_modifie';
  }
  if ((samePhenom || sameClaim) && after.collapsedInto && after.collapsedInto !== before.collapsedInto) {
    return 'conclusion_remplacee';
  }
  if ((samePhenom || sameClaim) && textAfter.length > textBefore.length + 40) {
    return 'conclusion_enrichie';
  }
  if (sameKind && !samePhenom && !sameClaim) {
    return 'conclusion_remplacee';
  }
  if (!samePeriod && (samePhenom || sameClaim)) {
    return 'conclusion_sortie_legitimement';
  }
  if (after.disposition === 'blocked' || before.disposition === 'blocked') {
    return 'conclusion_devenue_invalide';
  }
  if (sameText) return 'conclusion_identique';
  return 'texte_seulement_modifie';
}

/**
 * @param {{ before: object, after: object, labelBefore?: string, labelAfter?: string }} args
 */
export function compareSemanticEditions({
  before = null,
  after = null,
  labelBefore = 'before',
  labelAfter = 'after'
} = {}) {
  const beforeCards = asCardList(before);
  const afterCards = asCardList(after);
  const beforeByKey = new Map();
  const afterByKey = new Map();

  beforeCards.forEach((card) => {
    const k = stableKey(card);
    if (k) beforeByKey.set(String(k), card);
  });
  afterCards.forEach((card) => {
    const k = stableKey(card);
    if (k) afterByKey.set(String(k), card);
  });

  const allKeys = new Set([...beforeByKey.keys(), ...afterByKey.keys()]);
  const classes = {
    conclusion_identique: 0,
    texte_seulement_modifie: 0,
    conclusion_enrichie: 0,
    conclusion_remplacee: 0,
    conclusion_sortie_legitimement: 0,
    conclusion_devenue_invalide: 0,
    conclusion_absente_sans_justification: 0
  };
  const samples = [];
  const unexplainedRows = [];

  allKeys.forEach((key) => {
    const b = beforeByKey.get(key) || null;
    const a = afterByKey.get(key) || null;
    const cls = classifyPair(b, a);
    classes[cls] = (classes[cls] || 0) + 1;
    const row = {
      key: String(key).slice(0, 240),
      class: cls,
      beforeTitle: b?.title || null,
      afterTitle: a?.title || null,
      beforePeriod: b?.period || null,
      afterPeriod: a?.period || null,
      beforeDisposition: b?.disposition || null,
      afterDisposition: a?.disposition || null,
      beforeKind: b?.kind || null,
      afterKind: a?.kind || null,
      beforeEvidence:
        typeof b?.evidence === 'string'
          ? b.evidence.slice(0, 240)
          : b?.evidenceIds
            ? String(b.evidenceIds).slice(0, 240)
            : null,
      sameClaim: claimIdentity(b) === claimIdentity(a)
    };
    if (cls === 'conclusion_absente_sans_justification') {
      unexplainedRows.push(row);
    }
    if (samples.length < 40 && cls !== 'conclusion_identique') {
      samples.push(row);
    }
  });

  const matchedIdentical = classes.conclusion_identique;
  const changedMeaningful =
    classes.texte_seulement_modifie +
    classes.conclusion_enrichie +
    classes.conclusion_remplacee +
    classes.conclusion_sortie_legitimement +
    classes.conclusion_devenue_invalide +
    classes.conclusion_absente_sans_justification;

  return {
    schema: 'momentum.semanticEditionCompare.v1',
    labelBefore,
    labelAfter,
    beforeCount: beforeCards.length,
    afterCount: afterCards.length,
    keyUniverse: allKeys.size,
    classes,
    changedMeaningful,
    matchedIdentical,
    /** Ancien compteur trompeur : ne plus utiliser comme preuve d’équivalence */
    legacyTitleOnlyChangedCount: null,
    note: 'Comparaison par phenomenonId/claimId/id — pas seulement les titres',
    samples,
    /** Liste complète des absences non justifiées (pas tronquée) */
    unexplainedRows
  };
}

export default compareSemanticEditions;
