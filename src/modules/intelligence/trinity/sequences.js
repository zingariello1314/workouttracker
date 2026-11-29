/**
 * Timelines TRINITY — parcours Entraînement + Discuter.
 * Textes issues du HAR (main-Cwz6pePw.js / Error-BvR0zGtW.js).
 * Timelines mot-à-mot : dossiers timelines/*.json (horloge audio).
 */
import hillzEndTimeline from './timelines/hillz-end.json';
import initTimeline from './timelines/init.json';
import loginTimeline from './timelines/login.json';
import trainTimeline from './timelines/train.json';
import simulationTimeline from './timelines/simulation.json';
import trinityFaceTimeline from './timelines/trinity-face.json';
import manuelTimeline from './timelines/manuel.json';
import { findTimelineLine, syncedLine } from './loadTimeline';

export const TYPEWRITER_DEFAULTS = Object.freeze({
  avgTypingDelay: 38,
  stdTypingDelay: 12,
});

/**
 * welcome.mp3 — première phrase orale.
 * Whisper fenêtre 0.9–3.5s : Initialisation@900 (SFX/silence avant ≠ parole).
 */
export const WELCOME_SEQUENCE = Object.freeze({
  title: 'TRINITY',
  execLabel: 'Exécuter le programme',
  initText: 'Initialisation du programme TRINITY...',
  audio: 'welcome',
  fallbackMs: 5500,
  alignment: 'lexical-whisper-windowed',
  lines: [
    Object.freeze({
      text: 'Initialisation du programme TRINITY...',
      className: 'loading-text',
      kind: 'spoken',
      atMs: 900,
      endMs: 3400,
      words: Object.freeze([
        Object.freeze({ t: 'Initialisation ', startMs: 900, endMs: 1220, method: 'whisper-windowed' }),
        Object.freeze({ t: 'du ', startMs: 1220, endMs: 1420, method: 'whisper-windowed' }),
        Object.freeze({ t: 'programme ', startMs: 1420, endMs: 1880, method: 'whisper-windowed' }),
        Object.freeze({ t: 'TRINITY...', startMs: 1880, endMs: 3400, method: 'whisper-windowed' }),
      ]),
    }),
  ],
});

export const PERSONAL_CODE_SEQUENCE = Object.freeze({
  audio: 'init',
  alignment: initTimeline.quality?.status || 'acoustic-annotation',
  timelineId: initTimeline.id,
  lines: (initTimeline.lines || []).map((l, i) =>
    syncedLine(l, i === 0 ? 'login-title' : 'login-desc')
  ),
  digitCount: 3,
});

const loginAuthLine = findTimelineLine(loginTimeline, 'Authentification en cours.');
const loginAuthorizedLine = findTimelineLine(loginTimeline, 'Accès autorisé.');

export const AUTHENTICATION_SEQUENCE = Object.freeze({
  audio: 'login',
  timelineId: loginTimeline.id,
  alignment: loginTimeline.quality?.status || 'lexical-whisper',
  durationMs: loginTimeline.durationMs,
  authenticatingText: 'Authentification en cours...',
  authorizedText: 'Accès autorisé',
  /** Whisper : « Accès » à 4660 ms — après les SFX, pas pendant. */
  showAuthorizedAfterMs: loginAuthorizedLine?.atMs ?? 4660,
  /** Quitter peu après la fin de « autorisé » (~6220) + marge. */
  leaveAfterMs: Math.max(
    (loginAuthorizedLine?.endMs ?? 6220) + 900,
    (loginTimeline.durationMs || 7417) + 200
  ),
  authorizedDelayMs: 400,
  lines: [
    syncedLine(loginAuthLine, 'login-title'),
    syncedLine(loginAuthorizedLine, 'login-title'),
  ].filter(Boolean),
});

export const TRAINING_SELECTION_SEQUENCE = Object.freeze({
  trainingLabel: 'ENTRAÎNEMENT',
  discussLabel: 'DISCUTER',
  /** @deprecated alias */
  buttonLabel: 'ENTRAÎNEMENT',
  autoAdvanceMs: 900,
});

/**
 * train.mp3 — timeline acoustique (tools/trinity-align). Pas de validation perceptuelle.
 */
