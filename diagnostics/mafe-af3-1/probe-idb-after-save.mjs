import { chromium } from 'playwright';

const BASE = 'http://127.0.0.1:3001';
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

await page.goto(BASE + '/', { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(2000);
await page.evaluate(async () => {
  const dbs = (await indexedDB.databases?.()) || [];
  await Promise.all(
    dbs.map(
      (d) =>
        new Promise((resolve) => {
          if (!d?.name) return resolve();
          const req = indexedDB.deleteDatabase(d.name);
          req.onsuccess = () => resolve();
          req.onerror = () => resolve();
          req.onblocked = () => resolve();
        })
    )
  );
});
await page.reload({ waitUntil: 'domcontentloaded' });
await page.waitForTimeout(3000);
for (let i = 0; i < 10; i++) {
  const u = page.getByRole('button', { name: /Unlock the app/i });
  if (await u.isVisible().catch(() => false)) {
    await u.click();
    await page.waitForTimeout(2500);
    break;
  }
  await page.waitForTimeout(500);
}
const retry = page.getByRole('button', { name: /Réessayer/i });
if (await retry.isVisible().catch(() => false)) await retry.click({ force: true });
await page.locator('button, [role=tab]').filter({ hasText: /^Sport$/ }).first().click({ force: true });
await page.waitForTimeout(3000);
await page.locator('button, [role=tab]').filter({ hasText: /^Sport$/ }).first().click({ force: true });
await page.waitForTimeout(2000);
for (let i = 0; i < 20; i++) {
  const hasToday = await page.locator('[role=tab]').filter({ hasText: /Aujourd|Today/i }).count();
  if (hasToday) break;
  await page.waitForTimeout(500);
}
const tabs = await page.locator('[role=tab]').allTextContents();
console.log('tabs', tabs);
await page.locator('[role=tab]').filter({ hasText: /Aujourd|Today/i }).first().click({ force: true });
await page.waitForTimeout(1500);
for (let i = 0; i < 12; i++) {
  await page.mouse.wheel(0, 900);
  await page.waitForTimeout(120);
}
await page.locator('button').filter({ hasText: /^Session feedback$/ }).first().click({ force: true });
await page.waitForSelector('[role=dialog]', { timeout: 20000 });
const dialog = page.locator('[role=dialog]');
await dialog.getByRole('button', { name: '9', exact: true }).nth(2).click();
await page.waitForTimeout(900);
const useless = dialog.getByRole('button', { name: /Inutile ici/i });
if (await useless.count()) await useless.first().click();
await page.waitForTimeout(400);
await dialog.getByRole('button', { name: /Enregistrer/i }).first().click();
await page.waitForTimeout(3000);

const diag = await page.evaluate(async () => {
  const logs = [];
  const db = await new Promise((res, rej) => {
    const r = indexedDB.open('WorkoutTrackerDB');
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
  const stores = [...db.objectStoreNames];
  const out = { stores };
  for (const s of stores) {
    const rows = await new Promise((res, rej) => {
      const tx = db.transaction(s, 'readonly');
      const q = tx.objectStore(s).getAll();
      q.onsuccess = () => res(q.result || []);
      q.onerror = () => rej(q.error);
    });
    out[s] = {
      count: rows.length,
      keys: rows[0] ? Object.keys(rows[0]) : [],
      sample: rows[0] ? JSON.stringify(rows[0]).slice(0, 1200) : null
    };
  }
  db.close();
  // localStorage keys with workout
  const ls = {};
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (/workout|feedback|memory/i.test(k || '')) {
      ls[k] = String(localStorage.getItem(k)).slice(0, 200);
    }
  }
  out.localStorageHits = ls;
  return out;
});
console.log(JSON.stringify(diag, null, 2));
await browser.close();
