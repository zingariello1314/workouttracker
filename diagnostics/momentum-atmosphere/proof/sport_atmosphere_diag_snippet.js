/**
 * Snippet lecture seule — à coller dans la console Chrome sur Sport (même origin).
 * Ne modifie aucune donnée. Comparer avec await window.__ATM_EXPORT_SPORT_DIAG__()
 * dans Atmosphere Lab.
 */
(async function exportMomentumSportSurfaceDiag() {
  const origin = {
    origin: location.origin,
    hostname: location.hostname,
    href: location.href
  };

  const openDb = () =>
    new Promise((resolve, reject) => {
      const req = indexedDB.open('WorkoutTrackerDB');
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });

  let keys = [];
  let coverage = null;
  try {
    const db = await openDb();
    if (db.objectStoreNames.contains('workouts')) {
      const tx = db.transaction('workouts', 'readonly');
      const store = tx.objectStore('workouts');
      keys = await new Promise((res, rej) => {
        const r = store.getAllKeys();
        r.onsuccess = () => res((r.result || []).map(String));
        r.onerror = () => rej(r.error);
      });
      const main = await new Promise((res, rej) => {
        const r = store.get('main');
        r.onsuccess = () => res(r.result || null);
        r.onerror = () => rej(r.error);
      });
      if (main?.checkedExercises) {
        const checked = main.checkedExercises;
        const dates = [
          ...new Set(
            Object.keys(checked)
              .filter((k) => checked[k] === true)
              .map((k) => k.slice(0, 10))
              .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))
          )
        ].sort();
        coverage = {
          scope: 'main',
          checkedTrue: Object.values(checked).filter((v) => v === true).length,
          dayCount: dates.length,
          firstDay: dates[0] || null,
          lastDay: dates[dates.length - 1] || null
        };
      }
    }
    db.close();
  } catch (e) {
    coverage = { error: String(e) };
  }

  const out = {
    revision: 'a3.3-context-align',
    surface: 'sport',
    capturedAt: new Date().toISOString(),
    origin,
    schema: { database: 'WorkoutTrackerDB', objectStore: 'workouts' },
    scope: { keysPresentCount: keys.length, keysFingerprint: keys.map((k) => (k === 'main' ? 'main' : k.startsWith('user-') ? `user:${k.length}` : k.slice(0, 8))) },
    result: { coverage }
  };
  console.info('[Sport] diagnostic export', out);
  window.__SPORT_SURFACE_DIAG__ = out;
  return out;
})();
