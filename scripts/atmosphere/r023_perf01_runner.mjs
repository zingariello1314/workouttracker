/**
 * PERF-01 R023 — mesures prolongées Lab Atmosphere (30 min réelles par défaut).
 *
 * Usage:
 *   node scripts/atmosphere/r023_perf01_runner.mjs
 *   node scripts/atmosphere/r023_perf01_runner.mjs --minutes=30 --url=http://127.0.0.1:4173/?atmosphereLab=1
 *
 * Préférer une preview Vite (`npm run build && npm run preview`) sans HMR.
 * Sortie: diagnostics/momentum-atmosphere/proof/r024_perf01.json
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.resolve(
  __dirname,
  '../../diagnostics/momentum-atmosphere/proof/r024_perf01.json'
);

const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const m = a.match(/^--([^=]+)=(.*)$/);
    return m ? [m[1], m[2]] : [a.replace(/^--/, ''), true];
  })
);

const MINUTES = Math.max(1, Number(args.minutes || 30));
const LAB_URL =
  args.url ||
  process.env.ATM_PERF_URL ||
  'http://127.0.0.1:5173/?atmosphereLab=1';
const DURATION_MS = MINUTES * 60 * 1000;

const startedAt = new Date().toISOString();
const t0 = Date.now();

async function sampleRest() {
  try {
    // R024: API isolée :8001 par défaut (jamais le backend perso :8000).
    const host = (LAB_URL.match(/^https?:\/\/([^/:]+)/) || [])[1] || '127.0.0.1';
    const api = process.env.ATM_PERF_API || `http://${host}:8001`;
    const h0 = performance.now();
    const health = await fetch(`${api}/api/v1/atmosphere/health`).then((r) => r.json());
    const h1 = performance.now();
    const s0 = performance.now();
    const snap = await fetch(`${api}/api/v1/atmosphere/media/snapshot`).then((r) => r.json());
    const s1 = performance.now();
    return {
      ok: true,
      healthMs: +(h1 - h0).toFixed(2),
      snapshotMs: +(s1 - s0).toFixed(2),
      selectedTitle: snap?.selected?.title || null,
      controlAllowed: snap?.controlAllowed ?? null,
      health
    };
  } catch (e) {
    return { ok: false, error: String(e?.message || e) };
  }
}

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();

const longTasks = [];
await page.addInitScript(() => {
  window.__R023_PERF__ = { longTasks: [], frames: [], marks: [] };
  try {
    const po = new PerformanceObserver((list) => {
      for (const e of list.getEntries()) {
        if (e.duration >= 50) {
          window.__R023_PERF__.longTasks.push({
            duration: Math.round(e.duration),
            start: Math.round(e.startTime)
          });
        }
      }
    });
    po.observe({ type: 'longtask', buffered: true });
  } catch {
    /* optional */
  }
  let last = performance.now();
  const tick = () => {
    const now = performance.now();
    const dt = now - last;
    last = now;
    const bucket = window.__R023_PERF__.frames;
    bucket.push(dt);
    if (bucket.length > 12000) bucket.splice(0, bucket.length - 8000);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
});

let navOk = false;
let navError = null;
try {
  await page.goto(LAB_URL, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.waitForTimeout(2000);
  navOk = true;
} catch (e) {
  navError = String(e?.message || e);
}

const samples = [];
const intervalMs = 60_000;
let elapsed = 0;

while (elapsed < DURATION_MS) {
  const rest = await sampleRest();
  const perf = navOk
    ? await page.evaluate(() => {
        const f = window.__R023_PERF__?.frames || [];
        const slice = f.slice(-300);
        const sorted = [...slice].sort((a, b) => a - b);
        const pct = (p) =>
          sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length))] : null;
        const mem = performance.memory
          ? {
              usedJSHeapMB: +(performance.memory.usedJSHeapSize / 1048576).toFixed(1),
              totalJSHeapMB: +(performance.memory.totalJSHeapSize / 1048576).toFixed(1)
            }
          : null;
        return {
          frameCount: f.length,
          frameP50: pct(50),
          frameP95: pct(95),
          frameP99: pct(99),
          longTasks: (window.__R023_PERF__?.longTasks || []).length,
          longTasksRecent: (window.__R023_PERF__?.longTasks || []).slice(-5),
          mem
        };
      })
    : null;

  // Interactions légères périodiques (ouverts/fermes Studio si possible)
  if (navOk && elapsed > 0 && elapsed % (5 * 60_000) < intervalMs) {
    await page.evaluate(() => {
      const btn = [...document.querySelectorAll('button')].find((b) =>
        /Scene Studio|Éditer/i.test(b.textContent || '')
      );
      btn?.click();
    }).catch(() => {});
    await page.waitForTimeout(800);
    await page.evaluate(() => {
      const btn = [...document.querySelectorAll('button')].find((b) =>
        /Fermer|Enregistrer et fermer/i.test(b.textContent || '')
      );
      btn?.click();
    }).catch(() => {});
  }

  samples.push({
    at: new Date().toISOString(),
    elapsedMin: +(elapsed / 60000).toFixed(2),
    rest,
    perf
  });
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(
    OUT,
    JSON.stringify(
      {
        mission: 'R024-PERF-01',
        startedAt,
        updatedAt: new Date().toISOString(),
        targetMinutes: MINUTES,
          url: LAB_URL,
          navOk,
          navError,
          likelyHmr: /3001/.test(LAB_URL),
          note: /3001/.test(LAB_URL)
            ? 'URL :3001 — probablement HMR; rejouer sur preview :4173 pour preuve stable'
            : 'URL hors 3001 — candidat build stable',
        samples,
        status: 'running'
      },
      null,
      2
    ),
    'utf8'
  );

  const sleep = Math.min(intervalMs, DURATION_MS - elapsed);
  if (sleep <= 0) break;
  await new Promise((r) => setTimeout(r, sleep));
  elapsed = Date.now() - t0;
}

const finalPerf = navOk
  ? await page.evaluate(() => {
      const tasks = window.__R023_PERF__?.longTasks || [];
      const f = window.__R023_PERF__?.frames || [];
      const sorted = [...f].sort((a, b) => a - b);
      const pct = (p) =>
        sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length))] : null;
      return {
        totalFrames: f.length,
        frameP50: pct(50),
        frameP95: pct(95),
        frameP99: pct(99),
        longTaskCount: tasks.length,
        longTaskMax: tasks.reduce((m, t) => Math.max(m, t.duration || 0), 0)
      };
    })
  : null;

await browser.close();

const payload = {
  mission: 'R024-PERF-01',
  startedAt,
  endedAt: new Date().toISOString(),
  durationMin: +((Date.now() - t0) / 60000).toFixed(2),
  targetMinutes: MINUTES,
  url: LAB_URL,
  navOk,
  navError,
  likelyHmr: /:3001/.test(LAB_URL),
  finalPerf,
  samples,
  status: 'completed',
  baselineCompare: 'voir a1c_perf.json / R019–R022 si disponibles'
};

fs.writeFileSync(OUT, JSON.stringify(payload, null, 2), 'utf8');
console.log(JSON.stringify({ wrote: OUT, durationMin: payload.durationMin, status: payload.status }, null, 2));

