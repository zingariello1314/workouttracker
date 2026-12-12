/**
 * Navigation hebdo « Aujourd’hui » : lundi→dimanche ISO, libellés stables fuseau local.
 */

import { getWeekNumber, getDateStr, addDays } from '../dateUtils';

const MS_SHORT = [
  'janv.',
  'févr.',
  'mars',
  'avr.',
  'mai',
  'juin',
  'juil.',
  'août',
  'sept.',
  'oct.',
  'nov.',
  'déc.'
];

/** Lundi 12:00 de la semaine ISO contenant `date` (calendrier local). */
export function startOfIsoWeek(date) {
  const d = new Date(date);
  d.setHours(12, 0, 0, 0);
  const day = d.getDay(); // 0=dim … 6=sam
  const offset = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + offset);
  d.setHours(12, 0, 0, 0);
  return d;
}

export function endOfIsoWeek(date) {
  return addDays(startOfIsoWeek(date), 6);
}

export function shiftIsoWeek(date, weekDelta) {
  return addDays(startOfIsoWeek(date), weekDelta * 7);
}

/**
 * Conserve le jour de semaine relatif (lun=0…dim=6) en changeant de semaine.
 * Si la cible dépasse « aujourd’hui », ramène à aujourd’hui.
 */
export function jumpToSameWeekdayInWeek(currentDate, weekStartMonday, realToday = new Date()) {
  const cur = new Date(currentDate);
  cur.setHours(12, 0, 0, 0);
  const monday = startOfIsoWeek(weekStartMonday);
  const curMonday = startOfIsoWeek(cur);
  const dayOffset = Math.round((cur - curMonday) / 86400000);
  const next = addDays(monday, Math.max(0, Math.min(6, dayOffset)));
  next.setHours(12, 0, 0, 0);
  const today = new Date(realToday);
  today.setHours(12, 0, 0, 0);
  return next > today ? today : next;
}

/**
 * Plage lundi–dimanche en calendrier local (jamais via UTC / toLocale ambigu).
 * Affiche l’année si elle diffère de `referenceYear` (évite S50 2025 vs S50 2026).
 */
export function formatIsoWeekRangeLabel(monday, sunday = null, { referenceYear = null } = {}) {
  const mon = startOfIsoWeek(monday);
  const sun = sunday ? new Date(sunday) : endOfIsoWeek(mon);
  sun.setHours(12, 0, 0, 0);
  const monY = mon.getFullYear();
  const sunY = sun.getFullYear();
  const needYear =
    referenceYear == null ? monY !== sunY : monY !== referenceYear || sunY !== referenceYear;

  if (mon.getMonth() === sun.getMonth() && monY === sunY) {
    const base = `${mon.getDate()}–${sun.getDate()} ${MS_SHORT[mon.getMonth()]}`;
    return needYear ? `${base} ${monY}` : base;
  }

  const left = `${mon.getDate()} ${MS_SHORT[mon.getMonth()]}${needYear ? ` ${monY}` : ''}`;
  const right = `${sun.getDate()} ${MS_SHORT[sun.getMonth()]}${needYear || monY !== sunY ? ` ${sunY}` : ''}`;
  return `${left} – ${right}`;
}

export function formatWeekNavLabel(date, locale = 'fr-FR') {
  const monday = startOfIsoWeek(date);
  const sunday = endOfIsoWeek(date);
  const weekNo = getWeekNumber(monday);
  const referenceYear = new Date().getFullYear();
  // locale conservé pour compat ; calcul canonique = formatIsoWeekRangeLabel
  void locale;
  const range = formatIsoWeekRangeLabel(monday, sunday, { referenceYear });
  return {
    weekNo,
    mondayYmd: getDateStr(monday),
    sundayYmd: getDateStr(sunday),
    label: `S${weekNo} · ${range}`,
    range,
    isCurrentWeek: getDateStr(monday) === getDateStr(startOfIsoWeek(new Date()))
  };
}

/**
 * Liste ordonnée de semaines ISO autour d’une ancre (lundi courant).
 * past + current + future pour permettre un centrage réel.
 */
export function buildIsoWeekStrip({
  anchorMonday,
  weeksBack = 52,
  weeksForward = 8,
  referenceYear = null
} = {}) {
  const thisMon = startOfIsoWeek(anchorMonday || new Date());
  thisMon.setHours(12, 0, 0, 0);
  const refYear = referenceYear == null ? thisMon.getFullYear() : referenceYear;
  const thisKey = getDateStr(thisMon);
  const list = [];
  for (let i = weeksBack; i >= -weeksForward; i -= 1) {
    const mon = addDays(thisMon, -i * 7);
    mon.setHours(12, 0, 0, 0);
    const sun = addDays(mon, 6);
    sun.setHours(12, 0, 0, 0);
    const mk = getDateStr(mon);
    list.push({
      mon,
      sun,
      key: mk,
      weekNo: getWeekNumber(mon),
      range: formatIsoWeekRangeLabel(mon, sun, { referenceYear: refYear }),
      isLive: mk === thisKey,
      isFuture: mk > thisKey
    });
  }
  return list;
}

/**
 * Centre horizontalement un enfant dans un conteneur overflow-x, sans scrollIntoView fragile.
 * @returns {boolean} true si le positionnement a été appliqué
 */
export function centerChildInScrollContainer(container, child, { behavior = 'auto' } = {}) {
  if (!container || !child) return false;
  const cRect = container.getBoundingClientRect();
  const tRect = child.getBoundingClientRect();
  if (!cRect.width || !tRect.width) return false;
  const delta = tRect.left + tRect.width / 2 - (cRect.left + cRect.width / 2);
  const nextLeft = container.scrollLeft + delta;
  // Comportement « smooth » peut laisser le bandeau hors centre au 1er paint Playwright.
  // Pour le positionnement initial / recette, forcer un snap immédiat.
  const effectiveBehavior = behavior === 'smooth' ? 'auto' : behavior;
  if (typeof container.scrollTo === 'function') {
    container.scrollTo({ left: nextLeft, behavior: effectiveBehavior });
  } else {
    container.scrollLeft = nextLeft;
  }
  // Correction 2e frame si le layout (police / mask) décale encore le centre.
  if (typeof requestAnimationFrame === 'function') {
    requestAnimationFrame(() => {
      const c2 = container.getBoundingClientRect();
      const t2 = child.getBoundingClientRect();
      if (!c2.width || !t2.width) return;
      const d2 = t2.left + t2.width / 2 - (c2.left + c2.width / 2);
      if (Math.abs(d2) > 2) {
        container.scrollLeft += d2;
      }
    });
  }
  return true;
}
