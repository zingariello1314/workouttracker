/**
 * Utilitaires pour le système de justification des jours sans activité
 * 
 * Ce module centralise toutes les fonctions utilitaires pour la gestion des justifications
 * des jours sans activité, garantissant la cohérence et évitant la duplication de code.
 * 
 * Optimisations :
 * - Validation stricte des données
 * - Réutilisation des fonctions existantes (getDateStr, isMockEnduranceSession)
 * - Détection optimisée des jours sans activité (early returns)
 * - Fonctions pures pour faciliter les tests et la mémorisation
 * 
 * @module dayJustificationUtils
 */

import { isMockEnduranceSession, garminActivityMatchesCalendarDate } from './calendarUtils';
import { resolveSessionCalendarDate, readGarminActivityDateOverrides } from './sessionCalendarDate';
import { getDateStr } from './dateUtils';
import { countMomentumCheckedStretches } from './calendarDayMomentumStripes';
import { normalizeGarminDate } from '../components/tabs/GarminTab/utils/garminFormatters';
import { calendarDayHasWorkoutActivity } from './calendarDayVisualModel';

// ==================== CONSTANTES ====================

/**
 * Raisons de justification disponibles
 * @constant {Object}
 */
export const JUSTIFICATION_REASONS = {
  MALADIE: 'maladie',
  FLEMME: 'flemme',
  PAS_LE_TEMPS: 'pas_le_temps',
  REPOS: 'repos',
  AUTRE: 'autre'
};

/**
 * Labels français pour les raisons
 * @constant {Object}
 */
export const JUSTIFICATION_LABELS = {
  [JUSTIFICATION_REASONS.MALADIE]: 'Maladie',
  [JUSTIFICATION_REASONS.FLEMME]: 'Flemme',
  [JUSTIFICATION_REASONS.PAS_LE_TEMPS]: 'Pas le temps',
  [JUSTIFICATION_REASONS.REPOS]: 'Repos',
  [JUSTIFICATION_REASONS.AUTRE]: 'Autre'
};

/**
 * Boîtes : fond noir + bordure (cellules calendrier, pastilles légende).
 * @constant {Object}
 */
export const JUSTIFICATION_COLORS = {
  [JUSTIFICATION_REASONS.MALADIE]: 'bg-black border-2 border-red-500',
  [JUSTIFICATION_REASONS.FLEMME]: 'bg-black border-2 border-orange-500',
  [JUSTIFICATION_REASONS.PAS_LE_TEMPS]: 'bg-black border-2 border-amber-400',
  [JUSTIFICATION_REASONS.REPOS]: 'bg-sky-950/90 border-2 border-sky-400/85',
  [JUSTIFICATION_REASONS.AUTRE]: 'bg-violet-950/90 border-2 border-violet-400/85',
};

/** Texte principal sur fond noir (légende, stats, bouton justification). */
export const JUSTIFICATION_TEXT = {
  [JUSTIFICATION_REASONS.MALADIE]: 'text-red-100',
  [JUSTIFICATION_REASONS.FLEMME]: 'text-orange-100',
  [JUSTIFICATION_REASONS.PAS_LE_TEMPS]: 'text-amber-100',
  [JUSTIFICATION_REASONS.REPOS]: 'text-sky-100',
  [JUSTIFICATION_REASONS.AUTRE]: 'text-violet-100',
};

/** Couleur du chiffre du jour sur case « justification » (fond noir). */
export const JUSTIFICATION_DAY_NUMBER_CLASS = {
  [JUSTIFICATION_REASONS.MALADIE]: 'text-red-200',
  [JUSTIFICATION_REASONS.FLEMME]: 'text-orange-200',
  [JUSTIFICATION_REASONS.PAS_LE_TEMPS]: 'text-amber-200',
  [JUSTIFICATION_REASONS.REPOS]: 'text-sky-200',
  [JUSTIFICATION_REASONS.AUTRE]: 'text-violet-200',
};

export function isRestDayJustificationFromIntensity(intensity) {
  return intensity?.justification?.reason === JUSTIFICATION_REASONS.REPOS;
}

