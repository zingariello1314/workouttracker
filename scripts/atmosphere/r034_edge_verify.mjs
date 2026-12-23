/**
 * R034 LOT1 — preuves Edge : émission RGB réelle, grille, Liquid positif, runtime.
 * Build non-HMR :4173 · Chrome channel.
 *
 *   node scripts/atmosphere/r034_edge_verify.mjs
 */
import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROOF = join(__dirname, '../../diagnostics/momentum-atmosphere/proof');
const ORIGIN = (process.env.R034_ORIGIN || process.env.R033_PERF_ORIGIN || 'http://127.0.0.1:4173').replace(
  /\/$/,
  ''
);
mkdirSync(PROOF, { recursive: true });

function luma(r, g, b) {
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function rgbSum(p) {
  return (p?.r || 0) + (p?.g || 0) + (p?.b || 0);
}
function isEmission(p) {
  return p && rgbSum(p) >= 12 && luma(p.r, p.g, p.b) >= 6;
}
function isNeutral(p) {
  return p && p.a <= 4 && rgbSum(p) <= 4;
}

async function waitLab(page, ms = 90_000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    if (await page.evaluate(() => Boolean(document.querySelector('[data-testid="atmosphere-lab-root"]')))) {
      return true;
    }
    await page.waitForTimeout(400);
  }
  return false;
}

async function seedEdgeScene(page, opts) {
  await page.evaluate((opts) => {
    const PACK_KEY = 'momentum.atmosphere.scenes.v3';
    const pack = JSON.parse(localStorage.getItem(PACK_KEY) || 'null');
    if (!pack?.scenes?.length) return { ok: false };
    const scene = pack.scenes.find((s) => s.id === pack.activeSceneId) || pack.scenes[0];
    scene.motion = { ...(scene.motion || {}), profile: opts.profile || 'balanced', reduced: Boolean(opts.reduced) };
    scene.background = {
      mode: 'fixed',
      type: 'color',
      kindHint: 'color',
      color: opts.bg || '#f2efe6'
    };
    pack.labFlags = { ...(pack.labFlags || {}), simAudio: Boolean(opts.simAudio) };
    let edge = scene.items.find((i) => i.type === 'edge');
    if (!edge) {
      edge = { id: 'r034-edge', type: 'edge', visible: true, x: 0, y: 0, w: 1, h: 1, props: {} };
      scene.items.push(edge);
    }
    edge.visible = opts.intensity === null ? false : true;
    edge.x = 0;
    edge.y = 0;
    edge.w = 1;
    edge.h = 1;
    edge.props = {
      ...(edge.props || {}),
      style: opts.style || 'ambient',
      intensity: opts.intensity == null ? 0 : opts.intensity,
      depth: 0.55,
      width: 56,
      diffusion: 0.5,
      musicalSensitivity: opts.simAudio ? 0.85 : 0.2,
      geometryMode: opts.geometryMode || 'scene-perimeter',
      layerPlacement: opts.layerPlacement || 'front',
      zoneMask: 'full'
    };
    for (const it of scene.items) {
      if (it.type !== 'edge') it.visible = false;
    }
    localStorage.setItem(PACK_KEY, JSON.stringify(pack));
    return { ok: true };
  }, opts);
  await page.reload({ waitUntil: 'domcontentloaded', timeout: 90_000 });
  await waitLab(page);
  if (opts.intensity !== null) {
    await page.waitForSelector('[data-testid="atm-edge-canvas"]', { timeout: 60_000 });
    await page.evaluate(() => {
      const c = document.querySelector('[data-testid="atm-edge-canvas"]');
      if (c) c.dataset.diagRead = '1';
    });
  }
  await page.waitForTimeout(opts.waitMs ?? 1400);
}

async function readDiag(page) {
  return page.evaluate(async () => {
    const c = document.querySelector('[data-testid="atm-edge-canvas"]');
    if (!c) return { present: false };
    c.dataset.diagRead = '1';
    const t0 = performance.now();
    while (performance.now() - t0 < 2500) {
      if (c._atmDiagGrid?.samples?.length) break;
      await new Promise((r) => requestAnimationFrame(r));
    }
    const gl = c.getContext('webgl2');
    return {
      present: true,
      backend: c.dataset.backend || null,
      pipeline: c.dataset.pipeline || null,
      silence: c.dataset.silence || null,
      level: c.dataset.level || null,
      family: c.dataset.family || null,
      fboFormat: c.dataset.fboFormat || c._atmDiagGrid?.format || null,
      attrs: gl?.getContextAttributes?.() || null,
      grid: c._atmDiagGrid || null,
      geom: c.dataset.geometry || null
    };
  });
}

