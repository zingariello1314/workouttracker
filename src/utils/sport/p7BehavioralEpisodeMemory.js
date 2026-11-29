/**
 * P7 — Continuité d’un épisode comportemental via la mémoire analytique existante.
 * Pas de second store : upsertPhenomenon + appendPublication.
 */

import {
  emptyAnalyticalMemory,
  upsertPhenomenon,
  appendPublication,
  decideInformativePriority
} from './analyticalMemory';

export const BEHAVIORAL_PHENOMENON = 'behavioral_interruption_episode';

/**
 * Clé stable d’épisode : population + fenêtre de départ (première absence confirmée).
 */
export function behavioralEpisodeKey({ startAfter, population = 'program_adherence' } = {}) {
  const start = startAfter ? String(startAfter).slice(0, 10) : 'unknown';
  return `beh:${population}|${start}`;
}

/**
 * @returns {{
 *   memory: object,
 *   transition: string,
 *   state: string,
 *   newFacts: boolean,
 *   priority: object,
 *   obsoleteAdviceCodes: string[]
 * }}
 */
export function evolveBehavioralEpisodeMemory({
  priorMemory = null,
  episode = null,
  resumeObserved = false,
  pathTag = null,
  conclusionText = null,
  asOf = null,
  methodVersion = 'behavioral-intelligence-v3'
} = {}) {
  const memory = priorMemory || emptyAnalyticalMemory();
  if (!episode?.startAfter && !resumeObserved) {
    return {
      memory,
      transition: 'none',
      state: 'none',
      newFacts: false,
      priority: decideInformativePriority({ transition: 'unchanged', newFacts: false }),
      obsoleteAdviceCodes: []
    };
  }

  const id = behavioralEpisodeKey({
    startAfter: episode?.startAfter,
    population: 'program_adherence'
  });
  const prior = memory.phenomena?.[id] || null;

  let state = 'emergence';
  const missed = episode?.missedCount || 0;
  if (resumeObserved) state = 'resolved_resume';
  else if (missed >= 3) state = 'aggravation';
  else if (missed === 2) state = 'persistence';
  else if (missed === 1) state = 'emergence';

  let transition = 'new';
  let newFacts = true;
  if (prior) {
    const prev = prior.state;
    if (prev === state) {
      transition = 'unchanged';
      newFacts = false;
    } else if (state === 'resolved_resume') {
      transition = 'resolution';
      newFacts = true;
    } else if (
      (prev === 'emergence' && (state === 'persistence' || state === 'aggravation')) ||
      (prev === 'persistence' && state === 'aggravation')
    ) {
      transition = 'aggravation';
      newFacts = true;
    } else if (
      (prev === 'aggravation' && (state === 'persistence' || state === 'emergence')) ||
      (prev === 'persistence' && state === 'emergence')
    ) {
      transition = 'attenuation';
      newFacts = true;
    } else {
      transition = 'context_change';
      newFacts = true;
    }
  }

  const obsoleteAdviceCodes =
    state === 'resolved_resume' || resumeObserved
      ? ['limit_interruption_duration', 'prevent_prolongation', 'preserve_routine_no_catchup']
      : [];

  let next = upsertPhenomenon(memory, {
    id,
    phenomenon: BEHAVIORAL_PHENOMENON,
    state,
    proofIds: [
      ...(episode?.dates || []).map((d) => `miss:${d}`),
      ...(resumeObserved ? [`resume:${asOf || 'observed'}`] : [])
    ],
    window: episode?.startAfter
      ? { start: episode.startAfter, end: asOf || episode.dates?.[episode.dates.length - 1] }
      : null,
    transition,
    updatedAt: asOf || null,
    previousState: prior?.state || null,
    previousConclusion: prior?.lastConclusion || null,
    lastConclusion: conclusionText || null,
    pathTag: pathTag || null,
    missedCount: missed,
    methodVersion,
    newFacts
  });

  next = appendPublication(next, {
    signature: `beh:${id}|${state}|${transition}|${methodVersion}`,
    ids: [id],
    period: null,
    window: episode?.startAfter
      ? { start: episode.startAfter, end: asOf || null }
      : null
  });

  const priority = decideInformativePriority({
    transition,
    supportCount: missed,
    newFacts,
    quietDays: 0,
    horizonDays: 7
  });

  return {
    memory: next,
    episodeId: id,
    transition,
    state,
    newFacts,
    priority,
    obsoleteAdviceCodes,
    priorState: prior?.state || null
  };
}
