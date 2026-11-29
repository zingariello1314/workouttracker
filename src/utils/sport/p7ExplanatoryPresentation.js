/**
 * P7 — Restitution explicative généralisable (niveaux L1–L4).
 * Ne remplace pas les calculs : hiérarchise ce qui est publié en première lecture.
 */

/**
 * Arrondi affichable réconcilié avec un total entier.
 * freqArrondi + contentArrondi === total (politique : arrondir fréquence, residualiser contenu).
 */
export function reconcileRoundedPair(freqRaw, contentRaw, totalExact) {
  const total =
    totalExact != null && Number.isFinite(Number(totalExact))
      ? Math.round(Number(totalExact))
      : Math.round(Number(freqRaw || 0) + Number(contentRaw || 0));
  const freqDisplay = Math.round(Number(freqRaw) || 0);
  const contentDisplay = total - freqDisplay;
  const rawSum = Number(freqRaw || 0) + Number(contentRaw || 0);
  return {
    freqRaw: Number(freqRaw) || 0,
    contentRaw: Number(contentRaw) || 0,
    freqDisplay,
    contentDisplay,
    total,
    roundingResidual: Math.round(rawSum - total),
    reconciles: freqDisplay + contentDisplay === total
  };
}

/**
 * Désignation éditoriale courte pour familles « A / B / C / D ».
 */
export function editorialFamilyLabel(rawName, { maxParts = 2 } = {}) {
  const raw = String(rawName || '').trim();
  if (!raw) return { short: 'Famille non nommée', full: raw, parts: [] };
  const parts = raw
    .split(/\s*\/\s*/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length <= 1) {
    return { short: raw, full: raw, parts };
  }
  const head = parts.slice(0, maxParts);
  const extra = parts.length - maxParts;
  const joined = head
    .map((p) => p.replace(/\s*\+\s*/g, ' et '))
    .join(', ');
  const short =
    extra > 0
      ? `${joined} (et ${extra} autre${extra > 1 ? 's' : ''} variante${extra > 1 ? 's' : ''})`
      : joined;
  return {
    short,
    full: raw,
    parts,
    groupingNote:
      'Ces séances sont regroupées parce qu’elles partagent une structure proche dans ton programme — ce n’est pas un muscle unique.'
  };
}

/**
 * Niveaux de lecture pour une décomposition volume fréquence/contenu.
 */
export function buildVolumeDecompReadingLevels({
  repsBefore,
  repsAfter,
  daysBefore,
  daysAfter,
  freqEffect,
  contentEffect,
  netDelta = null
} = {}) {
  const before = Number(repsBefore);
  const after = Number(repsAfter);
  const d0 = Number(daysBefore);
  const d1 = Number(daysAfter);
  if (![before, after, d0, d1].every((n) => Number.isFinite(n)) || d0 <= 0 || d1 <= 0) {
    return { ok: false, reason: 'incomplete' };
  }
  const per0 = before / d0;
  const per1 = after / d1;
  const net = netDelta != null ? Number(netDelta) : after - before;
  const recon = reconcileRoundedPair(freqEffect, contentEffect, net);
  const volUp = net > 0;
  const contentDown = per1 < per0 - 0.5;

  const L1 = volUp
    ? contentDown
      ? `Tu as enregistré davantage de répétitions au total (${Math.round(before)} → ${Math.round(after)}), surtout parce que tu as pratiqué plus de journées (${d0} → ${d1}), alors que le volume moyen par journée active a diminué (≈${Math.round(per0)} → ≈${Math.round(per1)}).`
      : `Le volume total augmente (${Math.round(before)} → ${Math.round(after)}), avec ${d0} → ${d1} journées actives.`
    : `Le volume total évolue de ${Math.round(before)} à ${Math.round(after)} répétitions sur ${d0} → ${d1} journées.`;

  const L2 = volUp
    ? `Sur ces ${Math.round(Math.abs(net))} répétitions supplémentaires, environ ${Math.abs(recon.freqDisplay)} s’expliquent par le nombre de journées actives et ${Math.abs(recon.contentDisplay)} par le volume moyen par journée${recon.contentDisplay < 0 ? ' (en baisse)' : ''}. Ce découpage vient des totaux, pas de séances précises identifiées une à une.`
    : `Sur cette évolution (${Math.round(net)} répétitions), environ ${Math.abs(recon.freqDisplay)} tiennent au nombre de journées et ${Math.abs(recon.contentDisplay)} au volume moyen par journée. Ce découpage vient des totaux, pas de séances précises.`;

  return {
    ok: true,
    levels: {
      L1_immediate: L1,
      L2_mechanism: L2,
      L3_proofs: {
        daysBefore: d0,
        daysAfter: d1,
        repsBefore: before,
        repsAfter: after,
        perDayBefore: Math.round(per0),
        perDayAfter: Math.round(per1),
        decomposition: recon,
        method: 'symmetric_or_family_contribution'
      }
    },
    primaryMetrics: {
      daysBefore: d0,
      daysAfter: d1,
      perDayBefore: Math.round(per0),
      perDayAfter: Math.round(per1),
      net
    }
  };
}

