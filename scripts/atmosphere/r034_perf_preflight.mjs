/**
 * R034 préflight — infrastructureReady vs immersiveReady.
 */
import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROOF = join(__dirname, '../../diagnostics/momentum-atmosphere/proof');
const ORIGIN = (process.env.R034_ORIGIN || 'http://127.0.0.1:4173').replace(/\/$/, '');
const API = process.env.R034_ATM_API || 'http://127.0.0.1:8000';
mkdirSync(PROOF, { recursive: true });

function fileBytes(p) {
  try {
    return statSync(p).size;
  } catch {
    return 0;
  }
}

const epicDist = fileBytes(join(__dirname, '../../dist/welcome-videos/epic.mp4'));
const epicPublic = fileBytes(join(__dirname, '../../public/welcome-videos/epic.mp4'));

const browser = await chromium.launch({
  channel: process.env.R034_BROWSER_CHANNEL || 'chrome',
  headless: true,
  args: ['--autoplay-policy=no-user-gesture-required', '--disable-dev-shm-usage']
});
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('dialog', (d) => d.accept());

const report = {
  mission: 'R034-PERF-PREFLIGHT',
  origin: ORIGIN,
  api: API,
  browser: 'chrome-channel',
  epicDist,
  epicPublic,
  epicIsLfsPointer: (epicDist > 0 && epicDist < 500) || (epicPublic > 0 && epicPublic < 500),
  startedAt: new Date().toISOString(),
  checks: []
};
const check = (id, ok, detail = {}) => report.checks.push({ id, ok, ...detail });

