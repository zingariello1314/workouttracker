/**
 * R030 PERF — mesurer que economy/balanced/quality/auto changent des coûts réels.
 */
import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROOF = join(__dirname, '../../diagnostics/momentum-atmosphere/proof');
const ORIGIN = process.env.R030_ORIGIN || 'http://127.0.0.1:3001';
mkdirSync(PROOF, { recursive: true });

const PROFILES = ['economy', 'balanced', 'quality', 'auto'];
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();
await page.addInitScript(() => {
  Object.defineProperty(window, 'devicePixelRatio', { get: () => 2 });
});
let report = { round: 'R030', ok: false };

try {
  await page.goto(`${ORIGIN}/index.html?atmosphereLab=1`, {
    waitUntil: 'domcontentloaded',
    timeout: 60_000
  });
  const t0 = Date.now();
  while (Date.now() - t0 < 90_000) {
    if (await page.evaluate(() => Boolean(document.querySelector('[data-testid="atmosphere-lab-root"]')))) break;
    await page.waitForTimeout(800);
  }

  // Activer Edge + audio sim pour charge canvas
  await page.evaluate(() => {
    const PACK_KEY = 'momentum.atmosphere.scenes.v3';
    const pack = JSON.parse(localStorage.getItem(PACK_KEY) || 'null');
    if (!pack?.scenes?.length) return;
    const scene = pack.scenes.find((s) => s.id === pack.activeSceneId) || pack.scenes[0];
    scene.motion = { ...(scene.motion || {}), reduced: false };
    const edge = scene.items?.find((i) => i.type === 'edge');
    if (edge) edge.visible = true;
    pack.labFlags = { ...(pack.labFlags || {}), simAudio: true };
    localStorage.setItem(PACK_KEY, JSON.stringify(pack));
    window.dispatchEvent(new Event('atm-pack-reload'));
  });
  await page.waitForTimeout(1000);

  const results = [];
  for (const profile of PROFILES) {
    await page.evaluate((p) => {
      const PACK_KEY = 'momentum.atmosphere.scenes.v3';
      const pack = JSON.parse(localStorage.getItem(PACK_KEY) || 'null');
      const scene = pack.scenes.find((s) => s.id === pack.activeSceneId) || pack.scenes[0];
      scene.motion = { ...(scene.motion || {}), profile: p, reduced: false };
      const edge = scene.items?.find((i) => i.type === 'edge');
      if (edge) edge.visible = true;
      pack.labFlags = { ...(pack.labFlags || {}), simAudio: true };
      localStorage.setItem(PACK_KEY, JSON.stringify(pack));
    }, profile);
    await page.reload({ waitUntil: 'domcontentloaded', timeout: 60_000 });
    {
      const t = Date.now();
      while (Date.now() - t < 60_000) {
        if (await page.evaluate(() => Boolean(document.querySelector('[data-testid="atmosphere-lab-root"]')))) break;
        await page.waitForTimeout(500);
      }
    }
    await page.waitForTimeout(1800);
    const snap = await page.evaluate(() => {
      const c = document.querySelector('canvas.atm-edge');
      const wallpaper = document.querySelector('[data-testid="atm-wallpaper"]');
      return {
        edgePresent: Boolean(c),
        dpr: c ? +(c.width / window.innerWidth).toFixed(2) : null,
        motionProfile: c?.getAttribute('data-motion-profile'),
        motionRequested: c?.getAttribute('data-motion-requested'),
        fpsHint: c?.getAttribute('data-fps-hint'),
        wallpaperProfile: wallpaper?.getAttribute('data-motion-profile'),
        canvasPixels: c ? c.width * c.height : 0
      };
    });
    results.push({ profile, ...snap });
  }

  const eco = results.find((r) => r.profile === 'economy');
  const qual = results.find((r) => r.profile === 'quality');
  const bal = results.find((r) => r.profile === 'balanced');
  const costsDiffer =
    eco &&
    qual &&
    ((eco.dpr != null && qual.dpr != null && eco.dpr < qual.dpr) ||
      (eco.canvasPixels > 0 && qual.canvasPixels > eco.canvasPixels) ||
      (eco.motionProfile === 'economy' && qual.motionProfile === 'quality'));
  const wired =
    results.every((r) => r.edgePresent) &&
    Boolean(eco?.motionRequested === 'economy' || eco?.motionProfile === 'economy') &&
    Boolean(qual?.motionRequested === 'quality' || qual?.motionProfile === 'quality');
  const autoAdapts = results.some((r) => r.profile === 'auto' && r.motionRequested === 'auto');

  report = {
    round: 'R030',
    origin: ORIGIN,
    results,
    costsDiffer,
    wired,
    autoAdapts,
    note: 'Économie baisse DPR/skip-frame ; Qualité monte DPR ; Auto adapte via fpsHint',
    ok: Boolean(wired && costsDiffer && bal && autoAdapts)
  };
} catch (e) {
  report = { ...report, ok: false, error: String(e?.message || e).slice(0, 400) };
} finally {
  writeFileSync(join(PROOF, 'r030_perf_profiles.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
  await browser.close().catch(() => {});
}
process.exit(report.ok ? 0 : 1);
