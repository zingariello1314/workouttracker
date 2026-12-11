import { getWeekNumber, addDays, getDateStr } from '../../src/utils/dateUtils.js';
import { startOfIsoWeek, endOfIsoWeek, formatWeekNavLabel } from '../../src/utils/sport/todayWeekNav.js';

const today = new Date(2026, 11, 10, 12, 0, 0, 0);
const mon = startOfIsoWeek(today);
const sun = endOfIsoWeek(today);
console.log({
  today: today.toString(),
  mon: getDateStr(mon),
  sun: getDateStr(sun),
  week: getWeekNumber(mon),
  label: formatWeekNavLabel(today)
});

const thisMon = startOfIsoWeek(today);
const pad = (n) => String(n).padStart(2, '0');
const keyOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const MS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const fmtRange = (a, b) =>
  a.getMonth() === b.getMonth()
    ? `${a.getDate()}–${b.getDate()} ${MS[a.getMonth()]}`
    : `${a.getDate()} ${MS[a.getMonth()]} – ${b.getDate()} ${MS[b.getMonth()]}`;

const weeks = [];
for (let i = 2; i >= -8; i--) {
  const m = addDays(thisMon, -i * 7);
  m.setHours(12, 0, 0, 0);
  const s = addDays(m, 6);
  weeks.push({
    i,
    key: keyOf(m),
    weekNo: getWeekNumber(m),
    range: fmtRange(m, s)
  });
}
console.log(weeks);

// UTC trap on toLocaleDateString?
const m2 = startOfIsoWeek(today);
const s2 = endOfIsoWeek(today);
console.log('locale', {
  mon: m2.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }),
  sun: s2.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }),
  tz: Intl.DateTimeFormat().resolvedOptions().timeZone,
  offset: m2.getTimezoneOffset()
});
