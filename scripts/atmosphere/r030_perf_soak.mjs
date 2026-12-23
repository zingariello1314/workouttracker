/**
 * R030 PERF soak 30 min — export incrémental atomique, statut running/completed/aborted.
 * Aucun PASS si campagne incomplète.
 *
 *   node scripts/atmosphere/r030_perf_soak.mjs --minutes=30 --url=http://127.0.0.1:4173/?atmosphereLab=1
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROOF = path.resolve(__dirname, '../../diagnostics/momentum-atmosphere/proof');
const OUT = path.join(PROOF, 'r030_perf_soak.json');
const SAMPLE_DIR = path.join(PROOF, 'r030_soak_samples');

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
  'http://127.0.0.1:4173/index.html?atmosphereLab=1';
const DURATION_MS = MINUTES * 60 * 1000;
const startedAt = new Date().toISOString();
const t0 = Date.now();

fs.mkdirSync(PROOF, { recursive: true });
fs.mkdirSync(SAMPLE_DIR, { recursive: true });

function atomicWrite(file, obj) {
  const tmp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(obj, null, 2), 'utf8');
  fs.renameSync(tmp, file);
}

function writeStatus(partial) {
  atomicWrite(OUT, {
    mission: 'R030-PERF-SOAK',
    startedAt,
    updatedAt: new Date().toISOString(),
    targetMinutes: MINUTES,
    url: LAB_URL,
    likelyHmr: /:3001/.test(LAB_URL),
    ...partial
  });
}

let status = 'running';
let samples = [];
let browser;

const cleanup = async (finalStatus, extra = {}) => {
  status = finalStatus;
  try {
    if (browser) await browser.close();
  } catch {
    /* ignore */
  }
  writeStatus({
    status: finalStatus,
    endedAt: new Date().toISOString(),
    durationMin: +((Date.now() - t0) / 60000).toFixed(2),
    samples,
    sampleDir: SAMPLE_DIR,
    pass: finalStatus === 'completed' && samples.length >= Math.max(1, MINUTES - 1),
    ...extra
  });
};

process.on('SIGINT', () => {
  void cleanup('aborted', { reason: 'SIGINT' }).then(() => process.exit(1));
});
process.on('SIGTERM', () => {
  void cleanup('aborted', { reason: 'SIGTERM' }).then(() => process.exit(1));
});
process.on('uncaughtException', (e) => {
  void cleanup('aborted', { reason: String(e?.message || e).slice(0, 300) }).then(() => process.exit(1));
});

writeStatus({ status: 'running', samples: [], pass: false });

try {
  browser = await chromium.launch({
    channel: process.env.R034_BROWSER_CHANNEL || process.env.R033_BROWSER_CHANNEL || 'chrome',
    headless: true,
    args: ['--autoplay-policy=no-user-gesture-required', '--disable-dev-shm-usage']
  });
  const page = await browser.newPage();
  await page.addInitScript(() => {
    window.__R030_PERF__ = { longTasks: [], frames: [] };
    try {
      const po = new PerformanceObserver((list) => {
        for (const e of list.getEntries()) {
          if (e.duration >= 50) {
            window.__R030_PERF__.longTasks.push({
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
      window.__R030_PERF__.frames.push(now - last);
      last = now;
      const bucket = window.__R030_PERF__.frames;
      if (bucket.length > 16000) bucket.splice(0, bucket.length - 10000);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });

  let navOk = false;
  let navError = null;
  try {
    await page.goto(LAB_URL, { waitUntil: 'domcontentloaded', timeout: 120000 });
    await page.waitForTimeout(2500);
    // Scène immersive + loopback consent + lyrics
    await page.evaluate(async () => {
      const PACK_KEY = 'momentum.atmosphere.scenes.v3';
      const pack = JSON.parse(localStorage.getItem(PACK_KEY) || 'null');
      if (pack?.scenes?.length) {
        const scene = pack.scenes.find((s) => s.id === pack.activeSceneId) || pack.scenes[0];
        for (const it of scene.items || []) {
          if (['edge', 'lyrics', 'player', 'coverFlow', 'calendar', 'session'].includes(it.type)) {
            it.visible = true;
          }
          if (it.type === 'lyrics') {
            it.props = {
              ...(it.props || {}),
              localLrcText: '[00:00.00]Soak ligne\n[00:05.00]Soak sync',
              emptyMode: 'show'
            };
          }
        }
        scene.motion = { ...(scene.motion || {}), profile: 'balanced' };
        localStorage.setItem(PACK_KEY, JSON.stringify(pack));
      }
      const btn = document.querySelector('[data-testid="atm-audio-toggle"]');
      if (btn) btn.click();
    });
    page.on('dialog', (d) => d.accept());
    await page.waitForTimeout(1500);
    navOk = true;
  } catch (e) {
    navError = String(e?.message || e);
  }

  writeStatus({ status: 'running', navOk, navError, samples: [], pass: false });

  const intervalMs = 60_000;
  let elapsed = 0;
  while (elapsed < DURATION_MS) {
    const perf = navOk
      ? await page.evaluate(() => {
          const f = window.__R030_PERF__?.frames || [];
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
          const tasks = window.__R030_PERF__?.longTasks || [];
          return {
            frameP50: pct(50),
            frameP95: pct(95),
            frameP99: pct(99),
            longTasks: tasks.length,
            longTasksRecent: tasks.slice(-8),
            mem,
            audio: window.__ATM_AUDIO_NATIVE__?.sourceLabel || null,
            edgeProfile: document.querySelector('canvas.atm-edge')?.getAttribute('data-motion-profile')
          };
        })
      : null;

    const sample = {
      at: new Date().toISOString(),
      elapsedMin: +(elapsed / 60000).toFixed(2),
      perf
    };
    samples.push(sample);
    const sampleFile = path.join(
      SAMPLE_DIR,
      `m${String(Math.floor(elapsed / 60000)).padStart(2, '0')}_${Date.now()}.json`
    );
    atomicWrite(sampleFile, sample);
    writeStatus({
      status: 'running',
      navOk,
      navError,
      samples,
      lastSampleFile: sampleFile,
      pass: false
    });

    const sleep = Math.min(intervalMs, DURATION_MS - elapsed);
    if (sleep <= 0) break;
    await new Promise((r) => setTimeout(r, sleep));
    elapsed = Date.now() - t0;
  }

  const windows = [];
  for (let i = 0; i < samples.length; i += 5) {
    const chunk = samples.slice(i, i + 5);
    const longs = chunk.map((s) => s.perf?.longTasks || 0);
    windows.push({
      fromMin: chunk[0]?.elapsedMin,
      toMin: chunk[chunk.length - 1]?.elapsedMin,
      longTasksEnd: longs[longs.length - 1] ?? null,
      longTasksDelta: longs.length > 1 ? longs[longs.length - 1] - longs[0] : null,
      heapEnd: chunk[chunk.length - 1]?.perf?.mem?.usedJSHeapMB ?? null
    });
  }

  const complete =
    navOk && samples.length >= Math.max(1, MINUTES - 1) && Date.now() - t0 >= DURATION_MS * 0.95;
  await cleanup(complete ? 'completed' : 'aborted', {
    navOk,
    navError,
    windows,
    reason: complete ? null : 'incomplete-duration-or-nav'
  });
  console.log(JSON.stringify({ wrote: OUT, status, samples: samples.length }, null, 2));
  process.exit(complete ? 0 : 1);
} catch (e) {
  await cleanup('aborted', { error: String(e?.message || e).slice(0, 400) });
  console.error(e);
  process.exit(1);
}
