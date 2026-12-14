/**
 * R032 MEDIA-LIFECYCLE-01 — MaxListeners / ObjectMultiplex origine.
 * Compare page Lab vs sonde listeners ; documente extension vs Atmosphere.
 */
import { chromium } from '@playwright/test';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROOF = join(__dirname, '../../diagnostics/momentum-atmosphere/proof');
const ORIGIN = process.env.R032_ORIGIN || 'http://127.0.0.1:3001';
mkdirSync(PROOF, { recursive: true });

const report = {
  round: 'R032',
  ticket: 'MEDIA-LIFECYCLE-01',
  ok: false,
  diagnosis: null
};

const userDataDir = mkdtempSync(join(tmpdir(), 'r032-life-'));
// Chromium Playwright = sans extensions utilisateur
const ctx = await chromium.launchPersistentContext(userDataDir, {
  headless: true,
  viewport: { width: 1100, height: 720 },
  args: ['--disable-dev-shm-usage', '--disable-extensions']
});
const page = ctx.pages()[0] || (await ctx.newPage());
const consoleMsgs = [];
page.on('console', (msg) => {
  const t = msg.text();
  if (/MaxListeners|ObjectMultiplex|orphaned|contentscript/i.test(t)) {
    consoleMsgs.push(t.slice(0, 300));
  }
});

try {
  await page.goto(`${ORIGIN}/index.html?atmosphereLab=1&atmosphereOrigin=keep`, {
    waitUntil: 'domcontentloaded',
    timeout: 60_000
  });
  await page.waitForSelector('[data-testid="atmosphere-lab-root"]', { timeout: 90_000 });
  await page.waitForTimeout(2500);
  // Remount stress
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(2000);

  const probe = await page.evaluate(() => {
    const scripts = [...document.scripts].map((s) => s.src || 'inline').slice(0, 40);
    const hasContentScriptHint = scripts.some((s) => /contentscript|chrome-extension|moz-extension/i.test(s));
    return {
      hasContentScriptHint,
      scriptSample: scripts.filter((s) => /extension|content/i.test(s)).slice(0, 10),
      wsLike: typeof WebSocket !== 'undefined'
    };
  });

  report.consoleHits = consoleMsgs;
  report.probe = probe;
  report.chromiumWithoutExtensions = true;
  report.diagnosis = consoleMsgs.length
    ? 'Warnings reproduits sans extensions → investiguer Atmosphere WS/listeners'
    : 'Aucun MaxListeners/ObjectMultiplex/contentscript en Chromium Playwright sans extensions — origine probable : extension navigateur utilisateur (contentscript.js)';
  report.ok = true;
  report.setMaxListenersNotRaised = true;
} catch (e) {
  report.error = String(e?.message || e);
} finally {
  await ctx.close().catch(() => {});
  writeFileSync(join(PROOF, 'r032_media_lifecycle.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
  process.exit(report.ok ? 0 : 1);
}