export function isAutreDayJustificationFromIntensity(intensity) {
  return intensity?.justification?.reason === JUSTIFICATION_REASONS.AUTRE;
}

/** Jours justifiés avec fond rayé (repos, autre…). */
export function isPatternJustificationDayFromIntensity(intensity) {
  const reason = intensity?.justification?.reason;
  return (
    reason === JUSTIFICATION_REASONS.REPOS || reason === JUSTIFICATION_REASONS.AUTRE
  );
}

/** Teintes justification « carnet de scores » (maquette nocturne). */
export const SCOREBOOK_JUSTIFICATION_HUE = {
  [JUSTIFICATION_REASONS.MALADIE]: 'oklch(0.7 0.2 22)',
  [JUSTIFICATION_REASONS.FLEMME]: 'oklch(0.77 0.17 55)',
  [JUSTIFICATION_REASONS.PAS_LE_TEMPS]: 'oklch(0.88 0.16 95)',
  [JUSTIFICATION_REASONS.REPOS]: 'oklch(0.73 0.15 245)',
  [JUSTIFICATION_REASONS.AUTRE]: 'oklch(0.72 0.17 300)',
};

/** Style inline pour fond « repos » (rayures discrètes). */
export function restDayCellBackgroundStyle() {
  return {
    backgroundImage:
      'repeating-linear-gradient(-45deg, rgba(14,165,233,0.06) 0, rgba(14,165,233,0.06) 4px, transparent 4px, transparent 8px)',
  };
}

/** Style inline pour fond « autre » (rayures violettes, même principe que repos). */
export function autreDayCellBackgroundStyle() {
  return {
    backgroundImage:
      'repeating-linear-gradient(-45deg, rgba(139,92,246,0.08) 0, rgba(139,92,246,0.08) 4px, transparent 4px, transparent 8px)',
  };
}

export function justificationCellBackgroundStyle(reason) {
  if (reason === JUSTIFICATION_REASONS.REPOS) return restDayCellBackgroundStyle();
  if (reason === JUSTIFICATION_REASONS.AUTRE) return autreDayCellBackgroundStyle();
  return undefined;
}

/** Case justifiée scorebook : rayures 135° + teinte --csb-j (sans fond noir). */
export function scorebookJustificationCellStyle(reason) {
  const j =
    SCOREBOOK_JUSTIFICATION_HUE[reason] ||
    SCOREBOOK_JUSTIFICATION_HUE[JUSTIFICATION_REASONS.AUTRE];
  return {
    '--csb-j': j,
    borderColor: j,
    color: j,
    backgroundImage: `repeating-linear-gradient(135deg, color-mix(in oklab, ${j} 28%, transparent) 0 4px, color-mix(in oklab, ${j} 9%, transparent) 4px 8px)`,
  };
}

export const JUSTIFICATION_ICONS = {
  [JUSTIFICATION_REASONS.MALADIE]: '🤒',
  [JUSTIFICATION_REASONS.FLEMME]: '😴',
  [JUSTIFICATION_REASONS.PAS_LE_TEMPS]: '⏰',
  [JUSTIFICATION_REASONS.REPOS]: '💤',
  [JUSTIFICATION_REASONS.AUTRE]: '📝'
};

/**
 * Longueur maximale d'une note de justification
 * @constant {number}
 */
export const MAX_NOTE_LENGTH = 200;

// ==================== VALIDATION ====================

/**
 * Valide une raison de justification
 * @param {string} reason - Raison à valider
 * @returns {boolean} True si valide
 */
export function isValidJustificationReason(reason) {
  return reason && typeof reason === 'string' && Object.values(JUSTIFICATION_REASONS).includes(reason);
}

/**
 * Valide une date de justification (ne doit pas être dans le futur)
 * @param {string|Date} date - Date à valider (format YYYY-MM-DD ou Date)
 * @returns {boolean} True si valide (date passée ou aujourd'hui)
 */
