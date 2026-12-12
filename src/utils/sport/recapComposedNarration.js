/**
 * F4 / F4.1 — Narration fondée sur composedEvidence (preuves structurées).
 * Ne parse jamais le body existant pour en déduire un mécanisme.
 * F4.1 : cohérence titre↔chiffres, mécanismes démontrables, préservation F3,
 * français utilisateur (pas de jargon de fenêtres).
 */

import { composeAnalyticalReading } from './recapAnalyticalReading';
import { formatDayFr } from './recapTrainingTimeline';
import { resolveExerciseNameForRecap, userFacingExerciseLabel } from './recapStrengthPeriodStats';

function cleanName(name, exerciseId, getExerciseNameById) {
  let n = String(name || '').trim();
  if ((!n || n === 'un mouvement') && exerciseId != null && getExerciseNameById) {
    n = resolveExerciseNameForRecap(exerciseId, getExerciseNameById) || n;
  }
  if ((!n || n === 'un mouvement') && exerciseId != null) {
    n = resolveExerciseNameForRecap(exerciseId, null) || n;
  }
  return userFacingExerciseLabel(n, exerciseId);
}

/** Typographie FR : 53,3 */
export function formatFrNumber(n, digits = 1) {
  if (n == null || !Number.isFinite(Number(n))) return '';
  const v = Number(n);
  const rounded = Math.round(v * 10 ** digits) / 10 ** digits;
  if (Number.isInteger(rounded) || digits === 0) return String(Math.round(rounded));
  return String(rounded).replace('.', ',');
}

export function isPluralExerciseLabel(name) {
  const n = String(name || '').trim();
  if (!n) return false;
  if (/^(les|des)\s/i.test(n)) return true;
  return /\b(pompes|dips|tractions|relevés|extensions|hyperextensions|oiseaux|développés)\b/i.test(n);
}

function returnVerb(name) {
  return isPluralExerciseLabel(name) ? 'reviennent' : 'revient';
}

function schemePhrase(before, after) {
  if (!before || !after) return null;
  if (before.setCount == null || after.setCount == null) return null;
  if (before.perSet == null || after.perSet == null) return null;
  return `${before.setCount} × ${before.perSet} → ${after.setCount} × ${after.perSet}`;
}

function volumeDeltaPhrase(pct) {
  if (pct == null || !Number.isFinite(Number(pct))) return null;
  const n = Number(pct);
  const abs = Math.abs(n);
  const rounded = formatFrNumber(abs, 1);
  if (n > 0) return `hausse d’environ ${rounded} %`;
  if (n < 0) return `baisse d’environ ${rounded} %`;
  return 'volume inchangé';
}

/**
 * Direction numérique unique pour titre + observation (évite les contradictions).
 * @returns {{ early: number|null, late: number|null, deltaPct: number|null, direction: 'up'|'down'|'flat'|'unknown', nSessions: number|null, source: string }}
 */
export function resolveVolumeDirection(composed) {
  const early = composed?.primaryPhenomenon?.earlyMean;
  const late = composed?.primaryPhenomenon?.lateMean;
  const deltaShape = composed?.primaryPhenomenon?.deltaPct;

  if (early != null && late != null && Number.isFinite(Number(early)) && Number.isFinite(Number(late))) {
    const deltaPct =
      deltaShape != null && Number.isFinite(Number(deltaShape))
        ? Number(deltaShape)
        : early > 0
          ? Math.round(((late - early) / early) * 1000) / 10
          : null;
    let direction = 'flat';
    if (deltaPct != null && deltaPct >= 8) direction = 'up';
    else if (deltaPct != null && deltaPct <= -8) direction = 'down';
    else if (Number(late) > Number(early) + 1) direction = 'up';
    else if (Number(late) < Number(early) - 1) direction = 'down';
    return {
      early: Number(early),
      late: Number(late),
      deltaPct,
      direction,
      nSessions: (composed.observations || []).filter((o) => o.totalReps != null).length || null,
      source: 'shape'
    };
  }

  const obs = (composed?.observations || []).filter(
    (o) => o.totalReps != null && Number.isFinite(Number(o.totalReps))
  );
  if (obs.length >= 2) {
    const first = Number(obs[0].totalReps);
    const last = Number(obs[obs.length - 1].totalReps);
    const deltaPct = first > 0 ? Math.round(((last - first) / first) * 1000) / 10 : null;
    let direction = 'flat';
    if (deltaPct != null && deltaPct >= 8) direction = 'up';
    else if (deltaPct != null && deltaPct <= -8) direction = 'down';
    return {
      early: first,
      late: last,
      deltaPct,
      direction,
      nSessions: obs.length,
      source: 'observations'
    };
  }

  return {
    early: null,
    late: null,
    deltaPct: null,
    direction: 'unknown',
    nSessions: null,
    source: 'none'
  };
}

/**
 * Titre-thèse cohérent avec la direction numérique réelle.
 */