try {
  check('epic_media_real', epicDist > 1_000_000, { epicDist, epicPublic });
  check('lfs_pointer_absent', !report.epicIsLfsPointer, { epicDist, epicPublic });

  await page.goto(`${ORIGIN}/index.html?atmosphereLab=1&atmosphereOrigin=keep`, {
    waitUntil: 'domcontentloaded',
    timeout: 90_000
  });
  const t0 = Date.now();
  while (Date.now() - t0 < 90_000) {
    if (await page.evaluate(() => Boolean(document.querySelector('[data-testid="atmosphere-lab-root"]')))) break;
    await page.waitForTimeout(500);
  }
  check('lab_open', await page.evaluate(() => Boolean(document.querySelector('[data-testid="atmosphere-lab-root"]'))));
  check('non_hmr_preview', !ORIGIN.includes(':3001'), { origin: ORIGIN });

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
    if (!scene.items.some((i) => i.type === 'lyrics')) {
      scene.items.push({
        id: 'r034-pre-ly',
        type: 'lyrics',
        visible: true,
        x: 0.2,
        y: 0.55,
        w: 0.55,
        h: 0.25,
        props: {}
      });
    }
    if (!scene.items.some((i) => i.type === 'sessionToday' || i.type === 'session')) {
      scene.items.push({
        id: 'r034-pre-session',
        type: 'sessionToday',
        visible: true,
        x: 0.04,
        y: 0.18,
        w: 0.28,
        h: 0.5,
        props: {}
      });
    }
    for (const it of scene.items || []) {
      if (['edge', 'lyrics', 'player', 'calendar', 'session', 'sessionToday', 'coverFlow', 'gtg', 'challenges'].includes(it.type)) {
        it.visible = true;
      }
      if (it.type === 'lyrics') {
        it.props = {
          ...(it.props || {}),
          localLrcText: '[00:00.00]Préflight R034\n[00:04.00]Immersion',
          emptyMode: 'show',
          autoSync: false
        };
      }
      if (it.type === 'edge') {
        it.props = { ...(it.props || {}), style: 'aurora', intensity: 0.55, geometryMode: 'scene-perimeter' };
      }
    }
    localStorage.setItem(PACK_KEY, JSON.stringify(pack));
  });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-testid="atmosphere-lab-root"]', { timeout: 90_000 });
  await page.waitForTimeout(2800);

  const video = await page.evaluate(() => {
    const v = document.querySelector('video');
    const fallback = document.querySelector('[data-video-fallback]');
    if (!v) return { present: false, fallback: fallback?.getAttribute('data-video-fallback') || null };
    return {
      present: true,
      readyState: v.readyState,
      paused: v.paused,
      videoWidth: v.videoWidth,
      currentTime: v.currentTime,
      error: v.error ? String(v.error.message || v.error.code) : null,
      fallback: fallback?.getAttribute('data-video-fallback') || null
    };
  });
  const videoPlaying = Boolean(video.present && !video.paused && video.readyState >= 2 && video.videoWidth > 0 && !video.error);
  check('video_decoded_playing', videoPlaying, { video });

  const edge = await page.evaluate(() => {
    const c = document.querySelector('[data-testid="atm-edge-canvas"]');
    if (!c) return { present: false };
    return {
      present: true,
      backend: c.dataset.backend,
      pipeline: c.dataset.pipeline,
      level: c.dataset.level,
      silence: c.dataset.silence,
      source: c.dataset.audioSource
    };
  });
  check('edge_pipeline_identified', Boolean(edge.pipeline && edge.backend), edge);

  const lyrics = await page.evaluate(() =>
    Boolean(document.querySelector('.atm-lyrics-root, [data-testid="atmosphere-lyrics"]'))
  );
  check('lyrics_active', lyrics);

  const widgets = await page.evaluate(() => ({
    calendar: Boolean(document.querySelector('[data-testid*="calendar"], .atm-calendar, [data-layout]')),
    session: Boolean(document.querySelector('[data-testid="atm-session-widget"]')),
    player: Boolean(document.querySelector('[data-testid="atmosphere-lab-player"], [data-layout]'))
  }));
  check('widgets_sport_loaded', Boolean(widgets.session || widgets.calendar), widgets);

  const renderer = await page.evaluate(() => {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    const dbg = gl?.getExtension('WEBGL_debug_renderer_info');
    return {
      vendor: dbg ? gl.getParameter(dbg.UNMASKED_VENDOR_WEBGL) : gl?.getParameter(gl.VENDOR),
      renderer: dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl?.getParameter(gl.RENDERER)
    };
  });
  const swift = /swiftshader|llvmpipe|software/i.test(String(renderer.renderer || ''));
  check('gpu_renderer_identified', Boolean(renderer.renderer), { ...renderer, swiftShader: swift });

  let audioApi = { consent: false, status: null };
  try {
    audioApi = await page.evaluate(async (api) => {
      const sess = await fetch(`${api}/api/v1/atmosphere/lab/session`, {
        method: 'POST',
        headers: { Accept: 'application/json' }
      });
      const sj = await sess.json().catch(() => ({}));
      if (!sess.ok || !sj.token) return { consent: false, status: null, sessionStatus: sess.status };
      const cons = await fetch(`${api}/api/v1/atmosphere/consent/audio`, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sj.token}`
        },
        body: JSON.stringify({ allowed: true })
      });
      await fetch(`${api}/api/v1/atmosphere/audio/start?preferProcess=true`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${sj.token}` }
      }).catch(() => null);
      await new Promise((r) => setTimeout(r, 1600));
      const status = await fetch(`${api}/api/v1/atmosphere/audio/status`, {
        headers: { Authorization: `Bearer ${sj.token}` }
      })
        .then((r) => r.json())
        .catch(() => null);
      return { consent: cons.ok, consentStatus: cons.status, status };
    }, API);
  } catch (e) {
    audioApi.error = String(e?.message || e).slice(0, 160);
  }

  const feat = audioApi.status?.lastFeatures || audioApi.status?.features || {};
  const energy = Number(feat.energy ?? feat.rms ?? audioApi.status?.energy ?? 0);
  const fresh = Boolean(audioApi.status?.running && (audioApi.status?.featureAgeMs == null || audioApi.status.featureAgeMs < 2500));
  const audioIdle = !audioApi.status?.running || audioApi.status?.mode === 'off' || audioApi.status?.signal === 'stopped';
  check('audio_consent_api', audioApi.consent, audioApi);
  check('audio_native_fresh_energy', Boolean(fresh && energy > 0.01), {
    fresh,
    energy,
    mode: audioApi.status?.mode,
    signal: audioApi.status?.signal,
    idle: audioIdle
  });

  const edgeLive = await page.evaluate(() => {
    const c = document.querySelector('[data-testid="atm-edge-canvas"]');
    return { silence: c?.dataset?.silence, level: c?.dataset?.level, source: c?.dataset?.audioSource };
  });
  const edgeReactive = edgeLive.silence === '0' && Number(edgeLive.level) > 0.01;
  check('edge_iae_reactive', edgeReactive, edgeLive);

  report.infrastructureReady = Boolean(
    report.checks.find((c) => c.id === 'epic_media_real')?.ok &&
      report.checks.find((c) => c.id === 'lab_open')?.ok &&
      report.checks.find((c) => c.id === 'non_hmr_preview')?.ok &&
      report.checks.find((c) => c.id === 'video_decoded_playing')?.ok &&
      report.checks.find((c) => c.id === 'edge_pipeline_identified')?.ok &&
      report.checks.find((c) => c.id === 'widgets_sport_loaded')?.ok
  );
  report.immersiveReady = Boolean(
    report.infrastructureReady &&
      report.checks.find((c) => c.id === 'audio_native_fresh_energy')?.ok &&
      report.checks.find((c) => c.id === 'edge_iae_reactive')?.ok &&
      report.checks.find((c) => c.id === 'lyrics_active')?.ok &&
      report.checks.find((c) => c.id === 'widgets_sport_loaded')?.ok
  );
  report.soakReady = report.immersiveReady;
  report.ok = report.infrastructureReady;
  report.endedAt = new Date().toISOString();
} catch (e) {
  report.ok = false;
  report.error = String(e?.message || e).slice(0, 400);
  report.endedAt = new Date().toISOString();
} finally {
  await browser.close();
  const out = join(PROOF, 'r034_perf_preflight.json');
  writeFileSync(out, JSON.stringify(report, null, 2));
  console.log(
    JSON.stringify(
      {
        ok: report.ok,
        infrastructureReady: report.infrastructureReady,
        immersiveReady: report.immersiveReady,
        soakReady: report.soakReady,
        out
      },
      null,
      2
    )
  );
  process.exit(report.ok ? 0 : 1);
}