async function composedSamples(page) {
  const buf = await page.screenshot({ type: 'png' });
  const b64 = Buffer.from(buf).toString('base64');
  return page.evaluate(async (b64) => {
    const img = new Image();
    img.src = `data:image/png;base64,${b64}`;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = img.width;
    c.height = img.height;
    const ctx = c.getContext('2d');
    ctx.drawImage(img, 0, 0);
    const pick = (x, y) => {
      const d = ctx.getImageData(Math.floor(x), Math.floor(y), 1, 1).data;
      return { r: d[0], g: d[1], b: d[2], a: d[3], x: Math.floor(x), y: Math.floor(y) };
    };
    const w = c.width;
    const h = c.height;
    return {
      w,
      h,
      center: pick(w / 2, h / 2),
      band: [pick(w / 2, 28), pick(w - 29, h / 2), pick(w / 2, h - 29), pick(28, h / 2)],
      far: [pick(w / 2, 8), pick(8, h / 2)]
    };
  }, b64);
}

function classifyConsole(text) {
  const t = String(text || '');
  if (/Failed to load resource|net::ERR_|404|favicon/i.test(t)) return 'resource';
  if (/WEBGL|extension|ANGLE|GPU stall/i.test(t)) return 'webgl_or_gpu';
  if (/Download the React DevTools|third-party|chrome-extension/i.test(t)) return 'browser';
  if (/localhost|CORS|IndexedDB|127\.0.0.1/i.test(t)) return 'environment';
  if (/atmosphere|EdgeLighting|migrateIae|atm-/i.test(t)) return 'momentum_atmosphere';
  return 'other';
}

