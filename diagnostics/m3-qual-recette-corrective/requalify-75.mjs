/**
 * Requalification stricte des 75 différences éditoriales.
 * softHit même kind/titre ≠ équivalence sémantique (50 km ≠ 10 km).
 */
import fs from 'fs';
import path from 'path';

const ROOT = 'diagnostics/m3-qual-live-post-corrections';
const OUT = 'diagnostics/m3-qual-recette-corrective';
fs.mkdirSync(OUT, { recursive: true });

const compare = JSON.parse(fs.readFileSync(`${ROOT}/semantic-compare.json`, 'utf8'));
const audit = JSON.parse(fs.readFileSync(`${ROOT}/ANALYTICAL_AUDIT.json`, 'utf8'));
const cards = Object.values(audit.cardRegistry || {});
const unexplained = compare.unexplainedRows || [];

function norm(s) {
  return String(s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function extractMilestoneSignature(text) {
  const t = norm(text);
  const km = t.match(/(\d+)\s*km/);
  const hours = t.match(/(\d+)\s*heures?/);
  const pullups = t.match(/(\d+)\s*tractions?/);
  const reps = t.match(/(\d+)\s*repetitions?/);
  return {
    km: km ? Number(km[1]) : null,
    hours: hours ? Number(hours[1]) : null,
    pullups: pullups ? Number(pullups[1]) : null,
    reps: reps ? Number(reps[1]) : null,
    family: /km cumul|course/.test(t)
      ? 'run_km'
      : /heures? d.?entrainement|heures cumul/.test(t)
        ? 'training_hours'
        : /traction/.test(t)
          ? 'pullups'
          : /phase collective|augmentation de charge/.test(t)
            ? 'collective_load'
            : null
  };
}

function signaturesCompatible(a, b) {
  if (!a?.family || !b?.family) return { ok: false, reason: 'no_family' };
  if (a.family !== b.family) return { ok: false, reason: 'different_family' };
  for (const key of ['km', 'hours', 'pullups', 'reps']) {
    if (a[key] != null && b[key] != null && a[key] !== b[key]) {
      return {
        ok: false,
        reason: `same_family_different_${key}`,
        before: a[key],
        after: b[key]
      };
    }
  }
  return { ok: true, reason: 'same_family_same_or_unspecified_value' };
}

function brief(c) {
  return {
    id: c.id || c.cardId,
    title: c.title,
    period: c.period || c.horizon,
    kind: c.kind,
    disposition: c.disposition || c.p6Disposition
  };
}

function classify(row) {
  const title = norm(row.beforeTitle);
  const kind = row.beforeKind || '';
  const period = row.beforePeriod || '';
  const disp = row.beforeDisposition || '';
  const beforeSig = extractMilestoneSignature(`${row.beforeTitle} ${row.beforeEvidence || ''}`);

  const samePeriodCards = cards.filter((c) => (c.period || c.horizon) === period);
  const titleHits = cards.filter((c) => {
    const t = norm(c.title);
    return t && title && (t === title || t.includes(title.slice(0, 36)) || title.includes(t.slice(0, 36)));
  });
  const kindPeriodHits = samePeriodCards.filter((c) => c.kind === kind);

  // softHits : candidats famille/kind — jamais une preuve d’équivalence à eux seuls
  const softHits = (titleHits.length
    ? titleHits
    : kindPeriodHits.filter((c) => {
        const t = norm(c.title);
        const words = title.split(' ').filter((w) => w.length > 4).slice(0, 3);
        return words.length && words.every((w) => t.includes(w));
      })
  ).slice(0, 5);

  const valueAwareHits = softHits
    .map((c) => {
      const afterSig = extractMilestoneSignature(`${c.title} ${c.body || c.evidence || ''}`);
      const compat = signaturesCompatible(beforeSig, afterSig);
      return { card: c, afterSig, compat };
    })
    .filter((x) => x.compat.ok);

  if (/plan_data|muscle_ledger|program_revision|pending_context|pending_session/i.test(kind)) {
    return {
      disposition: 'declassement_legitime',
      classification: 'sortie_legitime_methodologique_ou_pending',
      argument: 'Carte de limite méthodologique / pending — souvent absente du rejeu post-filtre.',
      softHits: softHits.slice(0, 2).map(brief),
      valueAwareHits: []
    };
  }
  if (/demoted_sleep|sleep_/i.test(disp) || /disc_sleep/i.test(kind)) {
    return {
      disposition: softHits.length ? 'meme_famille_conclusion_differente_ou_redondance' : 'declassement_legitime',
      classification: softHits.length
        ? 'meme_decouverte_autre_identite_ou_redondance_sommeil'
        : 'sortie_legitime_redondance_sommeil',
      argument: softHits.length
        ? 'Sommeil : redondance / identité de phénomène différente entre éditions.'
        : 'Disposition sommeil déjà déclassée ; absence après plausible.',
      softHits: softHits.slice(0, 2).map(brief),
      valueAwareHits: []
    };
  }

  // Jalons chiffrés : exiger compatibilité de valeur
  if (beforeSig.family && (beforeSig.km != null || beforeSig.hours != null || beforeSig.pullups != null)) {
    if (valueAwareHits.length) {
      const hit = valueAwareHits[0];
      return {
        disposition: 'meme_phenomene_meme_conclusion',
        classification: 'meme_jalon_valeur_equivalente',
        argument: `Jalon ${beforeSig.family} valeur compatible après : ${hit.card.title}`,
        softHits: softHits.slice(0, 3).map(brief),
        valueAwareHits: valueAwareHits.slice(0, 2).map((x) => ({
          ...brief(x.card),
          compat: x.compat,
          afterSig: x.afterSig
        }))
      };
    }
    const falseFriends = softHits
      .map((c) => {
        const afterSig = extractMilestoneSignature(`${c.title} ${c.body || ''}`);
        return { card: c, afterSig, compat: signaturesCompatible(beforeSig, afterSig) };
      })
      .filter((x) => !x.compat.ok && x.afterSig.family === beforeSig.family);
    if (falseFriends.length) {
      return {
        disposition: 'meme_famille_conclusion_differente',
        classification: 'jalon_meme_famille_valeur_differente',
        argument: `Même famille (${beforeSig.family}) mais valeur différente — softHit ≠ conservation. Ex. avant=${JSON.stringify(
          beforeSig
        )} vs après=${JSON.stringify(falseFriends[0].afterSig)}`,
        softHits: softHits.slice(0, 3).map(brief),
        valueAwareHits: [],
        falseFriends: falseFriends.slice(0, 3).map((x) => ({
          ...brief(x.card),
          compat: x.compat,
          afterSig: x.afterSig
        }))
      };
    }
    return {
      disposition: 'indetermine_faute_de_preuve',
      classification: 'jalon_sans_correspondance_valeur',
      argument:
        'Jalon chiffré sans correspondance de valeur dans le registre après — ni softHit ni réserve ne prouvent la conservation.',
      softHits: softHits.slice(0, 3).map(brief),
      valueAwareHits: [],
      beforeSig
    };
  }

  if (titleHits.length) {
    const hit = titleHits[0];
    const samePeriod = (hit.period || hit.horizon) === period;
    return {
      disposition: samePeriod ? 'meme_phenomene_meme_conclusion' : 'changement_d_horizon',
      classification: samePeriod
        ? 'meme_decouverte_titre_equivalent'
        : 'meme_decouverte_autre_horizon',
      argument: `Correspondance titre après : ${hit.title}`,
      softHits: softHits.slice(0, 3).map(brief),
      valueAwareHits: []
    };
  }

  if (softHits.length) {
    return {
      disposition: 'meme_famille_conclusion_differente',
      classification: 'soft_hit_insuffisant_pour_equivalence',
      argument:
        'Candidat soft (kind/mots) sans preuve d’équivalence sémantique — conservé comme famille proche, pas comme conservation.',
      softHits: softHits.slice(0, 3).map(brief),
      valueAwareHits: []
    };
  }

  if (/disc_emergence|disc_freq_|disc_exercise_progress|disc_ms_/i.test(kind)) {
    return {
      disposition: 'possible_effet_correction_ou_snapshot',
      classification: 'possible_effet_correction_code_ou_snapshot',
      argument:
        'Kind trajectoire/émergence sans match — peut refléter changement de code ou clé d’identité ; incertitude conservée.',
      softHits: kindPeriodHits.slice(0, 2).map(brief),
      valueAwareHits: []
    };
  }

  if (period === 'all' || period === '2y' || period === '1y') {
    return {
      disposition: 'indetermine_faute_de_preuve',
      classification: 'possible_couverture_identique_cle_differente',
      argument: 'Horizon long : proximité 1y/2y/all possible — pas prouvé.',
      softHits: [],
      valueAwareHits: []
    };
  }

  return {
    disposition: 'indetermine_faute_de_preuve',
    classification: 'indetermine_faute_de_preuve_technique',
    argument: 'Pas de match titre/kind/période dans le registre après.',
    softHits: [],
    valueAwareHits: []
  };
}

const classified = unexplained.map((row) => {
  const result = classify(row);
  return {
    beforeTitle: row.beforeTitle,
    beforeKind: row.beforeKind,
    beforePeriod: row.beforePeriod,
    beforeDisposition: row.beforeDisposition,
    beforeEvidence: row.beforeEvidence,
    key: row.key,
    ...result
  };
});

const byDisposition = classified.reduce((acc, c) => {
  acc[c.disposition] = (acc[c.disposition] || 0) + 1;
  return acc;
}, {});
const tally = classified.reduce((acc, c) => {
  acc[c.classification] = (acc[c.classification] || 0) + 1;
  return acc;
}, {});

const unjustified = classified.filter((c) =>
  /indetermine|perte_injustifiee|jalon_sans_correspondance|jalon_meme_famille_valeur_differente|soft_hit_insuffisant/i.test(
    c.classification
  )
);
const possible = classified.filter((c) => /possible_/i.test(c.classification) || /possible_/i.test(c.disposition));

const priorityCases = [
  /50\s*km/i,
  /10\s*km/i,
  /100\s*heures/i,
  /250\s*km/i,
  /10\s*tractions/i,
  /phase collective/i
].map((re) => classified.filter((c) => re.test(c.beforeTitle || '') || re.test(c.beforeEvidence || '')));

const report = {
  schema: 'momentum.m3EditorialCorrespondence75.requalified.v2',
  total: classified.length,
  byDisposition,
  tally,
  unjustifiedCount: unjustified.length,
  possibleCount: possible.length,
  note:
    'Requalification stricte : softHit ≠ équivalence. Jalons chiffrés exigent la même valeur. Les indéterminés et « possible » restent ouverts. unjustifiedCount non forcé à 0.',
  prioritySpotlight: {
    '50km': classified.filter((c) => /50\s*km/i.test(c.beforeTitle || '')),
    '10km_as_false_friend': classified.filter(
      (c) =>
        /50\s*km/i.test(c.beforeTitle || '') &&
        (c.falseFriends || []).some((f) => /10\s*km/i.test(f.title || ''))
    ),
    '100h': classified.filter((c) => /100\s*heures/i.test(c.beforeTitle || '')),
    '250km': classified.filter((c) => /250\s*km/i.test(c.beforeTitle || '')),
    '10_tractions': classified.filter((c) => /10\s*tractions/i.test(c.beforeTitle || '')),
    collective_load: classified.filter((c) => /phase collective|augmentation de charge/i.test(c.beforeTitle || ''))
  },
  classified,
  unjustifiedSample: unjustified.slice(0, 30),
  possibleSample: possible.slice(0, 15)
};

fs.writeFileSync(path.join(OUT, 'editorial-correspondence-75-requalified.json'), JSON.stringify(report, null, 2));
console.log(
  JSON.stringify(
    {
      total: report.total,
      byDisposition,
      unjustifiedCount: report.unjustifiedCount,
      possibleCount: report.possibleCount,
      spotlight: Object.fromEntries(
        Object.entries(report.prioritySpotlight).map(([k, v]) => [
          k,
          v.map((c) => ({ title: c.beforeTitle, disposition: c.disposition, classification: c.classification }))
        ])
      )
    },
    null,
    2
  )
);
