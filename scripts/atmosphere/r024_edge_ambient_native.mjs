/**
 * R024 — un parcours artistique observable : Edge Lighting ambient + audio natif.
 * Réutilise le Lab (scène music, style ambient) et le moteur WASAPI existant.
 * Usage : node scripts/atmosphere/r024_edge_ambient_native.mjs
 */
import { chromium } from '@playwright/test';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROOF = join(__dirname, '../../diagnostics/momentum-atmosphere/proof');
const ORIGIN = process.env.R024_ORIGIN || 'http://127.0.0.1:3001';
const API = process.env.R024_ATM_API || 'http://127.0.0.1:8000';
mkdirSync(PROOF, { recursive: true });

async function audioHealth() {
  const res = await fetch(`${API}/api/v1/atmosphere/health`, {
    headers: { Origin: ORIGIN, Accept: 'application/json' }
  });
  if (!res.ok) return { ok: false, status: res.status };
  const body = await res.json();
  const audio = body.audio || {};
  const feat = audio.lastFeatures || null;
  return {
    ok: true,
    consent: Boolean(audio.consent),
    mode: audio.mode || null,
    running: Boolean(audio.running),
    scopeNote: audio.scopeNote || null,
    error: audio.error || null,
    source: feat?.source || null,
    energy: feat?.energy ?? null,
    silence: feat?.silence ?? null,
    bands0: Array.isArray(feat?.bands) ? feat.bands[0] : null
  };
}

async function resumeNativeCapture() {
  const headers = { Origin: ORIGIN, Accept: 'application/json', 'Content-Type': 'application/json' };
  const sess = await fetch(`${API}/api/v1/atmosphere/lab/session`, { method: 'POST', headers });
  if (!sess.ok) return { restarted: false, status: sess.status };
  const body = await sess.json();
  const token = body.token || body.labToken || body.accessToken;
  if (!token) return { restarted: false, reason: 'no-token' };
  const auth = { ...headers, Authorization: `Bearer ${token}` };
  const consent = await fetch(`${API}/api/v1/atmosphere/consent/audio`, {
    method: 'POST',
    headers: auth,
    body: JSON.stringify({ allowed: true })
  });
  return { restarted: consent.ok, status: consent.status };
}

const before = await audioHealth();
const proof = {
  revision: 'R024',
  mission: 'artistic-edge-ambient-native',
  at: new Date().toISOString(),
  origin: ORIGIN,
  engine: 'Edge Lighting',
  variant: 'ambient',
  audio: 'native',
  status: 'NO-GO',
  verified: { code: [], dom: {}, chromium: {} },
  native: { before, during: null },
  note: ''
};

proof.verified.code = [
  {
    file: 'src/dev/atmosphereLab/sceneSchema.js',
    fact: "preset music : item edge props.style = 'ambient'"
  },
  {
    file: 'src/dev/atmosphereLab/EdgeLighting.jsx',
    fact: 'branche par défaut ambient : drawOrganicRim ; canvas.atm-edge data-audio-source'
  },
  {
    file: 'src/dev/atmosphereLab/AtmosphereStage.jsx',
    fact: 'EdgeLighting reçoit style, audioLevel, bands, sourceLabel'
  },
  {
    file: 'src/dev/atmosphereLab/AtmosphereLabRoot.jsx',
    fact: 'connectAudioFeatures alimente audioLevel ; sourceLabel real si consentement et pas simAudio'
  },
  {
    file: 'src/dev/atmosphereLab/mediaBridgeClient.js',
    fact: 'WS /audio/ws sous-protocole atm.<token> ; payload type audio'
  },
  {
    file: 'backend/atmosphere_audio_engine.py',
    fact: 'source wasapi_process ou wasapi_loopback, energy + bands'
  }
];

const userDataDir = mkdtempSync(join(tmpdir(), 'r024-edge-'));
const ctx = await chromium.launchPersistentContext(userDataDir, {
  headless: true,
  viewport: { width: 1440, height: 900 },
  args: ['--disable-dev-shm-usage']
});
const page = ctx.pages()[0] || (await ctx.newPage());
page.on('dialog', (d) => d.accept());

