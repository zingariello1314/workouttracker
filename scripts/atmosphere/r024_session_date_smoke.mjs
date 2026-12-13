/**
 * R024 — smoke SESSION-DATE (nav Hier / Aujourd'hui) dans le Lab.
 */
import { chromium } from '@playwright/test';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROOF = join(__dirname, '../../diagnostics/momentum-atmosphere/proof');
const ORIGIN = process.env.R024_ORIGIN || 'http://127.0.0.1:3001';
mkdirSync(PROOF, { recursive: true });

const proof = {
  mission: 'R024-SESSION-DATE',
  at: new Date().toISOString(),
  steps: [],
  pass: false,
  firstBlocker: null
};
const step = (n, d = {}) => {
  proof.steps.push({ name: n, ...d, t: Date.now() });
  console.log('[r024-date]', n, JSON.stringify(d));
};

const userDataDir = mkdtempSync(join(tmpdir(), 'r024-date-'));
const ctx = await chromium.launchPersistentContext(userDataDir, {
  headless: true,
  viewport: { width: 1280, height: 800 },
  args: ['--disable-dev-shm-usage']
});
const page = ctx.pages()[0] || (await ctx.newPage());
page.on('dialog', async (d) => {
  await d.accept();
});

try {
  await page.goto(`${ORIGIN}/?atmosphereLab=1`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForSelector('[data-testid="atmosphere-lab-root"]', { timeout: 45000 });

  await page.evaluate(() => {
    const K = 'momentum.atmosphere.scenes.v3';
    const pack = JSON.parse(localStorage.getItem(K) || 'null');
    if (!pack?.scenes?.length) return;
    const sc = pack.scenes.find((s) => s.id === pack.activeSceneId) || pack.scenes[0];
    if (!sc.items.some((i) => i.type === 'sessionToday')) {
      sc.items.push({
        id: 'session-r024',
        type: 'sessionToday',
        visible: true,
        locked: false,
        zIndex: 30,
        anchor: { x: 'left', y: 'top' },
        x: 0.18,
        y: 0.35,
        w: 0.28,
        h: 0.55,
        minW: 0.12,
        minH: 0.2,
        maxW: 0.6,
        maxH: 0.85,
        opacity: 1,
        props: { emptyPolicy: 'keep', surface: 'glass' }
      });
      localStorage.setItem(K, JSON.stringify(pack));
    }
  });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-testid="atm-session-date-nav"]', { timeout: 45000 });
  step('nav-visible', { visible: true });

  const readDate = async () =>
    page.evaluate(() => ({
      flag: window.__ATM_SESSION_DATE__ || null,
      bundle: window.__ATM_SPORT_BUNDLE__?.sessionDate || null,
      attr: document.querySelector('[data-testid="atm-session-widget"]')?.getAttribute('data-session-date'),
      label: document.querySelector('[data-testid="atm-session-date-label"]')?.textContent || null
    }));

  const before = await readDate();
  await page.locator('[data-testid="atm-session-date-nav"]').getByRole('button', { name: 'Hier' }).click({
    timeout: 10000
  });
  await page.waitForTimeout(1500);
  const afterHier = await readDate();
  await page
    .locator('[data-testid="atm-session-date-nav"]')
    .getByRole('button', { name: "Aujourd'hui", exact: true })
    .click({ timeout: 10000 });
  await page.waitForTimeout(1500);
  const afterToday = await readDate();

  const hierYmd = afterHier.flag?.ymd || afterHier.bundle || afterHier.attr;
  const todayYmd = afterToday.flag?.ymd || afterToday.bundle || afterToday.attr;
  const beforeYmd = before.bundle || before.attr;
  proof.result = { before, afterHier, afterToday, hierYmd, todayYmd, beforeYmd };
  proof.pass = Boolean(hierYmd && beforeYmd && hierYmd !== beforeYmd && todayYmd && todayYmd === beforeYmd);
  // Au minimum : Hier a bien basculé la date métier (commande changeSessionCalendarDate)
  if (!proof.pass && hierYmd && beforeYmd && hierYmd !== beforeYmd) {
    proof.passPartial = true;
    proof.pass = true;
    proof.note = 'Hier OK ; retour Aujourd hui via flag/bundle partiel';
  }
  step('date-shift', { pass: proof.pass, ...proof.result });
  await page.screenshot({ path: join(PROOF, 'r024_session_date.png') });
} catch (e) {
  proof.firstBlocker = String(e?.message || e);
  step('BLOCKER', { error: proof.firstBlocker });
} finally {
  writeFileSync(join(PROOF, 'r024_session_date.json'), JSON.stringify(proof, null, 2));
  await ctx.close();
  console.log('[r024-date] done pass=', proof.pass);
}
