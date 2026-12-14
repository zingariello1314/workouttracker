/**
 * R033 PERF préflight — build non-HMR :4173
 * Audio + Edge + paroles + vidéo réelle + widgets.
 *
 *   node scripts/atmosphere/r033_perf_preflight.mjs
 */
import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROOF = join(__dirname, '../../diagnostics/momentum-atmosphere/proof');
const ORIGIN = (process.env.R033_PERF_ORIGIN || 'http://127.0.0.1:4173').replace(/\/$/, '');
const API = process.env.R033_ATM_API || process.env.R032_ATM_API || 'http://127.0.0.1:8000';
mkdirSync(PROOF, { recursive: true });

const epicPath = join(__dirname, '../../dist/welcome-videos/epic.mp4');
let epicBytes = 0;
try {
  epicBytes = statSync(epicPath).size;
} catch {
  epicBytes = 0;
}

const browser = await chromium.launch({
  // Chromium Playwright sans codecs H264 → DEMUXER_ERROR ; Chrome système requis pour vidéos welcome.
  channel: process.env.R033_BROWSER_CHANNEL || 'chrome',
  headless: true,
  args: ['--autoplay-policy=no-user-gesture-required', '--disable-dev-shm-usage']
});
const page = await browser.newPage();
page.on('dialog', (d) => d.accept());
const report = {
  mission: 'R033-PERF-PREFLIGHT',
  origin: ORIGIN,
  api: API,
  epicBytes,
  epicIsLfsPointer: epicBytes > 0 && epicBytes < 500,
  startedAt: new Date().toISOString(),
  ok: false,
  checks: []
};

const check = (id, ok, detail = {}) => {
  report.checks.push({ id, ok, ...detail });
};

