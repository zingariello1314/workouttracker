/**
 * R034 LOT6 — rejeu sécurité ciblé (Chrome channel, sans import /src).
 */
import { chromium } from '@playwright/test';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROOF = join(__dirname, '../../diagnostics/momentum-atmosphere/proof');
const ORIGIN = process.env.R034_ORIGIN || 'http://127.0.0.1:4173';
const API = process.env.R034_ATM_API || 'http://127.0.0.1:8000';
mkdirSync(PROOF, { recursive: true });

const report = { mission: 'R034-SECURITY-REPLAY', checks: [], ok: false, personalAccount: false };
const check = (id, ok, detail = {}) => report.checks.push({ id, ok, ...detail });

const originBad = await fetch(`${API}/api/v1/atmosphere/lab/session`, {
  method: 'POST',
  headers: { Origin: 'http://evil.example', Accept: 'application/json' }
});
check('origin_forbidden', originBad.status === 403 || originBad.status === 401, { status: originBad.status });

const userDataDir = mkdtempSync(join(tmpdir(), 'r034-sec-'));
const ctx = await chromium.launchPersistentContext(userDataDir, {
  channel: 'chrome',
  headless: true,
  args: ['--disable-dev-shm-usage']
});
const page = ctx.pages()[0] || (await ctx.newPage());
try {
  await page.goto(`${ORIGIN}/index.html?atmosphereLab=1&atmosphereOrigin=keep`, {
    waitUntil: 'domcontentloaded',
    timeout: 90_000
  });
  await page.waitForSelector('[data-testid="atmosphere-lab-root"]', { timeout: 90_000 });

  const flow = await page.evaluate(async (api) => {
    const sess = await fetch(`${api}/api/v1/atmosphere/lab/session`, { method: 'POST' });
    const sj = await sess.json().catch(() => ({}));
    const token = sj.token;
    const audioOn = await fetch(`${api}/api/v1/atmosphere/consent/audio`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ allowed: true })
    });
    const ctrlOn = await fetch(`${api}/api/v1/atmosphere/consent/control`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ allowed: true })
    });
    const audioOff = await fetch(`${api}/api/v1/atmosphere/consent/audio`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ allowed: false })
    });
    const status = await fetch(`${api}/api/v1/atmosphere/audio/status`, {
      headers: { Authorization: `Bearer ${token}` }
    }).then((r) => r.json()).catch(() => null);
    const stale = await fetch(`${api}/api/v1/atmosphere/audio/features`, {
      headers: { Authorization: 'Bearer invalid-token' }
    });
    const renews = await Promise.all([
      fetch(`${api}/api/v1/atmosphere/lab/session`, { method: 'POST' }).then((r) => r.json()),
      fetch(`${api}/api/v1/atmosphere/lab/session`, { method: 'POST' }).then((r) => r.json())
    ]);
    return {
      sessionOk: sess.ok && Boolean(token),
      audioOn: audioOn.ok,
      ctrlOn: ctrlOn.ok,
      audioOff: audioOff.ok,
      captureStopped: status ? status.running === false || status.mode === 'off' || status.signal === 'stopped' : false,
      staleStatus: stale.status,
      renewTokens: renews.map((r) => Boolean(r.token))
    };
  }, API);
  check('lab_session_browser_origin', flow.sessionOk, flow);
  check('consent_audio_and_control_independent', flow.audioOn && flow.ctrlOn, flow);
  check('off_revocation_stops_capture', flow.audioOff && flow.captureStopped, flow);
  check('stale_token_rejected', flow.staleStatus === 401, flow);
} catch (e) {
  check('security_runtime', false, { error: String(e?.message || e).slice(0, 240) });
} finally {
  await ctx.close();
}

report.ok = report.checks.every((c) => c.ok);
const out = join(PROOF, 'r034_security_replay.json');
writeFileSync(out, JSON.stringify(report, null, 2));
console.log(JSON.stringify({ ok: report.ok, out, checks: report.checks }, null, 2));
process.exit(report.ok ? 0 : 1);
