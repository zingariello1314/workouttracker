/**
 * Enrichissement Analyse §13 — convertit les faits APE en candidats d'interprétation
 * consommables par le pipeline Récap (sans second moteur de calcul).
 */

import { APE_SCHEMA_VERSION } from './apeConstants.js';
import {
  APE_FACT_FAMILIES,
  buildAdaptationFactPacket,
  getAdaptationFactsFromMemory
} from './apeAnalyticalFacts.js';
import { readApeDecisionMemory } from './apeDecisionStore.js';
import { seriesTextFromSignature } from './apePrescriptionPatch.js';
import { collectSilentApeObservations } from './apeSilentObservations.js';
import { collectRevisionAndPlanningFacts } from './apeRevisionAndPlanningFacts.js';

const FAMILY_LABELS = Object.freeze({
  [APE_FACT_FAMILIES.PROGRAM_PRACTICE_MISMATCH]: 'Adéquation programme / pratique',
  [APE_FACT_FAMILIES.PROGRESSION_MECHANISM]: 'Mécanisme de progression',
  [APE_FACT_FAMILIES.FORMAT_EMERGENCE]: 'Émergence de format',
  [APE_FACT_FAMILIES.SLOT_SPECIALIZATION]: 'Spécialisation de séance',
  [APE_FACT_FAMILIES.FORMAT_VARIABILITY]: 'Variabilité de formats',
  [APE_FACT_FAMILIES.EXPERIMENTATION]: 'Expérimentation',
  [APE_FACT_FAMILIES.EFFECTIVE_REVISION]: 'Révision effective',
  [APE_FACT_FAMILIES.ADOPTION_AFTER_REVISION]: 'Adoption après modification',
  [APE_FACT_FAMILIES.SESSION_CONTENT_INTERACTION]: 'Interaction entre exercices',
  [APE_FACT_FAMILIES.PERSISTENT_BELOW]: 'Écart persistant à la baisse',
  [APE_FACT_FAMILIES.PROGRESSION_STRATEGIES]: 'Stratégies de progression',
  [APE_FACT_FAMILIES.PROGRAM_TRAJECTORIES]: 'Trajectoire de programme',
  [APE_FACT_FAMILIES.PLANNING_QUALITY]: 'Qualité de planification'
});

/**
 * Étend les faits mémoire avec observations silencieuses + propositions.
 */
export function collectApeAnalyticalFacts(
  workoutData,
  { window = null, program = null, includeSilent = true } = {}
) {
  const base = getAdaptationFactsFromMemory(workoutData);
  const memory = readApeDecisionMemory(workoutData);
  const extras = [];
  if (includeSilent && program) {
    extras.push(
      ...collectSilentApeObservations({
        workoutData,
        program,
        window
      })
    );
  }

  extras.push(
    ...collectRevisionAndPlanningFacts({
      workoutData,
      program,
      window
    })
  );

  // Propositions = information supplémentaire, jamais la seule source des faits sportifs.
  for (const p of Object.values(memory.proposals || {})) {
    if (p.status === 'observed' || p.maturity === 'variable') {
      extras.push(
        buildAdaptationFactPacket({
          phenomenonId: `proposal-sup:${p.phenomenonId}`,
          family: APE_FACT_FAMILIES.FORMAT_VARIABILITY,
          window,
          counts: p.coverage || {},
          limitations: [...(p.reasons || []), 'proposal_supplemental_not_primary'],
          policyVersion: p.policyVersion,
          measures: { source: 'active_proposal_supplemental' }
        })
      );
    }
    if (p.status === 'active' && p.kind === 'reactive') {
      extras.push(
        buildAdaptationFactPacket({
          phenomenonId: `proposal-sup-prog:${p.phenomenonId}`,
          family: APE_FACT_FAMILIES.PROGRESSION_MECHANISM,
          window,
          beforeSignature: null,
          afterSignature: p.candidateSignature,
          counts: p.coverage || {},
          measures: {
            maturity: p.maturity,
            intervention: p.intervention,
            source: 'active_proposal_supplemental',
            independentOfDecisions: false
          },
          limitations: ['proposal_supplemental_not_primary'],
          policyVersion: p.policyVersion
        })
      );
    }
    if (p.maturity === 'below' || (p.reasons || []).includes('below_prescription')) {
      extras.push(
        buildAdaptationFactPacket({
          phenomenonId: `proposal-sup-below:${p.phenomenonId}`,
          family: APE_FACT_FAMILIES.PERSISTENT_BELOW,
          window,
          counts: p.coverage || {},
          limitations: [...(p.reasons || []), 'proposal_supplemental_not_primary'],
          policyVersion: p.policyVersion
        })
      );
    }
    if (p.maturity === 'differentiated') {
      extras.push(
        buildAdaptationFactPacket({
          phenomenonId: `proposal-sup-slot:${p.phenomenonId}`,
          family: APE_FACT_FAMILIES.SLOT_SPECIALIZATION,
          window,
          counts: p.coverage || {},
          limitations: ['proposal_supplemental_not_primary'],
          policyVersion: p.policyVersion
        })
      );
    }
  }

  for (const pref of Object.values(memory.preferences || {})) {
    if (pref?.explicit === true) {
      extras.push(
        buildAdaptationFactPacket({
          phenomenonId: pref.id || `pref:${pref.key}`,
          family: APE_FACT_FAMILIES.PROGRESSION_STRATEGIES,
          measures: {
            preference: pref.key,
            value: pref.value,
            explicit: true,
            epistemic: 'declared_preference_not_observed_behavior'
          },
          limitations: pref.inferred ? ['inferred_not_explicit'] : ['declared_preference']
        })
      );
    }
  }

  // Dédupliquer par phenomenonId (priorité aux observations silencieuses).
  const seen = new Set();
  const merged = [];
  for (const fact of [...extras, ...base]) {
    const key = `${fact.family}|${fact.phenomenonId}`;
    if (seen.has(key)) continue;
    seen.add(key);
    merged.push(fact);
  }

  return {
    schemaVersion: APE_SCHEMA_VERSION,
    facts: merged,
    families: Object.values(APE_FACT_FAMILIES)
  };
}

