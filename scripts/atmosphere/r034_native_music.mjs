/**
 * R034 LOT2 — horloge / seek / WASAPI si session native disponible.
 * N’écrit pas le compte personnel. N’impose pas la lecture Spotify.
 */
import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROOF = join(__dirname, '../../diagnostics/momentum-atmosphere/proof');
const ORIGIN = process.env.R034_ORIGIN || 'http://127.0.0.1:4173';
const API = process.env.R034_ATM_API || 'http://127.0.0.1:8000';
mkdirSync(PROOF, { recursive: true });

async function api(path, opts = {}) {
  const headers = { Origin: ORIGIN, Accept: 'application/json', ...(opts.headers || {}) };
  const res = await fetch(`${API}${path}`, { ...opts, headers });
  const json = await res.json().catch(() => ({}));
  return { status: res.status, json };
}

const report = {
  mission: 'R034-NATIVE-MUSIC',
  startedAt: new Date().toISOString(),
  personalAccountMutation: false,
  checks: []
};
const check = (id, ok, detail = {}) => report.checks.push({ id, ok, ...detail });

const health = await api('/api/v1/atmosphere/health');
check('atmosphere_health', health.status === 200 && health.json?.ok, health.json);

const snap0 = await api('/api/v1/atmosphere/media/snapshot');
const selected0 = snap0.json?.selected || snap0.json?.sessions?.[0] || null;
check('gsmtc_snapshot', snap0.status === 200, {
  state: selected0?.state || selected0?.playbackStatus,
  title: selected0?.title,
  positionMs: selected0?.positionMs,
  controlAllowed: snap0.json?.controlAllowed
});

const playing = String(selected0?.state || selected0?.playbackStatus || '').toLowerCase() === 'playing';
report.spotifyPlaying = playing;

const sess = await api('/api/v1/atmosphere/lab/session', { method: 'POST', headers: { Accept: 'application/json' } });
const token = sess.json?.token;
check('lab_session', Boolean(token), { status: sess.status });