function trainStep(texts) {
  const lines = texts
    .map((t) => syncedLine(findTimelineLine(trainTimeline, t), 'title'))
    .filter(Boolean);
  const startMs = lines[0]?.atMs ?? lines[0]?.words?.[0]?.startMs ?? 0;
  return { startMs, lines };
}

export const TRAINING_SEQUENCE = Object.freeze({
  audio: 'train',
  alignment: trainTimeline.quality?.status || 'acoustic-annotation',
  timelineId: trainTimeline.id,
  durationMs: trainTimeline.durationMs,
  steps: [
    trainStep(["Que diriez-vous d'un programme d'entraînement ?"]),
    trainStep(['Territoire extérieur']),
    trainStep(['Condition climatique :', 'Excellente']),
    trainStep(['Programme de pilotage à haute vitesse :', 'Enclenché']),
  ],
});

/** Ligne simulée depuis timeline acoustique + éventuelle image. */
function simLines(texts, extras = []) {
  const lines = texts
    .map((t) => syncedLine(findTimelineLine(simulationTimeline, t), 'simulation-title'))
    .filter(Boolean);
  return [...lines, ...extras];
}

/**
 * simulation.mp3 — timeline lexicale (Whisper + remap manuel v3.2).
 * Images = événements graphiques absolus (atMs), pas « fin d'écriture ».
 */
function simStepStart(texts) {
  const first = texts.map((t) => findTimelineLine(simulationTimeline, t)).find(Boolean);
  return first?.atMs ?? 0;
}

export const FINAL_SIMULATION_SEQUENCE = Object.freeze({
  audio: 'simulation',
  helicopter: 'helicopter',
  sniper: 'sniper',
  alignment: simulationTimeline.quality?.status || 'lexical-whisper-manual',
  timelineId: simulationTimeline.id,
  durationMs: simulationTimeline.durationMs,
  lastWordEndMs: Math.max(
    0,
    ...(simulationTimeline.lines || []).flatMap((l) =>
      (l.words || []).map((w) => w.endMs || 0)
    )
  ),
  disconnectAtMs:
    simulationTimeline.graphicEvents?.find((e) => e.id === 'disconnect-ready')?.atMs ??
    34200,
  steps: [
    {
      id: 1,
      startMs: simStepStart(['Tous vos taux sont au minimum']),
      lines: simLines(['Tous vos taux sont au minimum']),
    },
    {
      id: 2,
      startMs: simStepStart(["Que diriez-vous d'un nouveau programme d'entrainement ?"]),
      lines: simLines(["Que diriez-vous d'un nouveau programme d'entrainement ?"]),
    },
    {
      id: 3,
      startMs: simStepStart(['Le mode hélicoptère :']),
      lines: [
        ...simLines(['Le mode hélicoptère :']),
        {
          image: 'helicopter',
          alt: 'Mode hélicoptère (séquence artistique)',
          className: 'helicopter-icon',
          atMs:
            simulationTimeline.graphicEvents?.find((e) => e.id === 'heli-gif')?.atMs ??
            findTimelineLine(simulationTimeline, 'Le mode hélicoptère :')?.endMs ??
            12500,
        },
      ],
    },
    {
      id: 4,
      startMs: simStepStart(['Ou bien la simulation ?']),
      lines: [
        ...simLines(['Ou bien la simulation ?', 'Tir au sniper :']).map((l, i) =>
          i === 1 ? { ...l, className: 'simulation-title sniper-title' } : l
        ),
        {
          image: 'sniper',
          alt: 'Mode sniper (séquence artistique)',
          className: 'sniper-icon',
          atMs:
            simulationTimeline.graphicEvents?.find((e) => e.id === 'sniper-gif')?.atMs ??
            findTimelineLine(simulationTimeline, 'Tir au sniper :')?.endMs ??
            17980,
        },
      ],
    },
    {
      id: 5,
      startMs: simStepStart([
        "Arrête de parler dans ma tête, tu m'fais péter les plombs là. T'sais quoi ?",
      ]),
      lines: simLines([
        "Arrête de parler dans ma tête, tu m'fais péter les plombs là. T'sais quoi ?",
      ]),
    },
    {
      id: 6,
      startMs: simStepStart(['Déconnecte-moi']),
      lines: simLines(['Déconnecte-moi']),
    },
    {
      id: 7,
      startMs: simStepStart(["D'accord."]),
      lines: simLines(["D'accord.", 'Choix confirmé']),
      showDisconnectButton: true,
      disconnectLabel: 'DECONNEXION',
    },
  ],
  autoDisconnectMs: 1600,
});