export function isValidJustificationDate(date) {
  if (!date) return false;
  
  try {
    const dateStr = typeof date === 'string' ? date : getDateStr(date);
    if (!dateStr) return false;
    
    const dateObj = new Date(dateStr + 'T23:59:59'); // Fin de journée pour permettre justification du jour même
    const today = new Date();
    today.setHours(23, 59, 59, 999); // Fin de journée aujourd'hui
    
    return dateObj <= today && !isNaN(dateObj.getTime());
  } catch {
    return false;
  }
}

/**
 * Valide une note de justification (longueur max)
 * @param {string} note - Note à valider
 * @returns {boolean} True si valide (vide ou <= MAX_NOTE_LENGTH)
 */
export function isValidJustificationNote(note) {
  return !note || (typeof note === 'string' && note.length <= MAX_NOTE_LENGTH);
}

/**
 * Normalise une date string (réutilise getDateStr pour cohérence)
 * @param {string|Date} dateInput - Date à normaliser
 * @returns {string|null} Date normalisée YYYY-MM-DD ou null si invalide
 */
function normalizeDateString(dateInput) {
  if (!dateInput) return null;
  
  try {
    if (typeof dateInput === 'string') {
      // Vérifier format YYYY-MM-DD
      if (/^\d{4}-\d{2}-\d{2}$/.test(dateInput)) {
        const date = new Date(dateInput + 'T00:00:00');
        if (!isNaN(date.getTime())) {
          return dateInput; // Déjà au bon format
        }
      }
      // Sinon, parser comme date
      const date = new Date(dateInput);
      if (!isNaN(date.getTime())) {
        return getDateStr(date);
      }
    } else if (dateInput instanceof Date) {
      if (!isNaN(dateInput.getTime())) {
        return getDateStr(dateInput);
      }
    }
    return null;
  } catch {
    return null;
  }
}

// ==================== FONCTIONS UTILITAIRES ====================

/**
 * Vérifie si un jour a une justification
 * @param {Object} data - Données du contexte (doit avoir dayJustifications)
 * @param {string} dateStr - Date au format YYYY-MM-DD
 * @returns {boolean} True si justification existe
 */
export function hasDayJustification(data, dateStr) {
  if (!data || !dateStr) return false;
  const normalizedDate = normalizeDateString(dateStr);
  if (!normalizedDate) return false;
  return !!(data.dayJustifications && data.dayJustifications[normalizedDate]);
}

/**
 * Récupère la justification d'un jour
 * @param {Object} data - Données du contexte (doit avoir dayJustifications)
 * @param {string} dateStr - Date au format YYYY-MM-DD
 * @returns {Object|null} Justification ou null si absente
 */
export function getDayJustification(data, dateStr) {
  if (!data || !dateStr) return null;
  const normalizedDate = normalizeDateString(dateStr);
  if (!normalizedDate) return null;
  return data.dayJustifications?.[normalizedDate] || null;
}

/**
 * Le brouillon Aujourd’hui est un clone complet : sans ça, les justifications
 * figées au moment de la 1re coche écrasent (ou ressuscitent) celles du calendrier.
 */
export function overlayPersistedDayJustifications(draft, persisted) {
  if (!draft || typeof draft !== 'object') return draft;
  if (!persisted || typeof persisted !== 'object') return draft;
  if (persisted.dayJustifications === undefined) return draft;
  return {
    ...draft,
    dayJustifications: { ...(persisted.dayJustifications || {}) },
    dayJustificationsVersion: persisted.dayJustificationsVersion || draft.dayJustificationsVersion || '1.0'
  };
}

/** Retire les justifications des jours qui ont maintenant une activité volontaire. */
export function stripJustificationsSupersededByActivity(data) {
  if (!data || typeof data !== 'object') return data;
  const justs = data.dayJustifications;
  if (!justs || typeof justs !== 'object') return data;
  const next = {};
  let removed = false;
  for (const [dateStr, justification] of Object.entries(justs)) {
    if (isDayWithoutActivity(data, dateStr)) {
      next[dateStr] = justification;
    } else {
      removed = true;
    }
  }
  if (!removed) return data;
  return { ...data, dayJustifications: next };
}

