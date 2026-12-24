/**
 * Histogramme non nominatif des champs du journal P8.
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
  const byField = {};
  const beforeNull = { yes: 0, no: 0 };
  const afterNull = { yes: 0, no: 0 };
  let firstKnownAt = null;
  let lastKnownAt = null;
  for (const entry of entries) {
    const field = entry?.field || 'unknown';
    byField[field] = (byField[field] || 0) + 1;
    if (entry?.beforeValue == null) beforeNull.yes += 1;
    else beforeNull.no += 1;
    if (entry?.afterValue == null) afterNull.yes += 1;
    else afterNull.no += 1;
    if (typeof entry?.knownAt === 'string') {
      if (!firstKnownAt || entry.knownAt < firstKnownAt) firstKnownAt = entry.knownAt;
      if (!lastKnownAt || entry.knownAt > lastKnownAt) lastKnownAt = entry.knownAt;
    }
  }
  return { entryCount: entries.length, byField, beforeNull, afterNull, firstKnownAt, lastKnownAt };
});
await context.close();
console.log(JSON.stringify(hist, null, 2));
