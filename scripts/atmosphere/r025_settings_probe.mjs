import { chromium } from '@playwright/test';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROOF = join(__dirname, '../../diagnostics/momentum-atmosphere/proof');
const ORIGIN = process.env.R025_ORIGIN || 'http://localhost:3012';
mkdirSync(PROOF, { recursive: true });

const ctx = await chromium.launchPersistentContext(mkdtempSync(join(tmpdir(), 'r025-sp-')), {
  headless: true,
  viewport: { width: 1280, height: 900 },
  args: ['--disable-dev-shm-usage']
});
await ctx.addInitScript(() => {
  window.__ATM_EPHEMERAL_USER_DATA_DIR__ = true;
  window.__P8_RECIPE_ENABLE__ = true;
});
const page = ctx.pages()[0] || (await ctx.newPage());

await page.goto(`${ORIGIN}/?atmosphereLab=1`, { waitUntil: 'commit', timeout: 60_000 });
await page.waitForSelector('[data-testid="atmosphere-lab-root"]', { timeout: 90_000 });
await page.waitForFunction(() => Boolean(window.__P8_AUTH__?.register), null, { timeout: 60_000 });
await page.evaluate(async () => {
  const username = `r025_sp_${Date.now().toString(36)}`;
  const password = 'R025Set!99';
  await window.__P8_AUTH__.register({
    username,
    email: `${username}@r025.local`,
    password,
    firstName: 'R025',
    lastName: 'Set',
    emailVerifiedAtSignup: true
  });
  await window.__P8_AUTH__.login({ username, password, rememberMe: true });
});

await page.goto(`${ORIGIN}/`, { waitUntil: 'commit', timeout: 60_000 });
await page.waitForTimeout(5000);
const gate = page.locator('[data-testid="momentum-legacy-unlock-button"]');
if (await gate.isVisible().catch(() => false)) {
  console.log('GATE visible, clicking');
  await gate.click();
  await page.waitForTimeout(2500);
}

await page.evaluate(async () => {
  const nav = await import('/src/context/NavigationContext.jsx');
  for (let i = 0; i < 30; i++) {
    nav.setActiveTab('settings');
    await new Promise((r) => setTimeout(r, 200));
    if (nav.getNavigationApi().getActiveTab() === 'settings') break;
  }
});
await page.waitForTimeout(4000);

const dump = await page.evaluate(() => {
  const nav = window;
  return {
    tab: document.querySelector('[data-active-tab]')?.getAttribute('data-active-tab') || null,
    url: location.href,
    auth: window.__P8_AUTH__
      ? { isAuthenticated: window.__P8_AUTH__.isAuthenticated, loading: window.__P8_AUTH__.loading }
      : null,
    hasSettingsRoot: Boolean(document.getElementById('settings-atmosphere')),
    hasApparence: Boolean(document.getElementById('settings-apparence')),
    hasVerrou: Boolean(document.getElementById('settings-verrou')),
    bodySample: (document.body?.innerText || '').slice(0, 800),
    h2: [...document.querySelectorAll('h1,h2,h3')].map((el) => el.textContent.trim()).slice(0, 20),
    groupButtons: [...document.querySelectorAll('button')]
      .map((b) => b.textContent.trim())
      .filter((t) => /Apparence|Compte|Atmosphere|Param/i.test(t))
      .slice(0, 30)
  };
});
console.log(JSON.stringify(dump, null, 2));
writeFileSync(join(PROOF, 'r025_settings_probe.json'), JSON.stringify(dump, null, 2));
await page.screenshot({ path: join(PROOF, 'r025_settings_probe.png') });
await ctx.close();
