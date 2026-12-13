/**
 * Mois synthétiques pour validation de disposition (CAL-19..21).
 * Activé uniquement via ?atmosphereCalLayoutDemo=1 — clairement non métier.
 */

function ymd(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function isCalendarLayoutDemoEnabled(
  loc = typeof window !== 'undefined' ? window.location : null
) {
  if (!loc) return false;
  try {
    return new URLSearchParams(loc.search || '').get('atmosphereCalLayoutDemo') === '1';
  } catch {
    return false;
  }
}

export function buildLayoutDemoMonths(monthCount = 3, anchor = new Date()) {
  const mc = Math.min(8, Math.max(1, Number(monthCount) || 1));
  const a = anchor instanceof Date ? anchor : new Date(anchor);
  const months = [];
  const names = [
    'janvier',
    'février',
    'mars',
    'avril',
    'mai',
    'juin',
    'juillet',
    'août',
    'septembre',
    'octobre',
    'novembre',
    'décembre'
  ];

  for (let i = mc - 1; i >= 0; i -= 1) {
    const first = new Date(a.getFullYear(), a.getMonth() - i, 1);
    const year = first.getFullYear();
    const monthIndex = first.getMonth();
    const dim = new Date(year, monthIndex + 1, 0).getDate();
    // Lundi = 0
    let startPad = (first.getDay() + 6) % 7;
    const cells = [];
    for (let p = 0; p < startPad; p += 1) {
      cells.push({ type: 'pad', key: `pad-${year}-${monthIndex}-${p}` });
    }
    for (let day = 1; day <= dim; day += 1) {
      const date = new Date(year, monthIndex, day);
      const dateStr = ymd(date);
      const level = day % 7 === 0 ? 0 : (day % 5) + 1;
      // R025 : stripes synthétiques pour valider les barres en densité Standard
      const stripes =
        level > 0
          ? [
              {
                key: `demo-workout-${dateStr}`,
                kind: 'workout',
                color: '#ff5c00',
                label: 'Séance'
              },
              ...(level >= 3
                ? [
                    {
                      key: `demo-gtg-${dateStr}`,
                      kind: 'gtg',
                      color: '#38bdf8',
                      label: 'GTG'
                    }
                  ]
                : [])
            ]
          : [];
      cells.push({
        type: 'day',
        key: dateStr,
        dateStr,
        dayNum: day,
        isToday: false,
        isFuture: false,
        intensity: {
          level: level > 4 ? 4 : level,
          reps: level * 12,
          exercises: level ? 3 : 0,
          stripes
        }
      });
    }
    while (cells.length % 7 !== 0) {
      cells.push({ type: 'pad', key: `pad-end-${year}-${monthIndex}-${cells.length}` });
    }
    months.push({
      year,
      monthIndex,
      name: `${names[monthIndex]} ${year}`,
      cells,
      stats: { sessions: cells.filter((c) => c.intensity?.level > 0).length, totalReps: 120 }
    });
  }
  return months;
}
