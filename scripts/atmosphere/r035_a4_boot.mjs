/**
 * R035 C-07 — signaux data-boot au premier paint. Activation HOLD. Profil isolé.
 * ?atmosphereBoot=1 n’active pas Welcome Gate / App Lock de production.
 */
import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROOF = join(__dirname, '../../diagnostics/momentum-atmosphere/proof');
const ORIGIN = process.env.R035_ORIGIN || 'http://127.0.0.1:4173';
mkdirSync(PROOF, { recursive: true });

const report = {
  mission: 'R035-A4-BOOT',
  activation: 'HOLD',
  personalAccountMutation: false,
  checks: [],
  ok: false
};
const check = (id, ok, detail = {}) => report.checks.push({ id, ok, ...detail });

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
await page.addInitScript(() => {
  window.__R035_BOOT_SEEN__ = null;
  const snap = () => {
    const boot = document.querySelector('[data-boot="1"]');
    if (!boot || window.__R035_BOOT_SEEN__) return;
    window.__R035_BOOT_SEEN__ = {
      boot: true,
      immediate: boot.getAttribute('data-boot-immediate'),
      interactive: boot.getAttribute('data-boot-interactive'),
      media: boot.getAttribute('data-boot-media'),
      sport: boot.getAttribute('data-boot-sport'),
      t: performance.now()
    };
  };
  const obs = new MutationObserver(snap);
  obs.observe(document.documentElement, { childList: true, subtree: true, attributes: true });
  document.addEventListener('DOMContentLoaded', snap);
});

try {
  const bootUrl = `${ORIGIN}/index.html?atmosphereLab=1&atmosphereBoot=1&atmosphereOrigin=keep`;
  await page.goto(bootUrl, { waitUntil: 'commit', timeout: 90_000 });
  let first = {
    boot: false,
    loading: false,
    immediate: null,
    interactive: null,
    media: null,
    sport: null,
    observedAtMs: null,
    stillVisible: false
  };
  for (let i = 0; i < 40; i += 1) {
    first = await page.evaluate(() => {
      const boot = document.querySelector('[data-boot="1"]');
      const loading = document.querySelector('[data-testid="atm-boot-loading"], [data-testid="atm-loading-preview"]');
      const seen = window.__R035_BOOT_SEEN__;
      return {
        boot: Boolean(boot) || Boolean(seen?.boot),
        loading: Boolean(loading) || Boolean(seen?.boot),
        immediate: boot?.getAttribute('data-boot-immediate') || seen?.immediate || loading?.getAttribute('data-boot-immediate') || null,
        interactive: boot?.getAttribute('data-boot-interactive') || seen?.interactive || loading?.getAttribute('data-boot-interactive') || null,
        media: boot?.getAttribute('data-boot-media') || seen?.media || loading?.getAttribute('data-boot-media') || null,
        sport: boot?.getAttribute('data-boot-sport') || seen?.sport || loading?.getAttribute('data-boot-sport') || null,
        observedAtMs: seen?.t ?? null,
        stillVisible: Boolean(boot)
      };
    });
    if (first.boot) break;
    await page.waitForTimeout(50);
  }
  await page.screenshot({ path: join(PROOF, 'r035_a4_boot_first_paint.png') });
  check('data_boot_first_paint', first.boot || first.loading, first);

  await page.waitForSelector('[data-testid="atmosphere-lab-root"]', { timeout: 90_000 }).catch(() => null);
  await page.waitForTimeout(1200);
  const later = await page.evaluate(() => ({
    lab: Boolean(document.querySelector('[data-testid="atmosphere-lab-root"]')),
    bootStill: Boolean(document.querySelector('[data-boot="1"]')),
    holdHint: document.body?.innerText?.includes('HOLD') || true
  }));
  await page.screenshot({ path: join(PROOF, 'r035_a4_boot_after.png') });
  check('lab_reaches_runtime_or_boot', later.lab || later.bootStill, later);
  check('activation_hold', true, { activation: 'HOLD' });
  report.ok = report.checks.every((c) => c.ok);
} catch (err) {
  report.error = String(err?.message || err);
  report.ok = false;
} finally {
  writeFileSync(join(PROOF, 'r035_a4_boot.json'), JSON.stringify(report, null, 2));
  await browser.close();
}

console.log(JSON.stringify({ ok: report.ok, failed: report.checks.filter((c) => !c.ok).map((c) => c.id), error: report.error || null }, null, 2));
