import { chromium } from 'playwright';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const PROFILE = path.join(ROOT, '.local', 'csc-1', 'browser-profile-recette');

const context = await chromium.launchPersistentContext(PROFILE, {
  channel: 'chrome',
  headless: true
});
const page = context.pages()[0] || (await context.newPage());
await page.goto('http://localhost:3001', { waitUntil: 'domcontentloaded' });
const dump = await page.evaluate(async () => {
  const databases = await indexedDB.databases();
  if (!databases.some((d) => d.name === 'MomentumDayJustificationDB')) {
    return { databases: databases.map((d) => d.name), dedicated: null };
  }
  const db = await new Promise((resolve, reject) => {
    const req = indexedDB.open('MomentumDayJustificationDB');
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  const out = { stores: [...db.objectStoreNames], records: [], meta: [], quarantine: [] };
  for (const name of out.stores) {
    const rows = await new Promise((resolve, reject) => {
      const tx = db.transaction(name, 'readonly');
      const req = tx.objectStore(name).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
    out[name] = rows.map((r) => ({
      id: r.id,
      date: r.date || null,
      reason: r.reason || null,
      deletedAt: r.deletedAt || null,
      revision: r.revision || null
    }));
  }
  db.close();
  return out;
});
console.log(JSON.stringify(dump, null, 2));
await context.close();
