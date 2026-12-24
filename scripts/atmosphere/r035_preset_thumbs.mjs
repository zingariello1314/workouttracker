/**
 * R035 — miniatures de presets/compositions capturées depuis le moteur de rendu (stage).
 */
import { chromium } from '@playwright/test';
import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROOF = join(__dirname, '../../diagnostics/momentum-atmosphere/proof');
const THUMBS = join(__dirname, '../../public/atmosphere/preset-thumbs');
const ORIGIN = process.env.R035_ORIGIN || 'http://127.0.0.1:4173';
mkdirSync(PROOF, { recursive: true });
mkdirSync(THUMBS, { recursive: true });

const PRESETS = ['ambient', 'music', 'lyrics-focus', 'cover-focus', 'training', 'analytics', 'custom'];
const COMPOSITIONS = ['nocturne', 'cinema', 'album-gallery', 'lyrics-focus', 'midnight-vinyl', 'ambient-room', 'hifi-lounge'];

const report = { mission: 'R035-PRESET-THUMBS', captures: [], ok: false };
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

try {
  await page.goto(`${ORIGIN}/index.html?atmosphereLab=1&atmosphereOrigin=keep`, {
    waitUntil: 'domcontentloaded',
    timeout: 90_000
  });
  await page.waitForSelector('[data-testid="atmosphere-lab-root"]', { timeout: 90_000 });

  for (const preset of PRESETS) {
    await page.evaluate(() => window.__ATM_SET_EDIT_MODE__?.(true));
    await page.waitForSelector('[data-testid="atmosphere-scene-studio"]', { timeout: 20_000 });
    await page.locator('.atm-tab', { hasText: 'Scènes' }).click();
    await page.locator(`button.atm-style-tile[data-preset="${preset}"]`).first().click();
    await page.waitForTimeout(250);
    const saveBtn = page.locator('footer.atm-studio-foot button', { hasText: /^Enregistrer$/ });
    if ((await saveBtn.count()) && (await saveBtn.isEnabled())) await saveBtn.click();
    await page.evaluate(() => window.__ATM_SET_EDIT_MODE__?.(false));
    await page.waitForTimeout(1400);
    const dest = join(THUMBS, `preset-${preset}.png`);
    const stage = page.locator('.atm-stage-canvas').first();
    if (await stage.count()) await stage.screenshot({ path: dest });
    else await page.screenshot({ path: dest });
    copyFileSync(dest, join(PROOF, `r035_thumb_preset_${preset}.png`));
    report.captures.push({ kind: 'preset', id: preset, dest });
  }

  for (const id of COMPOSITIONS) {
    await page.evaluate(() => window.__ATM_SET_EDIT_MODE__?.(true));
    await page.waitForSelector('[data-testid="atmosphere-scene-studio"]', { timeout: 20_000 });
    await page.locator('.atm-tab', { hasText: 'Scènes' }).click();
    await page.locator(`.atm-style-tile[data-composition="${id}"]`).click();
    await page.waitForTimeout(250);
    const saveBtn = page.locator('footer.atm-studio-foot button', { hasText: /^Enregistrer$/ });
    if ((await saveBtn.count()) && (await saveBtn.isEnabled())) await saveBtn.click();
    await page.evaluate(() => window.__ATM_SET_EDIT_MODE__?.(false));
    await page.waitForTimeout(1400);
    const dest = join(THUMBS, `comp-${id}.png`);
    const stage = page.locator('.atm-stage-canvas').first();
    if (await stage.count()) await stage.screenshot({ path: dest });
    else await page.screenshot({ path: dest });
    copyFileSync(dest, join(PROOF, `r035_thumb_composition_${id}.png`));
    report.captures.push({ kind: 'composition', id, dest });
  }

  report.ok = report.captures.length === PRESETS.length + COMPOSITIONS.length;
} catch (err) {
  report.error = String(err?.message || err);
  report.ok = false;
} finally {
  writeFileSync(join(PROOF, 'r035_preset_thumbs.json'), JSON.stringify(report, null, 2));
  await browser.close();
}

console.log(JSON.stringify({ ok: report.ok, n: report.captures.length, error: report.error || null }, null, 2));