/**
 * Vérifie si un jour n'a aucune activité enregistrée
 * 
 * ⚠️ IMPORTANT : Les données Garmin NE SONT PAS vérifiées ici.
 * Les données Garmin (pas, calories, fréquence cardiaque, etc.) sont des mesures passives
 * et ne représentent pas une activité d'entraînement volontaire. Un utilisateur peut avoir
 * des données Garmin sans avoir fait son entraînement programmé, donc la justification doit
 * rester possible même en présence de données Garmin.
 * 
 * Règle : Un jour est "sans activité" si :
 * - ❌ Aucun exercice coché (checkedExercises) pour ce jour
 * - ❌ Aucune session d'endurance enregistrée (enduranceData.sessions, excluant mock)
 * 
 * Les données Garmin ne sont PAS prises en compte car elles ne représentent pas une activité
 * d'entraînement volontaire (ex: marche quotidienne, pas, calories passives).
 * 
 * OPTIMISATION : Réutilise la logique existante pour éviter duplication
 * - Vérifie d'abord les exercices cochés (parcours minimal avec early return)
 * - Vérifie ensuite les sessions d'endurance (exclut les mock)
 * - Si intensityData est fourni et level > 0, retourne false immédiatement
 * 
 * @param {Object} data - Données du contexte
 * @param {string} dateStr - Date au format YYYY-MM-DD
 * @param {Object} intensityData - Données d'intensité calculées (optionnel, pour éviter recalcul)
 * @returns {boolean} True si aucune activité enregistrée (justification possible)
 */
export function isDayWithoutActivity(data, dateStr, intensityData = null) {
  if (!data || !dateStr) return false;
  
  const normalizedDate = normalizeDateString(dateStr);
  if (!normalizedDate) return false;
  
  // ✅ Vérification 1 : Exercices cochés (checkedExercises)
  // C'est la source principale : si un exercice est coché, c'est une activité
  const checkedExercises = data.checkedExercises || {};
  const hasExercises = Object.keys(checkedExercises).some(key => {
    if (!key.startsWith(normalizedDate)) return false;
    return checkedExercises[key] === true;
  });
  
  if (hasExercises) return false; // Activité trouvée → pas de justification

  if (countMomentumCheckedStretches(data, normalizedDate) > 0) return false;
  
  // ✅ Vérification 2 : Sessions d'endurance enregistrées (exclure mock)
  // Les sessions d'endurance sont des activités volontaires d'entraînement
  const enduranceData = data.enduranceData || {};
  const sessions = enduranceData.sessions || {};
  const overrides = readGarminActivityDateOverrides(data);
  
  // Parcours optimisé avec early return
  for (const activitySessions of Object.values(sessions)) {
    if (!Array.isArray(activitySessions)) continue;
    
    for (const session of activitySessions) {
      // Exclure les sessions mock
      if (isMockEnduranceSession(session)) continue;
      
      const sessionDateStr = resolveSessionCalendarDate(session, overrides);
      if (sessionDateStr === normalizedDate) {
        return false; // Activité trouvée, early return
      }
    }
  }
  
  // ✅ NOTE : Les données Garmin NE SONT PAS vérifiées ici
  // Les données Garmin (pas, calories, fréquence cardiaque, activités passives)
  // ne représentent pas une activité d'entraînement volontaire.
  // Un utilisateur peut avoir des données Garmin sans avoir fait son entraînement,
  // donc la justification reste possible même en présence de données Garmin.
  
  // Aucune activité trouvée → justification possible
  return true;
}

/** Activité Garmin enregistrée (course, natation, corde…) — date logique. */
export function dayHasGarminRecordedActivity(garminData, dateStr, workoutData = null) {
  const normalizedDate = normalizeDateString(dateStr);
  if (!garminData?.activities || !normalizedDate) return false;
  const overrides = readGarminActivityDateOverrides(workoutData);
  for (const bucket of ['cardio', 'swimming', 'jumpRope']) {
    const list = garminData.activities[bucket] || [];
    for (const act of list) {
      if (garminActivityMatchesCalendarDate(act, normalizedDate, overrides)) return true;
    }
  }
  return false;
}

