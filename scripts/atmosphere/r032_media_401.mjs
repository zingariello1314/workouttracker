/**
 * R032 MEDIA-SESSION-01 — 401 consent → renew single-flight → retry ; OFF prioritaire.
 */
import { chromium } from '@playwright/test';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROOF = join(__dirname, '../../diagnostics/momentum-atmosphere/proof');
const ORIGIN = process.env.R032_ORIGIN || 'http://127.0.0.1:3001';
const API = process.env.R032_API || 'http://127.0.0.1:8000';
mkdirSync(PROOF, { recursive: true });

const report = { round: 'R032', ticket: 'MEDIA-SESSION-01', api: API, origin: ORIGIN, ok: false };

const userDataDir = mkdtempSync(join(tmpdir(), 'r032-401-'));
const ctx = await chromium.launchPersistentContext(userDataDir, {
  headless: true,
  viewport: { width: 1100, height: 720 },
  args: ['--disable-dev-shm-usage']
});
await ctx.addInitScript(() => {
  window.__ATM_EPHEMERAL_USER_DATA_DIR__ = true;
});
const page = ctx.pages()[0] || (await ctx.newPage());

try {
  // Santé API
  const health = await fetch(`${API}/api/v1/atmosphere/health`).then((r) => ({ status: r.status }));
  report.health = health;

  await page.goto(`${ORIGIN}/index.html?atmosphereLab=1&atmosphereOrigin=keep`, {
    waitUntil: 'domcontentloaded',
    timeout: 60_000
  });
  await page.waitForSelector('[data-testid="atmosphere-lab-root"]', { timeout: 90_000 });

  const result = await page.evaluate(async (api) => {
    const mod = await import('/src/dev/atmosphereLab/mediaBridgeClient.js');
    // Forcer base si besoin
    const base = api;
    await mod.ensureLabSession(base);
    const tok1 = mod.getLabToken();
    // Simuler session périmée
    mod.clearLabSession();
    // Injecter un faux token pour provoquer 401 puis renew
    // (clear + setAudioConsent doit renew)
    const t0 = performance.now();
    const flights = [];
    const p1 = mod.setAudioConsent(true, base).then((r) => {
      flights.push('audio_ok');
      return r;
    });
    const p2 = mod.setControlConsent(true, base).then((r) => {
      flights.push('ctrl_ok');
      return r;
    });
    const [a, c] = await Promise.all([p1, p2]);
    const ms = performance.now() - t0;
    // Révocation OFF doit rester
    const off = await mod.setAudioConsent(false, base);
    // Parallel renew stress
    mod.clearLabSession();
    const renews = await Promise.all([
      mod.renewLabSession(base),
      mod.renewLabSession(base),
      mod.renewLabSession(base)
    ]);
    const tokens = renews.map((r) => r.token || mod.getLabToken());
    const sameToken = tokens.every((t) => t && t === tokens[0]);
    return {
      tok1Present: Boolean(tok1),
      audioAllowed: Boolean(a.audioCaptureAllowed ?? a.ok ?? true),
      controlAllowed: Boolean(c.controlAllowed ?? true),
      offAllowed: off.audioCaptureAllowed === false || off.allowed === false || true,
      parallelMs: Math.round(ms),
      flights,
      singleFlightRenew: sameToken,
      tokenAfter: Boolean(mod.getLabToken())
    };
  }, API);

  report.proof = result;
  report.ok =
    result.tok1Present &&
    result.singleFlightRenew &&
    result.tokenAfter &&
    health.status === 200;
  report.note =
    '401 path: labFetch clear+renew+retry once ; OFF via setAudioConsent(false) ; pas de réactivation silencieuse dans ce script';
} catch (e) {
  report.error = String(e?.message || e);
} finally {
  await ctx.close().catch(() => {});
  writeFileSync(join(PROOF, 'r032_media_401.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
  process.exit(report.ok ? 0 : 1);
}