export function titleFromComposedEvidence(composed, { name } = {}) {
  if (!composed?.ok) return null;
  const label = name || composed.primaryPhenomenon?.name || 'Cet exercice';
  const cont = composed.continuity?.kind;
  const mech = composed.decomposition?.kind;
  const attrib = composed.volumeAttribution?.kind;
  const story = composed.primaryPhenomenon?.primaryStory;
  const peers = composed.comparators?.verdict;
  const dir = resolveVolumeDirection(composed);
  const attrM = composed.volumeAttribution?.metrics;

  // 1) Fréquence pure (moyenne ≈ stable) — prioritaire sur un format historique.
  // Ne pas laisser more_sets maintenu écraser une thèse fréquentielle de fenêtre.
  if (attrib === 'frequency_driven_total_rise' && attrM?.prevSessionCount != null && attrM?.windowSessionCount != null) {
    return `${label} : le total monte surtout parce que tu t’entraînes plus souvent`;
  }
  if (attrib === 'frequency_driven_total_decline' && attrM?.prevSessionCount != null && attrM?.windowSessionCount != null) {
    return `${label} : le total baisse surtout parce que tu t’entraînes moins souvent`;
  }

  // 2) Format / consolidation (Cas B : moyenne↑ avec séries documentées — ex. 3m Face pull)
  if (cont === 'consolidated_format' || (mech === 'more_sets_same_reps' && composed.decomposition?.maintained)) {
    const auth = composed.decomposition?.authority;
    if (auth && auth !== 'manual') {
      return `${label} : volume compatible avec une série supplémentaire`;
    }
    return `${label} : un format plus volumineux se maintient`;
  }
  if (cont === 'punctual_format_spike') {
    return `${label} : une séance plus chargée, sans consolidation`;
  }

  // 3) Combiné fréquence + densité — seulement si aucun format consolidé n’explique déjà
  if (
    (attrib === 'combined_frequency_and_density_rise' || attrib === 'combined_frequency_and_density_decline') &&
    attrM?.prevSessionCount != null &&
    attrM?.windowSessionCount != null
  ) {
    return `${label} : fréquence et volume par séance évoluent ensemble`;
  }

  if (
    (attrib === 'per_session_driven_decline' || mech === 'same_sets_fewer_reps') &&
    dir.direction !== 'up'
  ) {
    if (peers === 'localized') {
      return `${label} : moins de répétitions par séance, sans recul comparable ailleurs`;
    }
    return `${label} : moins de répétitions par séance`;
  }
  if (
    (attrib === 'per_session_driven_rise' || mech === 'same_sets_more_reps') &&
    dir.direction !== 'down'
  ) {
    return `${label} : davantage de répétitions par séance`;
  }

  if (cont === 'decline_then_recovery' || story === 'recovered' || story === 'partial_recovery') {
    return `${label} : recul puis retour près du niveau de départ`;
  }

  // Outlier / baisse ponctuelle avant tout libellé « confirmé »
  if (cont === 'isolated_outlier' || story === 'outlier_driven') {
    return `${label} : une séance atypique, pas encore une tendance`;
  }
  if (story === 'repeated_recent_exceptions') {
    return `${label} : plusieurs séances récentes sous le niveau habituel`;
  }

  // Recul / hausse : « confirmé » réservé à continuity.confirmed_decline
  if (cont === 'confirmed_decline') {
    if (dir.direction === 'up') {
      return `${label} : volume par séance en hausse`;
    }
    if (dir.direction === 'flat') {
      return `${label} : volume par séance récemment stable`;
    }
    return `${label} : recul confirmé sur plusieurs séances`;
  }
  if (story === 'net_decline') {
    if (dir.direction === 'up') {
      return `${label} : volume par séance en hausse`;
    }
    if (dir.direction === 'flat') {
      return `${label} : volume par séance récemment stable`;
    }
    return `${label} : moins de répétitions par séance`;
  }
  if (story === 'net_rise') {
    if (dir.direction === 'down') {
      return `${label} : moins de répétitions par séance`;
    }
    return `${label} : volume par séance en hausse`;
  }

  if (story === 'fluctuation_no_trend' || composed?.shape?.highSessionVariability) {
    return `${label} : volume sans tendance nette`;
  }
  if (cont === 'stable_plateau' || story === 'plateau') {
    return `${label} : volume par séance stable`;
  }
  if (cont === 'confirmed_return') {
    return `${label} ${returnVerb(label)} et se réinstalle`;
  }
  if (cont === 'punctual_return') {
    return `${label} ${returnVerb(label)} après une interruption`;
  }

  // Directionnel générique aligné sur les chiffres
  if (dir.direction === 'down') return `${label} : moins de répétitions par séance`;
  if (dir.direction === 'up') return `${label} : volume par séance en hausse`;
  if (dir.direction === 'flat') return `${label} : volume par séance stable`;

  return null;
}

function enrichMainWithLexicon(main, lexicon) {
  if (!main) return null;
  if (!lexicon?.maySayPerformance) {
    return String(main)
      .replace(/\btes performances\b/gi, 'le volume de répétitions enregistré')
      .replace(/\bperformances\b/gi, 'volume de répétitions');
  }
  return main;
}

/**
 * Observation : privilégie le constat F3 riche (creux, dates) quand pertinent ;
 * sinon moyennes early/late avec décimales FR.
 */