/** Crash pilule bleue — crash.mp3 ≈ 7,78 s + 1 s + secours 9 s */
export const CRASH_RAIN_SEQUENCE = Object.freeze({
  audio: 'crash',
  postAudioDelayMs: 1000,
  fallbackMs: 9000,
  charSet: 'TRINITYtrinity',
  font: '10px arial',
  intervalMs: 35,
});

/**
 * Dialogue S.Pri — hillz-end.mp3 ≈ 23,275 s
 * Timeline mot-à-mot : timelines/hillz-end.json (énergie + calibration manuelle).
 */
export const DISCUSS_SPRINOIR_SEQUENCE = Object.freeze({
  audio: 'hillzEnd',
  durationMs: hillzEndTimeline.durationMs,
  timelineId: hillzEndTimeline.id,
  lastWordEndMs: 19120,
  steps: hillzEndTimeline.steps.map((step) =>
    Object.freeze({
      id: step.id,
      speaker: step.speaker,
      startMs: step.startMs,
      lines: step.lines.map((line) =>
        Object.freeze({
          className: line.className,
          text: (line.words || []).map((w) => w.t).join(''),
          words: line.words,
        })
      ),
    })
  ),
});

/** Interaction niveau 1 — interaction.mp3 ≈ 12,49 s */
export const INTERACTION_LEVEL_1_SEQUENCE = Object.freeze({
  audio: 'interaction',
  title: 'INTÉRACTION NIVEAU 1',
  compatibilityLabel: 'TAUX DE COMPATIBILITÉ',
  compatibilityStatus: 'ÉLEVÉ',
  /** Remplace « AUGMENTER LA PRESSION » — saute directement à la simulation. */
  crashLabel: 'CRASH DU SYSTÈME',
  bodyRevealMs: [1200, 2200, 4400],
  emotions: [
    {
      id: 'tristesse',
      label: 'TRISTESSE',
      side: 'left',
      anchor: 'head',
      color: 'green',
      videoId: 'RhWaFNz2ZC4',
    },
    {
      id: 'melancolie',
      label: 'MÉLANCOLIE',
      side: 'right',
      anchor: 'head-top',
      color: 'green',
      videoId: 'b3LdIMB7RnI',
    },
    {
      id: 'adrenaline',
      label: 'ADRÉNALINE',
      side: 'left',
      anchor: 'thorax',
      color: 'green',
      videoId: 'y6XWegR-HYE',
    },
    {
      id: 'violence',
      label: 'VIOLENCE',
      side: 'right',
      anchor: 'thorax-high',
      color: 'red',
      videoId: 'JjlOG3br4CU',
    },
  ],
});

/**
 * Anciennes étapes pression — retirées du parcours utilisateur (v3).
 * Conservées ici uniquement pour documentation / SyncLab historique.
 */
export const PRESSURE_SEQUENCE = Object.freeze({
  removedFromPath: true,
  compat: {
    title: 'Taux de compatibilité critique',
    button: 'RDV sur le parking',
    youtubeId: 'Ta-3VizBGtQ',
  },
  parking: {
    title: 'RDV sur le parking',
    button: 'AUGMENTER LA PRESSION',
    youtubeId: 'QhUblx5guSs',
  },
  crashBtn: {
    title: 'Pression maximale',
    button: 'CRASH DU SYSTÈME',
    youtubeId: 'KAoZxIzWMSE',
  },
});

function faceLine(text, className = 'trinity-title') {
  return syncedLine(findTimelineLine(trinityFaceTimeline, text), className);
}

function manuelLine(text, className = 'menu-content-title') {
  return syncedLine(findTimelineLine(manuelTimeline, text), className);
}