/**
 * Niveaux pour composition par familles.
 */
export function buildFamilyCompositionReadingLevels(decomp) {
  if (!decomp?.ok || !decomp.drivers?.length) return { ok: false };
  const drivers = decomp.drivers.slice(0, 3).map((d) => {
    const label = editorialFamilyLabel(d.familyName);
    const recon = reconcileRoundedPair(d.freqEffectRaw ?? d.freqEffect, d.contentEffectRaw ?? d.contentEffect, d.volumeDelta);
    return {
      ...d,
      editorialLabel: label.short,
      editorialFull: label.full,
      groupingNote: label.groupingNote,
      recon,
      explainInteraction:
        d.recentDays > d.previousDays && d.volumeDelta < 0
          ? `${label.short} est plus fréquent (${d.previousDays}→${d.recentDays} j.) mais totalise moins de répétitions : le contenu moyen par journée a suffisamment baissé pour l’emporter sur l’effet fréquence.`
          : d.recentDays > d.previousDays && d.volumeDelta > 0
            ? `${label.short} contribue à la hausse surtout via davantage de journées (${d.previousDays}→${d.recentDays}).`
            : d.volumeDelta > 0
              ? `${label.short} : ${d.volumeDelta} répétitions supplémentaires.`
              : d.volumeDelta < 0
                ? `${label.short} : ${Math.abs(d.volumeDelta)} répétitions de moins.`
                : `${label.short} : volume inchangé.`
    };
  });

  const up = decomp.direction === 'up';
  const L1 = up
    ? `Le volume classique augmente (${decomp.previous.volume} → ${decomp.recent.volume}). ${drivers.length >= 2 ? 'Deux familles portent surtout la hausse' : 'Une famille porte surtout la hausse'}${drivers.some((d) => d.volumeDelta < 0) ? ', tandis qu’une autre diminue malgré une fréquence plus élevée' : ''}.`
    : `Le volume classique évolue de ${decomp.previous.volume} à ${decomp.recent.volume}.`;

  const L2 = drivers.map((d) => d.explainInteraction).join(' ');

  return {
    ok: true,
    levels: {
      L1_immediate: L1,
      L2_mechanism: L2,
      L3_proofs: {
        drivers: drivers.map((d) => ({
          familyId: d.familyId,
          short: d.editorialLabel,
          full: d.editorialFull,
          volumeDelta: d.volumeDelta,
          days: `${d.previousDays}→${d.recentDays}`,
          freqDisplay: d.recon.freqDisplay,
          contentDisplay: d.recon.contentDisplay,
          reconciles: d.recon.reconciles
        })),
        proseRemainder: decomp.proseRemainder,
        unattributedStock: decomp.recent?.unattributedVolume || 0,
        distinction:
          'proseRemainder = évolution des autres familles ; unattributedStock = répétitions récentes non rattachées à un type de séance (pas une évolution).'
      }
    },
    driversEditorial: drivers
  };
}

/**
 * Relation structurée entre volume total et volume classique (populations distinctes).
 * Produit des libellés orientés selon la carte source (total vs familles).
 */
