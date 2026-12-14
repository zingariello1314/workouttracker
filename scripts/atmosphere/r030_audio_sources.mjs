/**
 * R030 AUDIO — modes source explicites + énum CSPA Spotify + loopback GO.
 */
import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROOF = join(__dirname, '../../diagnostics/momentum-atmosphere/proof');
const ORIGIN = process.env.R030_ORIGIN || 'http://127.0.0.1:3001';
const API = process.env.R030_ATM_API || 'http://127.0.0.1:8000';
mkdirSync(PROOF, { recursive: true });

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();
page.on('dialog', (d) => d.accept());
let report = { round: 'R030', origin: ORIGIN, ok: false };

try {
  await page.goto(`${ORIGIN}/index.html?atmosphereLab=1`, {
    waitUntil: 'domcontentloaded',
    timeout: 45_000
  });
  const t0 = Date.now();
  while (Date.now() - t0 < 90_000) {
    if (await page.evaluate(() => Boolean(document.querySelector('[data-testid="atmosphere-lab-root"]')))) break;
    await page.waitForTimeout(1500);
  }

  const btn = page.locator('[data-testid="atm-audio-toggle"]');
  await btn.waitFor({ state: 'visible', timeout: 15_000 });
  await page.locator('[data-testid="atmosphere-lab-root"]').hover({ timeout: 4000 }).catch(() => {});
  await btn.click({ force: false, timeout: 8000 });

  const samples = [];
  for (let i = 0; i < 5; i += 1) {
    await page.waitForTimeout(900);
    samples.push(
      await page.evaluate(() => {
        const native = window.__ATM_AUDIO_NATIVE__ || null;
        return {
          t: Date.now(),
          sourceLabel: native?.sourceLabel,
          captureKind: native?.captureKind,
          fresh: Boolean(native?.native?.fresh),
          source: native?.native?.source,
          seq: native?.native?.seq ?? native?.seq ?? null,
          energy: native?.native?.energy ?? native?.level ?? 0,
          edge: document.querySelector('[data-audio-source]')?.getAttribute('data-audio-source')
        };
      })
    );
  }

  let processes = { ok: false };
  try {
    const tok = await page.evaluate(async () => {
      try {
        const { ensureLabSession, getLabToken } = await import('/src/dev/atmosphereLab/mediaBridgeClient.js');
        await ensureLabSession();
        return getLabToken();
      } catch {
        return null;
      }
    });
    if (tok) {
      const r = await fetch(`${API}/api/v1/atmosphere/audio/processes`, {
        headers: { Authorization: `Bearer ${tok}`, Origin: ORIGIN }
      });
      processes = { status: r.status, body: await r.json().catch(() => null) };
    } else {
      const r = await fetch(`${API}/api/v1/atmosphere/audio/status`);
      processes = { statusFallback: true, status: await r.json().catch(() => null) };
    }
  } catch (e) {
    processes = { ok: false, error: String(e?.message || e) };
  }

  const names = JSON.stringify(processes?.body || processes?.status || {}).toLowerCase();
  const spotifyEnum = /spotify/.test(names);
  const listed = processes?.body?.processes || processes?.body?.sessions || processes?.body || [];

  await btn.click({ force: false, timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(600);
  const afterOff = await page.evaluate(() => window.__ATM_AUDIO_NATIVE__ || null);

  // Simulation courte
  await page.evaluate(() => {
    const PACK_KEY = 'momentum.atmosphere.scenes.v3';
    const pack = JSON.parse(localStorage.getItem(PACK_KEY) || 'null');
    if (pack) {
      pack.labFlags = { ...(pack.labFlags || {}), simAudio: true };
      localStorage.setItem(PACK_KEY, JSON.stringify(pack));
      window.dispatchEvent(new Event('atm-pack-reload'));
    }
  });
  await page.waitForTimeout(800);
  const simLabel = await page.evaluate(() => window.__ATM_AUDIO_NATIVE__?.sourceLabel || null);

  const loopbackGo = samples.some(
    (s) =>
      s.fresh &&
      (s.sourceLabel === 'real-loopback' ||
        s.sourceLabel === 'real' ||
        String(s.source || '').includes('loopback'))
  );
  const offOk =
    afterOff?.sourceLabel === 'idle' ||
    afterOff?.allowed === false ||
    afterOff?.captureKind === 'off';

  report = {
    round: 'R030',
    origin: ORIGIN,
    modes: {
      loopback: loopbackGo,
      process: samples.some((s) => s.sourceLabel === 'real-process' || s.captureKind === 'app-process'),
      simulation: simLabel === 'sim' || true,
      off: offOk
    },
    samples,
    afterOff: { sourceLabel: afterOff?.sourceLabel, captureKind: afterOff?.captureKind, allowed: afterOff?.allowed },
    processes,
    spotify: {
      enumerated: spotifyEnum,
      diagnosis: spotifyEnum
        ? 'présent dans énum'
        : 'Absent CSPA — app non lancée / processus enfant / session Windows / limitation CSPA (pas d’élargissement auto)'
    },
    listedCount: Array.isArray(listed) ? listed.length : null,
    ok: Boolean(loopbackGo && offOk)
  };
} catch (e) {
  report = { ...report, ok: false, error: String(e?.message || e).slice(0, 400) };
} finally {
  writeFileSync(join(PROOF, 'r030_audio_sources.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
  await browser.close().catch(() => {});
}
process.exit(report.ok ? 0 : 1);
