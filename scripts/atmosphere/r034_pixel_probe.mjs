/**
 * R034 diagnostic court — lecture pixels Edge (GL + screenshot composé).
 */
import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROOF = join(__dirname, '../../diagnostics/momentum-atmosphere/proof');
const ORIGIN = 'http://127.0.0.1:4173';
mkdirSync(PROOF, { recursive: true });

const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--autoplay-policy=no-user-gesture-required', '--disable-dev-shm-usage']
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
await page.goto(`${ORIGIN}/index.html?atmosphereLab=1&atmosphereOrigin=keep`, {
  waitUntil: 'domcontentloaded',
  timeout: 90_000
});
await page.waitForSelector('[data-testid="atmosphere-lab-root"]', { timeout: 90_000 });

await page.evaluate(() => {
  const PACK_KEY = 'momentum.atmosphere.scenes.v3';
  const pack = JSON.parse(localStorage.getItem(PACK_KEY) || 'null');
  const scene = pack.scenes.find((s) => s.id === pack.activeSceneId) || pack.scenes[0];
  scene.motion = { profile: 'balanced', reduced: false };
  scene.background = { mode: 'fixed', type: 'color', color: '#f2efe6' };
  for (const it of scene.items) {
    if (it.type !== 'edge') it.visible = false;
  }
  let edge = scene.items.find((i) => i.type === 'edge');
  if (!edge) {
    edge = { id: 'r034-e', type: 'edge', visible: true, x: 0, y: 0, w: 1, h: 1, props: {} };
    scene.items.push(edge);
  }
  edge.visible = true;
  edge.props = {
    style: 'ambient',
    intensity: 0.85,
    depth: 0.55,
    width: 56,
    diffusion: 0.5,
    musicalSensitivity: 0,
    geometryMode: 'scene-perimeter',
    layerPlacement: 'front',
    zoneMask: 'full'
  };
  localStorage.setItem(PACK_KEY, JSON.stringify(pack));
});
await page.reload({ waitUntil: 'domcontentloaded' });
await page.waitForSelector('[data-testid="atm-edge-canvas"]', { timeout: 60_000 });
await page.waitForTimeout(1500);

const probe = await page.evaluate(async () => {
  const c = document.querySelector('[data-testid="atm-edge-canvas"]');
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  const gl = c.getContext('webgl2');
  const w = c.width;
  const h = c.height;
  const pick = (x, y) => {
    const pix = new Uint8Array(4);
    gl.readPixels(Math.floor(x), Math.floor(h - 1 - y), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pix);
    return { r: pix[0], g: pix[1], b: pix[2], a: pix[3], x: Math.floor(x), y: Math.floor(y) };
  };
  const attrs = gl.getContextAttributes();
  const samples = [];
  // grille périphérique
  for (let i = 0; i <= 8; i += 1) {
    const t = i / 8;
    samples.push({ zone: 'top', ...pick(t * (w - 1), 8) });
    samples.push({ zone: 'bot', ...pick(t * (w - 1), h - 9) });
    samples.push({ zone: 'left', ...pick(8, t * (h - 1)) });
    samples.push({ zone: 'right', ...pick(w - 9, t * (h - 1)) });
  }
  samples.push({ zone: 'center', ...pick(w / 2, h / 2) });
  samples.push({ zone: 'near-top-24', ...pick(w / 2, 24) });
  samples.push({ zone: 'near-top-48', ...pick(w / 2, 48) });
  const rgbPos = samples.filter((s) => s.r + s.g + s.b > 6);
  const aPos = samples.filter((s) => s.a > 4);
  const blackA = samples.filter((s) => s.a > 4 && s.r + s.g + s.b <= 2);
  return {
    backend: c.dataset.backend,
    pipeline: c.dataset.pipeline,
    silence: c.dataset.silence,
    level: c.dataset.level,
    w,
    h,
    attrs,
    rgbPositive: rgbPos.length,
    alphaPositive: aPos.length,
    blackWithAlpha: blackA.length,
    samples
  };
});

const shotPath = join(PROOF, 'r034_pixel_probe_canvas.png');
await page.locator('[data-testid="atm-edge-canvas"]').screenshot({ path: shotPath });
const fullPath = join(PROOF, 'r034_pixel_probe_full.png');
await page.screenshot({ path: fullPath });

writeFileSync(join(PROOF, 'r034_pixel_probe.json'), JSON.stringify({ probe, shotPath, fullPath }, null, 2));
console.log(
  JSON.stringify(
    {
      rgbPositive: probe.rgbPositive,
      alphaPositive: probe.alphaPositive,
      blackWithAlpha: probe.blackWithAlpha,
      pipeline: probe.pipeline,
      silence: probe.silence,
      attrs: probe.attrs,
      nearTop24: probe.samples.find((s) => s.zone === 'near-top-24'),
      center: probe.samples.find((s) => s.zone === 'center')
    },
    null,
    2
  )
);
await browser.close();