/**
 * Transforme les faits APE en interprétations colonnes (contrat pipeline existant).
 * epistemic: fait ≠ recommandation.
 */
export function apeFactsToInterpretationCandidates(factBundle, { period = '7d' } = {}) {
  const facts = factBundle?.facts || [];
  const out = [];
  for (const fact of facts) {
    const label = FAMILY_LABELS[fact.family] || fact.family;
    const seriesHint = fact.formatAfter?.signature
      ? seriesTextFromSignature(fact.formatAfter.signature)
      : null;
    const bodyParts = [
      `Constat (${label}).`,
      fact.measures?.followUpStatus
        ? `Suivi : ${fact.measures.followUpStatus}.`
        : null,
      fact.measures?.maturity ? `Maturité observée : ${fact.measures.maturity}.` : null,
      seriesHint?.ok ? `Format concerné : ${seriesHint.series}.` : null,
      (fact.limitations || []).length
        ? `Limites : ${(fact.limitations || []).slice(0, 3).join(', ')}.`
        : null,
      'Implication : distinguer fait observé, hypothèse et décision utilisateur.'
    ].filter(Boolean);

    let text = bodyParts.join(' ');
    if (text.length < 80) {
      text = `${text} Portée : lecture analytique APE sans obligation d’action dans Aujourd’hui.`;
    }
    out.push({
      id: `ape:${fact.family}:${fact.phenomenonId || 'x'}`,
      pillar: 'interpretation',
      category: 'adaptation',
      family: fact.family,
      title: label,
      text,
      relevance: scoreRelevance(fact),
      period,
      evidence: {
        kind: 'adaptation_fact',
        phenomenonId: fact.phenomenonId,
        epistemic: fact.epistemic,
        counts: fact.counts,
        decisions: fact.decisions,
        revisions: fact.revisions
      },
      source: 'ape',
      schemaVersion: APE_SCHEMA_VERSION
    });
  }
  return out;
}

function scoreRelevance(fact) {
  if (fact.family === APE_FACT_FAMILIES.EFFECTIVE_REVISION) return 0.92;
  if (fact.family === APE_FACT_FAMILIES.ADOPTION_AFTER_REVISION) return 0.88;
  if (fact.family === APE_FACT_FAMILIES.PROGRESSION_MECHANISM) return 0.8;
  if (fact.family === APE_FACT_FAMILIES.PERSISTENT_BELOW) return 0.78;
  if (fact.family === APE_FACT_FAMILIES.EXPERIMENTATION) return 0.74;
  if (fact.family === APE_FACT_FAMILIES.FORMAT_VARIABILITY) return 0.62;
  return 0.55;
}

/**
 * Point d'entrée pipeline : facts + candidats, lecture seule.
 */
export function buildApeAnalyseEnrichment(
  workoutData,
  { period = '7d', window = null, program = null, activeProgram = null } = {}
) {
  const prog = program || activeProgram || null;
  const factBundle = collectApeAnalyticalFacts(workoutData, {
    window,
    program: prog,
    includeSilent: true
  });
  const candidates = apeFactsToInterpretationCandidates(factBundle, { period });
  return {
    schemaVersion: APE_SCHEMA_VERSION,
    factBundle,
    candidates,
    publishedFamilies: [...new Set(candidates.map((c) => c.family))],
    silentFactCount: (factBundle.facts || []).filter((f) => f.epistemic?.isSilentObservation).length
  };
}