function buildObservation(composed, name, lexicon, discovery = {}) {
  const positions = composed.proof?.positions || [];
  const main = enrichMainWithLexicon(
    composed.levels?.observed?.text || positions.find((p) => p.claim === 'main')?.text,
    lexicon
  );
  const story = composed.primaryPhenomenon?.primaryStory;
  const cont = composed.continuity?.kind;
  const dir = resolveVolumeDirection(composed);
  const attrib = composed.volumeAttribution;
  const attribMetrics = attrib?.metrics || {};
  const frequencyDrivenNear =
    String(attrib?.kind || '').startsWith('frequency_driven_') &&
    attribMetrics.perSessionPct != null &&
    Math.abs(Number(attribMetrics.perSessionPct)) <= 12;

  // Exceptions récentes : exiger la thèse de niveau habituel (pas un constat d’installation seul).
  // Ne pas citer lateMean comme niveau des exceptions (populations distinctes).
  if (story === 'repeated_recent_exceptions' || cont === 'repeated_recent_exceptions') {
    if (
      main &&
      /niveau habituel|réalisations? récentes|séances récentes|nouveau niveau durable|palier installé/i.test(
        main
      ) &&
      !/descendent vers ≈\d+ en moyenne d’arc/i.test(main)
    ) {
      return main;
    }
    const phen = composed.primaryPhenomenon || {};
    const shape = composed.shape || {};
    const habitual = phen.earlyMean ?? shape.precedingPlateauMedian ?? shape.earlyMean;
    const exceptionMean =
      phen.recentExceptionMean ?? shape.recentExceptionMean ?? null;
    const lateMean = phen.lateMean ?? shape.lateMean;
    const lateN = phen.lateArcHalfCount ?? shape.lateArcHalfCount ?? null;
    const last = phen.lastPerformance ?? shape.lastPerformance ?? null;
    const nLow =
      phen.declineSessionCount ??
      shape.declineSessionCount ??
      phen.recentExceptionValues?.length ??
      shape.recentExceptionValues?.length ??
      0;
    const label = name && name !== 'un mouvement' ? name : 'ce mouvement';
    if (habitual != null && (exceptionMean != null || lateMean != null)) {
      const excBit =
        exceptionMean != null
          ? `${nLow > 0 ? nLow : 'Plusieurs'} réalisation${nLow === 1 ? '' : 's'} récente${
              nLow === 1 ? '' : 's'
            } s’établissent à ≈${formatFrNumber(exceptionMean, 0)}${
              last != null ? ` (dernière : ${formatFrNumber(last, 0)})` : ''
            }`
          : `Plusieurs séances récentes sous ce niveau`;
      const lateBit =
        lateMean != null &&
        exceptionMean != null &&
        lateN != null &&
        Math.abs(Number(lateMean) - Number(exceptionMean)) > 0.5
          ? `. La moyenne des ${lateN} dernières séances de l’arc (≈${formatFrNumber(
              lateMean,
              0
            )}) mélange encore ces exceptions avec des séances habituelles`
          : '';
      const deLab = /^[aeiouyhàâäéèêëïîôùûüAEIOUYH]/i.test(label)
        ? `d’${label}`
        : `de ${label}`;
      return `Le niveau habituel ${deLab} reste autour de ≈${formatFrNumber(
        habitual,
        0
      )} répétitions par séance. ${excBit}${lateBit}, sans démontrer à lui seul un nouveau niveau durable. La récurrence de ces exceptions mérite d’être signalée, sans conclure à un palier installé`;
    }
  }

  // Préservation F3 : chronologie creux/reprise / outlier déjà rédigée
  if (
    main &&
    (cont === 'decline_then_recovery' ||
      cont === 'isolated_outlier' ||
      story === 'recovered' ||
      story === 'partial_recovery' ||
      story === 'outlier_driven' ||
      /creux|revenu|dernière séance|arc|baisse ponctuelle|séance hors norme|séance atypique|sans permettre de conclure|niveau habituel/i.test(
        main
      ))
  ) {
    return main;
  }

  // Retour : garder le constat d’installation / réapparition s’il est précis
  if (main && (cont === 'punctual_return' || cont === 'confirmed_return') && /réapparition|revient|jours/i.test(main)) {
    return main;
  }

  // Attribution fréquence (moyennes fenêtre vs fenêtre préc.) : ne pas raconter
  // un early/late d’arc comme « répétitions par séance » — référentiels distincts.
  if (frequencyDrivenNear) {
    const prevN = attribMetrics.prevSessionCount;
    const winN = attribMetrics.windowSessionCount;
    const prevMean = attribMetrics.prevMeanPerSession;
    const winMean = attribMetrics.meanPerSession;
    if (prevN != null && winN != null) {
      const meanBit =
        prevMean != null && winMean != null
          ? `, pour un volume moyen par séance qui reste proche (≈${formatFrNumber(prevMean, 0)} → ≈${formatFrNumber(winMean, 0)} sur les fenêtres comparées)`
          : '';
      return `Sur la période, tu es passé de ${prevN} à ${winN} séances${meanBit}`;
    }
    if (main && !/passe d’environ.*à.*répétitions par séance/i.test(main)) return main;
  }

  // Ne pas raconter early→late comme tendance quand le phénomène central est une séance atypique
  // ou des exceptions récentes sous un niveau habituel toujours majoritaire.
  if (
    cont === 'isolated_outlier' ||
    story === 'outlier_driven' ||
    story === 'repeated_recent_exceptions' ||
    composed?.shape?.terminalPunctualDrop ||
    composed?.shape?.terminalPunctualRise
  ) {
    if (main) return main;
  }

  if (dir.early != null && dir.late != null && dir.direction !== 'flat' && !frequencyDrivenNear) {
    const noun = lexicon?.maySayPerformance ? 'tes performances' : 'le volume moyen de répétitions enregistré';
    const verb = lexicon?.maySayPerformance
      ? isPluralExerciseLabel(name)
        ? 'passent'
        : 'passent'
      : 'passe';
    const nBit =
      dir.nSessions >= 3 ? `Sur ${dir.nSessions} séances, ` : '';
    const pctBit =
      dir.deltaPct != null && Math.abs(dir.deltaPct) >= 8
        ? `, soit une ${volumeDeltaPhrase(dir.deltaPct)}`
        : '';
    const referentBit =
      dir.source === 'shape' || dir.source === 'observations'
        ? ' entre les premières et dernières séances de l’arc retenu'
        : '';
    return `${nBit}${noun} pour ${name} ${verb} d’environ ${formatFrNumber(dir.early)} à ${formatFrNumber(dir.late)} répétitions par séance${referentBit}${pctBit}`;
  }

  if (main) return main;

  // Fallback draft F3 si observation structurée trop pauvre
  const draft = discovery.metrics?.draftBodyBeforeF4;
  if (draft && String(draft).length > 40) {
    return String(draft).split(/(?<=[.!?…])\s+/)[0];
  }
  return null;
}