let audioStatus = null;
if (token) {
  await api('/api/v1/atmosphere/consent/audio', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ allowed: true })
  });
  await api('/api/v1/atmosphere/audio/start?preferProcess=true', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` }
  });
  await new Promise((r) => setTimeout(r, 1800));
  audioStatus = (await api('/api/v1/atmosphere/audio/status', { headers: { Authorization: `Bearer ${token}` } })).json;
}
const energy = Number(audioStatus?.lastFeatures?.energy ?? audioStatus?.energy ?? 0);
check('wasapi_status_observed', Boolean(audioStatus), {
  mode: audioStatus?.mode,
  running: audioStatus?.running,
  signal: audioStatus?.signal,
  energy,
  source: audioStatus?.lastFeatures?.source || audioStatus?.targetName
});
check('wasapi_energy_when_playing', playing ? energy > 0.005 : false, {
  playing,
  energy,
  note: playing ? 'énergie attendue' : 'Spotify non en lecture — WASAPI énergie non exigée comme PASS immersif'
});

const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--autoplay-policy=no-user-gesture-required']
});
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('dialog', (d) => d.accept());
try {
  await page.goto(`${ORIGIN}/index.html?atmosphereLab=1&atmosphereOrigin=keep`, {
    waitUntil: 'domcontentloaded',
    timeout: 90_000
  });
  await page.waitForSelector('[data-testid="atmosphere-lab-root"]', { timeout: 90_000 });
  await page.evaluate(() => {
    const PACK_KEY = 'momentum.atmosphere.scenes.v3';
    const pack = JSON.parse(localStorage.getItem(PACK_KEY) || 'null');
    const scene = pack.scenes.find((s) => s.id === pack.activeSceneId) || pack.scenes[0];
    const ensure = (type, extra) => {
      let it = scene.items.find((i) => i.type === type);
      if (!it) {
        it = { id: `r034-${type}`, type, visible: true, x: 0.2, y: 0.2, w: 0.4, h: 0.2, props: {}, ...extra };
        scene.items.push(it);
      }
      it.visible = true;
    };
    ensure('player', { x: 0.25, y: 0.72, w: 0.46, h: 0.16 });
    ensure('lyrics', {
      x: 0.22,
      y: 0.42,
      w: 0.5,
      h: 0.22,
      props: {
        localLrcText: '[00:00.00]R034 ligne locale\\n[01:20.00]Position pause observée',
        emptyMode: 'quiet',
        autoSync: true
      }
    });
    const lyr = scene.items.find((i) => i.type === 'lyrics');
    lyr.props = {
      ...(lyr.props || {}),
      localLrcText: '[00:00.00]R034 ligne locale\n[01:20.00]Position pause observée',
      emptyMode: 'quiet',
      autoSync: true
    };
    ensure('coverFlow', { x: 0.55, y: 0.12, w: 0.38, h: 0.28 });
    localStorage.setItem(PACK_KEY, JSON.stringify(pack));
  });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-testid="atmosphere-lab-root"]', { timeout: 90_000 });
  if (token) {
    await api('/api/v1/atmosphere/consent/control', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ allowed: true })
    });
  }
  const cmdBtn = page.getByRole('button', { name: /Commandes/i });
  if (await cmdBtn.count()) {
    const label = await cmdBtn.first().innerText();
    if (/OFF/i.test(label)) {
      await cmdBtn.first().click();
      await page.waitForTimeout(800);
    }
  }
  const playerCmd = page.getByRole('button', { name: /^Cmd$/ });
  if (await playerCmd.count()) {
    await playerCmd.first().click();
    await page.waitForTimeout(800);
  }
  await page.waitForTimeout(1500);

  const clock = await page.evaluate(() => {
    const player = document.querySelector('[data-testid="atmosphere-lab-player"], .atm-player, [data-layout]');
    const lyrics = document.querySelector('[data-testid="atmosphere-lyrics"], .atm-lyrics-root');
    return {
      player: Boolean(player),
      lyrics: Boolean(lyrics),
      lyricsText: lyrics?.innerText?.slice(0, 120) || null,
      playerText: player?.innerText?.slice(0, 180) || null
    };
  });
  check('mediaplayer_lyrics_mounted', Boolean(clock.player && clock.lyrics), clock);

  const seekBar = page.locator('[data-testid="atm-player-seek"]').first();
  const seekPossible = (await seekBar.count()) > 0;
  const seekEnabled = seekPossible
    ? await seekBar.getAttribute('data-seek')
    : null;
  report.seekDom = { seekPossible, seekEnabled };
  let seekProof = { attempted: false, playing };
  const durationMs = selected0?.durationMs || 0;
  if (playing && seekPossible && durationMs > 20_000) {
    const before = (await api('/api/v1/atmosphere/media/snapshot')).json?.selected?.positionMs;
    seekProof.attempted = true;
    seekProof.before = before;
    const box = await seekBar.boundingBox();
    if (box) {
      await page.mouse.click(box.x + box.width * 0.62, box.y + box.height / 2);
      await page.waitForTimeout(1800);
    }
    const afterFwd = (await api('/api/v1/atmosphere/media/snapshot')).json?.selected?.positionMs;
    seekProof.afterForward = afterFwd;
    if (box) {
      await page.mouse.click(box.x + box.width * 0.28, box.y + box.height / 2);
      await page.waitForTimeout(1800);
    }
    const afterBack = (await api('/api/v1/atmosphere/media/snapshot')).json?.selected?.positionMs;
    seekProof.afterBack = afterBack;
    if (Number.isFinite(before)) {
      await page.evaluate(
        async ({ apiBase, beforeMs }) => {
          const sess = await fetch(`${apiBase}/api/v1/atmosphere/lab/session`, { method: 'POST' }).then((r) => r.json());
          if (!sess?.token) return;
          await fetch(`${apiBase}/api/v1/atmosphere/consent/control`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${sess.token}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({ allowed: true })
          }).catch(() => null);
          await fetch(`${apiBase}/api/v1/atmosphere/media/command`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${sess.token}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({ command: 'seek', seekMs: beforeMs })
          }).catch(() => null);
        },
        { apiBase: API, beforeMs: before }
      );
      seekProof.restoredTo = before;
    }
    seekProof.forwardMoved = Number.isFinite(afterFwd) && Number.isFinite(before) && Math.abs(afterFwd - before) > 1500;
    seekProof.backMoved = Number.isFinite(afterBack) && Number.isFinite(afterFwd) && afterBack < afterFwd - 800;
  }
  check('seek_ui_native_position', Boolean(seekProof.forwardMoved && seekProof.backMoved), seekProof);

  const lyricsLive = await page.evaluate(async (apiBase) => {
    const snap = await fetch(`${apiBase}/api/v1/atmosphere/media/snapshot`).then((r) => r.json()).catch(() => ({}));
    const title = snap.selected?.title;
    const artist = snap.selected?.artist;
    let lrclib = null;
    if (title) {
      const q = new URLSearchParams({ track_name: title, artist_name: artist || '' });
      lrclib = await fetch(`https://lrclib.net/api/get?${q}`).then((r) => ({ status: r.status, ok: r.ok })).catch((e) => ({
        error: String(e.message || e)
      }));
    }
    return { title, artist, lrclib, lyricsDom: Boolean(document.querySelector('[data-testid="atmosphere-lyrics"], .atm-lyrics-root')) };
  }, API);
  check('lrclib_lookup_real_track', Boolean(lyricsLive.lrclib?.ok || lyricsLive.lrclib?.status === 404), lyricsLive);

  const covers = await page.evaluate(() => {
    const root = document.querySelector('[data-testid="coverflow-meta"], [data-testid*="cover"], .atm-coverflow, .atm-cf, .atm-layer-coverFlow, .atm-layer-coverflow');
    return { present: Boolean(root), text: root?.innerText?.slice(0, 160) || null };
  });
  check(
    'coverflow_present',
    Boolean(covers.present && /Historique local|pas une file Spotify/i.test(covers.text || '')),
    { ...covers, note: 'historique musical ≠ file Spotify — observation DOM' }
  );
} catch (e) {
  check('browser_native_path', false, { error: String(e?.message || e).slice(0, 240) });
} finally {
  await browser.close();
}

report.ok = report.checks.filter((c) => ['atmosphere_health', 'gsmtc_snapshot', 'lab_session'].includes(c.id)).every((c) => c.ok);
report.nativeComplete = playing && report.checks.find((c) => c.id === 'seek_ui_native_position')?.ok;
report.endedAt = new Date().toISOString();
const out = join(PROOF, 'r034_native_music.json');
writeFileSync(out, JSON.stringify(report, null, 2));
console.log(JSON.stringify({ ok: report.ok, nativeComplete: report.nativeComplete, playing, out }, null, 2));
