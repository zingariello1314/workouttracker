/**
 * Timelines TRINITY — rythme typewriter + Delay comme la référence HAR.
 * Les délais après frappe (delayMs) calent les paroles sur la VO.
 * Typing volontairement un peu plus rapide que la réf. (70→38) pour ne pas
 * traîner derrière l'audio.
 */

export const TYPEWRITER_DEFAULTS = Object.freeze({
  avgTypingDelay: 38,
  stdTypingDelay: 12,
});

export const WELCOME_SEQUENCE = Object.freeze({
  title: 'TRINITY',
  execLabel: 'Exécuter le programme',
  initText: 'Initialisation du programme TRINITY...',
  audio: 'welcome',
  fallbackMs: 5500,
});

export const PERSONAL_CODE_SEQUENCE = Object.freeze({
  audio: 'init',
  lines: [
    { text: 'Bienvenue dans le programme TRINITY', className: 'login-title' },
    { delayMs: 1000 },
    {
      text: "Veuillez composer votre code personnel à 3 chiffres afin d'accéder à votre interface :",
      className: 'login-desc',
    },
  ],
  digitCount: 3,
});

export const AUTHENTICATION_SEQUENCE = Object.freeze({
  audio: 'login',
  authenticatingText: 'Authentification en cours...',
  authorizedText: 'Accès autorisé',
  showAuthorizedAfterMs: 3500,
  leaveAfterMs: 8500,
  authorizedDelayMs: 1000,
});

export const TRAINING_SELECTION_SEQUENCE = Object.freeze({
  buttonLabel: 'ENTRAÎNEMENT',
  autoAdvanceMs: 900,
});

/**
 * train.mp3 ≈ 14,21 s — progression = frappe + Delay (comme le JS original).
 */
export const TRAINING_SEQUENCE = Object.freeze({
  audio: 'train',
  steps: [
    {
      lines: [
        { text: "Que diriez-vous d'un programme d'entraînement ?", className: 'title' },
        { delayMs: 1000 },
      ],
    },
    {
      lines: [
        { text: 'Territoire extérieur', className: 'title' },
        { delayMs: 1000 },
      ],
    },
    {
      lines: [
        { text: 'Condition climatique :', className: 'title' },
        { text: 'Excellente', className: 'title' },
        { delayMs: 1000 },
      ],
    },
    {
      lines: [
        { text: 'Programme de pilotage à haute vitesse :', className: 'title' },
        { delayMs: 700 },
        { text: 'Enclenché', className: 'title' },
        { delayMs: 1500 },
      ],
    },
  ],
});

/**
 * simulation.mp3 ≈ 38,95 s — 7 états + Delay d'origine (HAR).
 */
export const FINAL_SIMULATION_SEQUENCE = Object.freeze({
  audio: 'simulation',
  helicopter: 'helicopter',
  sniper: 'sniper',
  steps: [
    {
      id: 1,
      lines: [
        { text: 'Tous vos taux sont au minimum', className: 'simulation-title' },
        { delayMs: 3000 },
      ],
    },
    {
      id: 2,
      lines: [
        {
          text: "Que diriez-vous d'un nouveau programme d'entrainement ?",
          className: 'simulation-title',
        },
        { delayMs: 1500 },
      ],
    },
    {
      id: 3,
      lines: [
        { text: 'Le mode hélicoptère :', className: 'simulation-title' },
        { image: 'helicopter', alt: 'Mode hélicoptère (séquence artistique)', className: 'helicopter-icon' },
        { delayMs: 2500 },
      ],
    },
    {
      id: 4,
      lines: [
        { text: 'Ou bien la simulation ?', className: 'simulation-title' },
        { text: 'Tir au sniper :', className: 'simulation-title sniper-title' },
        { image: 'sniper', alt: 'Mode sniper (séquence artistique)', className: 'sniper-icon' },
        { delayMs: 2500 },
      ],
    },
    {
      id: 5,
      lines: [
        {
          text: "Arrête de parler dans ma tête, tu m'fais péter les plombs là. T'sais quoi ?",
          className: 'simulation-title',
        },
        { delayMs: 1000 },
      ],
    },
    {
      id: 6,
      lines: [
        { text: 'Déconnecte-moi', className: 'simulation-title' },
        { delayMs: 2000 },
      ],
    },
    {
      id: 7,
      lines: [
        { delayMs: 2000 },
        { text: "D'accord.", className: 'simulation-title' },
        { delayMs: 1000 },
        { text: 'Choix confirmé', className: 'simulation-title' },
      ],
      showDisconnectButton: true,
      disconnectLabel: 'DECONNEXION',
    },
  ],
  autoDisconnectMs: 1600,
});

export const EXIT_TRANSITION_MS = 900;