export function relateVolumeTotalAndClassic({
  totalBefore,
  totalAfter,
  classicBefore,
  classicAfter
} = {}) {
  const t0 = Number(totalBefore);
  const t1 = Number(totalAfter);
  const c0 = Number(classicBefore);
  const c1 = Number(classicAfter);
  if (![t0, t1, c0, c1].every((n) => Number.isFinite(n))) {
    return { ok: false, reason: 'incomplete' };
  }
  const dTotal = t1 - t0;
  const dClassic = c1 - c0;
  const complementBefore = t0 - c0;
  const complementAfter = t1 - c1;
  const dComplement = complementAfter - complementBefore;
  const compatible = Math.abs(dClassic + dComplement - dTotal) < 1.5;
  const dirWord =
    dTotal > 30 ? 'hausse' : dTotal < -30 ? 'baisse' : 'évolution';
  const classicDir =
    dClassic > 30 ? 'augmentation' : dClassic < -30 ? 'diminution' : 'évolution';
  const fromTotal = compatible
    ? `Le renforcement classique représente une partie de cette ${dirWord}. Une autre analyse montre quels types de séances ont le plus contribué à ${
        dTotal > 30 ? 'la hausse' : dTotal < -30 ? 'la baisse' : 'cette évolution'
      }.`
    : 'Le volume total et le volume classique ne se réconcilient pas exactement ici — fenêtres ou exclusions à vérifier.';
  const fromClassic = compatible
    ? `Cette analyse explique quelles familles de séances ont contribué à l’${classicDir} du volume de renforcement classique.`
    : 'Cette analyse porte sur le volume classique ; la réconciliation avec le volume total reste incertaine ici.';
  return {
    ok: true,
    relation: 'complementary_populations',
    populations: {
      total: 'strength_positive_reps_days',
      classic: 'classic_session_volume'
    },
    deltas: { total: dTotal, classic: dClassic, complement: dComplement },
    directionWord: dirWord,
    compatible,
    editorialFromTotal: fromTotal,
    editorialFromClassic: fromClassic,
    /** @deprecated préférer editorialFromTotal / editorialFromClassic */
    editorial: fromClassic,
    linkHint: 'same_phenomenon_different_population'
  };
}

/**
 * Formule une fréquence habituelle sans jargon ± en première lecture.
 */
export function formatHabitualFrequencyFr(mean, std) {
  const m = Number(mean);
  const s = Number(std);
  if (!Number.isFinite(m)) return null;
  if (!Number.isFinite(s) || s < 0.15) {
    return `environ ${String(m).replace('.', ',')} séances par semaine`;
  }
  const low = Math.max(0, Math.round((m - s) * 10) / 10);
  const high = Math.round((m + s) * 10) / 10;
  return `en général entre ${String(low).replace('.', ',')} et ${String(high).replace('.', ',')} séances par semaine (moyenne ≈${String(m).replace('.', ',')})`;
}

/**
 * Valeur ajoutée d’une implication P7 vs constat (anti-redondance).
 */
export function assessP7ImplicationAddedValue(discoveryBody, implicationText) {
  const body = String(discoveryBody || '')
    .toLowerCase()
    .replace(/\s+/g, ' ');
  const impl = String(implicationText || '')
    .toLowerCase()
    .replace(/\s+/g, ' ');
  if (!impl) return { useful: false, reason: 'empty_implication' };
  // Similarité grossière : si l’implication ne fait que reformuler le mécanisme déjà dans le body
  const mechanismBits = [
    'journées actives supplémentaires',
    'vient surtout de',
    'surtout de journées',
    'fréquence des journées'
  ];
  const bodyHasMechanism = mechanismBits.some((b) => body.includes(b));
  const implOnlyRepeats =
    bodyHasMechanism &&
    mechanismBits.some((b) => impl.includes(b)) &&
    !/ne démontre pas|pas.*capacité|formats? comparable|limites? d.interprétation|scénario/i.test(
      impl
    );
  if (implOnlyRepeats) {
    return { useful: false, reason: 'redundant_with_observation' };
  }
  const addsLimit = /ne démontre pas|pas à (elle|lui) seul|formats? comparable|interdit|limites?/i.test(
    implicationText || ''
  );
  return {
    useful: true,
    reason: addsLimit ? 'adds_interpretive_limit' : 'distinct_implication',
    addsInterpretiveLimit: addsLimit
  };
}

/**
 * Contrôles déterministes avant publication (pas de score de lisibilité artificiel).
 */
export function runExplanatoryPublicationChecks({
  thesis = '',
  body = '',
  implication = null,
  reconciliationOk = null,
  relatedCompatible = null
} = {}) {
  const checks = [];
  checks.push({
    id: 'accuracy_reconciliation',
    pass: reconciliationOk !== false,
    note: reconciliationOk === false ? 'Décomposition affichée non réconciliée.' : 'ok'
  });
  checks.push({
    id: 'intelligibility_has_thesis',
    pass: String(thesis || '').trim().length >= 24,
    note: 'Thèse L1 présente'
  });
  const value = assessP7ImplicationAddedValue(body, implication?.text);
  checks.push({
    id: 'p7_added_value',
    pass: !implication?.text || value.useful,
    note: value.reason
  });
  if (relatedCompatible != null) {
    checks.push({
      id: 'inter_card_compatible',
      pass: relatedCompatible !== false,
      note: relatedCompatible ? 'populations compatibles' : 'incompatibilité populations'
    });
  }
  return {
    ok: checks.every((c) => c.pass),
    checks
  };
}