/**
 * Stats muscu affichées vides dans le détail calendrier (0 reps, 0 exos classiques, 0 min).
 * Indépendant des étirements cochés ou de la teinte Garmin passive.
 */
export function calendarDayHasEmptyWorkoutStats(intensity) {
  if (!intensity || typeof intensity !== 'object') return true;
  return (
    (intensity.reps ?? 0) === 0 &&
    (intensity.completedCount ?? 0) === 0 &&
    (intensity.duration ?? 0) === 0
  );
}

/** Ouvrir le panneau « justifier / saisir » : aucune activité volontaire (pas, sommeil, teinte seule). */
export function shouldOfferDayJustification(data, dateStr, garminData = null) {
  if (!isDayWithoutActivity(data, dateStr, null)) return false;
  if (dayHasGarminRecordedActivity(garminData, dateStr, data)) return false;
  return true;
}

/**
 * Proposer « Justifier l'absence » dans le détail jour.
 * Un jour avec quelques reps ou du GTG peut quand même être catégorisé repos :
 * l'activité reste enregistrée, la case prend la couleur de la justification.
 */
export function shouldOfferDayJustificationInDetail(intensity, data, dateStr) {
  if (hasDayJustification(data, dateStr)) return false;
  if (intensity?.justification) return false;
  return true;
}

/**
 * Panneau intermédiaire « Justifier OU Saisir » au clic sur une case.
 * Les jours déjà justifiés, repos planifiés ou sans stats muscu ouvrent directement le détail.
 */
export function shouldOpenWorkoutChoicePanel(data, dateStr, garminData = null, intensity = null) {
  if (calendarDayUsesMinimalDetailView(intensity, data, dateStr)) return false;
  if (calendarDayHasEmptyWorkoutStats(intensity)) return false;
  return shouldOfferDayJustification(data, dateStr, garminData);
}

/**
 * Détail jour calendrier réduit : repos planifié, absence justifiée, ou jour sans séance enregistrée.
 * Affiche uniquement le récap principal (Garmin, sommeil…) sans stats muscu / notes détaillées.
 */
export function calendarDayUsesMinimalDetailView(intensity, data, dateStr) {
  if (!intensity) return true;
  if (intensity.justification) return true;
  if (data && dateStr && hasDayJustification(data, dateStr)) return true;
  const hasWorkout = calendarDayHasWorkoutActivity(intensity);
  if (intensity.isPlannedRestDay && !hasWorkout) return true;
  if (!hasWorkout && isDayWithoutActivity(data, dateStr)) return true;
  return false;
}

/**
 * Crée une justification valide avec validation
 * @param {string} reason - Raison de justification (doit être valide)
 * @param {string} note - Note optionnelle (max MAX_NOTE_LENGTH caractères)
 * @returns {Object} Justification validée avec createdAt et updatedAt
 * @throws {Error} Si raison ou note invalide
 */
export function createJustification(reason, note = '') {
  if (!isValidJustificationReason(reason)) {
    throw new Error(`Raison invalide: ${reason}. Raisons valides: ${Object.values(JUSTIFICATION_REASONS).join(', ')}`);
  }
  
  if (!isValidJustificationNote(note)) {
    throw new Error(`Note trop longue (max ${MAX_NOTE_LENGTH} caractères)`);
  }
  
  const now = new Date().toISOString();
  const trimmedNote = note ? note.trim() : '';
  
  return {
    reason,
    ...(trimmedNote && { note: trimmedNote }), // Ne pas stocker les notes vides
    createdAt: now,
    updatedAt: now
  };
}

/**
 * Met à jour une justification existante
 * @param {Object} existingJustification - Justification existante
 * @param {string} reason - Nouvelle raison (optionnel, null pour ne pas modifier)
 * @param {string} note - Nouvelle note (optionnel, null pour ne pas modifier)
 * @returns {Object} Justification mise à jour avec updatedAt
 * @throws {Error} Si raison ou note invalide
 */