const browser = await chromium.launch({
  channel: process.env.R034_BROWSER_CHANNEL || 'chrome',
  headless: true,
  args: ['--autoplay-policy=no-user-gesture-required', '--disable-dev-shm-usage', '--use-gl=angle']
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const consoleErrors = [];
page.on('pageerror', (e) => consoleErrors.push(String(e?.message || e).slice(0, 240)));
page.on('console', (msg) => {
  if (msg.type() === 'error') consoleErrors.push(msg.text().slice(0, 240));
});

const checks = [];
const report = {
  mission: 'R034-EDGE-VERIFY',
  origin: ORIGIN,
  browser: 'chrome-channel',
  startedAt: new Date().toISOString(),
  diagnosisR033: {
    predicate: 'p.a > 8 || luma > 8 — alpha seul suffisait',
    midEdgeAt6px: 'bande hors masque SDF (y<=20 souvent vide)',
    deepEdge: 'RGB=0 alpha>0 = voile noir pré-multiplié, pas une émission',
    cause: 'shader source re-multipliait c*alpha alors que c contenait déjà l intensité'
  },
  checks
};

try {
  await page.goto(`${ORIGIN}/index.html?atmosphereLab=1&atmosphereOrigin=keep`, {
    waitUntil: 'domcontentloaded',
    timeout: 90_000
  });
  checks.push({ id: 'lab_open', ok: await waitLab(page) });

  await seedEdgeScene(page, { intensity: 0, style: 'ambient', profile: 'balanced' });
  let diag = await readDiag(page);
  const zeroSamples = diag.grid?.samples || [];
  checks.push({
    id: 'intensity_zero_region_neutral',
    ok: diag.pipeline === 'clear' && zeroSamples.length >= 8 && zeroSamples.every(isNeutral),
    pipeline: diag.pipeline,
    sampleCount: zeroSamples.length,
    offenders: zeroSamples.filter((p) => !isNeutral(p)).slice(0, 6)
  });

  await seedEdgeScene(page, { intensity: null, style: 'ambient' });
  checks.push({
    id: 'edge_disabled_no_canvas',
    ok: await page.evaluate(() => !document.querySelector('[data-testid="atm-edge-canvas"]'))
  });

  await seedEdgeScene(page, {
    intensity: 0.85,
    style: 'ambient',
    profile: 'balanced',
    layerPlacement: 'front',
    bg: '#f2efe6'
  });
  diag = await readDiag(page);
  const samples = diag.grid?.samples || [];
  const band = samples.filter((p) => p.zone !== 'center' && p.zone !== 'near6');
  const emitting = band.filter(isEmission);
  const blackVeil = band.filter((p) => p.a > 8 && rgbSum(p) < 8);
  const center = samples.find((p) => p.zone === 'center');
  const near = samples.filter((p) => p.zone === 'band24' || p.zone === 'band40' || p.zone === 'top');
  const core = near.filter((p) => p.a >= 18 && isEmission(p));
  const halo = samples.filter((p) => p.zone === 'bot' || p.zone === 'left' || p.zone === 'right').filter(
    (p) => p.a >= 6 && p.a <= 80 && isEmission(p)
  );
  const transparentHalo = band.filter((p) => p.a > 4 && p.a < 220);
  checks.push({
    id: 'ambient_rgb_emission_grid',
    ok: emitting.length >= 6 && blackVeil.length === 0,
    emitting: emitting.length,
    blackVeil: blackVeil.length,
    band: band.length,
    examples: emitting.slice(0, 4),
    veilExamples: blackVeil.slice(0, 4),
    pipeline: diag.pipeline,
    attrs: diag.attrs
  });
  checks.push({
    id: 'ambient_center_protected',
    ok: Boolean(center && center.a <= 8 && rgbSum(center) <= 8),
    center
  });
  checks.push({
    id: 'ambient_core_halo_transparency',
    ok: core.length >= 1 && halo.length >= 2 && transparentHalo.length >= 4,
    core: core.length,
    halo: halo.length,
    transparentHalo: transparentHalo.length
  });
  checks.push({
    id: 'preserve_drawing_buffer_off',
    ok: diag.attrs?.preserveDrawingBuffer === false,
    attrs: diag.attrs
  });

  await page.evaluate(() => {
    const wp = document.querySelector('[data-testid="atm-wallpaper"]');
    if (!wp) return;
    wp.querySelectorAll('video').forEach((v) => {
      try {
        v.pause();
      } catch {
        /* ignore */
      }
      v.remove();
    });
    wp.style.background = '#f2efe6';
    wp.style.backgroundImage = 'none';
  });
  await page.waitForTimeout(200);
  const composed = await composedSamples(page);
  const centerL = luma(composed.center.r, composed.center.g, composed.center.b);
  const bandL = composed.band.map((p) => luma(p.r, p.g, p.b));
  const blackCrush = composed.band.filter((p) => luma(p.r, p.g, p.b) < 40 || rgbSum(p) < 80);
  const heavyDark = composed.band.filter((p) => luma(p.r, p.g, p.b) + 18 < centerL);
  const hueShift = composed.band.filter(
    (p) => Math.abs(p.r - composed.center.r) + Math.abs(p.g - composed.center.g) + Math.abs(p.b - composed.center.b) >= 12
  );
  const farNeutral = (composed.far || []).every(
    (p) => Math.abs(p.r - composed.center.r) + Math.abs(p.g - composed.center.g) + Math.abs(p.b - composed.center.b) <= 8
  );
  checks.push({
    id: 'composed_no_involuntary_darkening',
    ok: blackCrush.length === 0 && heavyDark.length === 0 && hueShift.length >= 2 && farNeutral,
    centerL,
    bandL,
    blackCrush: blackCrush.length,
    heavyDark: heavyDark.length,
    hueShift: hueShift.length,
    farNeutral,
    composed
  });

  await seedEdgeScene(page, {
    intensity: 0.7,
    style: 'ambient',
    profile: 'balanced',
    layerPlacement: 'behind'
  });
  const behind = await page.evaluate(() => {
    const layer = document.querySelector('[data-edge-place]');
    return { place: layer?.getAttribute('data-edge-place'), z: layer?.style?.zIndex || null };
  });
  checks.push({ id: 'placement_behind', ok: behind.place === 'behind', place: behind });

  await seedEdgeScene(page, {
    intensity: 0.7,
    style: 'ambient',
    profile: 'balanced',
    layerPlacement: 'front'
  });
  const front = await page.evaluate(() => {
    const layer = document.querySelector('[data-edge-place]');
    return { place: layer?.getAttribute('data-edge-place'), z: Number(layer?.style?.zIndex || 0) };
  });
  checks.push({
    id: 'placement_front',
    ok: front.place === 'front' && front.z >= 20,
    place: front
  });

  await seedEdgeScene(page, {
    intensity: 0.6,
    style: 'pulse',
    geometryMode: 'local-frame',
    profile: 'balanced'
  });
  const geom = await page.evaluate(() => {
    const layer = document.querySelector('[data-edge-geom]');
    const c = document.querySelector('[data-testid="atm-edge-canvas"]');
    return {
      layerGeom: layer?.getAttribute('data-edge-geom'),
      canvasGeom: c?.dataset?.geometry,
      layerW: layer?.clientWidth || 0,
      winW: window.innerWidth
    };
  });
  checks.push({
    id: 'geometry_local_frame_applied',
    ok: geom.layerGeom === 'local-frame' && geom.canvasGeom === 'local-frame',
    geom
  });

  await page.goto(`${ORIGIN}/index.html?atmosphereLab=1&atmosphereOrigin=keep&edgeRgba8=1`, {
    waitUntil: 'domcontentloaded',
    timeout: 90_000
  });
  await waitLab(page);
  await seedEdgeScene(page, { intensity: 0.7, style: 'ambient', profile: 'balanced' });
  diag = await readDiag(page);
  const rgba8Emit = (diag.grid?.samples || []).filter((p) => p.zone !== 'center').filter(isEmission);
  checks.push({
    id: 'forced_rgba8_fallback_emits',
    ok: (diag.fboFormat === 'rgba8' || diag.pipeline === 'analytic' || diag.pipeline === 'fbo-bloom') && rgba8Emit.length >= 4,
    fboFormat: diag.fboFormat,
    pipeline: diag.pipeline,
    emitting: rgba8Emit.length
  });

  await page.goto(`${ORIGIN}/index.html?atmosphereLab=1&atmosphereOrigin=keep`, {
    waitUntil: 'domcontentloaded',
    timeout: 90_000
  });
  await waitLab(page);
  await seedEdgeScene(page, { intensity: 0.75, style: 'liquid', profile: 'quality', simAudio: true, waitMs: 1800 });
  const liquidSeries = [];
  for (let i = 0; i < 8; i += 1) {
    await page.evaluate(() => {
      const c = document.querySelector('[data-testid="atm-edge-canvas"]');
      if (c) c.dataset.diagRead = '1';
    });
    const d = await readDiag(page);
    const bandS = (d.grid?.samples || []).filter((p) => p.zone !== 'center');
    const energy = bandS.reduce((a, p) => a + rgbSum(p) + p.a, 0);
    const centerS = (d.grid?.samples || []).find((p) => p.zone === 'center');
    liquidSeries.push({
      t: i,
      pipeline: d.pipeline,
      silence: d.silence,
      level: d.level,
      energy,
      emitting: bandS.filter(isEmission).length,
      centerA: centerS?.a ?? null,
      fingerprint: bandS.map((p) => `${p.r},${p.g},${p.a}`).join('|')
    });
    await page.waitForTimeout(700);
  }
  const liquidVisible = liquidSeries.some((s) => s.emitting >= 3 && s.energy > 40);
  const liquidMotion = new Set(liquidSeries.map((s) => s.fingerprint)).size >= 3;
  const liquidNoFill = liquidSeries.every((s) => (s.centerA ?? 0) <= 24);
  checks.push({
    id: 'liquid_matter_motion_no_fill',
    ok: liquidVisible && liquidMotion && liquidNoFill && liquidSeries.every((s) => s.pipeline === 'fbo-liquid'),
    liquidVisible,
    liquidMotion,
    liquidNoFill,
    series: liquidSeries
  });

  await seedEdgeScene(page, {
    intensity: 0.75,
    style: 'liquid',
    profile: 'quality',
    simAudio: false,
    waitMs: 1600
  });
  const liquidSilent = await readDiag(page);
  const silentBand = (liquidSilent.grid?.samples || []).filter((p) => p.zone !== 'center');
  const silentEmit = silentBand.filter(isEmission).length;
  await seedEdgeScene(page, {
    intensity: 0.75,
    style: 'liquid',
    profile: 'quality',
    simAudio: true,
    waitMs: 2200
  });
  const liquidLive = await readDiag(page);
  const liveBand = (liquidLive.grid?.samples || []).filter((p) => p.zone !== 'center');
  const liveEmit = liveBand.filter(isEmission).length;
  await page.evaluate(() => {
    const PACK_KEY = 'momentum.atmosphere.scenes.v3';
    const pack = JSON.parse(localStorage.getItem(PACK_KEY) || 'null');
    pack.labFlags = { ...(pack.labFlags || {}), simAudio: false };
    localStorage.setItem(PACK_KEY, JSON.stringify(pack));
  });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await waitLab(page);
  await page.waitForTimeout(2800);
  await page.evaluate(() => {
    const c = document.querySelector('[data-testid="atm-edge-canvas"]');
    if (c) c.dataset.diagRead = '1';
  });
  const liquidAfter = await readDiag(page);
  const afterBand = (liquidAfter.grid?.samples || []).filter((p) => p.zone !== 'center');
  const afterEnergy = afterBand.reduce((a, p) => a + rgbSum(p) + p.a, 0);
  const liveEnergy = liveBand.reduce((a, p) => a + rgbSum(p) + p.a, 0);
  checks.push({
    id: 'liquid_dissipation_after_cut',
    ok: liveEmit >= 3 && silentEmit === 0 && afterEnergy < liveEnergy * 0.85,
    silentEmit,
    liveEmit,
    liveEnergy,
    afterEnergy,
    note: 'simulation étiquetée pour matière ; silence coupe l injection ; dissipation ensuite'
  });

  const dtA = liquidSeries.map((s) => s.energy);
  checks.push({
    id: 'liquid_dt_series_present',
    ok: dtA.length >= 6 && liquidVisible,
    energies: dtA
  });

  await seedEdgeScene(page, { intensity: 0.7, style: 'ambient', profile: 'balanced' });
  const restored = await page.evaluate(async () => {
    const c = document.querySelector('[data-testid="atm-edge-canvas"]');
    const gl = c?.getContext('webgl2');
    const ext = gl?.getExtension('WEBGL_lose_context');
    if (!ext) return { ok: false, reason: 'no_lose_context' };
    ext.loseContext();
    await new Promise((r) => setTimeout(r, 80));
    ext.restoreContext();
    const t0 = Date.now();
    while (Date.now() - t0 < 4000) {
      const canvas = document.querySelector('[data-testid="atm-edge-canvas"]');
      if (canvas) canvas.dataset.diagRead = '1';
      if (canvas?._atmDiagGrid?.samples?.some((p) => p.r + p.g + p.b >= 12)) {
        return { ok: true, pipeline: canvas.dataset.pipeline, restored: canvas.dataset.contextRestored };
      }
      await new Promise((r) => setTimeout(r, 120));
    }
    return {
      ok: false,
      pipeline: document.querySelector('[data-testid="atm-edge-canvas"]')?.dataset?.pipeline || null
    };
  });
  checks.push({ id: 'webgl_context_restore_emits', ok: Boolean(restored.ok), restored });

  await seedEdgeScene(page, { intensity: null });
  const released = await page.evaluate(() => !document.querySelector('[data-testid="atm-edge-canvas"]'));
  checks.push({ id: 'edge_resource_release_on_disable', ok: released });

  const classified = consoleErrors.map((text) => ({ text, class: classifyConsole(text) }));
  const atmosphereDefects = classified.filter((e) => e.class === 'momentum_atmosphere');
  checks.push({
    id: 'runtime_errors_classified',
    ok: atmosphereDefects.length === 0,
    errorCount: classified.length,
    byClass: classified.reduce((acc, e) => {
      acc[e.class] = (acc[e.class] || 0) + 1;
      return acc;
    }, {}),
    atmosphereDefects,
    sample: classified.slice(0, 12)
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
  const out = join(PROOF, 'r034_edge_verify.json');
  writeFileSync(out, JSON.stringify(report, null, 2), 'utf8');
  console.log(JSON.stringify({ ok: report.ok, out, summary: report.summary, error: report.error }, null, 2));
  process.exit(report.ok ? 0 : 1);
}