function buildMechanism(composed, dir) {
  const dec = composed.decomposition;
  const attrib = composed.volumeAttribution;

  // Attribution fréquence : comptes de séances + moyennes fenêtre (pas l’arc early/late)
  if (attrib?.kind?.startsWith('frequency_driven_') && attrib.metrics) {
    const m = attrib.metrics;
    const meanBit =
      m.prevMeanPerSession != null && m.meanPerSession != null
        ? ` (≈${formatFrNumber(m.prevMeanPerSession, 0)} → ≈${formatFrNumber(m.meanPerSession, 0)} reps/séance sur les fenêtres comparées)`
        : '';
    const per =
      m.perSessionPct != null && Math.abs(m.perSessionPct) <= 12
        ? `alors que le volume moyen par séance reste proche${meanBit}`
        : `tandis que le volume par séance évolue aussi${meanBit}`;
    if (m.prevSessionCount != null && m.windowSessionCount != null) {
      return `La variation du total vient surtout du nombre de séances (${m.prevSessionCount} → ${m.windowSessionCount}), ${per}`;
    }
  }
  if (attrib?.kind?.startsWith('combined_frequency_and_density_') && attrib.metrics) {
    const m = attrib.metrics;
    const freqBit =
      m.prevSessionCount != null && m.windowSessionCount != null
        ? `fréquence (${m.prevSessionCount} → ${m.windowSessionCount} séances)`
        : 'fréquence';
    const densBit =
      m.prevMeanPerSession != null && m.meanPerSession != null
        ? `volume par séance (≈${formatFrNumber(m.prevMeanPerSession, 0)} → ≈${formatFrNumber(m.meanPerSession, 0)})`
        : 'volume par séance';
    return `Le total change via les deux leviers à la fois : ${freqBit} et ${densBit}. On ne peut pas attribuer la variation à un seul facteur`;
  }

  if (!dec || dec.available === false) {
    if (attrib?.detail && !/fenêtre|contrat|primaryWindow/i.test(attrib.detail)) {
      return attrib.detail;
    }
    return null;
  }

  const kind = dec.kind;
  const before = dec.before;
  const after = dec.after;
  const maintained = dec.maintained === true;

  if (kind === 'same_sets_fewer_reps' && before && after) {
    return `Le nombre de séries reste proche de ${before.setCount} ; la diminution vient surtout des répétitions par série (environ ${before.perSet} → ${after.perSet})`;
  }
  if (kind === 'same_sets_more_reps' && before && after) {
    return `Le nombre de séries reste proche de ${before.setCount} ; les répétitions par série augmentent (environ ${before.perSet} → ${after.perSet})`;
  }
  if (kind === 'more_sets_same_reps' && before && after) {
    const deltaPct =
      before.setCount > 0
        ? Math.round(((after.setCount - before.setCount) / before.setCount) * 1000) / 10
        : null;
    const auth = dec.authority;
    const qualified = auth && auth !== 'manual';
    const base = qualified
      ? `Les détails disponibles correspondent à des structures ${before.setCount} × ${before.perSet} puis ${after.setCount} × ${after.perSet}${
          deltaPct != null ? ` (hausse d’environ ${formatFrNumber(deltaPct)} % du volume par séance)` : ''
        }`
      : `Le format passe de ${before.setCount} × ${before.perSet} à ${after.setCount} × ${after.perSet}${
          deltaPct != null ? `, soit une hausse d’environ ${formatFrNumber(deltaPct)} % des répétitions par séance` : ''
        }`;
    if (qualified) {
      return maintained
        ? `${base}. Ces structures documentées se répètent ensuite, sans prouver une saisie manuelle de chaque série`
        : base;
    }
    return maintained
      ? `${base}. Ce nouveau format a ensuite été reproduit sur les séances suivantes`
      : base;
  }
  if (kind === 'fewer_sets_same_reps' && before && after) {
    const story = composed.primaryPhenomenon?.primaryStory;
    const cont = composed.continuity?.kind;
    // Exceptions / outlier : ne pas transformer un total bas en affirmation de séries perdues.
    if (
      story === 'repeated_recent_exceptions' ||
      story === 'outlier_driven' ||
      cont === 'repeated_recent_exceptions' ||
      cont === 'isolated_outlier'
    ) {
      return null;
    }
    const auth = dec.authority;
    if (auth && auth !== 'manual') {
      return null;
    }
    return `Tu fais moins de séries (environ ${before.setCount} → ${after.setCount}), avec des répétitions par série du même ordre`;
  }

  if (kind === 'stable_format' && before && after) {
    const same =
      before.setCount === after.setCount && Number(before.perSet) === Number(after.perSet);
    const story = composed.primaryPhenomenon?.primaryStory;
    // Les exceptions récentes / outliers ne s’expliquent pas par « format stable ».
    if (
      story === 'repeated_recent_exceptions' ||
      story === 'outlier_driven' ||
      composed.continuity?.kind === 'isolated_outlier'
    ) {
      return null;
    }
    // Ne pas affirmer un format stable si l’autorité n’est que partielle / reconstruite
    // et que le volume change : préférer le détail du mécanisme ou s’abstenir.
    if (
      dir &&
      dir.direction !== 'flat' &&
      same &&
      dec.authority &&
      dec.authority !== 'manual' &&
      Number(before.volume) > 0 &&
      Math.abs(Number(after.volume) - Number(before.volume)) / Number(before.volume) >= 0.12
    ) {
      return null;
    }
    // Moyenne qui bouge + format stable : clarifier les deux lectures
    if (dir && dir.direction !== 'flat' && same) {
      return `Sur les séances où les séries sont détaillées, le format reste identique (${before.setCount} × ${before.perSet}) : l’évolution du volume moyen par séance ne vient donc pas d’un changement de schéma séries × reps sur ces séances documentées`;
    }
    if (same) {
      // Stabilité de format seule : utile seulement si on parle de plateau / retour
      if (
        composed.continuity?.kind === 'stable_plateau' ||
        composed.continuity?.kind === 'punctual_return' ||
        composed.continuity?.kind === 'confirmed_return'
      ) {
        return `Le format de séries observé est resté identique (${before.setCount} × ${before.perSet})`;
      }
      return null; // ne pas afficher « 3×20 comme 3×20 » inutile
    }
  }

  if (attrib?.detail && !/fenêtre|contrat|primaryWindow/i.test(attrib.detail)) {
    return attrib.detail;
  }
  if (composed.levels?.interpreted?.text) {
    const t = composed.levels.interpreted.text;
    if (/fenêtre|contrat|primaryWindow|historicalContext/i.test(t)) return null;
    return t;
  }
  return null;
}

