/**
 * Histogramme non nominatif du journal P8 — lecture d'une copie dump.
 */
import path from 'path';
import { fileURLToPath } from 'url';
import { chromium } from 'playwright';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const profile = process.argv[2] || path.join(ROOT, '.local', 'csc-1', 'chrome-dump-profile-closeout');

const context = await chromium.launchPersistentContext(profile, {
  channel: 'chrome',
  headless: true,
  args: ['--disable-extensions']
});
const page = context.pages()[0] || (await context.newPage());
await page.goto('http://localhost:3001/favicon.ico', { waitUntil: 'domcontentloaded', timeout: 15000 });
const hist = await page.evaluate(async () => {
  const db = await new Promise((resolve, reject) => {
    const req = indexedDB.open('WorkoutTrackerDB');
    req.onerror = () => reject(req.error);
    req.onsuccess = () => resolve(req.result);
  });
  const row = await new Promise((resolve, reject) => {
    const tx = db.transaction('workouts', 'readonly');
    const req = tx.objectStore('workouts').get('main');
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => reject(req.error);
  });
  db.close();
  const data = row?.data && typeof row.data === 'object' ? row.data : row || {};
  const entries = Array.isArray(data.sportEventJournal?.entries) ? data.sportEventJournal.entries : [];
  const byKind = {};
  const bySource = {};
  const knownAtDays = {};
  for (const entry of entries) {
    const kind = entry?.mutationKind || 'unknown';
    const source = entry?.source || 'unknown';
    byKind[kind] = (byKind[kind] || 0) + 1;
    bySource[source] = (bySource[source] || 0) + 1;
    const day = typeof entry?.knownAt === 'string' ? entry.knownAt.slice(0, 10) : 'unknown';
    knownAtDays[day] = (knownAtDays[day] || 0) + 1;
  }
  return {
    lastSaved: data.lastSaved || null,
    journalIntroducedAt: data.sportEventJournal?.introducedAt || null,
    entryCount: entries.length,
    byKind,
    bySource,
    knownAtDays
  };
});
await context.close();
console.log(JSON.stringify(hist, null, 2));
