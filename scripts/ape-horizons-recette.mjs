/**
 * Recette APE — 8 horizons analytiques (fixtures synthétiques, lecture seule, aucun profil réel).
 * Usage : npx vite-node scripts/ape-horizons-recette.mjs
 * Sortie : diagnostics/ape-baseline/recette/horizons/*.json
 * Réutilise : buildApeAnalyseEnrichment, windowFor/REPLAY_PERIODS, appendProgramRevision, apeFixtures.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import {
  buildApeAnalyseEnrichment,
  APE_FACT_FAMILIES,
  emptyApeDecisionMemory,
  withApeDecisionMemory,
  makeUniformSets
} from '../src/utils/sport/ape/index.js';
import { REPLAY_PERIODS, windowFor, addDays } from '../src/utils/sport/evaluation/incrementalP6Replay.js';
import { appendProgramRevision, emptyProgramRevisionLog, withProgramRevisionLog } from '../src/utils/programRevisionJournalP34.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(root, 'diagnostics/ape-baseline/recette/horizons');
fs.mkdirSync(OUT, { recursive: true });

const KNOWLEDGE = '2026-12-12';
const HORIZON_LABEL = {
  today: 'Aujourd’hui', '7d': '7j', '30d': '30j', '3m': '3m', '6m': '6m', '1y': '1a', '2y': '2a', all: 'Toujours'
};
const ALL_FAMILIES = Object.values(APE_FACT_FAMILIES);
const sha = (o) => crypto.createHash('sha1').update(JSON.stringify(o)).digest('hex').slice(0, 12);

// ---------- helpers fixture ----------
function programWith(series1, series2 = '4×5') {
  return {
    id: 'ape-hz-prog',
    name: 'Programme recette horizons',
    schedule: {
      lundi: { exercises: [{ id: 91001, series: series1 }, { id: 91002, series: series2 }] },
      vendredi: { exercises: [{ id: 91001, series: series1 }] }
    }
  };
}
function addSession(wd, date, id, sets, slotId) {
  const key = `${date}_${id}`;
  wd.checkedExercises[key] = true;
  wd.reps[key] = sets.reduce((s, n) => s + n, 0);
  wd.exerciseSetLogs[key] = { sets: sets.map((reps) => ({ reps })), sourceSlotId: slotId };
}
function* weekly(startYmd, endYmd, dow) {
  // dow: 1=lundi .. 5=vendredi
  let d = startYmd;
  while (d <= endYmd) {
    const wd = new Date(`${d}T12:00:00Z`).getUTCDay();
    if (wd === dow) yield d;
    d = addDays(d, 1);
  }
}
const blank = () => ({ checkedExercises: {}, reps: {}, exerciseSetLogs: {}, id: 'ape-hz-wd' });

// ---------- Fixture RICH : couvre les 13 familles ----------
function buildRich({ withFuture = true, p34Fields = 'canonical' } = {}) {
  const wd = blank();
  // 91001 lundi : plan 4×5 respecté en 2025, puis pratique dominante 5×5 (inadéquation), puis progression reps
  for (const d of weekly('2024-12-02', '2025-11-30', 1)) addSession(wd, d, 91001, makeUniformSets(4, 5), 'slot:lundi|main');
  for (const d of weekly('2025-12-01', '2026-10-31', 1)) {
    const outlier = d === '2026-03-02';
    addSession(wd, d, 91001, outlier ? makeUniformSets(4, 5) : makeUniformSets(5, 5), 'slot:lundi|main');
  }
  const mondaysEnd = [...weekly('2026-11-01', '2026-12-11', 1)];
  mondaysEnd.forEach((d, i) => addSession(wd, d, 91001, makeUniformSets(4, 5 + Math.min(i, 2)), 'slot:lundi|main'));
  // 91001 vendredi : reste 4×5 (spécialisation de slot vs lundi)
  for (const d of weekly('2025-01-03', '2026-12-11', 5)) addSession(wd, d, 91001, makeUniformSets(4, 5), 'slot:vendredi|main');
  // 91002 lundi : persistamment sous la prescription (3×5 vs 4×5) sur 2026
  for (const d of weekly('2026-01-05', '2026-12-11', 1)) addSession(wd, d, 91002, makeUniformSets(3, 5), 'slot:lundi|main');
  // séance ad hoc "aujourd'hui" (samedi 2026-12-12)
  addSession(wd, KNOWLEDGE, 91001, makeUniformSets(4, 7), 'slot:lundi|main');
  // FUTUR (post-connaissance) — ne doit JAMAIS fuiter
  if (withFuture) {
    for (const d of weekly('2027-01-04', '2027-03-01', 1)) addSession(wd, d, 91001, makeUniformSets(6, 8), 'slot:lundi|main');
  }

  // journal P3.4 : 2 révisions + 1 révision FUTURE
  let data = withProgramRevisionLog(wd, emptyProgramRevisionLog('2025-06-01'));
  const rec = (d) => `${d}T08:00:00.000Z`;
  let r = appendProgramRevision(data, { program: programWith('4×5'), recordedAt: rec('2025-06-01'), applicableFrom: rec('2025-06-01'), source: 'update', forceStructural: true });
  data = r.workoutData;
  r = appendProgramRevision(data, { program: programWith('5×5'), previousProgram: programWith('4×5'), recordedAt: rec('2026-06-01'), applicableFrom: rec('2026-06-01'), source: 'ape_accept', forceStructural: true });
  data = r.workoutData;
  const rev2Id = r.revision?.revisionId;
  if (withFuture) {
    r = appendProgramRevision(data, { program: programWith('6×5'), previousProgram: programWith('5×5'), recordedAt: rec('2027-01-01'), applicableFrom: rec('2027-01-01'), source: 'ape_accept', forceStructural: true });
    data = r.workoutData;
  }
  if (p34Fields === 'legacy_dual') {
    // ajoute effectiveFrom/at (ancien vocabulaire lu par planning/session/trajectoire)
    const log = data.programRevisionLog;
    data = withProgramRevisionLog(data, {
      ...log,
      revisions: log.revisions.map((x) => ({ ...x, effectiveFrom: x.applicableFromYmd, at: x.recordedAt }))
    });
  }

  // mémoire APE : proposition, décisions, essai, suivi
  const mem = emptyApeDecisionMemory();
  mem.proposals.p1 = { id: 'p1', phenomenonId: 'ph:ape-hz|91001', kind: 'reactive', status: 'active', maturity: 'repeated', intervention: 'revision_prudent', coverage: { eligible: 10 }, candidateSignature: { sets: 5, repsPerSet: 5, total: 25 }, policyVersion: 'ape-policy-v1.0' };
  mem.proposals.p2 = { id: 'p2', phenomenonId: 'ph:ape-hz|91002', kind: 'anticipative', proposeTrial: true, status: 'observed', maturity: 'below', coverage: { eligible: 8 }, reasons: ['below_prescription'], policyVersion: 'ape-policy-v1.0' };
  mem.decisions.d1 = { id: 'd1', action: 'accept_revision', decidedAt: '2026-06-02T10:00:00.000Z', resultingRevisionId: rev2Id, persistStatus: 'committed' };
  mem.decisions.d2 = { id: 'd2', action: 'accept_trial', decidedAt: '2026-09-01T10:00:00.000Z', selectedTargets: [{ exerciseOccurrenceId: '91001', slotId: 'slot:lundi|main' }], basisSignature: { sets: 4, repsPerSet: 6, total: 24 } };
  mem.decisions.d3 = { id: 'd3', action: 'accept_revision', decidedAt: '2026-11-20T10:00:00.000Z', persistStatus: 'uncertain' }; // décision sans révision durable
  mem.decisions.d4 = { id: 'd4', action: 'decline', decidedAt: '2026-11-25T10:00:00.000Z' };
  if (withFuture) mem.decisions.dFuture = { id: 'dFuture', action: 'accept_trial', decidedAt: '2027-01-05T10:00:00.000Z', selectedTargets: [{ exerciseOccurrenceId: '91001' }] };
  mem.followUps.fu1 = { id: 'fu1', revisionId: rev2Id, status: 'observing', effectiveFrom: '2026-06-01', targets: [{ exerciseOccurrenceId: '91001', slotId: 'slot:lundi|main' }], beforeSignature: { sets: 4, repsPerSet: 5, total: 20 }, afterSignature: { sets: 5, repsPerSet: 5, total: 25 } };
  return { workoutData: withApeDecisionMemory(data, mem), program: programWith('4×5') };
}

// ---------- Fixture SPARSE : peu de données récentes, pas de journal ----------
function buildSparse() {
  const wd = blank();
  for (const d of ['2026-12-07', '2026-12-10', '2026-12-12']) addSession(wd, d, 91001, makeUniformSets(4, 5), 'slot:lundi|main');
  addSession(wd, '2027-01-04', 91001, makeUniformSets(9, 9), 'slot:lundi|main'); // futur
  return { workoutData: wd, program: programWith('4×5') };
}
// ---------- Fixture ARC_ONLY : données seulement anciennes (> 2 ans) ----------
function buildOldArc() {
  const wd = blank();
  for (const d of weekly('2023-01-02', '2023-06-30', 1)) addSession(wd, d, 91001, makeUniformSets(5, 5), 'slot:lundi|main');
  return { workoutData: wd, program: programWith('4×5') };
}
// ---------- Fixture DECISION_ONLY : décisions sans réalisations ----------
function buildDecisionOnly() {
  const mem = emptyApeDecisionMemory();
  mem.decisions.dx = { id: 'dx', action: 'accept_trial', decidedAt: '2026-12-10T10:00:00.000Z', selectedTargets: [{ exerciseOccurrenceId: '91001' }] };
  mem.decisions.dy = { id: 'dy', action: 'accept_revision', decidedAt: '2026-12-11T10:00:00.000Z', persistStatus: 'uncertain' };
  return { workoutData: withApeDecisionMemory(blank(), mem), program: programWith('4×5') };
}

const FIXTURES = {
  RICH: { build: () => buildRich(), purpose: 'Historique 2 ans, 13 familles justifiées par les données, données futures injectées (>= 2027-01-01).' },
  RICH_LEGACY_DUAL_FIELDS: { build: () => buildRich({ p34Fields: 'legacy_dual' }), purpose: 'Même données que RICH, mais révisions P3.4 enrichies de effectiveFrom/at (diagnostic d’incohérence de vocabulaire).' },
  SPARSE_RECENT: { build: buildSparse, purpose: 'Trois séances récentes seulement, pas de journal : peu/pas de familles attendues.' },
  OLD_ARC_ONLY: { build: buildOldArc, purpose: 'Arc historique en 2023 : visible uniquement sur Toujours.' },
  DECISION_ONLY: { build: buildDecisionOnly, purpose: 'Décisions sans réalisations : décision ≠ fait sportif.' }
};

// ---------- Bornage harness (le moteur n’en fait PAS : window = simple étiquette) ----------
const ymdOf = (k) => String(k).slice(0, 10);
const isoYmd = (s) => (s ? String(s).slice(0, 10) : null);
function boundWorkoutData(wd, { start, end }) {
  const out = { ...wd, checkedExercises: {}, reps: {}, exerciseSetLogs: {} };
  const keep = (k) => ymdOf(k) >= start && ymdOf(k) <= end;
  for (const k of Object.keys(wd.checkedExercises)) if (keep(k)) out.checkedExercises[k] = wd.checkedExercises[k];
  for (const k of Object.keys(wd.reps)) if (keep(k)) out.reps[k] = wd.reps[k];
  for (const k of Object.keys(wd.exerciseSetLogs)) if (keep(k)) out.exerciseSetLogs[k] = wd.exerciseSetLogs[k];
  // décisions / suivis / révisions : connaissance <= end (pas de futur) ; l’arc historique (avant start) est conservé
  const mem = wd.apeDecisionMemory ? JSON.parse(JSON.stringify(wd.apeDecisionMemory)) : null;
  if (mem) {
    for (const [id, d] of Object.entries(mem.decisions || {})) if (isoYmd(d.decidedAt) > end) delete mem.decisions[id];
    for (const [id, f] of Object.entries(mem.followUps || {})) if (f.effectiveFrom && isoYmd(f.effectiveFrom) > end) delete mem.followUps[id];
    out.apeDecisionMemory = mem;
  }
  const log = wd.programRevisionLog;
  if (log) {
    out.programRevisionLog = {
      ...log,
      revisions: (log.revisions || []).filter((r) => (r.applicableFromYmd || isoYmd(r.recordedAt)) <= end)
    };
  }
  return out;
}
function maxDataDate(wd) {
  const ds = Object.keys(wd.checkedExercises || {}).map(ymdOf).sort();
  return ds[ds.length - 1] || null;
}
function minDataDate(wd) {
  const ds = Object.keys(wd.checkedExercises || {}).map(ymdOf).sort();
  return ds[0] || null;
}

function evidenceDatesUsed(wd) {
  const ds = Object.keys(wd.checkedExercises || {}).filter((k) => wd.checkedExercises[k]).map(ymdOf);
  return { n: new Set(ds).size, min: ds.sort()[0] || null, max: ds.sort().slice(-1)[0] || null };
}

// ---------- classification publication (règles harness, explicitées) ----------
function classify(facts, candidates) {
  const seen = new Map();
  const merged = [];
  const reserved = [];
  const excluded = [];
  const published = [];
  const candById = new Map(candidates.map((c) => [`${c.family}|${c.evidence?.phenomenonId}`, c]));
  for (const f of facts) {
    const sig = `${f.family}|${f.phenomenonId}`;
    if (seen.has(sig)) {
      merged.push({ phenomenonId: f.phenomenonId, family: f.family, mergedInto: seen.get(sig), reason: 'duplicate_phenomenon' });
      continue;
    }
    seen.set(sig, f.phenomenonId);
    const lim = f.limitations || [];
    const m = f.measures || {};
    if (m.abstain === true) {
      excluded.push({ phenomenonId: f.phenomenonId, family: f.family, reason: `abstention:${m.reason}`, enginePublishedAnyway: candById.has(sig) });
    } else if (m.richEnough === false || lim.includes('proposal_supplemental_not_primary') || m.decisionAlone === true || lim.includes('accept_trial_is_not_realization')) {
      reserved.push({ phenomenonId: f.phenomenonId, family: f.family, reason: m.richEnough === false ? 'trajectory_not_rich' : m.decisionAlone ? 'decision_alone_not_sport_fact' : lim.includes('accept_trial_is_not_realization') ? 'trial_not_realized' : 'supplemental_proposal', enginePublishedAnyway: candById.has(sig) });
    } else {
      published.push({ phenomenonId: f.phenomenonId, family: f.family });
    }
  }
  return { merged, reserved, excluded, publishedByHarnessGate: published };
}

function runOne({ wd, program, period, label, bounded }) {
  const window = windowFor(period, KNOWLEDGE, minDataDate(wd) || '2020-01-01');
  const data = bounded ? boundWorkoutData(wd, window) : wd;
  const t0 = performance.now();
  const enr = buildApeAnalyseEnrichment(data, { period, window, program });
  const ms = Math.round((performance.now() - t0) * 100) / 100;
  const facts = enr.factBundle.facts || [];
  const families = {};
  for (const f of facts) families[f.family] = (families[f.family] || 0) + 1;
  return { window, data, enr, facts, families, ms, evidence: evidenceDatesUsed(data) };
}

// ---------- exécution ----------
const results = {}; // period -> fixture -> payload
const leakChecks = {};
const independence = {};
const familiesSeenOverall = new Set();

for (const period of REPLAY_PERIODS) results[period] = {};

for (const [fxName, fx] of Object.entries(FIXTURES)) {
  const { workoutData, program } = fx.build();
  const noFuture = fxName.startsWith('RICH') ? (fxName === 'RICH' ? buildRich({ withFuture: false }).workoutData : buildRich({ withFuture: false, p34Fields: 'legacy_dual' }).workoutData) : null;
  for (const period of REPLAY_PERIODS) {
    const after = runOne({ wd: workoutData, program, period, bounded: true });
    const before = runOne({ wd: workoutData, program, period, bounded: false }); // moteur tel quel : window = étiquette
    const classes = classify(after.facts, after.enr.candidates);

    // fuite futur : sortie bornée avec/sans données futures doit être identique
    let leak = null;
    if (noFuture) {
      const clean = runOne({ wd: noFuture, program, period, bounded: true });
      const strip = (facts) => facts.map((f) => ({ family: f.family, counts: f.counts, measures: f.measures, p: f.phenomenonId.replace(/rev_[a-z0-9_]+/g, 'rev') })).sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));
      leak = {
        boundedWithFutureHash: sha(strip(after.facts)),
        boundedWithoutFutureHash: sha(strip(clean.facts)),
        boundedIdentical: sha(strip(after.facts)) === sha(strip(clean.facts)),
        rawEngineWithFutureHash: sha(strip(before.facts)),
        rawEngineLeaksFuture: sha(strip(before.facts)) !== sha(strip(clean.facts)),
        maxEvidenceDateBounded: after.evidence.max,
        maxEvidenceDateRaw: before.evidence.max
      };
      leakChecks[`${fxName}|${period}`] = leak;
    }
    // indépendance fait/décision : mêmes faits silencieux si on remplace accept par decline
    let ind = null;
    if (fxName === 'RICH') {
      const mutated = JSON.parse(JSON.stringify(after.data));
      for (const d of Object.values(mutated.apeDecisionMemory?.decisions || {})) d.action = 'decline';
      const alt = buildApeAnalyseEnrichment(mutated, { period, window: after.window, program });
      const SILENT_FAMS = new Set([APE_FACT_FAMILIES.PROGRAM_PRACTICE_MISMATCH, APE_FACT_FAMILIES.PROGRESSION_MECHANISM, APE_FACT_FAMILIES.FORMAT_VARIABILITY, APE_FACT_FAMILIES.PERSISTENT_BELOW, APE_FACT_FAMILIES.SLOT_SPECIALIZATION, APE_FACT_FAMILIES.FORMAT_EMERGENCE, APE_FACT_FAMILIES.PROGRESSION_STRATEGIES]);
      const silent = (facts) => facts.filter((f) => SILENT_FAMS.has(f.family) && !String(f.phenomenonId).startsWith('proposal-sup')).map((f) => ({ id: f.phenomenonId, family: f.family, counts: f.counts, measures: f.measures })).sort((a, b) => a.id.localeCompare(b.id));
      const sa = silent(after.facts);
      const sb = silent(alt.factBundle.facts);
      const idsA = new Set(sa.map((x) => x.id));
      const idsB = new Set(sb.map((x) => x.id));
      ind = {
        silentFactsIdenticalWhenAllDecisionsDeclined: sha(sa) === sha(sb),
        silentFactCount: sa.length,
        onlyInAccept: sa.filter((x) => !idsB.has(x.id)).map((x) => x.id),
        onlyInDecline: sb.filter((x) => !idsA.has(x.id)).map((x) => x.id),
        scope: 'familles des collecteurs silencieux, hors proposal-sup (suppléments de propositions)'
      };
      independence[period] = ind;
    }

    for (const fam of Object.keys(after.families)) familiesSeenOverall.add(fam);
    const edgeOutside = after.window && after.evidence.min && after.evidence.max
      ? { allEvidenceInsideWindow: after.evidence.min >= after.window.start && after.evidence.max <= after.window.end, noEvidenceAfterKnowledge: after.evidence.max <= KNOWLEDGE }
      : { allEvidenceInsideWindow: true, noEvidenceAfterKnowledge: true, note: 'aucune séance dans la fenêtre' };

    results[period][fxName] = {
      fixture: { name: fxName, purpose: fx.purpose, knowledgeDate: KNOWLEDGE, futureDataInjected: fxName === 'RICH' || fxName === 'RICH_LEGACY_DUAL_FIELDS' || fxName === 'SPARSE_RECENT' },
      window: after.window,
      canonicalTotals: {
        sessionsInWindow: after.evidence.n,
        evidenceMinDate: after.evidence.min,
        evidenceMaxDate: after.evidence.max,
        engineEvidenceCapMaxDaysPerOccurrence: 84,
        maxSessionsPerOccurrenceInWindow: (() => {
          const c = {};
          for (const k of Object.keys(after.data.checkedExercises || {})) {
            const id = k.slice(11).replace(/_semaine[AB]$/, '');
            c[id] = (c[id] || 0) + 1;
          }
          return Math.max(0, ...Object.values(c));
        })(),
        sessionsInFixtureAll: Object.keys(workoutData.checkedExercises || {}).length,
        decisionsKnown: Object.keys(after.data.apeDecisionMemory?.decisions || {}).length,
        revisionsKnown: (after.data.programRevisionLog?.revisions || []).length
      },
      candidateConclusions: { count: after.facts.length, byFamily: after.families, familiesPresent: Object.keys(after.families), familiesAbsent: ALL_FAMILIES.filter((f) => !after.families[f]) },
      publishedConclusions: {
        note: 'Le moteur (buildApeAnalyseEnrichment) publie 1 candidat par fait, SANS porte de publication. Le champ harnessGate applique des règles explicites de la recette.',
        engineCandidateCount: after.enr.candidates.length,
        engineFamilies: after.enr.publishedFamilies,
        harnessGatePublishedCount: classes.publishedByHarnessGate.length
      },
      mergedReservedExcluded: { merged: classes.merged, reserved: classes.reserved, excluded: classes.excluded },
      exactTexts: after.enr.candidates.map((c) => ({ id: c.id, family: c.family, title: c.title, text: c.text, relevance: c.relevance })),
      evidenceAndDenominators: after.facts.map((f) => ({ phenomenonId: f.phenomenonId, family: f.family, counts: f.counts, measures: f.measures, limitations: f.limitations, decisions: f.decisions?.length || 0, revisions: f.revisions?.length || 0 })),
      beforeAfterIdenticalData: {
        definition: 'before = moteur tel quel (window = étiquette, aucun bornage) ; after = mêmes données, bornées [start, min(end, connaissance)] avec décisions/révisions <= end',
        before: { factCount: before.facts.length, families: before.families, evidenceMax: before.evidence.max, evidenceN: before.evidence.n, ms: before.ms },
        after: { factCount: after.facts.length, families: after.families, evidenceMax: after.evidence.max, evidenceN: after.evidence.n, ms: after.ms },
        deltaFactCount: after.facts.length - before.facts.length
      },
      temporalChecks: { ...edgeOutside, futureLeak: leak, factDecisionIndependence: ind },
      computeMs: after.ms
    };
  }
}

// ---------- non-régression : agrégation + checks cross-horizon ----------
const nonRegression = {
  familiesSeenOverall: [...familiesSeenOverall].sort(),
  familiesMissingOverall: ALL_FAMILIES.filter((f) => !familiesSeenOverall.has(f)),
  familyCount: ALL_FAMILIES.length,
  notThirteenCardsEveryPeriod: REPLAY_PERIODS.map((p) => ({ period: p, richFamilies: Object.keys(results[p].RICH.candidateConclusions.byFamily).length, sparseFamilies: Object.keys(results[p].SPARSE_RECENT.candidateConclusions.byFamily).length })),
  boundedLeakFreeEverywhere: Object.values(leakChecks).every((l) => l.boundedIdentical),
  rawEngineLeaksFutureSomewhere: Object.entries(leakChecks).filter(([, l]) => l.rawEngineLeaksFuture).map(([k]) => k),
  independenceAllPeriods: Object.values(independence).every((i) => i.silentFactsIdenticalWhenAllDecisionsDeclined),
  abstentionsPublishedAsCards: Object.entries(results).flatMap(([p, byFx]) => Object.entries(byFx).flatMap(([fx, r]) => r.mergedReservedExcluded.excluded.filter((e) => e.enginePublishedAnyway).map((e) => ({ period: p, fixture: fx, phenomenonId: e.phenomenonId })))).length
};

// ---------- écriture ----------
const nameFile = { today: 'today', '7d': '7j', '30d': '30j', '3m': '3m', '6m': '6m', '1y': '1a', '2y': '2a', all: 'toujours' };
const index = { schema: 'momentum.apeHorizonsRecette.v1', generatedAt: new Date().toISOString(), knowledgeDate: KNOWLEDGE, profile: 'synthetic_fixtures_only', realProfileTouched: false, horizons: [], nonRegression };
for (const period of REPLAY_PERIODS) {
  const doc = { schema: 'momentum.apeHorizonsRecette.horizon.v1', horizon: period, label: HORIZON_LABEL[period], knowledgeDate: KNOWLEDGE, fixtures: results[period] };
  const file = `horizon-${nameFile[period]}.json`;
  fs.writeFileSync(path.join(OUT, file), JSON.stringify(doc, null, 2));
  index.horizons.push({ period, label: HORIZON_LABEL[period], file, rich: Object.keys(results[period].RICH.candidateConclusions.byFamily).length });
}
fs.writeFileSync(path.join(OUT, 'INDEX.json'), JSON.stringify(index, null, 2));
fs.writeFileSync(path.join(OUT, 'leak-checks.json'), JSON.stringify(leakChecks, null, 2));
console.log(JSON.stringify({ nonRegression, perHorizonRich: index.horizons }, null, 1));