function buildContinuityNote(composed) {
  const cont = composed.continuity;
  if (!cont || !cont.kind || cont.kind === 'unclear' || cont.kind === 'insufficient') return null;
  switch (cont.kind) {
    case 'consolidated_format':
      return 'Il ne s’agit donc pas seulement d’une séance exceptionnelle : le journal montre une organisation du travail reproduite';
    case 'punctual_format_spike':
      return 'Cette hausse de format n’a pas été reproduite ensuite : on ne peut pas encore parler de consolidation';
    case 'confirmed_decline':
      return 'Le recul se confirme sur plusieurs séances, pas sur un seul point isolé';
    case 'decline_then_recovery':
      return null; // déjà dans le constat F3 riche
    case 'stable_plateau':
      return 'Le volume par séance reste récemment stable';
    case 'punctual_return':
      return 'Pour l’instant, c’est un retour ponctuel — trop tôt pour parler de reprise durable';
    case 'confirmed_return':
      return 'Le retour s’observe sur plusieurs séances de la période';
    case 'isolated_outlier':
      return 'Une seule séance hors norme réduit la moyenne récente, sans permettre de conclure à un recul ou une hausse installés';
    case 'repeated_recent_exceptions':
      // Thèse déjà dans le constat L1 — ne pas diluer avec une fluctuation générique.
      return null;
    case 'directional_change':
      return null;
    case 'single_introduction':
      return 'Une seule séance est encore trop peu pour en faire une habitude';
    default:
      return cont.detail && cont.detail !== cont.kind ? cont.detail : null;
  }
}

function buildComparatorNote(composed) {
  const c = composed.comparators;
  if (!c || !c.verdict || c.verdict === 'insufficient') return null;
  if (c.verdict === 'mixed') {
    return 'Les autres mouvements comparables ne permettent pas d’isoler clairement si le signal est local ou partagé';
  }
  if (c.verdict === 'shared') {
    return 'Plusieurs mouvements comparables évoluent dans le même sens : le signal dépasse ce mouvement seul, sans prouver une cause unique';
  }
  // Ne pas affirmer « stables » si mixed — localized* OK via detail
  if (c.verdict === 'localized' || c.verdict === 'localized_rise' || c.verdict === 'localized_recovery') {
    return c.detail || null;
  }
  if (c.detail && !/restent du même ordre|restent stables/i.test(c.detail)) return c.detail;
  return c.detail || null;
}

/** Plus de jargon « fenêtre / contrat / historicalContext » pour l’utilisateur. */
function buildHistoricalNote(composed) {
  const h = composed.windows?.historical;
  if (!h || h.role !== 'historicalContextWindow') return null;
  if (h.contextBefore > 0) {
    return `Cette lecture s’appuie aussi sur ${h.contextBefore} séance${h.contextBefore > 1 ? 's' : ''} antérieure${h.contextBefore > 1 ? 's' : ''} pour situer l’évolution`;
  }
  return null;
}

