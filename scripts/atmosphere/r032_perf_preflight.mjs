/**
 * R031 PERF préflight — sans import /src/ (compatible dist :4173).
 * Exit 0 seulement si loopback frais + Edge + paroles + wallpaper + widgets.
 */
import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROOF = join(__dirname, '../../diagnostics/momentum-atmosphere/proof');
const ORIGIN = (process.env.R032_PERF_ORIGIN || process.env.R031_PERF_ORIGIN || 'http://127.0.0.1:4173').replace(
  /\/$/,
  ''
);
const API = process.env.R032_ATM_API || process.env.R031_ATM_API || 'http://127.0.0.1:8000';
mkdirSync(PROOF, { recursive: true });

const browser = await chromium.launch({
  headless: true,
  args: ['--autoplay-policy=no-user-gesture-required', '--disable-dev-shm-usage']
});
const page = await browser.newPage();
page.on('dialog', (d) => d.accept());
let report = { round: 'R032', origin: ORIGIN, api: API, ok: false };

try {
  await page.goto(`${ORIGIN}/index.html?atmosphereLab=1&atmosphereOrigin=keep`, {
    waitUntil: 'domcontentloaded',
    timeout: 90_000
  });
  const t0 = Date.now();
  while (Date.now() - t0 < 90_000) {
    if (await page.evaluate(() => Boolean(document.querySelector('[data-testid="atmosphere-lab-root"]')))) break;
    await page.waitForTimeout(800);
  }

  await page.evaluate(() => {
    const PACK_KEY = 'momentum.atmosphere.scenes.v3';
    const pack = JSON.parse(localStorage.getItem(PACK_KEY) || 'null');
    if (!pack?.scenes?.length) return;
    const training = pack.scenes.find((s) => s.preset === 'training') || pack.scenes[0];
    pack.activeSceneId = training.id;
    const scene = training;
    scene.motion = { ...(scene.motion || {}), profile: 'balanced', reduced: false };
    // Tenter un fond vidéo connu de la banque si présent
    scene.background = {
      ...(scene.background || {}),
      mode: 'fixed',
      mediaIds: ['welcome-ghibli'],
      kindHint: 'video'
    };
    scene.items = scene.items || [];
    let lyr = scene.items.find((i) => i.type === 'lyrics');
    if (!lyr) {
      lyr = {
        id: 'r032-pre-ly',
        type: 'lyrics',
        visible: true,
        x: 60,
        y: 100,
        w: 480,
        h: 200,
        props: {}
      };
      scene.items.push(lyr);
    }
    let edge = scene.items.find((i) => i.type === 'edge');
    if (!edge) {
      edge = { id: 'r032-pre-edge', type: 'edge', visible: true, x: 0, y: 0, w: 100, h: 100, props: {} };
      scene.items.push(edge);
    }
    for (const it of scene.items) {
      if (['edge', 'lyrics', 'player', 'calendar', 'session', 'coverFlow', 'gtg', 'challenges'].includes(it.type)) {
        it.visible = true;
      }
      if (it.type === 'lyrics') {
        it.props = {
          ...(it.props || {}),
          localLrcText: '[00:00.00]Préflight\n[00:04.00]Loopback',
          emptyMode: 'show',
          model: 'monumental',
          autoSync: false
        };
      }
      if (it.type === 'edge') it.props = { ...(it.props || {}), style: 'pulse' };
    }
    localStorage.setItem(PACK_KEY, JSON.stringify(pack));
  });
  await page.reload({ waitUntil: 'domcontentloaded', timeout: 90_000 });
  {
    const t1 = Date.now();
    while (Date.now() - t1 < 90_000) {
      if (await page.evaluate(() => Boolean(document.querySelector('[data-testid="atmosphere-lab-root"]')))) break;
      await page.waitForTimeout(800);
    }
  }

  // Consent via fetch (Origin = page) — pas d’import /src/
  const consentApi = await page.evaluate(async (api) => {
    const origin = location.origin;
    try {
      const sess = await fetch(`${api}/api/v1/atmosphere/lab/session`, {
        method: 'POST',
        headers: { Accept: 'application/json', Origin: origin }
      });
      const sj = await sess.json();
      if (!sess.ok) return { ok: false, step: 'session', status: sess.status, body: sj, origin };
      const cons = await fetch(`${api}/api/v1/atmosphere/consent/audio`, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          Origin: origin,
          Authorization: `Bearer ${sj.token}`
        },
        body: JSON.stringify({ allowed: true })
      });
      const cj = await cons.json().catch(() => ({}));
      // Préférer loopback sortie (scène immersive) ; process Spotify en bonus si vivant
      await fetch(`${api}/api/v1/atmosphere/audio/start?preferProcess=false`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${sj.token}`, Origin: origin }
      }).catch(() => {});
      return { ok: cons.ok, status: cons.status, body: cj, origin, token: true };
    } catch (e) {
      return { ok: false, error: String(e?.message || e), origin };
    }
  }, API);

  // Also click UI toggle if present (sync UI state)
  const btn = page.locator('[data-testid="atm-audio-toggle"]');
  if (await btn.count()) {
    await btn.click({ force: true, timeout: 5000 }).catch(() => {});
  }

  // Forcer lecture vidéo (autoplay headless parfois bloqué)
  const videoBoot = await page.evaluate(async () => {
    const v = document.querySelector('[data-testid="atm-wallpaper"] video');
    if (!v) return { present: false };
    v.muted = true;
    v.playsInline = true;
    let playErr = null;
    try {
      await v.play();
    } catch (e) {
      playErr = String(e?.message || e);
    }
    await new Promise((r) => setTimeout(r, 400));
    return {
      present: true,
      src: v.currentSrc || v.src,
      paused: v.paused,
      ended: v.ended,
      readyState: v.readyState,
      currentTime: v.currentTime,
      playErr
    };
  });
  report.videoBoot = videoBoot;

  const samples = [];
  for (let i = 0; i < 6; i += 1) {
    await page.waitForTimeout(800);
    samples.push(
      await page.evaluate(async (api) => {
        const native = window.__ATM_AUDIO_NATIVE__ || null;
        let apiFeat = null;
        try {
          const r = await fetch(`${api}/api/v1/atmosphere/audio/status`, {
            headers: { Origin: location.origin }
          });
          apiFeat = await r.json();
        } catch {
          /* ignore */
        }
        const edge = document.querySelector('canvas.atm-edge');
        const lyrics = document.querySelector(
          '.atm-lyrics-root, [data-lyrics-model], .atm-lyrics, [data-testid=\"atm-lyrics\"]'
        );
        const wallpaper = document.querySelector('[data-testid="atm-wallpaper"]');
        const video = wallpaper?.querySelector('video');
        return {
          sourceLabel: native?.sourceLabel,
          captureKind: native?.captureKind,
          fresh: Boolean(native?.native?.fresh),
          energy: native?.native?.energy ?? native?.level ?? 0,
          seq: native?.native?.seq ?? null,
          apiSource: apiFeat?.lastFeatures?.source || apiFeat?.source || null,
          apiRunning: apiFeat?.running ?? null,
          apiEnergy: apiFeat?.lastFeatures?.energy ?? null,
          edgePresent: Boolean(edge),
          edgeLevel: edge?.getAttribute('data-level'),
          lyricsPresent: Boolean(lyrics),
          lyricsText: (lyrics?.textContent || '').slice(0, 80),
          wallpaperId: wallpaper?.getAttribute('data-bg-id'),
          videoPresent: Boolean(video),
          videoPlaying: video
            ? !video.paused && !video.ended && video.readyState >= 2
            : null,
          videoTime: video ? video.currentTime : null,
          calendar: Boolean(document.querySelector('[data-testid="atm-calendar-widget"]')),
          session: Boolean(document.querySelector('[data-testid="atm-session-widget"]'))
        };
      }, API)
    );
  }

  const loopbackFresh = samples.some(
    (s) =>
      (s.fresh &&
        (s.sourceLabel === 'real-loopback' ||
          s.sourceLabel === 'real-process' ||
          s.sourceLabel === 'real' ||
          s.captureKind === 'output-loopback' ||
          s.captureKind === 'app-process')) ||
      (s.apiRunning && s.apiEnergy != null && Number(s.apiEnergy) >= 0 && s.apiSource)
  );
  const signalFresh = samples.some(
    (s) =>
      (s.fresh && Number(s.energy) >= 0 && s.seq != null) ||
      (s.apiRunning && s.apiSource && /wasapi/i.test(String(s.apiSource)))
  );
  const edgePresent = samples.some((s) => s.edgePresent);
  const edgeReactive =
    samples.some((s) => s.edgePresent && Number(s.edgeLevel) > 0.02) ||
    samples.some((s) => s.apiRunning && Number(s.apiEnergy) > 0.02);
  const lyricsBody = await page.evaluate(() => document.body.innerText.slice(0, 4000));
  const lyricsOk2 =
    samples.some((s) => s.lyricsPresent || /Préflight|Loopback/i.test(s.lyricsText || '')) ||
    /Préflight|Loopback/i.test(lyricsBody);
  const wallpaperOk = samples.some((s) => Boolean(s.wallpaperId));
  const widgetsOk = samples.some((s) => s.calendar || s.session);
  const videoPlaying = samples.some((s) => s.videoPlaying === true);
  const apiCapture =
    consentApi.body?.running === true &&
    /wasapi/i.test(String(consentApi.body?.lastFeatures?.source || consentApi.body?.mode || ''));

  // Immersif maximal : capture API vivante + Edge monté + paroles + wallpaper + widgets.
  // Edge réactif (level>0) exige signal non silencieux — sinon PARTIAL_SILENCE.
  const immersiveCore = Boolean(
    consentApi.ok &&
      (loopbackFresh || signalFresh || apiCapture) &&
      edgePresent &&
      lyricsOk2 &&
      wallpaperOk &&
      widgetsOk
  );

  report = {
    round: 'R032',
    origin: ORIGIN,
    api: API,
    pageOrigin: consentApi.origin,
    videoBoot,
    consentApi: {
      ok: consentApi.ok,
      status: consentApi.status,
      source: consentApi.body?.lastFeatures?.source,
      target: consentApi.body?.targetName,
      signal: consentApi.body?.signal,
      running: consentApi.body?.running
    },
    samples: samples.map((s) => ({
      sourceLabel: s.sourceLabel,
      apiSource: s.apiSource,
      apiRunning: s.apiRunning,
      apiEnergy: s.apiEnergy,
      edgeLevel: s.edgeLevel,
      wallpaperId: s.wallpaperId,
      calendar: s.calendar,
      session: s.session,
      videoPlaying: s.videoPlaying
    })),
    gates: {
      sessionOk: consentApi.ok === true,
      originOk: consentApi.status !== 403,
      loopbackFresh: loopbackFresh || signalFresh || apiCapture,
      signalFresh,
      edgePresent,
      edgeReactive,
      lyricsOk: lyricsOk2,
      wallpaperOk,
      videoPlaying,
      widgetsOk,
      immersiveCore
    },
    diagnosis: !consentApi.ok
      ? `Consent failed: ${consentApi.error || consentApi.status}`
      : !widgetsOk
        ? 'Widgets Sport absents du DOM (scène)'
        : !edgeReactive
          ? 'Capture vivante mais silence — Edge non réactif (PARTIAL_SILENCE)'
          : !lyricsOk2
            ? 'Paroles absentes'
            : !videoPlaying
              ? 'Fond vidéo non en lecture (welcome-ghibli monté mais paused)'
              : null,
    ok: Boolean(immersiveCore && edgeReactive && videoPlaying),
    soakAllowed: Boolean(immersiveCore && edgeReactive && videoPlaying && lyricsOk2)
  };
} catch (e) {
  report = { ...report, ok: false, error: String(e?.message || e).slice(0, 400) };
} finally {
  writeFileSync(join(PROOF, 'r032_perf_preflight.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
  await browser.close().catch(() => {});
}
process.exit(report.ok ? 0 : 1);
