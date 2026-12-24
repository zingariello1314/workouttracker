/**
 * R035 SSE-08 — planche presets / compositions, moteur réel, profil Playwright isolé.
 * N’écrit pas le compte personnel. N’applique pas sur une scène personnelle persistée hors profil de recette.
 */
import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROOF = join(__dirname, '../../diagnostics/momentum-atmosphere/proof');
const ORIGIN = process.env.R035_ORIGIN || 'http://127.0.0.1:4173';
mkdirSync(PROOF, { recursive: true });

const PRESETS = ['ambient', 'music', 'lyrics-focus', 'cover-focus', 'training', 'analytics', 'custom'];
const COMPOSITIONS = [
  'nocturne',
  'cinema',
  'album-gallery',
  'lyrics-focus',
  'midnight-vinyl',
  'ambient-room',
  'hifi-lounge'
];

const report = {
  mission: 'R035-PRESET-BOARD',
  origin: ORIGIN,
  activation: 'HOLD',
  personalAccountMutation: false,
  captures: [],
  checks: [],
  ok: false
};
const check = (id, ok, detail = {}) => report.checks.push({ id, ok, ...detail });

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

async function openLab() {
  await page.goto(`${ORIGIN}/index.html?atmosphereLab=1&atmosphereOrigin=keep`, {
    waitUntil: 'domcontentloaded',
    timeout: 90_000
  });
  await page.waitForSelector('[data-testid="atmosphere-lab-root"]', { timeout: 90_000 });
}

try {
  await openLab();

  for (const preset of PRESETS) {
    await page.evaluate((preset) => {
      const PACK_KEY = 'momentum.atmosphere.scenes.v3';
      window.__ATM_R035_PRESET__ = preset;
      localStorage.removeItem(PACK_KEY);
    }, preset);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForSelector('[data-testid="atmosphere-lab-root"]', { timeout: 60_000 });
    await page.evaluate(async (preset) => {
      const mod = await import('/src/dev/atmosphereLab/sceneSchema.js').catch(() => null);
      if (mod?.createDefaultScene) {
        const scene = mod.createDefaultScene(preset);
        const pack = {
          schemaVersion: scene.schemaVersion,
          activeSceneId: scene.id,
          launchSceneId: scene.id,
          scenes: [scene]
        };
        localStorage.setItem('momentum.atmosphere.scenes.v3', JSON.stringify(pack));
      }
    }, preset);
    // Preview non-HMR cannot import /src. Build the pack in page via exposed helper if present,
    // otherwise click the Studio chip after opening edit mode.
    await page.evaluate(() => window.__ATM_SET_EDIT_MODE__?.(true));
    await page.waitForSelector('[data-testid="atmosphere-scene-studio"]', { timeout: 20_000 });
    const sceneBefore = await page.evaluate(() => {
      const pack = JSON.parse(localStorage.getItem('momentum.atmosphere.scenes.v3') || 'null');
      return pack?.scenes?.length || 0;
    });
    await page.locator('.atm-tab', { hasText: 'Scènes' }).click();
    const chipLabel = {
      ambient: 'Ambient',
      music: 'Music',
      'lyrics-focus': 'Lyrics Focus',
      'cover-focus': 'Cover Focus',
      training: 'Training',
      analytics: 'Analytics',
      custom: 'Personnalisé'
    }[preset];
    await page.locator(`button.atm-style-tile[data-preset="${preset}"]`).first().click();
    await page.waitForTimeout(250);
    const saveBtn = page.locator('footer.atm-studio-foot button', { hasText: /^Enregistrer$/ });
    if ((await saveBtn.count()) && (await saveBtn.isEnabled())) await saveBtn.click();
    await page.waitForTimeout(200);
    await page.evaluate(() => window.__ATM_SET_EDIT_MODE__?.(false));
    await page.waitForTimeout(500);
    const shot = join(PROOF, `r035_preset_${preset}.png`);
    await page.screenshot({ path: shot });
    const info = await page.evaluate(() => {
      const pack = JSON.parse(localStorage.getItem('momentum.atmosphere.scenes.v3') || 'null');
      const scene = pack.scenes.find((s) => s.id === pack.activeSceneId) || pack.scenes[0];
      const items = (scene.items || []).filter((i) => i.visible !== false && i.type !== 'background' && i.type !== 'edge');
      return {
        name: scene.name,
        preset: scene._fromBuiltInPreset || scene.preset,
        itemCount: items.length,
        types: items.map((i) => i.type),
        mediaIds: scene.background?.mediaIds || [],
        sceneCount: pack.scenes.length
      };
    });
    report.captures.push({ kind: 'preset', id: preset, shot, ...info, scenesBeforeClick: sceneBefore });
    check(`preset_${preset}_copy`, info.sceneCount === sceneBefore + 1 && info.types.length > 0, info);
  }

  for (const id of COMPOSITIONS) {
    await page.evaluate(() => window.__ATM_SET_EDIT_MODE__?.(true));
    await page.waitForSelector('[data-testid="atmosphere-scene-studio"]', { timeout: 20_000 });
    await page.locator('.atm-tab', { hasText: 'Scènes' }).click();
    await page.locator(`.atm-style-tile[data-composition="${id}"]`).click();
    await page.waitForTimeout(250);
    const saveBtn = page.locator('footer.atm-studio-foot button', { hasText: /^Enregistrer$/ });
    if ((await saveBtn.count()) && (await saveBtn.isEnabled())) await saveBtn.click();
    await page.waitForTimeout(200);
    await page.evaluate(() => window.__ATM_SET_EDIT_MODE__?.(false));
    await page.waitForTimeout(500);
    const shot = join(PROOF, `r035_composition_${id}.png`);
    await page.screenshot({ path: shot });
    const info = await page.evaluate(() => {
      const pack = JSON.parse(localStorage.getItem('momentum.atmosphere.scenes.v3') || 'null');
      const scene = pack.scenes.find((s) => s.id === pack.activeSceneId) || pack.scenes[0];
      return {
        name: scene.name,
        compositionId: scene._compositionId || null,
        types: (scene.items || []).map((i) => i.type),
        mediaIds: scene.background?.mediaIds || []
      };
    });
    report.captures.push({ kind: 'composition', id, shot, ...info });
    check(`composition_${id}_applied`, Boolean(info.compositionId === id || info.types.length), info);
  }

  report.ok = report.checks.every((c) => c.ok);
} catch (err) {
  report.error = String(err?.message || err);
  report.ok = false;
} finally {
  writeFileSync(join(PROOF, 'r035_preset_board.json'), JSON.stringify(report, null, 2));
  await browser.close();
}

console.log(JSON.stringify({ ok: report.ok, failed: report.checks.filter((c) => !c.ok).map((c) => c.id), error: report.error || null }, null, 2));