function buildImplication(composed) {
  const forbidden = new Set(composed.forbiddenConclusions || []);
  const cont = composed.continuity?.kind;
  const peers = composed.comparators?.verdict;
  const mech = composed.decomposition?.kind;
  const dir = resolveVolumeDirection(composed);

  if (cont === 'consolidated_format') {
    return 'Cela montre une augmentation maintenue du volume réalisé, sans suffire à démontrer à elle seule une progression physiologique';
  }
  if (
    (mech === 'same_sets_fewer_reps' || composed.volumeAttribution?.kind === 'per_session_driven_decline') &&
    peers === 'localized' &&
    dir.direction !== 'up' &&
    !forbidden.has('recul_isole_a_cet_exercice')
  ) {
    return 'Avant d’augmenter la difficulté de cette variante, retrouver un volume régulier sur les prochaines séances peut constituer un repère utile';
  }
  if (cont === 'punctual_return') return null;
  if (cont === 'confirmed_return' || cont === 'decline_then_recovery') {
    return 'Maintenir ce niveau sur les prochaines séances dira s’il se stabilise';
  }
  const impl = composed.levels?.implication?.text;
  if (impl && !/physiolog|surentraînement|force générale intacte|fenêtre|contrat/i.test(impl)) {
    return impl;
  }
  return null;
}

function buildLimit(composed) {
  const forbidden = composed.forbiddenConclusions || [];
  const caveats = composed.caveats || [];
  const parts = [];
  if (forbidden.includes('decomposition_series_vs_reps')) {
    parts.push('Sans détail de séries fiable, on lit le volume par séance, pas la structure interne');
  }
  for (const c of caveats) {
    if (typeof c !== 'string' || c.length < 12 || /^[a-z_]+$/.test(c)) continue;
    if (/pas assez de témoins|témoins comparables|fenêtre|contrat|primaryWindow/i.test(c)) continue;
    if (/^Famille de mouvement/i.test(c)) continue;
    parts.push(c);
  }
  return parts[0] || null;
}

function capitalizeSentence(s) {
  const t = String(s || '').trim();
  if (!t) return t;
  return t.charAt(0).toUpperCase() + t.slice(1);
}

/**
 * Contrôles sémantiques F4.1 — exploitent faits structurés + texte produit.
 * @returns {{ ok: boolean, issues: string[] }}
 */
const HARD_CONSISTENCY = new Set([
  'title_down_vs_values_up',
  'title_up_vs_values_down',
  'frequency_claim_without_session_counts',
  'frequency_title_without_frequency_in_body',
  'format_title_vs_frequency_body',
  'tautological_format_comparison',
  'consolidation_vs_punctual_spike',
  'durable_return_vs_punctual',
  'mixed_peers_called_stable',
  'developer_jargon_in_prose',
  'per_session_stable_vs_arc_swing'
]);

export function assertNarrationConsistency({ title, body, composed } = {}) {
  const issues = [];
  const soft = [];
  const t = String(title || '');
  const b = String(body || '');
  const text = `${t}\n${b}`;
  const dir = resolveVolumeDirection(composed || {});

  if (/recul confirmé|moins de répétitions|baisse/i.test(t) && dir.direction === 'up') {
    issues.push('title_down_vs_values_up');
  }
  if (/en hausse|davantage de répétitions|monte surtout/i.test(t) && dir.direction === 'down') {
    issues.push('title_up_vs_values_down');
  }
  if (/s’entraînes plus souvent|plus souvent/i.test(t)) {
    const m = composed?.volumeAttribution?.metrics;
    if (!(m?.prevSessionCount != null && m?.windowSessionCount != null)) {
      issues.push('frequency_claim_without_session_counts');
    }
    if (!/\d+\s*.*\d+\s*séances/i.test(b) && !/de \d+ à \d+ séances/i.test(b)) {
      issues.push('frequency_title_without_frequency_in_body');
    }
  }
  // Titre format vs corps fréquence (défaut Face pull / Élévations 30j)
  if (
    /série supplémentaire|format plus volumineux/i.test(t) &&
    /nombre de séances|plus souvent|volume moyen par séance qui reste proche/i.test(b) &&
    !/\d+\s*×\s*\d+/.test(b)
  ) {
    issues.push('format_title_vs_frequency_body');
  }
  if (/comme \d+\s*×\s*\d+/i.test(b)) {
    issues.push('tautological_format_comparison');
  }
  if (/consolidation|se maintient/i.test(t) && composed?.continuity?.kind === 'punctual_format_spike') {
    issues.push('consolidation_vs_punctual_spike');
  }
  if (/reprise durable|se réinstalle/i.test(t) && composed?.continuity?.kind === 'punctual_return') {
    issues.push('durable_return_vs_punctual');
  }
  if (
    /restent stables|reste stable/i.test(b) &&
    composed?.comparators?.verdict === 'mixed' &&
    !/ne permettent pas d’isoler/i.test(b)
  ) {
    issues.push('mixed_peers_called_stable');
  }
  if (/\b20\d{2}-\d{2}-\d{2}\b/.test(text)) soft.push('iso_date_in_prose');
  if (/\d+\.\d+\s*répétitions|\d+\.\d+\s*à\s*\d+/i.test(text)) {
    soft.push('ascii_decimal_in_prose');
  }
  if (/primaryWindow|historicalContext|composedEvidence|trajectoryOk/i.test(text)) {
    issues.push('developer_jargon_in_prose');
  }
  // Interdit : « reste proche » + swing early/late non distingué (référentiels mélangés)
  if (
    /reste proche|restent proches/i.test(b) &&
    /passe d’environ\s+[\d.,]+\s+à\s+[\d.,]+\s+répétitions par séance/i.test(b) &&
    !/fenêtres comparées|arc retenu|premières et dernières séances/i.test(b)
  ) {
    issues.push('per_session_stable_vs_arc_swing');
  }
  if (/\bun mouvement\b/i.test(t)) {
    soft.push('unresolved_exercise_name');
  }
  // Jargon utilisateur encore trop technique
  if (/avant la fenêtre sélectionnée|fenêtre sélectionnée/i.test(text)) {
    soft.push('window_jargon_in_prose');
  }

  const hardIssues = issues.filter((i) => HARD_CONSISTENCY.has(i));
  return {
    ok: hardIssues.length === 0,
    issues: [...hardIssues, ...soft],
    hardIssues,
    softIssues: soft
  };
}

