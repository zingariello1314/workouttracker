/**
 * R033 LOT1 — preuves Chromium Edge IAE-FINAL (build non-HMR :4173).
 * Pixel samples centre + coins ; liquid court ; géométrie / placement.
 *
 *   node scripts/atmosphere/r033_edge_verify.mjs
 *   R033_PERF_ORIGIN=http://127.0.0.1:4173 node scripts/atmosphere/r033_edge_verify.mjs
 */
import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROOF = join(__dirname, '../../diagnostics/momentum-atmosphere/proof');
const ORIGIN = (process.env.R033_PERF_ORIGIN || process.env.R032_PERF_ORIGIN || 'http://127.0.0.1:4173').replace(
  /\/$/,
  ''
);
mkdirSync(PROOF, { recursive: true });

function luma(r, g, b) {
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

async function waitLab(page, ms = 90_000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    if (await page.evaluate(() => Boolean(document.querySelector('[data-testid="atmosphere-lab-root"]')))) {
      return true;
    }
    await page.waitForTimeout(500);
  }
  return false;
}

async function seedEdgeScene(page, { intensity, style, geometryMode, layerPlacement, profile }) {
  await page.evaluate(
    ({ intensity, style, geometryMode, layerPlacement, profile }) => {
      const PACK_KEY = 'momentum.atmosphere.scenes.v3';
      const pack = JSON.parse(localStorage.getItem(PACK_KEY) || 'null');
      if (!pack?.scenes?.length) return { ok: false, reason: 'no_pack' };
      const scene = pack.scenes.find((s) => s.id === pack.activeSceneId) || pack.scenes[0];
      scene.motion = { ...(scene.motion || {}), profile: profile || 'balanced', reduced: false };
      scene.background = {
        ...(scene.background || {}),
        mode: 'fixed',
        kindHint: 'color',
        color: '#1a1a22'
      };
      let edge = scene.items.find((i) => i.type === 'edge');
      if (!edge) {
        edge = {
          id: 'r033-edge',
          type: 'edge',
          visible: true,
          x: 0.1,
          y: 0.1,
          w: 0.8,
          h: 0.8,
          zIndex: 2,
          props: {}
        };
        scene.items.push(edge);
      }
      edge.visible = intensity === null ? false : true;
      edge.x = 0.12;
      edge.y = 0.15;
      edge.w = 0.76;
      edge.h = 0.7;
      edge.props = {
        ...(edge.props || {}),
        style: style || 'ambient',
        intensity: intensity == null ? 0 : intensity,
        depth: 0.5,
        width: 48,
        diffusion: 0.45,
        musicalSensitivity: 0.5,
        geometryMode: geometryMode || 'scene-perimeter',
        layerPlacement: layerPlacement || 'behind',
        zoneMask: 'full'
      };
      // Isoler : masquer autres overlays distracteurs pour pixels
      for (const it of scene.items) {
        if (it.type !== 'edge' && it.type !== 'background' && it.type !== 'clock') {
          it.visible = false;
        }
      }
      localStorage.setItem(PACK_KEY, JSON.stringify(pack));
      return { ok: true, sceneId: scene.id };
    },
    { intensity, style, geometryMode, layerPlacement, profile }
  );
  await page.reload({ waitUntil: 'domcontentloaded', timeout: 90_000 });
  await waitLab(page);
  await page.waitForTimeout(900);
}

async function sampleCanvas(page) {
  return page.evaluate(async () => {
    const c = document.querySelector('[data-testid="atm-edge-canvas"]');
    if (!c) return { present: false };
    const w = c.width || 0;
    const h = c.height || 0;
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

    const pickGl = (gl, x, y) => {
      const pix = new Uint8Array(4);
      // WebGL : origine bas-gauche
      gl.readPixels(Math.floor(x), Math.floor(h - 1 - y), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pix);
      return { r: pix[0], g: pix[1], b: pix[2], a: pix[3] };
    };

    const gl = c.getContext?.('webgl2') || c.getContext?.('webgl');
    if (gl && w > 0 && h > 0) {
      const cx = w / 2;
      const cy = h / 2;
      return {
        present: true,
        method: 'readPixels',
        backend: c.dataset.backend || null,
        pipeline: c.dataset.pipeline || null,
        family: c.dataset.family || null,
        geometry: c.dataset.geometry || null,
        style: c.dataset.style || null,
        cssW: c.clientWidth,
        cssH: c.clientHeight,
        bufferW: w,
        bufferH: h,
        center: pickGl(gl, cx, cy),
        corners: [pickGl(gl, 4, 4), pickGl(gl, w - 5, 4), pickGl(gl, 4, h - 5), pickGl(gl, w - 5, h - 5)],
        midEdge: [pickGl(gl, cx, 6), pickGl(gl, w - 6, cy), pickGl(gl, cx, h - 6), pickGl(gl, 6, cy)]
      };
    }

    // Fallback canvas2d
    const ctx = c.getContext?.('2d');
    if (!ctx) {
      return {
        present: true,
        method: 'none',
        backend: c.dataset.backend || null,
        pipeline: c.dataset.pipeline || null,
        error: 'no_readable_context',
        bufferW: w,
        bufferH: h
      };
    }
    const pick = (x, y) => {
      const d = ctx.getImageData(Math.floor(x), Math.floor(y), 1, 1).data;
      return { r: d[0], g: d[1], b: d[2], a: d[3] };
    };
    const cx = w / 2;
    const cy = h / 2;
    return {
      present: true,
      method: 'getImageData',
      backend: c.dataset.backend || null,
      pipeline: c.dataset.pipeline || null,
      family: c.dataset.family || null,
      geometry: c.dataset.geometry || null,
      bufferW: w,
      bufferH: h,
      center: pick(cx, cy),
      corners: [pick(4, 4), pick(w - 5, 4), pick(4, h - 5), pick(w - 5, h - 5)],
      midEdge: [pick(cx, 6), pick(w - 6, cy), pick(cx, h - 6), pick(6, cy)]
    };
  });
}

