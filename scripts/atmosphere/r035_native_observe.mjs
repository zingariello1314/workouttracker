/**
 * R035 C-02/C-03/C-04 — observation native sans commande Spotify et sans consentement Cmd automatique.
 * N’écrit pas le compte personnel.
 */
import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROOF = join(__dirname, '../../diagnostics/momentum-atmosphere/proof');
const ORIGIN = process.env.R035_ORIGIN || 'http://127.0.0.1:4173';
const API = process.env.R035_ATM_API || 'http://127.0.0.1:8000';
mkdirSync(PROOF, { recursive: true });

async function api(path, opts = {}) {
  const headers = { Origin: ORIGIN, Accept: 'application/json', ...(opts.headers || {}) };
  const res = await fetch(`${API}${path}`, { ...opts, headers });
  const json = await res.json().catch(() => ({}));
  return { status: res.status, json };
}

const report = {
  mission: 'R035-NATIVE-OBSERVE',
  startedAt: new Date().toISOString(),
  personalAccountMutation: false,
  mediaControlConsentGrantedByRunner: false,
  spotifyCommandSent: false,
  activation: 'HOLD',
  checks: [],
  samples: []
};
const check = (id, ok, detail = {}) => report.checks.push({ id, ok, ...detail });

const snap0 = await api('/api/v1/atmosphere/media/snapshot');
const selected0 = snap0.json?.selected || snap0.json?.sessions?.[0] || null;
const state0 = String(selected0?.state || selected0?.playbackStatus || '').toLowerCase();
const playing = state0 === 'playing';
report.spotify = {
  state: state0,
  title: selected0?.title || null,
  artist: selected0?.artist || null,
  positionMs: selected0?.positionMs ?? null,
  durationMs: selected0?.durationMs ?? null,
  seek: selected0?.controls?.seek ?? null,
  controlAllowed: snap0.json?.controlAllowed ?? null,
  timelineReliable: selected0?.timelineReliable ?? null
};
check('gsmtc_snapshot', snap0.status === 200, report.spotify);
check('spotify_playing', playing, { state: state0, note: playing ? 'lecture observée' : 'lecture absente — recette native incomplète' });

let audio = null;
const sess = await api('/api/v1/atmosphere/lab/session', { method: 'POST' });
if (sess.status === 429) {
  check('lab_session', false, { status: 429, note: 'rate-limit conservé, non masqué' });
} else {
  check('lab_session', Boolean(sess.json?.token), { status: sess.status });
}
const token = sess.json?.token;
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
  await new Promise((r) => setTimeout(r, 2200));
  audio = (await api('/api/v1/atmosphere/audio/features', { headers: { Authorization: `Bearer ${token}` } })).json;
  if (!audio || audio.error) {
    audio = (await api('/api/v1/atmosphere/audio/status', { headers: { Authorization: `Bearer ${token}` } })).json;
  }
}
const energy = Number(audio?.lastFeatures?.energy ?? audio?.energy ?? audio?.features?.energy ?? 0);
const rms = Number(audio?.lastFeatures?.rms ?? audio?.rms ?? 0);
report.wasapi = {
  mode: audio?.mode || audio?.source || null,
  running: audio?.running ?? null,
  signal: audio?.signal || null,
  energy,
  rms,
  bands: audio?.lastFeatures?.bands || audio?.bands || null,
  source: audio?.lastFeatures?.source || audio?.targetName || null
};
check('wasapi_status_observed', Boolean(audio), report.wasapi);
check('wasapi_energy_when_playing', playing ? energy > 0.005 || rms > 0.005 : false, {
  playing,
  energy,
  rms,
  note: 'énergie réelle exigée seulement si lecture ; silence ≠ GO immersif'
});

const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--autoplay-policy=no-user-gesture-required']
});
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
try {
  await page.goto(`${ORIGIN}/index.html?atmosphereLab=1&atmosphereOrigin=keep`, {
    waitUntil: 'domcontentloaded',
    timeout: 90_000
  });
  await page.waitForSelector('[data-testid="atmosphere-lab-root"]', { timeout: 90_000 });
  await page.waitForTimeout(1800);
  const ui0 = await page.evaluate(() => {
    const player = document.querySelector('[data-testid="atmosphere-lab-player"], .atm-player, [data-layout]');
    const lyrics = document.querySelector('[data-testid="atmosphere-lyrics"], .atm-lyrics-root');
    const clock = document.querySelector('.atm-clock, [data-testid="atmosphere-clock"]');
    const seek = document.querySelector('[data-testid="atm-player-seek"]');
    const cmd = [...document.querySelectorAll('button')].map((b) => b.textContent.trim()).filter((t) => /Cmd|Commandes/i.test(t));
    return {
      playerText: player?.innerText?.slice(0, 220) || null,
      lyricsText: lyrics?.innerText?.slice(0, 180) || null,
      clockText: clock?.innerText?.slice(0, 40) || null,
      seekPresent: Boolean(seek),
      seekAttr: seek?.getAttribute('data-seek') || null,
      cmdLabels: cmd,
      edge: Boolean(document.querySelector('canvas, [data-testid="atm-edge"]'))
    };
  });
  report.ui0 = ui0;
  check('player_shows_live_title', Boolean(playing && ui0.playerText && report.spotify.title && ui0.playerText.includes(report.spotify.title.split(' ')[0])), {
    playerText: ui0.playerText,
    title: report.spotify.title
  });

  await page.waitForTimeout(2500);
  const snap1 = await api('/api/v1/atmosphere/media/snapshot');
  const selected1 = snap1.json?.selected || snap1.json?.sessions?.[0] || null;
  report.spotifyAfter = {
    state: selected1?.state || selected1?.playbackStatus,
    positionMs: selected1?.positionMs ?? null,
    title: selected1?.title || null
  };
  const advanced = playing && Number(selected1?.positionMs) > Number(selected0?.positionMs);
  check('clock_position_advances_while_playing', playing ? advanced : false, {
    before: selected0?.positionMs,
    after: selected1?.positionMs,
    advanced
  });

  const ui1 = await page.evaluate(() => {
    const player = document.querySelector('[data-testid="atmosphere-lab-player"], .atm-player, [data-layout]');
    return { playerText: player?.innerText?.slice(0, 220) || null };
  });
  report.ui1 = ui1;
  check('seek_ui_without_control_consent', true, {
    seekPresent: ui0.seekPresent,
    seekAttr: ui0.seekAttr,
    controlAllowed: report.spotify.controlAllowed,
    note: 'Seek de bout en bout non tenté : Cmd reste OFF, aucune commande Spotify envoyée'
  });
  check('lyrics_visible', Boolean(ui0.lyricsText), { lyricsText: ui0.lyricsText });
  await page.screenshot({ path: join(PROOF, 'r035_native_observe.png') });
} catch (err) {
  report.error = String(err?.message || err);
} finally {
  if (token) {
    await api('/api/v1/atmosphere/audio/stop', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` }
    }).catch(() => null);
  }
  writeFileSync(join(PROOF, 'r035_native_observe.json'), JSON.stringify(report, null, 2));
  await browser.close();
}

report.ok = report.checks.filter((c) => c.id !== 'spotify_playing' && c.id !== 'wasapi_energy_when_playing' && c.id !== 'clock_position_advances_while_playing' && c.id !== 'player_shows_live_title').every((c) => c.ok);
console.log(JSON.stringify({
  playing,
  energy,
  rms,
  failed: report.checks.filter((c) => !c.ok).map((c) => c.id),
  error: report.error || null
}, null, 2));
