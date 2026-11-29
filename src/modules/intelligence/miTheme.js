/**
 * Design tokens locaux Momentum Intelligence (Piste A — Intelligence spectrale).
 * Portée limitée au module — ne modifie pas la palette globale Momentum.
 * Vert émeraude explicitement exclu.
 *
 * Surfaces : opacités calibrées pour rester lisibles sur fonds Momentum
 * interchangeables et animés (le fond reste visible *entre* les modules).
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

/** Niveaux de surface — consommés via classes CSS (.mi-surface--*). */
export const MI_SURFACES = Object.freeze({
  read: {
    id: 'read',
    label: 'Lecture',
    /** ~94 % graphite — conversation, rapports */
    note: 'Contraste stable pour textes longs',
  },
  module: {
    id: 'module',
    label: 'Module',
    note: 'Indicateurs / cartes — légère translucidité',
  },
  control: {
    id: 'control',
    label: 'Contrôle',
    note: 'Boutons, champs, sliders',
  },
  viz: {
    id: 'viz',
    label: 'Visualisation',
    note: 'Scènes Trinity / réseau 3D',
  },
  float: {
    id: 'float',
    label: 'Flottant',
    note: 'Infobulles, panneaux contextuels',
  },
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

/**
 * Domaines Momentum réellement présents — accès Trinity = MA4 (préparé, non branché).
 * `family` regroupe pour la géométrie 3D ; `semantic: true` = nœud cliquable informatif.
 */
export const MI_SOURCE_NODES = Object.freeze([
  {
    id: 'sport-history',
    label: 'Historique sportif',
    status: 'prepared',
    family: 'sport',
    semantic: true,
    description:
      'Séances, volumes et historiques d’entraînement enregistrés dans Momentum Sport.',
    dataKinds: ['Séances', 'Volumes', 'Tendances'],
    trinityUse: 'Contextualiser les analyses de charge et de progression.',
    phase: 'MA4',
    authNeeded: 'Lecture des données sportives locales / cloud Momentum.',
    moduleTab: 'sport',
  },
  {
    id: 'programs',
    label: 'Programmes',
    status: 'prepared',
    family: 'sport',
    semantic: true,
    description: 'Programmes d’entraînement actifs et historiques.',
    dataKinds: ['Structure de programme', 'Progression planifiée'],
    trinityUse:
      'Lire un programme (futur). Toute modification nécessitera une autorisation distincte (MA7).',
    phase: 'MA4 / MA7',
    authNeeded: 'Lecture ; écriture uniquement après consentement explicite.',
    moduleTab: 'sport',
  },
  {
    id: 'anatomy',
    label: 'Analyses musculaires',
    status: 'prepared',
    family: 'sport',
    semantic: true,
    description: 'Cartographies et analyses musculaires du module anatomie.',
    dataKinds: ['Charge par muscle', 'Déséquilibres'],
    trinityUse: 'Relier fatigue locale et recommandations d’entraînement.',
    phase: 'MA4 / MA5',
    authNeeded: 'Lecture des analyses musculaires.',
    moduleTab: 'sport',
  },
  {
    id: 'adherence',
    label: 'Adhérence',
    status: 'prepared',
    family: 'sport',
    semantic: true,
    description: 'Suivi d’adhésion aux programmes et intentions.',
    dataKinds: ['Taux d’adhésion', 'Écarts au plan'],
    trinityUse: 'Expliquer les écarts sans moraliser.',
    phase: 'MA5',
    authNeeded: 'Lecture des indicateurs d’adhésion.',
    moduleTab: 'sport',
  },
  {
    id: 'calendar',
    label: 'Calendrier',
    status: 'prepared',
    family: 'planning',
    semantic: true,
    description: 'Événements et planification Momentum.',
    dataKinds: ['Séances planifiées', 'Contraintes temporelles'],
    trinityUse: 'Situer une recommandation dans le temps réel de l’utilisateur.',
    phase: 'MA4',
    authNeeded: 'Lecture du calendrier Momentum.',
    moduleTab: null,
  },
  {
    id: 'goals',
    label: 'Objectifs',
    status: 'prepared',
    family: 'planning',
    semantic: true,
    description: 'Objectifs déclarés et suivis.',
    dataKinds: ['Objectifs actifs', 'Jalons'],
    trinityUse: 'Ancrer les analyses dans les intentions de l’utilisateur.',
    phase: 'MA4 / MA8',
    authNeeded: 'Lecture des objectifs.',
    moduleTab: null,
  },
  {
    id: 'garmin',
    label: 'Garmin',
    status: 'prepared',
    family: 'sensors',
    semantic: true,
    description:
      'Métriques récupérées via l’intégration Garmin (activité, récupération, etc.).',
    dataKinds: ['FC', 'Sommeil', 'Charge', 'Activités'],
    trinityUse:
      'Enrichir les analyses de récupération — Trinity ne consulte pas encore ces données.',
    phase: 'MA4',
    authNeeded: 'Accès aux données Garmin déjà synchronisées dans Momentum.',
    moduleTab: 'garmin',
  },
  {
    id: 'books',
    label: 'Livres',
    status: 'prepared',
    family: 'knowledge',
    semantic: true,
    description: 'Bibliothèque et lectures suivies.',
    dataKinds: ['Titres', 'Progression de lecture'],
    trinityUse: 'Relier lectures et sujets d’intérêt personnels.',
    phase: 'MA4',
    authNeeded: 'Lecture de la bibliothèque.',
    moduleTab: 'books',
  },
  {
    id: 'finance',
    label: 'Finance',
    status: 'prepared',
    family: 'life',
    semantic: true,
    description: 'Modules financiers Momentum (budgets, synthèses).',
    dataKinds: ['Budgets', 'Synthèses'],
    trinityUse: 'Analyses financières contextuelles — jamais sans autorisation claire.',
    phase: 'MA4',
    authNeeded: 'Lecture des données finance ; sensibilité élevée.',
    moduleTab: 'finance',
  },
  {
    id: 'quests',
    label: 'Quêtes',
    status: 'prepared',
    family: 'life',
    semantic: true,
    description: 'Quêtes et défis Momentum.',
    dataKinds: ['Quêtes actives', 'Récompenses'],
    trinityUse: 'Contextualiser motivation et progression ludique.',
    phase: 'MA4',
    authNeeded: 'Lecture des quêtes.',
    moduleTab: null,
  },
  {
    id: 'assistant',
    label: 'Service Assistant',
    status: 'pending',
    family: 'core',
    semantic: true,
    description:
      'Service HTTP local Momentum Assistant (MA1). Présent côté process, non branché à cette UI.',
    dataKinds: ['Santé du service', 'Diagnostics'],
    trinityUse: 'Porte d’entrée technique des modèles locaux.',
    phase: 'MA1',
    authNeeded: 'Aucun démarrage automatique depuis l’UI.',
    moduleTab: null,
  },
  {
    id: 'memory-engine',
    label: 'Mémoire personnelle',
    status: 'unavailable',
    family: 'core',
    semantic: true,
    description: 'Mémoire structurée de ce que Trinity connaît de vous (MA8).',
    dataKinds: ['Préférences', 'Objectifs', 'Contraintes'],
    trinityUse: 'Personnalisation durable — non opérationnelle.',
    phase: 'MA8',
    authNeeded: 'Consentement explicite + moteur mémoire.',
    moduleTab: null,
  },
]);

export const MI_SOURCE_STATUS_META = Object.freeze({
  reachable: { label: 'Accessible', pattern: 'filled', tone: 'ok' },
  prepared: { label: 'Accès préparé', pattern: 'ring', tone: 'warn' },
  partial: { label: 'Partiel', pattern: 'ring', tone: 'warn' },
  pending: { label: 'En attente', pattern: 'dashed', tone: 'glacial' },
  unavailable: { label: 'Indisponible', pattern: 'hollow', tone: 'muted' },
  authorized: { label: 'Autorisé', pattern: 'filled', tone: 'ok' },
  denied: { label: 'Non autorisé', pattern: 'cross', tone: 'danger' },
  error: { label: 'Erreur', pattern: 'cross', tone: 'danger' },
});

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

/** Fixtures de démonstration — jamais persistées dans l’historique utilisateur. */
export const MI_DEMO_CATALOG = Object.freeze({
  isolated: true,
  disclaimer: 'Démonstration graphique isolée — pas une production de Trinity.',
});