function assertCenterNeutral(sample, label, checks) {
  if (!sample?.present) {
    checks.push({ id: label, ok: false, detail: 'canvas_absent' });
    return;
  }
  const { center } = sample;
  const opaqueDark = center.a > 40 && luma(center.r, center.g, center.b) < 40;
  const opaqueVeil = center.a > 120 && luma(center.r, center.g, center.b) > 180;
  const ok = center.a <= 25 && !opaqueDark && !opaqueVeil;
  checks.push({
    id: label,
    ok,
    center,
    backend: sample.backend,
    pipeline: sample.pipeline
  });
}

const browser = await chromium.launch({
  channel: process.env.R033_BROWSER_CHANNEL || 'chrome',
  headless: true,
  args: ['--autoplay-policy=no-user-gesture-required', '--disable-dev-shm-usage', '--use-gl=angle']
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const checks = [];
const report = {
  mission: 'R033-EDGE-VERIFY',
  origin: ORIGIN,
  startedAt: new Date().toISOString(),
  ok: false,
  checks
};

try {
  await page.goto(`${ORIGIN}/index.html?atmosphereLab=1&atmosphereOrigin=keep`, {
    waitUntil: 'domcontentloaded',
    timeout: 90_000
  });
  const labOk = await waitLab(page);
  checks.push({ id: 'lab_open', ok: labOk });
  if (!labOk) throw new Error('lab_not_ready');

  // Console errors (hors extensions)
  const consoleErrors = [];
  page.on('pageerror', (e) => consoleErrors.push(String(e?.message || e).slice(0, 200)));
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text().slice(0, 200));
  });

  // 1) Intensité 0 → centre neutre
  await seedEdgeScene(page, { intensity: 0, style: 'ambient', profile: 'balanced' });
  let sample = await sampleCanvas(page);
  assertCenterNeutral(sample, 'intensity_zero_center_neutral', checks);

  // 2) Edge désactivé (visible false)
  await seedEdgeScene(page, { intensity: null, style: 'ambient' });
  const absent = await page.evaluate(() => !document.querySelector('[data-testid="atm-edge-canvas"]'));
  checks.push({ id: 'edge_disabled_no_canvas', ok: absent });

  // 3) Intensité normale ambient — centre encore largement transparent
  await seedEdgeScene(page, { intensity: 0.55, style: 'ambient', profile: 'balanced' });
  sample = await sampleCanvas(page);
  assertCenterNeutral(sample, 'ambient_center_not_opaque', checks);
  checks.push({
    id: 'ambient_pipeline_identified',
    ok: Boolean(sample?.pipeline || sample?.backend),
    pipeline: sample?.pipeline,
    backend: sample?.backend
  });
  // Échantillons plus profonds (bande ~width) — readPixels fiable avec preserveDrawingBuffer
  const deepEdge = await page.evaluate(async () => {
    const c = document.querySelector('[data-testid="atm-edge-canvas"]');
    if (!c) return null;
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const gl = c.getContext('webgl2');
    if (!gl) return null;
    const w = c.width;
    const h = c.height;
    const pick = (x, y) => {
      const pix = new Uint8Array(4);
      gl.readPixels(Math.floor(x), Math.floor(h - 1 - y), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pix);
      return { r: pix[0], g: pix[1], b: pix[2], a: pix[3] };
    };
    const band = Math.max(12, Math.floor(Math.min(w, h) * 0.04));
    return [
      pick(w / 2, band),
      pick(w - band, h / 2),
      pick(w / 2, h - band),
      pick(band, h / 2),
      pick(w / 2, band * 2),
      pick(band * 2, h / 2)
    ];
  });
  const edgeHasLight = (deepEdge || sample?.midEdge || []).some(
    (p) => p && (p.a > 8 || luma(p.r, p.g, p.b) > 8)
  );
  checks.push({
    id: 'ambient_edge_emission_present',
    ok: edgeHasLight,
    midEdge: sample?.midEdge,
    deepEdge
  });

  // 4) Profils
  for (const profile of ['economy', 'balanced', 'quality']) {
    await seedEdgeScene(page, { intensity: 0.5, style: 'aurora', profile });
    sample = await sampleCanvas(page);
    assertCenterNeutral(sample, `profile_${profile}_center_neutral`, checks);
    checks.push({
      id: `profile_${profile}_backend`,
      ok: sample?.backend === 'webgl2' || sample?.backend === 'canvas2d',
      backend: sample?.backend,
      pipeline: sample?.pipeline
    });
  }

  // 5) Géométrie local-frame
  await seedEdgeScene(page, {
    intensity: 0.5,
    style: 'pulse',
    geometryMode: 'local-frame',
    profile: 'balanced'
  });
  sample = await sampleCanvas(page);
  const geom = await page.evaluate(() => {
    const layer = document.querySelector('[data-edge-geom]');
    const c = document.querySelector('[data-testid="atm-edge-canvas"]');
    return {
      layerGeom: layer?.getAttribute('data-edge-geom'),
      canvasGeom: c?.dataset?.geometry,
      layerW: layer?.clientWidth || 0,
      layerH: layer?.clientHeight || 0,
      winW: window.innerWidth,
      winH: window.innerHeight
    };
  });
  checks.push({
    id: 'geometry_local_frame_applied',
    ok: geom.layerGeom === 'local-frame' && geom.canvasGeom === 'local-frame' && geom.layerW < geom.winW * 0.95,
    geom
  });

  // 6) Placement behind
  await seedEdgeScene(page, {
    intensity: 0.5,
    style: 'ambient',
    layerPlacement: 'behind'
  });
  const place = await page.evaluate(() => {
    const layer = document.querySelector('[data-edge-place]');
    return { place: layer?.getAttribute('data-edge-place'), z: layer?.style?.zIndex || null };
  });
  checks.push({
    id: 'placement_behind',
    ok: place.place === 'behind',
    place
  });

  // 7) Liquid Energy borné (~75 s échantillonné)
  await seedEdgeScene(page, { intensity: 0.7, style: 'liquid', profile: 'quality' });
  const liquidSamples = [];
  const liquidStart = Date.now();
  while (Date.now() - liquidStart < 75_000) {
    sample = await sampleCanvas(page);
    liquidSamples.push({
      t: Date.now() - liquidStart,
      centerA: sample?.center?.a ?? null,
      centerL: sample?.center ? luma(sample.center.r, sample.center.g, sample.center.b) : null,
      pipeline: sample?.pipeline
    });
    await page.waitForTimeout(5000);
  }
  const liquidFill = liquidSamples.filter((s) => s.centerA != null && s.centerA > 80).length;
  checks.push({
    id: 'liquid_bounded_75s',
    ok: liquidFill <= 1 && liquidSamples.length >= 10,
    liquidFill,
    samples: liquidSamples.length,
    last: liquidSamples[liquidSamples.length - 1],
    first: liquidSamples[0]
  });

  // 8) Erreurs console critiques IAE
  const critical = consoleErrors.filter(
    (t) =>
      /density is not defined|COLOR_HARMONIES is not defined|migrateIae03Defaults|migrateIaeFinalDefaults|Received NaN/i.test(
        t
      )
  );
  checks.push({
    id: 'no_historical_runtime_errors',
    ok: critical.length === 0,
    critical,
    errorCount: consoleErrors.length
  });

  report.ok = checks.every((c) => c.ok);
  report.endedAt = new Date().toISOString();
  report.summary = {
    passed: checks.filter((c) => c.ok).length,
    failed: checks.filter((c) => !c.ok).length,
    total: checks.length
  };
} catch (e) {
  report.ok = false;
  report.error = String(e?.message || e).slice(0, 400);
  report.endedAt = new Date().toISOString();
} finally {
  await browser.close();
  const out = join(PROOF, 'r033_edge_verify.json');
  writeFileSync(out, JSON.stringify(report, null, 2), 'utf8');
  console.log(JSON.stringify({ ok: report.ok, out, summary: report.summary, error: report.error }, null, 2));
  process.exit(report.ok ? 0 : 1);
}