/**
 * Produit title/body depuis composedEvidence.
 */
export function narrateFromComposedEvidence(composed, discovery = {}, { getExerciseNameById = null } = {}) {
  if (!composed?.ok || !composed.composed) {
    return { title: null, body: null, usedComposedNarration: false, depth: 'none', beats: null };
  }

  const exerciseId =
    composed.primaryPhenomenon?.exerciseId ||
    discovery.metrics?.exerciseId ||
    null;
  const name = cleanName(
    composed.primaryPhenomenon?.name ||
      discovery.metrics?.name ||
      discovery.metrics?.exerciseName ||
      discovery.metrics?.resolvedName,
    exerciseId,
    getExerciseNameById
  );

  const lexicon = composed.lexicon || { maySayPerformance: false };
  const dir = resolveVolumeDirection(composed);

  // Q06 — si Q05 démontre une hausse dimensionnelle de charge (reps stables),
  // ne pas laisser la direction volume-flat dicter le titre.
  const dimensionalTitle = dimensionalLoadTitleFromMetrics(discovery, name);
  let title =
    dimensionalTitle ||
    titleFromComposedEvidence(composed, { name }) ||
    discovery.title ||
    name;

  // Accords pluriels sur « revient »
  if (name && name !== 'un mouvement') {
    const esc = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    title = String(title).replace(
      new RegExp(`^(${esc})\\s+revient\\b`, 'i'),
      (_, lab) => `${lab} ${returnVerb(lab)}`
    );
  }

  const constat = buildObservation(composed, name, lexicon, discovery);
  const mechanism = buildMechanism(composed, dir);
  let continuity = buildContinuityNote(composed);
  const comparators = buildComparatorNote(composed);
  const historical = buildHistoricalNote(composed);
  const implication = buildImplication(composed);
  let limit = buildLimit(composed);

  // Outlier / exceptions récentes : ne pas diluer le constat avec une note générique.
  const outlierCase =
    composed.continuity?.kind === 'isolated_outlier' ||
    composed.primaryPhenomenon?.primaryStory === 'outlier_driven';
  const exceptionsCase =
    composed.continuity?.kind === 'repeated_recent_exceptions' ||
    composed.primaryPhenomenon?.primaryStory === 'repeated_recent_exceptions';
  if (outlierCase) {
    const constatAlreadyCautious =
      constat &&
      /ponctuelle|atypique|sans permettre de conclure|pas encore une tendance|hors norme/i.test(constat);
    if (constatAlreadyCautious && continuity) continuity = null;
    if (
      limit &&
      /Sans détail de séries|structure interne|lecture indicative/i.test(limit) &&
      (constatAlreadyCautious || !mechanism)
    ) {
      limit = null;
    }
  }
  if (exceptionsCase) {
    if (continuity && /sans tendance early|variabilité entre séances/i.test(continuity)) {
      continuity = null;
    }
    if (
      constat &&
      /niveau habituel|séances récentes|nouveau niveau durable/i.test(constat) &&
      continuity
    ) {
      continuity = null;
    }
  }

  const scopeParts = [continuity, comparators, historical].filter(Boolean);
  const scope = scopeParts
    .filter((s) => !mechanism || !s.includes(String(mechanism).slice(0, 40)))
    .map((s) => (/[.!?…]$/.test(s) ? s : `${s}.`))
    .join(' ')
    .replace(/\.\s*\./g, '.')
    .trim();

  const reading = composeAnalyticalReading({
    titleThesis: title,
    constat: constat ? capitalizeSentence(constat) : null,
    mechanism: mechanism ? capitalizeSentence(mechanism) : null,
    scope: scope ? capitalizeSentence(scope) : null,
    implication: implication ? capitalizeSentence(implication) : null,
    limit: limit ? capitalizeSentence(limit) : null
  });

  const consistency = assertNarrationConsistency({
    title: reading.title,
    body: reading.body,
    composed
  });

  // Si contradiction dure titre↔direction : ne pas publier cette narration
  const hard = consistency.issues.filter((i) =>
    /title_down_vs_values_up|title_up_vs_values_down|consolidation_vs_punctual|durable_return_vs_punctual|frequency_claim_without_session_counts/.test(
      i
    )
  );
  if (hard.length) {
    return {
      title: null,
      body: null,
      usedComposedNarration: false,
      depth: 'none',
      beats: null,
      consistency,
      abstained: true,
      abstainReasons: hard
    };
  }

  let depth = 'explanatory';
  if (mechanism && (continuity || comparators)) depth = 'composed';
  if (mechanism && continuity && comparators && implication) depth = 'deep';
  if (!mechanism && !continuity && !comparators) depth = 'elementary';

  const evidence = buildOutlierEvidence(composed) || null;

  return {
    title: reading.title,
    body: reading.body,
    evidence,
    usedComposedNarration: Boolean(reading.body),
    depth,
    beats: reading.beats,
    resolvedName: name,
    consistency,
    volumeDirection: dir
  };
}