try {
  await page.goto(`${ORIGIN}/?atmosphereLab=1`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForSelector('[data-testid="atmosphere-lab-root"]', { timeout: 45000 });
  await page.waitForSelector('canvas.atm-edge', { timeout: 20000 });

  const sceneStyle = await page.evaluate(() => {
    const pack = JSON.parse(localStorage.getItem('momentum.atmosphere.scenes.v3') || 'null');
    const sc = pack?.scenes?.find((s) => s.id === pack.activeSceneId) || pack?.scenes?.[0];
    const edge = sc?.items?.find((i) => i.type === 'edge');
    return {
      preset: sc?.preset || null,
      style: edge?.props?.style || null,
      visible: edge ? edge.visible !== false : false,
      simAudio: Boolean(pack?.labFlags?.simAudio)
    };
  });

  await page.keyboard.press('Control+.');
  await page.waitForTimeout(400);
  const audioBtn = page.getByRole('button', { name: /^Audio / });
  await audioBtn.click({ timeout: 8000 });
  await page.waitForFunction(
    () => document.querySelector('canvas.atm-edge')?.getAttribute('data-audio-source') === 'real',
    { timeout: 12000 }
  );
  await page.waitForFunction(
    () => {
      const badges = [...document.querySelectorAll('.atm-footer-meta .atm-badge')];
      return badges.some((b) => /wasapi_/i.test(b.textContent || ''));
    },
    { timeout: 12000 }
  );

  const sample = () =>
    page.evaluate(() => {
      const c = document.querySelector('canvas.atm-edge');
      if (!c) return { present: false };
      const ctx2 = c.getContext('2d');
      const w = c.width;
      const h = c.height;
      const band = Math.max(1, Math.min(48, Math.floor(h * 0.04)));
      const top = ctx2.getImageData(0, 0, w, band).data;
      let alpha = 0;
      let lit = 0;
      let n = 0;
      for (let i = 0; i < top.length; i += 16) {
        const a = top[i + 3];
        alpha += a;
        if (a > 8) lit += 1;
        n += 1;
      }
      const badges = [...document.querySelectorAll('.atm-footer-meta .atm-badge')].map((b) =>
        (b.textContent || '').trim()
      );
      return {
        present: true,
        source: c.getAttribute('data-audio-source'),
        cssW: c.clientWidth,
        cssH: c.clientHeight,
        meanAlpha: n ? Math.round((alpha / n) * 10) / 10 : 0,
        litSamples: lit,
        samples: n,
        badges
      };
    });

  const first = await sample();
  await page.waitForTimeout(700);
  const second = await sample();
  const during = await audioHealth();
  proof.native.during = during;

  const badge = (second.badges || []).find((t) => /wasapi_/i.test(t)) || null;
  proof.verified.dom = {
    canvas: Boolean(second.present),
    className: 'atm-edge',
    dataAudioSource: second.source,
    scenePreset: sceneStyle.preset,
    edgeStyle: sceneStyle.style,
    edgeVisible: sceneStyle.visible,
    simAudio: sceneStyle.simAudio,
    audioBadge: badge
  };
  proof.verified.chromium = {
    viewport: { width: 1440, height: 900 },
    canvasCss: { w: second.cssW, h: second.cssH },
    meanAlpha: second.meanAlpha,
    litSamples: second.litSamples,
    frameDeltaAlpha: Math.round((second.meanAlpha - first.meanAlpha) * 10) / 10
  };

  const pass =
    sceneStyle.style === 'ambient' &&
    sceneStyle.visible &&
    !sceneStyle.simAudio &&
    second.present &&
    second.source === 'real' &&
    /wasapi_/i.test(badge || '') &&
    second.meanAlpha > 1 &&
    second.litSamples > 8 &&
    during.ok &&
    String(during.source || '').startsWith('wasapi_') &&
    during.silence === false &&
    Number(during.energy) > 0.05;

  proof.status = pass ? 'GO' : 'PARTIAL';
  proof.note = pass
    ? 'Ambient dessiné dans le canvas, source DOM real, badge et features WASAPI natifs (pas de simulation).'
    : 'Parcours incomplet : canvas, consentement ou features natives insuffisants.';
} catch (err) {
  proof.status = 'NO-GO';
  proof.error = String(err?.message || err).slice(0, 500);
  proof.note = 'Le parcours Edge Lighting ambient + audio natif n’a pas abouti dans Chromium.';
} finally {
  writeFileSync(join(PROOF, 'r024_artistic_progress.json'), JSON.stringify(proof, null, 2));
  await ctx.close();
  if (before.running) {
    proof.native.resumed = await resumeNativeCapture().catch((e) => ({
      restarted: false,
      error: String(e?.message || e)
    }));
    writeFileSync(join(PROOF, 'r024_artistic_progress.json'), JSON.stringify(proof, null, 2));
  }
  console.log('[r024-edge]', proof.status, proof.note);
}