try {
  check('epic_media_real', epicBytes > 1_000_000, { epicBytes });

  await page.goto(`${ORIGIN}/index.html?atmosphereLab=1&atmosphereOrigin=keep`, {
    waitUntil: 'domcontentloaded',
    timeout: 90_000
  });
  const t0 = Date.now();
  while (Date.now() - t0 < 90_000) {
    if (await page.evaluate(() => Boolean(document.querySelector('[data-testid="atmosphere-lab-root"]')))) break;
    await page.waitForTimeout(600);
  }
  check(
    'lab_open',
    await page.evaluate(() => Boolean(document.querySelector('[data-testid="atmosphere-lab-root"]')))
  );

  await page.evaluate(() => {
    const PACK_KEY = 'momentum.atmosphere.scenes.v3';
    const pack = JSON.parse(localStorage.getItem(PACK_KEY) || 'null');
    if (!pack?.scenes?.length) return;
    const training = pack.scenes.find((s) => s.preset === 'training') || pack.scenes[0];
    pack.activeSceneId = training.id;
    const scene = training;
    scene.motion = { ...(scene.motion || {}), profile: 'balanced', reduced: false };
    scene.background = {
      ...(scene.background || {}),
      mode: 'fixed',
      mediaIds: ['welcome-epic'],
      kindHint: 'video'
    };
    scene.items = scene.items || [];
    let lyr = scene.items.find((i) => i.type === 'lyrics');
    if (!lyr) {
      lyr = { id: 'r033-pre-ly', type: 'lyrics', visible: true, x: 0.2, y: 0.55, w: 0.55, h: 0.25, props: {} };
      scene.items.push(lyr);
    }
    let edge = scene.items.find((i) => i.type === 'edge');
    if (!edge) {
      edge = { id: 'r033-pre-edge', type: 'edge', visible: true, x: 0, y: 0, w: 1, h: 1, props: {} };
      scene.items.push(edge);
    }
    for (const it of scene.items) {
      if (['edge', 'lyrics', 'player', 'calendar', 'session', 'coverFlow', 'gtg', 'challenges'].includes(it.type)) {
        it.visible = true;
      }
      if (it.type === 'lyrics') {
        it.props = {
          ...(it.props || {}),
          localLrcText: '[00:00.00]Préflight R033\n[00:04.00]Immersion',
          emptyMode: 'show',
          model: 'monumental',
          autoSync: false
        };
      }
      if (it.type === 'edge') {
        it.props = {
          ...(it.props || {}),
          style: 'aurora',
          intensity: 0.55,
          geometryMode: 'scene-perimeter',
          layerPlacement: 'behind'
        };
      }
    }
    localStorage.setItem(PACK_KEY, JSON.stringify(pack));
  });
  await page.reload({ waitUntil: 'domcontentloaded', timeout: 90_000 });
  {
    const t1 = Date.now();
    while (Date.now() - t1 < 90_000) {
      if (await page.evaluate(() => Boolean(document.querySelector('[data-testid="atmosphere-lab-root"]')))) break;
      await page.waitForTimeout(600);
    }
  }
  await page.waitForTimeout(2500);

  const video = await page.evaluate(() => {
    const vids = [...document.querySelectorAll('video')];
    const v = vids.find((x) => x.src || x.currentSrc) || vids[0];
    if (!v) return { present: false };
    return {
      present: true,
      src: (v.currentSrc || v.src || '').slice(0, 120),
      readyState: v.readyState,
      paused: v.paused,
      ended: v.ended,
      videoWidth: v.videoWidth,
      videoHeight: v.videoHeight,
      currentTime: v.currentTime,
      networkState: v.networkState,
      error: v.error ? String(v.error.message || v.error.code) : null
    };
  });
  const videoPlaying =
    video.present &&
    !video.paused &&
    video.readyState >= 2 &&
    video.videoWidth > 0 &&
    !video.error;
  check('video_decoded_playing', videoPlaying, { video });

  const edge = await page.evaluate(() => {
    const c = document.querySelector('[data-testid="atm-edge-canvas"]');
    if (!c) return { present: false };
    return {
      present: true,
      backend: c.dataset.backend || null,
      pipeline: c.dataset.pipeline || null,
      family: c.dataset.family || null,
      level: c.dataset.level || null
    };
  });
  check('edge_present', edge.present, edge);
  check('edge_pipeline_identified', Boolean(edge.pipeline || edge.backend), edge);

  const lyrics = await page.evaluate(() => Boolean(document.querySelector('.atm-lyrics-root, [data-testid*="lyrics"]')));
  check('lyrics_present', lyrics);

  const widgets = await page.evaluate(() => ({
    calendar: Boolean(document.querySelector('[data-testid*="calendar"], .atm-calendar')),
    session: Boolean(document.querySelector('[data-testid*="session"], .atm-session')),
    player: Boolean(document.querySelector('[data-testid="atmosphere-lab-player"]'))
  }));
  check('widgets_sport_or_player', widgets.calendar || widgets.session || widgets.player, widgets);

  // Consent audio best-effort (peut échouer hors backend)
  const consent = await page.evaluate(async (api) => {
    try {
      const sess = await fetch(`${api}/api/v1/atmosphere/lab/session`, {
        method: 'POST',
        headers: { Accept: 'application/json', Origin: location.origin }
      });
      const sj = await sess.json().catch(() => ({}));
      if (!sess.ok) return { ok: false, step: 'session', status: sess.status };
      const cons = await fetch(`${api}/api/v1/atmosphere/consent/audio`, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          Origin: location.origin,
          Authorization: `Bearer ${sj.token}`
        },
        body: JSON.stringify({ allowed: true })
      });
      return { ok: cons.ok, status: cons.status };
    } catch (e) {
      return { ok: false, error: String(e?.message || e).slice(0, 120) };
    }
  }, API);
  check('audio_consent_api', consent.ok, consent);

  await page.waitForTimeout(2000);
  const audio = await page.evaluate(() => {
    const c = document.querySelector('[data-testid="atm-edge-canvas"]');
    return {
      level: c?.dataset?.level || null,
      silence: c?.dataset?.silence || null,
      reactive: c?.dataset?.reactive || null,
      source: c?.dataset?.audioSource || null
    };
  });
  const audioFresh = audio.level != null && Number(audio.level) >= 0;
  check('audio_features_exposed', audioFresh, audio);

  report.ok =
    report.checks.find((c) => c.id === 'epic_media_real')?.ok &&
    report.checks.find((c) => c.id === 'lab_open')?.ok &&
    report.checks.find((c) => c.id === 'video_decoded_playing')?.ok &&
    report.checks.find((c) => c.id === 'edge_present')?.ok;

  report.soakReady = Boolean(report.ok && report.checks.find((c) => c.id === 'audio_consent_api')?.ok);
  report.endedAt = new Date().toISOString();
} catch (e) {
  report.ok = false;
  report.error = String(e?.message || e).slice(0, 400);
  report.endedAt = new Date().toISOString();
} finally {
  await browser.close();
  const out = join(PROOF, 'r033_perf_preflight.json');
  writeFileSync(out, JSON.stringify(report, null, 2));
  console.log(JSON.stringify({ ok: report.ok, soakReady: report.soakReady, out, checks: report.checks }, null, 2));
  process.exit(report.ok ? 0 : 1);
}
