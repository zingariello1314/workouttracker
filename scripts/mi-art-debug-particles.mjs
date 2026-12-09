import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';

const out = path.join('docs', 'mi-art-v31', 'boards-v2', '_debug-particles.png');
fs.mkdirSync(path.dirname(out), { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage();
const logs = [];
page.on('console', (m) => logs.push(`${m.type()}: ${m.text()}`));
page.on('pageerror', (e) => logs.push(`PAGEERROR: ${e.message}`));

await page.goto('http://127.0.0.1:3001/', { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForTimeout(2500);

const unlock = page.getByRole('button', { name: /Unlock the app/i });
try {
  await unlock.waitFor({ state: 'visible', timeout: 20000 });
  await unlock.click({ timeout: 5000 });
} catch {
  /* ignore */
}

await page.evaluate(() => {
  localStorage.setItem('momentum.activeTab', 'intelligence');
  localStorage.setItem('intelligence.activeSpace', 'lab');
  const key =
    Object.keys(localStorage).find((k) => k.includes('intelligence.ui.v1')) ||
    'momentum.intelligence.ui.v1:anonymous';
  const prefs = {
    labRepresentation: 'flux',
    fluxDebugLayer: 'particles',
    showParticles: true,
    particlePixelSize: 5,
    fluxQuality: 'balanced',
    fluxShape: 'vortex',
    fluxSeed: 1103,
    labDensity: 0.72,
    labBrightness: 0.9,
    labSection: 'appearance',
    trinityHidden: false,
    fluxRenderMode: 'lines',
  };
  localStorage.setItem(key, JSON.stringify(prefs));
  for (const k of Object.keys(localStorage)) {
    if (k.startsWith('momentum.intelligence.trinity')) {
      const c = JSON.parse(localStorage.getItem(k) || '{}');
      localStorage.setItem(k, JSON.stringify({ ...c, hasSeenIntro: true }));
    }
  }
  window.dispatchEvent(
    new CustomEvent('navStorageKeyUpdated', { detail: { key: 'activeTab', value: 'intelligence' } }),
  );
});

await page.reload({ waitUntil: 'domcontentloaded' });
await page.waitForTimeout(3000);
try {
  await page.getByRole('button', { name: /Unlock the app/i }).click({ timeout: 8000 });
} catch {
  /* ignore */
}
await page.waitForTimeout(1500);

await page.evaluate(() => {
  window.dispatchEvent(
    new CustomEvent('navStorageKeyUpdated', { detail: { key: 'activeTab', value: 'intelligence' } }),
  );
  const nav = document.querySelector('[aria-label="Espaces Momentum Intelligence"]');
  [...(nav?.querySelectorAll('button') || [])]
    .find((b) => /Laboratoire/i.test(b.textContent || ''))
    ?.click();
});
await page.waitForTimeout(3000);

const info = await page.evaluate(() => {
  const canvas = document.querySelector('.mi-trinity-visual canvas');
  const layer = document.querySelector('.mi-trinity-visual')?.getAttribute('data-layer');
  const rep = document.querySelector('.mi-trinity-visual')?.getAttribute('data-rep');
  return {
    layer,
    rep,
    build: window.__MI_FLUX_LAST_BUILD__ || null,
    active: window.__MI_ACTIVE_REP_DIAG__ || null,
    hasCanvas: !!canvas,
    canvasSize: canvas ? { w: canvas.width, h: canvas.height } : null,
  };
});

await page.locator('.mi-lab-preview__scene, .mi-trinity-visual').first().screenshot({ path: out });
console.log(JSON.stringify({ info, logs: logs.filter((l) => /error|Error|soft|Instanc|WebGL/i.test(l)).slice(-40) }, null, 2));
await browser.close();
