/**
 * Design tokens locaux Momentum Intelligence (Piste A — Intelligence spectrale).
 * Portée limitée au module — ne modifie pas la palette globale Momentum.
 * Vert émeraude explicitement exclu.
 */

export const MI_TOKENS = Object.freeze({
  graphite: '#0b0f14',
  graphiteSoft: '#121821',
  slate: '#1a2330',
  silver: '#a8b4c4',
  silverBright: '#d7e0ea',
  mineral: '#eef3f8',
  glacial: '#7eb6d6',
  glacialDeep: '#3d7ea8',
  cyanSoft: '#8ec8d8',
  danger: '#c45c5c',
  warn: '#c9a24b',
  ok: '#6f9e8a',
  unavailable: '#5a6573',
});

export const MI_SPACES = Object.freeze([
  { id: 'accueil', label: 'Accueil', hint: 'Rencontre' },
  { id: 'dashboard', label: 'Tableau de bord', hint: 'Synthèse' },
  { id: 'workspace', label: 'Espace de travail', hint: 'Conversation & analyse' },
  { id: 'activity', label: 'Activité', hint: 'Observations' },
  { id: 'memory', label: 'Mémoire', hint: 'Connaissances' },
  { id: 'lab', label: 'Laboratoire', hint: 'Identité Trinity' },
  { id: 'system', label: 'Système', hint: 'Contrôle' },
]);

/** Domaines Momentum existants — accès Trinity = MA4 (préparé, non branché UI). */
export const MI_SOURCE_NODES = Object.freeze([
  { id: 'sport-history', label: 'Historique sportif', status: 'prepared' },
  { id: 'programs', label: 'Programmes', status: 'prepared' },
  { id: 'anatomy', label: 'Analyses musculaires', status: 'prepared' },
  { id: 'adherence', label: 'Adhérence', status: 'prepared' },
  { id: 'calendar', label: 'Calendrier', status: 'prepared' },
  { id: 'goals', label: 'Objectifs', status: 'prepared' },
  { id: 'garmin', label: 'Garmin', status: 'prepared' },
  { id: 'books', label: 'Livres', status: 'prepared' },
  { id: 'finance', label: 'Finance', status: 'prepared' },
  { id: 'quests', label: 'Quêtes', status: 'prepared' },
  { id: 'assistant', label: 'Service Assistant', status: 'pending' },
  { id: 'memory-engine', label: 'Mémoire personnelle', status: 'unavailable' },
]);

export const MI_CAPABILITY_MATRIX = Object.freeze([
  { id: 'chat', label: 'Conversation écrite', phase: 'MA2', status: 'prepared' },
  { id: 'local-model', label: 'Modèle local', phase: 'MA2', status: 'prepared' },
  { id: 'data-read', label: 'Lecture données Momentum', phase: 'MA4', status: 'prepared' },
  { id: 'analytics', label: 'Intelligence analytique', phase: 'MA5', status: 'prepared' },
  { id: 'voice', label: 'Voix / microphone', phase: 'MA6', status: 'prepared' },
  { id: 'actions', label: 'Actions / programmes', phase: 'MA7', status: 'prepared' },
  { id: 'memory', label: 'Mémoire personnelle', phase: 'MA8', status: 'prepared' },
  { id: 'proactive', label: 'Observations proactives', phase: 'MA9', status: 'prepared' },
]);
