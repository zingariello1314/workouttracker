import { chromium } from 'playwright';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = join(__dirname, 'browser', 'post-correctif');
mkdirSync(OUT, { recursive: true });
const cred = JSON.parse(
  readFileSync(join(__dirname, '../ma3-fig-final-verify/evidence/SYNTH-CREDENTIALS.local.json'), 'utf8')
);
const login = await fetch('http://127.0.0.1:8000/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ username: cred.username, password: cred.password })
}).then((r) => r.json());

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

async function seed() {
  await page.evaluate(
    async ({ accessToken, refreshToken, userId, username }) => {
      localStorage.setItem('momentum:serverAccessToken', accessToken);
      localStorage.setItem('momentum:serverRefreshToken', refreshToken);
      localStorage.setItem('momentum:rememberedUserId', userId);
      localStorage.setItem('momentum:rememberedUserExpiresAt', String(Date.now() + 7 * 86400000));
      const open = (name, version) =>
        new Promise((res, rej) => {
          const r = indexedDB.open(name, version);
          r.onupgradeneeded = (e) => {
            const db = e.target.result;
            if (!db.objectStoreNames.contains('users')) db.createObjectStore('users', { keyPath: 'id' });
            if (!db.objectStoreNames.contains('authState'))
              db.createObjectStore('authState', { keyPath: 'id' });
          };
          r.onsuccess = () => res(r.result);
          r.onerror = () => rej(r.error);
        });
      const db = await open('WorkoutTrackerAuthDB', 1);
      const stores = [...db.objectStoreNames];
      await new Promise((res, rej) => {
        const needs = ['users'];
        if (stores.includes('authState')) needs.push('authState');
        const tx = db.transaction(needs, 'readwrite');
        tx.objectStore('users').put({
          id: userId,
          username,
          email: `${username}@example.local`,
          role: 'user',
          serverManaged: true,
          emailVerified: true,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        });
        if (stores.includes('authState')) {
          tx.objectStore('authState').put({
            id: 'current',
            userId,
            rememberMe: true,
            expiresAt: Date.now() + 7 * 86400000,
            updatedAt: new Date().toISOString()
          });
        }
        tx.oncomplete = () => res();
        tx.onerror = () => rej(tx.error);
      });
      db.close();
    },
    {
      accessToken: login.accessToken,
      refreshToken: login.refreshToken,
      userId: login.user.id,
      username: cred.username
    }
  );
}

await page.goto('http://127.0.0.1:3001/index.html', { waitUntil: 'domcontentloaded', timeout: 90000 });
await page.waitForTimeout(1000);
await seed();
await page.reload({ waitUntil: 'domcontentloaded' });
await page.waitForTimeout(2000);
await page.evaluate(
  ({ accessToken, refreshToken, userId }) => {
    localStorage.setItem('momentum:serverAccessToken', accessToken);
    localStorage.setItem('momentum:serverRefreshToken', refreshToken);
    localStorage.setItem('momentum:rememberedUserId', userId);
  },
  {
    accessToken: login.accessToken,
    refreshToken: login.refreshToken,
    userId: login.user.id
  }
);

for (let i = 0; i < 60; i++) {
  const u = page.getByRole('button', { name: /Unlock the app|Déverrouille/i });
  if ((await u.isVisible().catch(() => false)) && (await u.isEnabled().catch(() => false))) {
    await u.click({ force: true });
    await page.waitForTimeout(2500);
    break;
  }
  await page.waitForTimeout(400);
}

// Prefer emoji Sport tab
const sportTab = page.getByRole('tab', { name: /Sport/i }).first();
if (await sportTab.isVisible().catch(() => false)) {
  await sportTab.click({ force: true });
  console.log('clicked role=tab Sport');
} else {
  await page.getByRole('button', { name: /Sport/i }).first().click({ force: true });
  console.log('clicked button Sport');
}
await page.waitForTimeout(2500);
await page.screenshot({ path: join(OUT, 'probe6-after-sport.png') });

const afterSport = await page.evaluate(() => ({
  text: (document.body.innerText || '').slice(0, 600),
  subTabs: [...document.querySelectorAll('[role=tab]')].map((t) => t.textContent.trim()).slice(0, 20)
}));
console.log('AFTER_SPORT', JSON.stringify(afterSport, null, 2));

const todayCandidates = [
  page.getByRole('tab', { name: /Aujourd|Today/i }),
  page.getByRole('button', { name: /Aujourd|Today/i }),
  page.getByRole('button', { name: /Accéder à l’onglet Aujourd/i })
];
for (const c of todayCandidates) {
  if (await c.first().isVisible().catch(() => false)) {
    await c.first().click({ force: true });
    console.log('clicked today-ish', await c.first().innerText().catch(() => ''));
    await page.waitForTimeout(1500);
    break;
  }
}

for (let i = 0; i < 16; i++) {
  await page.mouse.wheel(0, 1000);
  await page.waitForTimeout(120);
}
await page.screenshot({ path: join(OUT, 'probe6-scrolled.png') });

const fbInfo = await page.evaluate(() => {
  const buttons = [...document.querySelectorAll('button')].map((b) => ({
    text: (b.textContent || '').trim(),
    disabled: b.disabled,
    aria: b.getAttribute('aria-label')
  }));
  const hit = buttons.filter((b) => /feedback/i.test(b.text) || /feedback/i.test(b.aria || ''));
  return {
    hit,
    hasWorkoutChrome: /étirement|stretch|exercice|reps|Séance/i.test(document.body.innerText || ''),
    sample: buttons.map((b) => b.text).filter(Boolean).slice(0, 40)
  };
});
writeFileSync(join(OUT, 'probe6.json'), JSON.stringify(fbInfo, null, 2));
console.log(JSON.stringify(fbInfo, null, 2));
await browser.close();