export function updateJustification(existingJustification, reason = null, note = null) {
  if (!existingJustification || typeof existingJustification !== 'object') {
    throw new Error('Justification existante invalide');
  }
  
  const updated = { ...existingJustification };
  
  if (reason !== null) {
    if (!isValidJustificationReason(reason)) {
      throw new Error(`Raison invalide: ${reason}. Raisons valides: ${Object.values(JUSTIFICATION_REASONS).join(', ')}`);
    }
    updated.reason = reason;
  }
  
  if (note !== null) {
    if (!isValidJustificationNote(note)) {
      throw new Error(`Note trop longue (max ${MAX_NOTE_LENGTH} caractères)`);
    }
    const trimmedNote = note ? note.trim() : '';
    if (trimmedNote) {
      updated.note = trimmedNote;
    } else {
      // Supprimer la note si vide
      delete updated.note;
    }
  }
  
  updated.updatedAt = new Date().toISOString();
  return updated;
}

/**
 * Valide une justification complète (structure + champs)
 * @param {Object} justification - Justification à valider
 * @returns {{isValid: boolean, errors: string[]}} Résultat de validation
 */
export function validateJustification(justification) {
  const errors = [];
  
  if (!justification || typeof justification !== 'object') {
    return { isValid: false, errors: ['Justification doit être un objet'] };
  }
  
  if (!justification.reason) {
    errors.push('Raison manquante');
  } else if (typeof justification.reason !== 'string' || !justification.reason.trim()) {
    errors.push(`Raison invalide: ${justification.reason}`);
  }
  
  if (justification.note !== undefined && !isValidJustificationNote(justification.note)) {
    errors.push(`Note invalide (max ${MAX_NOTE_LENGTH} caractères)`);
  }
  
  // createdAt absent ou illisible = inconnu. L'enregistrement reste exploitable.

  return {
    isValid: errors.length === 0,
    errors
  };
}

/**
 * Nettoie les justifications invalides d'un objet dayJustifications
 * @param {Object} dayJustifications - Objet de justifications à nettoyer
 * @returns {{cleaned: Object, removed: string[]}} Justifications nettoyées et dates supprimées
 */
export function hasJustificationHeritage(data) {
  if (!data || typeof data !== 'object') return false;
  if (data.dayJustifications && typeof data.dayJustifications === 'object'
    && Object.keys(data.dayJustifications).length > 0) {
    return true;
  }
  if (data.dayJustificationQuarantine && typeof data.dayJustificationQuarantine === 'object'
    && Object.keys(data.dayJustificationQuarantine).length > 0) {
    return true;
  }
  return false;
}

export function cleanJustifications(dayJustifications) {
  if (!dayJustifications || typeof dayJustifications !== 'object') {
    return { cleaned: {}, removed: [], quarantined: {} };
  }

  const cleaned = {};
  const removed = [];
  const quarantined = {};

  for (const [dateStr, justification] of Object.entries(dayJustifications)) {
    if (!isValidJustificationDate(dateStr)) {
      quarantined[dateStr] = justification;
      continue;
    }
    if (!justification || typeof justification !== 'object' || Array.isArray(justification)) {
      quarantined[dateStr] = justification;
      continue;
    }
    if (!justification.reason || typeof justification.reason !== 'string') {
      quarantined[dateStr] = justification;
      continue;
    }

    const next = { ...justification };
    if (next.createdAt) {
      const parsed = new Date(next.createdAt);
      if (Number.isNaN(parsed.getTime())) {
        next.createdAtInvalid = next.createdAt;
        next.createdAt = null;
        next.createdAtKnown = false;
      } else if (next.createdAtKnown !== false) {
        next.createdAtKnown = true;
      }
    } else {
      next.createdAtKnown = false;
    }
    cleaned[dateStr] = next;
  }

  return { cleaned, removed, quarantined };
}

