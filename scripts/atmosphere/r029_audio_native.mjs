/**
 * R029 AUDIO-REAL — clic sans force + échantillons successifs. exit 1 si assertions KO.
 */
import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROOF = join(__dirname, '../../diagnostics/momentum-atmosphere/proof');
const ORIGIN = process.env.R029_ORIGIN || process.env.R028_ORIGIN || 'http://127.0.0.1:3001';
mkdirSync(PROOF, { recursive: true });

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();
page.on('dialog', (d) => d.accept());
let report = { round: 'R029', origin: ORIGIN, ok: false };
try {
  await page.goto(`${ORIGIN}/index.html?atmosphereLab=1`, {
    waitUntil: 'domcontentloaded',
    timeout: 45_000
  });
  const t0 = Date.now();
  while (Date.now() - t0 < 90_000) {
    if (await page.evaluate(() => Boolean(document.querySelector('[data-testid="atmosphere-lab-root"]')))) {
      break;
    }
    await page.waitForTimeout(1500);
  }

  const btn = page.locator('[data-testid="atm-audio-toggle"]');
  await btn.waitFor({ state: 'visible', timeout: 15_000 });
  await page.locator('[data-testid="atmosphere-lab-root"]').hover({ timeout: 4000 }).catch(() => {});
  const box = await btn.boundingBox();
  const probe = box
    ? await page.evaluate(({ x, y }) => {
        const el = document.elementFromPoint(x, y);
        return {
          tag: el?.tagName || null,
          testid: el?.getAttribute?.('data-testid') || null,
          pe: el ? getComputedStyle(el).pointerEvents : null
        };
      }, { x: box.x + box.width / 2, y: box.y + box.height / 2 })
    : null;
  await btn.click({ force: false, timeout: 8000 });
  const hit = { ok: probe?.testid === 'atm-audio-toggle', force: false, probe };

  const samples = [];
  for (let i = 0; i < 6; i += 1) {
    await page.waitForTimeout(900);
    samples.push(
      await page.evaluate(() => {
        const native = window.__ATM_AUDIO_NATIVE__ || null;
        const canvas = document.querySelector('canvas.atm-edge');
        let edgeLit = 0;
        if (canvas) {
          const ctx2 = canvas.getContext('2d');
          const w = canvas.width;
          const band = Math.max(1, Math.min(40, Math.floor(canvas.height * 0.04)));
          const img = ctx2.getImageData(0, 0, w, band).data;
          for (let p = 0; p < img.length; p += 32) if (img[p + 3] > 12) edgeLit += 1;
        }
        return {
          t: Date.now(),
          sourceLabel: native?.sourceLabel,
          fresh: Boolean(native?.native?.fresh),
          ts: native?.native?.ts || 0,
          seq: native?.native?.seq ?? native?.seq ?? null,
          energy: native?.native?.energy ?? native?.level ?? 0,
          rms: native?.native?.rmsRaw ?? 0,
          edge: document.querySelector('[data-audio-source]')?.getAttribute('data-audio-source'),
          edgeLevel: document.querySelector('[data-audio-source]')?.getAttribute('data-level'),
          edgeLit
        };
      })
    );
  }

  const api = await page.evaluate(async () => {
    try {
      const r = await fetch('http://127.0.0.1:8000/api/v1/atmosphere/audio/status');
      return r.json();
    } catch (err) {
      return { error: String(err) };
    }
  });

  await btn.click({ force: false, timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(600);
  const afterOff = await page.evaluate(() => window.__ATM_AUDIO_NATIVE__ || null);

  const seqs = samples.map((s) => Number(s.seq) || 0);
  const ts = samples.map((s) => Number(s.ts) || 0);
  const energies = samples.map((s) => Number(s.energy) || 0);
  const seqProgress = seqs.some((v, i) => i > 0 && v > seqs[i - 1]);
  const tsProgress = ts.some((v, i) => i > 0 && v > ts[i - 1]);
  const energyVaries = Math.max(...energies) - Math.min(...energies) > 0.002;
  const nativeGo = samples.some((s) => s.sourceLabel === 'real' && s.fresh);
  const hitOk = hit.ok;
  const ok = Boolean(hitOk && nativeGo && seqProgress && tsProgress && energyVaries);

  report = {
    round: 'R029',
    origin: ORIGIN,
    hit,
    samples,
    api,
    afterOff: { sourceLabel: afterOff?.sourceLabel, allowed: afterOff?.allowed },
    seqProgress,
    tsProgress,
    energyVaries,
    nativeGo,
    ok,
    failReasons: [
      !hitOk ? 'AUDIO-HIT' : null,
      !nativeGo ? 'no-fresh-real' : null,
      !seqProgress ? 'seq-stale' : null,
      !tsProgress ? 'ts-stale' : null,
      !energyVaries ? 'energy-flat' : null
    ].filter(Boolean)
  };
} catch (e) {
  report = { ...report, ok: false, error: String(e?.message || e).slice(0, 400) };
} finally {
  writeFileSync(join(PROOF, 'r029_audio_native.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
  await browser.close().catch(() => {});
}
process.exit(report.ok ? 0 : 1);