/** Preuve footer : pour un outlier, montrer l’événement central, pas des témoins hors sujet. */
export function buildOutlierEvidence(composed) {
  const cont = composed?.continuity?.kind;
  const story = composed?.primaryPhenomenon?.primaryStory;
  const obs = composed?.observations || [];
  if (!(cont === 'isolated_outlier' || story === 'outlier_driven') || !obs.length) return null;
  const totals = obs
    .map((o) => Number(o.totalReps ?? o.reps))
    .filter((n) => Number.isFinite(n) && n > 0);
  if (totals.length < 2) return null;
  const last = totals[totals.length - 1];
  const preceding = totals.slice(0, -1);
  const med =
    preceding.length >= 1
      ? [...preceding].sort((a, b) => a - b)[Math.floor((preceding.length - 1) / 2)]
      : null;
  if (med == null) return null;
  if (last <= med * 0.85 || last >= med * 1.2) {
    return `${preceding.length}×≈${Math.round(med)} → 1×${Math.round(last)}`;
  }
  return null;
}

/** Kinds dont le corps structurel (parts familiales, reprise, etc.) ne doit pas être écrasé par F4. */
const PRESERVE_STRUCTURAL_BODY = new Set([
  'disc_family_fade',
  'disc_structural_memory',
  'disc_best_month',
  'disc_ms_return',
  'disc_ms_return_durable',
  'disc_ms_first_exercise',
  'disc_ms_pr',
  // Mission 18 : ne pas écraser une thèse programme déjà rédigée
  'disc_variant_mix_shift',
  'disc_collective_return'
]);

function shouldPreserveProgramThesis(discovery) {
  const thesis = String(discovery?.metrics?.thesis || '');
  const composition = String(discovery?.metrics?.composition || '');
  return (
    PRESERVE_STRUCTURAL_BODY.has(String(discovery?.kind || '')) ||
    thesis === 'variant_mix_shift' ||
    /program_variant_mix|collective_return/i.test(composition)
  );
}

/** Q06 — carte émise pour thèse dimensionnelle : ne pas laisser F4 (volume flat) l’écraser. */
function shouldPreserveDimensionalLoadThesis(discovery) {
  return discovery?.metrics?.q06LoadDimensional === true;
}

function dimensionalLoadTitleFromMetrics(discovery, name) {
  const lsr = discovery?.metrics?.loadSeriesReps;
  if (!lsr?.mayClaimGlobalProgress) return null;
  const reading = String(lsr.primaryReading || '');
  if (reading !== 'load_up_reps_stable' && reading !== 'reps_up_load_stable') return null;
  const label =
    name ||
    discovery?.metrics?.name ||
    discovery?.metrics?.exerciseName ||
    'Cet exercice';
  if (reading === 'reps_up_load_stable') {
    return `${label} : répétitions en hausse à charge comparable`;
  }
  return `${label} : charge en hausse à répétitions stables`;
}

export function applyComposedNarrationToDiscovery(discovery, { getExerciseNameById = null } = {}) {
  if (!discovery?.metrics?.composedEvidence?.composed) return discovery;
  if (shouldPreserveProgramThesis(discovery)) {
    return {
      ...discovery,
      metrics: {
        ...(discovery.metrics || {}),
        f4Narration: {
          used: false,
          abstained: true,
          abstainReasons: ['preserve_structural_body'],
          depth: 'none'
        }
      }
    };
  }
  if (shouldPreserveDimensionalLoadThesis(discovery)) {
    return {
      ...discovery,
      title: discovery.title || dimensionalLoadTitleFromMetrics(discovery) || discovery.title,
      body: discovery.body,
      metrics: {
        ...(discovery.metrics || {}),
        f4Narration: {
          used: false,
          abstained: true,
          abstainReasons: ['preserve_dimensional_load_thesis'],
          depth: 'none'
        }
      }
    };
  }
  const draftTitle = discovery.metrics?.draftTitleBeforeF4 || discovery.title;
  const draftBody = discovery.metrics?.draftBodyBeforeF4 || discovery.body;

  const narrated = narrateFromComposedEvidence(discovery.metrics.composedEvidence, discovery, {
    getExerciseNameById
  });

  if (!narrated.usedComposedNarration || !narrated.body) {
    return {
      ...discovery,
      metrics: {
        ...(discovery.metrics || {}),
        f4Narration: {
          used: false,
          abstained: Boolean(narrated.abstained),
          abstainReasons: narrated.abstainReasons || narrated.consistency?.issues || [],
          depth: 'none'
        },
        draftTitleBeforeF4: draftTitle,
        draftBodyBeforeF4: draftBody
      }
    };
  }

  return {
    ...discovery,
    title: narrated.title || discovery.title,
    body: narrated.body,
    evidence: narrated.evidence || discovery.evidence,
    metrics: {
      ...(discovery.metrics || {}),
      f4Narration: {
        used: true,
        depth: narrated.depth,
        resolvedName: narrated.resolvedName || null,
        beats: narrated.beats,
        consistencyOk: narrated.consistency?.ok !== false,
        consistencyIssues: narrated.consistency?.issues || [],
        consistencyHard: narrated.consistency?.hardIssues || [],
        consistencySoft: narrated.consistency?.softIssues || [],
        volumeDirection: narrated.volumeDirection || null
      },
      draftTitleBeforeF4: draftTitle,
      draftBodyBeforeF4: draftBody
    }
  };
}

export function applyComposedNarrationToDiscoveries(discoveries = [], opts = {}) {
  return (discoveries || []).map((d) => applyComposedNarrationToDiscovery(d, opts));
}

export function formatObservationDateFr(ymd) {
  return formatDayFr(ymd, true);
}
