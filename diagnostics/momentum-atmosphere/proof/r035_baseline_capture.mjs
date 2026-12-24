/**
 * Capture baseline Studio R034/4173 AVANT modifications R035.
 * N’écrit jamais sur le compte personnel ; profil Playwright isolé.
 */
import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROOF = join(__dirname);
const ORIGIN = process.env.R035_ORIGIN || 'http://127.0.0.1:4173';
mkdirSync(PROOF, { recursive: true });

const report = {
  mission: 'R035-BASELINE-CAPTURE',
  origin: ORIGIN,
  capturedAt: new Date().toISOString(),
  tabs: [],
  catalogHint: null,
  ok: false
};

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

try {
  await page.goto(`${ORIGIN}/index.html?atmosphereLab=1&atmosphereOrigin=keep`, {
    waitUntil: 'domcontentloaded',
    timeout: 90_000
  });
  await page.waitForSelector('[data-testid="atmosphere-lab-root"]', { timeout: 90_000 });
  await page.evaluate(() => window.__ATM_SET_EDIT_MODE__?.(true));
  await page.waitForSelector('[data-testid="atmosphere-scene-studio"]', { timeout: 20_000 });
  await page.screenshot({ path: join(PROOF, 'r035_before_studio.png'), fullPage: false });

  const tabs = ['Scènes', 'Calques', 'Éléments', 'Fonds', 'Inspecteur', 'Paroles'];
  for (const label of tabs) {
    const btn = page.locator('.atm-tab', { hasText: label }).first();
    if (await btn.count()) {
      await btn.click();
      await page.waitForTimeout(250);
      const slug = label.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
      await page.screenshot({ path: join(PROOF, `r035_before_tab_${slug}.png`) });
      report.tabs.push(label);
    }
  }

  report.catalogHint = await page.evaluate(async () => {
    const bank = await fetch('/wallpaper-bank/manifest.json').then((r) => r.json());
    const vids = await fetch('/welcome-videos/manifest.json').then((r) => r.json());
    return {
      bankCount: bank.count || bank.images?.length || 0,
      bankIds: (bank.images || []).map((i) => i.id),
      welcomeCount: vids.count || vids.videos?.length || 0,
      welcomeIds: (vids.videos || []).map((v) => v.id),
      welcomeSrcs: (vids.videos || []).map((v) => v.src)
    };
  });
  report.ok = true;
} catch (err) {
  report.error = String(err?.message || err);
} finally {
  writeFileSync(join(PROOF, 'r035_before_capture.json'), JSON.stringify(report, null, 2));
  await browser.close();
}

console.log(JSON.stringify({ ok: report.ok, tabs: report.tabs, error: report.error || null }));
