import fs from 'fs';

const p = 'src/utils/sport/exerciseTrajectoryAnalysis.js';
const s = fs.readFileSync(p, 'utf8');
const start = s.indexOf('function classifySetMechanism(sessions, opts = {}) {');
const end = s.indexOf('function classifyInstallation(allSessions, windowSessions, window) {');
if (start < 0 || end < 0) {
  console.error('markers', start, end);
  process.exit(1);
}

const next = `function classifySetMechanism(sessions, opts = {}) {
  const all = sessions || [];
  const trusted = all.filter((s) => s.setsTrusted && s.setCount >= 1 && s.perSet != null);
  // Niveau C : structure journalière cohérente avec le total (prescription/habit inclus)
  const documented = all.filter(
    (s) =>
      (s.setsDocumented === true || s.setsTrusted === true) &&
      s.setCount >= 1 &&
      s.perSet != null &&
      !s.contradiction
  );
  const totalsOnly = all.filter((s) => !(s.setsDocumented || s.setsTrusted) || s.contradiction);
  const comparePool = documented.length >= 2 ? documented : trusted;
  const granularity =
    comparePool.length === 0
      ? 'totals_only'
      : totalsOnly.length === 0
        ? comparePool.every((s) => s.setsTrusted)
          ? 'full'
          : 'documented_partial'
        : 'partial';
  const coverage = {
    sessionCount: all.length,
    knownSetSessions: trusted.length,
    documentedSetSessions: documented.length,
    totalsOnlySessions: totalsOnly.length,
    totalsOnlyDates: totalsOnly.map((s) => s.date),
    granularity
  };

  if (comparePool.length < 2) {
    return {
      available: false,
      reason:
        comparePool.length === 0
          ? 'Détail des séries absent (pas de exerciseSetLogs structurés)'
          : 'Une seule séance avec séries lisibles — pas de comparaison de format',
      ...coverage
    };
  }

  const sorted = [...comparePool].sort((a, b) => String(a.date).localeCompare(String(b.date)));
  let early;
  let late;
  const troughDate = opts.troughDate || null;

  // Si un creux est connu : comparer uniquement des séances AVANT vs APRÈS (pas de chevauchement)
  if (troughDate) {
    const beforeTrough = sorted.filter((s) => s.date < troughDate);
    const afterTrough = sorted.filter((s) => s.date > troughDate);
    if (beforeTrough.length >= 1 && afterTrough.length >= 1) {
      early = beforeTrough.slice(-Math.min(3, beforeTrough.length));
      late = afterTrough.slice(0, Math.min(3, afterTrough.length));
    }
  }

  if (!early || !late) {
    // Split chronologique sans chevauchement (évite qu’une même séance soit dans before et after)
    const mid = Math.floor(sorted.length / 2);
    early = sorted.slice(0, Math.max(1, mid));
    late = sorted.slice(Math.max(1, mid));
    if (!late.length && early.length >= 2) {
      late = [early[early.length - 1]];
      early = early.slice(0, -1);
    }
  }

  // Sécurité anti-chevauchement
  const earlyDateSet = new Set(early.map((s) => s.date));
  late = late.filter((s) => !earlyDateSet.has(s.date));
  if (!late.length) {
    return {
      available: false,
      reason: 'Pas assez de séances à séries connues distinctes pour comparer un avant/après',
      ...coverage
    };
  }

  const sampleOf = (rows) =>
    rows.map((s) => ({
      date: s.date,
      scheme: s.schemeLabel,
      total: s.totalReps,
      authority: s.setsAuthority || (s.setsTrusted ? 'recorded' : 'documented_reconstructed')
    }));

  const before = {
    setCount: round1(median(early.map((s) => s.setCount))),
    perSet: round1(median(early.map((s) => s.perSet))),
    volume: round1(median(early.map((s) => s.totalReps))),
    n: early.length,
    sample: sampleOf(early)
  };
  const after = {
    setCount: round1(median(late.map((s) => s.setCount))),
    perSet: round1(median(late.map((s) => s.perSet))),
    volume: round1(median(late.map((s) => s.totalReps))),
    n: late.length,
    sample: sampleOf(late)
  };

  const countUp = after.setCount - before.setCount >= 0.75;
  const countDown = before.setCount - after.setCount >= 0.75;
  const repsUp = after.perSet - before.perSet > 1;
  const repsDown = before.perSet - after.perSet > 1;

  const reconstructedUsed = [...early, ...late].some(
    (s) => !s.setsTrusted || String(s.setsAuthority || '').startsWith('documented_reconstructed')
  );
  const authority = reconstructedUsed
    ? [...early, ...late].every((s) => !s.setsTrusted)
      ? 'documented_reconstructed'
      : 'mixed'
    : 'recorded';

  let kind = 'stable_format';
  let detail = 'Sur les séances où le détail de séries est connu, le format reste du même ordre.';
  if (countUp && !repsDown && !repsUp) {
    kind = 'more_sets_same_reps';
    detail = \`Le nombre de séries augmente (\${before.setCount} → \${after.setCount}), les répétitions par série restent du même ordre (~\${before.perSet}).\`;
  } else if (countDown && !repsDown && !repsUp) {
    kind = 'fewer_sets_same_reps';
    detail = \`Le nombre de séries baisse (\${before.setCount} → \${after.setCount}), les répétitions par série restent du même ordre (~\${before.perSet}).\`;
  } else if (!countUp && !countDown && repsDown) {
    kind = 'same_sets_fewer_reps';
    detail = \`Le nombre de séries reste ~\${after.setCount} ; ce qui baisse, ce sont les répétitions par série (~\${before.perSet} → ~\${after.perSet}).\`;
  } else if (!countUp && !countDown && repsUp) {
    kind = 'same_sets_more_reps';
    detail = \`Le nombre de séries reste ~\${after.setCount} ; les répétitions par série augmentent (~\${before.perSet} → ~\${after.perSet}).\`;
  } else if (countUp && repsDown) {
    kind = 'more_sets_fewer_reps';
    detail = 'Plus de séries mais moins de répétitions par série.';
  } else if (countDown && repsUp) {
    kind = 'fewer_sets_more_reps';
    detail = 'Moins de séries mais plus de répétitions par série.';
  }

  if (authority !== 'recorded' && kind !== 'stable_format') {
    detail = \`\${detail} Lecture appuyée sur des journaux de séries (provenance \${
      authority === 'mixed' ? 'mixte saisie/reconstruite' : 'reconstruite'
    }) cohérents avec les totaux — pas une preuve d’exécution manuelle série par série.\`;
  } else if (authority !== 'recorded' && kind === 'stable_format') {
    detail = \`\${detail} Stabilité lue sur des journaux documentés (y compris reconstruits) ; les totaux restent la référence certaine.\`;
  }

  // Pendant un creux sans séries connues : on ne peut pas affirmer la stabilité du format sur toute la trajectoire
  const troughTotalsOnly =
    troughDate &&
    totalsOnly.filter((s) => s.date >= troughDate && !late.some((l) => l.date === s.date));
  const missingDuringTrough = Array.isArray(troughTotalsOnly) ? troughTotalsOnly.length : 0;
  if ((granularity === 'partial' || granularity === 'documented_partial') && missingDuringTrough > 0) {
    detail = \`\${detail} \${missingDuringTrough} séance\${missingDuringTrough > 1 ? 's' : ''} du creux n’ont qu’un total de répétitions : la structure de séries pendant la baisse n’est pas démontrée.\`;
  }

  const volPct = pctDelta(before.volume, after.volume);
  const maintained =
    late.length >= 2 &&
    late.every((s) => Math.abs(s.totalReps - after.volume) / Math.max(after.volume, 1) <= 0.2);

  let stance =
    maintained && (countUp || repsUp || countDown || repsDown) ? 'established' : 'probable';
  // Les formats reconstruits ne portent jamais une affirmation « établie » de mécanisme.
  if (authority !== 'recorded' && stance === 'established') stance = 'probable';
  if ((granularity === 'partial' || granularity === 'documented_partial') && missingDuringTrough > 0) {
    stance = 'watch';
  }

  return {
    available: true,
    kind,
    detail,
    before,
    after,
    volumeDeltaPct: volPct,
    maintained,
    stance,
    authority,
    ...coverage,
    missingSetDetailDuringTrough: missingDuringTrough
  };
}

`;

fs.writeFileSync(p, s.slice(0, start) + next + s.slice(end));
console.log('ok', end - start, '->', next.length);