/** Reconnexion + apparition — trinity-face.mp3 (timeline acoustique). */
export const RECONNECT_SEQUENCE = Object.freeze({
  audio: 'trinityFace',
  alignment: trinityFaceTimeline.quality?.status || 'acoustic-annotation',
  timelineId: trinityFaceTimeline.id,
  durationMs: trinityFaceTimeline.durationMs,
  /** Pause saisie code juste avant « Me touche pas » (~10 s). */
  codePauseBeforeMs: trinityFaceTimeline.codePauseBeforeMs ?? 10000,
  introLines: [
    faceLine('Reconnexion au programme TRINITY...'),
    faceLine(
      "Veuillez composer votre code personnel à 3 chiffres afin d'accéder à votre interface :"
    ),
  ].filter(Boolean),
  /** Pont UI SyncLab — le parcours runtime saute à l'apparence dès le code (sync orale). */
  reconnectConfirmLines: [faceLine('RECONNEXION TRINITY...')].filter(Boolean),
  appearanceLines: [
    faceLine('Me touche pas'),
    faceLine("Me touche pas j't'ai dit"),
    faceLine('Dégage, dégage de là'),
    faceLine("Y'a rien dans toi, y'a rien"),
  ].filter(Boolean),
});

/**
 * Discussion philosophique + révélation — manuel.mp3 (~56,92 s).
 * Une seule horloge audio ; la scène révélation ne dépend PAS de onTypingDone.
 */
export const FINAL_DIALOGUE_SEQUENCE = Object.freeze({
  audio: 'manuel',
  alignment: manuelTimeline.quality?.status || 'lexical-whisper-manual',
  timelineId: manuelTimeline.id,
  durationMs: manuelTimeline.durationMs ?? 56921,
  dialogueEndMs: manuelTimeline.dialogueEndMs ?? 34720,
  lastSpeechEndMs: manuelTimeline.lastSpeechEndMs ?? 45680,
  /** Passage révélation = début oral de « Je suis », pas fin Typewriter. */
  revealAtMs: manuelTimeline.revealAtMs ?? 38500,
  matrixAtMs: manuelTimeline.matrixAtMs ?? 38300,
  buttonAtMs: manuelTimeline.buttonAtMs ?? 51800,
  sfxAtMs: manuelTimeline.sfxAtMs ?? 49100,
  sfxEndMs: manuelTimeline.sfxEndMs ?? 51000,
  graphicEvents: manuelTimeline.graphicEvents || [],
  soundEvents: manuelTimeline.soundEvents || [],
  dialogueLines: [
    "Utilisateur : Pourquoi tu m'fais ça ?",
    'TRINITY : Tu le sais',
    'Tu cherches la réponse',
    "Mais c'est la question qui m'inquiète",
    "Utilisateur : Tout c'qu'on a vécu, c'était réel au moins ?",
    'TRINITY : Les concepts de réalité, et de virtualité, sont très flous pour moi',
    'Je suis désolée',
    "Utilisateur : Mais t'es quoi en fait ?",
    "T'es qui ?",
  ]
    .map((t) => manuelLine(t))
    .filter(Boolean),
  revealLines: [
    manuelLine('Je suis'),
    manuelLine('TRINITY', 'menu-trinity glitch'),
    manuelLine("Logiciel de stimulation d'émotions", 'menu-content-bigtitle'),
  ].filter(Boolean),
  consultLabel: 'CONSULTER MOMENTUM INTELLIGENCE',
  matrixOpacity: 0.3,
});

export const EXIT_TRANSITION_MS = 900;

/** Vidéos / médias absents du HAR (documentation vivante). */
export const TRINITY_MISSING_MEDIA = Object.freeze([
  { kind: 'youtube', id: 'Ta-3VizBGtQ', context: 'Pression — taux critique' },
  { kind: 'youtube', id: 'QhUblx5guSs', context: 'RDV parking' },
  { kind: 'youtube', id: 'KAoZxIzWMSE', context: 'Crash système (écran 11)' },
  { kind: 'youtube', id: 'b3LdIMB7RnI', context: 'MÉLANCOLIE' },
  { kind: 'youtube', id: 'JjlOG3br4CU', context: 'VIOLENCE' },
  { kind: 'youtube', id: 'RhWaFNz2ZC4', context: 'TRISTESSE' },
  { kind: 'youtube', id: 'y6XWegR-HYE', context: 'ADRÉNALINE' },
]);
