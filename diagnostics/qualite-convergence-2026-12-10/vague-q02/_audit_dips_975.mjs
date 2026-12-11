import fs from "node:fs";

const audit = JSON.parse(
  fs.readFileSync(
    "diagnostics/qualite-convergence-2026-12-10/vague-q02/ANALYTICAL_AUDIT_END11.json",
    "utf8",
  ),
);
const summary = JSON.parse(
  fs.readFileSync(
    "diagnostics/qualite-convergence-2026-12-10/vague-q02/REPLAY_END_2026-12-11_SUMMARY.json",
    "utf8",
  ),
);

const cards = Object.values(audit.cardRegistry || {});
const claims = Object.values(audit.claimRegistry || {});

function mentions975(text) {
  return /\b975\b/.test(String(text || ""));
}

const cards975 = cards.filter(
  (c) =>
    mentions975(c.title) ||
    mentions975(c.body) ||
    mentions975(JSON.stringify(c.observedValues || {})) ||
    mentions975(c.statement),
);

const claimHits = claims.filter(
  (c) =>
    mentions975(c.statement) ||
    mentions975(JSON.stringify(c.observedValues || {})) ||
    mentions975(JSON.stringify(c.evidence || {})),
);

function pickCard(c) {
  const ov = c.observedValues || c.ov || {};
  return {
    id: c.id || c.cardId,
    kind: c.kind,
    title: c.title || c.headline || null,
    period: c.period || c.horizon || null,
    population: c.population || ov.population || c.subject?.population || null,
    metric:
      ov.metric ||
      ov.primaryMetric ||
      c.metric ||
      c.phenomenonClaimId ||
      null,
    window: c.window || ov.window || null,
    observedValues: ov,
    bodySnippet: String(c.body || c.statement || "").slice(0, 280),
    producer: c.producer || null,
  };
}

// Also scan summary published cards if present
const pubCards = [];
for (const [period, block] of Object.entries(summary.periodCards || summary.cardsByPeriod || {})) {
  const list = Array.isArray(block) ? block : [...(block.priority || []), ...(block.reserve || [])];
  for (const c of list) {
    if (
      mentions975(c.title) ||
      mentions975(c.body) ||
      mentions975(JSON.stringify(c.observedValues || {}))
    ) {
      pubCards.push({ period, ...pickCard(c) });
    }
  }
}

// Fallback: dispositions / publication text search in summary string
const summaryStr = JSON.stringify(summary);
const dipsParallel = cards.filter(
  (c) =>
    c.kind === "disc_composed_parallel_trajectories" &&
    /Dips/i.test(String(c.title || "")),
);

const out = {
  schema: "momentum.vagueQ02.dips975Audit.v1",
  question:
    "Les cartes non-parallèles citant 975 parlent-elles d'un autre cumul légitime, ou d'une affirmation incorrecte ?",
  parallelReference: dipsParallel.map(pickCard),
  cardsMentioning975: cards975.map(pickCard),
  claimsMentioning975: claimHits.slice(0, 40).map((c) => ({
    id: c.id,
    kind: c.kind || c.claimKind,
    statement: String(c.statement || "").slice(0, 240),
    observedValues: c.observedValues || null,
    status: c.status,
    cardId: c.cardId,
    producer: c.producer,
  })),
  publishedMentionsFromSummary: pubCards,
  interpretationNotes: [],
};

// Heuristic notes from kinds
for (const c of out.cardsMentioning975) {
  if (c.kind === "disc_composed_parallel_trajectories") {
    out.interpretationNotes.push({
      id: c.id,
      verdict: "UNEXPECTED_ON_PARALLEL",
      note: "975 sur carte parallèle — à traiter comme défaut 2C si présent",
    });
  } else if (c.kind === "disc_exercise_progress") {
    out.interpretationNotes.push({
      id: c.id,
      verdict: "LIKELY_SINGLE_SLOT_WINDOW_TOTAL",
      note: "Cumul fingerprint / fenêtre producteur pour un seul storage id (ex:503), distinct de occurrence_session_sum parallèle (612)",
    });
  } else if (c.kind === "disc_repertoire" || c.kind === "disc_th_repertoire" || /repertoire/i.test(c.kind || "")) {
    out.interpretationNotes.push({
      id: c.id,
      verdict: "LIKELY_REPERTOIRE_REPS_NOW",
      note: "repsNow / cumul répertoire sur id unique — autre métrique que le parallele slotWindowTotal",
    });
  } else {
    out.interpretationNotes.push({
      id: c.id,
      verdict: "NEEDS_KIND_SPECIFIC_PROOF",
      note: `Kind ${c.kind} — conserver 975 tant que la preuve OV/fenêtre n'est pas infirmée`,
    });
  }
}

fs.writeFileSync(
  "diagnostics/qualite-convergence-2026-12-10/vague-q02/DIPS_975_AUDIT.json",
  JSON.stringify(out, null, 2),
);
console.log(
  JSON.stringify(
    {
      cards975: out.cardsMentioning975.length,
      claims975: out.claimsMentioning975.length,
      parallel: out.parallelReference.length,
      notes: out.interpretationNotes,
      cards: out.cardsMentioning975,
    },
    null,
    2,
  ),
);
