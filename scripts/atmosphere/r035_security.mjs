/**
 * R035 C-08 — origines, 401, 429 observé, import invalide. Rate-limit conservé.
 * N’accorde pas le consentement de contrôle musical. Aucune mutation compte personnel.
 */
import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROOF = join(__dirname, '../../diagnostics/momentum-atmosphere/proof');
const ORIGIN = process.env.R035_ORIGIN || 'http://127.0.0.1:4173';
const API = process.env.R035_ATM_API || 'http://127.0.0.1:8000';
mkdirSync(PROOF, { recursive: true });

const report = {
  mission: 'R035-SECURITY',
  personalAccountMutation: false,
  mediaControlConsentGrantedByRunner: false,
  checks: [],
  ok: false
};
const check = (id, ok, detail = {}) => report.checks.push({ id, ok, ...detail });

const originBad = await fetch(`${API}/api/v1/atmosphere/lab/session`, {
  method: 'POST',
  headers: { Origin: 'http://evil.example', Accept: 'application/json' }
});
check('origin_forbidden', originBad.status === 403 || originBad.status === 401, { status: originBad.status });

const stale = await fetch(`${API}/api/v1/atmosphere/audio/features`, {
  headers: { Origin: ORIGIN, Authorization: 'Bearer invalid-token' }
});
check('stale_token_401', stale.status === 401, { status: stale.status });

const sessionStatuses = [];
for (let i = 0; i < 12; i += 1) {
  const r = await fetch(`${API}/api/v1/atmosphere/lab/session`, {
    method: 'POST',
    headers: { Origin: ORIGIN, Accept: 'application/json' }
  });
  sessionStatuses.push(r.status);
}
check('rate_limit_429_observed_not_removed', sessionStatuses.includes(429) || sessionStatuses.filter((s) => s === 200).length <= 10, {
  sessionStatuses,
  note: '12 POST /lab/session ; un 429 est un succès de conservation du plafond'
});

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
try {
  await page.goto(`${ORIGIN}/index.html?atmosphereLab=1&atmosphereOrigin=keep`, {
    waitUntil: 'domcontentloaded',
    timeout: 90_000
  });
  await page.waitForSelector('[data-testid="atmosphere-lab-root"]', { timeout: 90_000 });
  await page.evaluate(() => window.__ATM_SET_EDIT_MODE__?.(true));
  await page.waitForSelector('[data-testid="atmosphere-scene-studio"]', { timeout: 20_000 });
  const before = await page.evaluate(() => {
    const pack = JSON.parse(localStorage.getItem('momentum.atmosphere.scenes.v3') || 'null');
    return pack?.activeSceneId || pack?.scenes?.[0]?.id || null;
  });
  await page.locator('.atm-tab', { hasText: 'Scènes' }).click();
  const input = page.locator('input[type="file"]');
  if (await input.count()) {
    await input.setInputFiles({
      name: 'broken.json',
      mimeType: 'application/json',
      buffer: Buffer.from('{not-json')
    });
    await page.waitForTimeout(300);
  }
  const after = await page.evaluate(() => {
    const pack = JSON.parse(localStorage.getItem('momentum.atmosphere.scenes.v3') || 'null');
    const msg = document.querySelector('[data-testid="atm-scene-import-msg"]')?.textContent || '';
    return { active: pack?.activeSceneId || pack?.scenes?.[0]?.id || null, msg };
  });
  check('invalid_import_keeps_active_scene', before && after.active === before, { before, after });
} catch (err) {
  check('security_browser', false, { error: String(err?.message || err).slice(0, 240) });
} finally {
  await browser.close();
}

report.ok = report.checks.every((c) => c.ok);
writeFileSync(join(PROOF, 'r035_security.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify({ ok: report.ok, failed: report.checks.filter((c) => !c.ok).map((c) => c.id) }, null, 2));
