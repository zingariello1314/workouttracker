/**
 * R035 — inspecteurs, import persisté, collisions ignorées, resize, clavier, fonds indépendants.
 * Profil Playwright isolé. Aucune mutation compte personnel.
 */
import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROOF = join(__dirname, '../../diagnostics/momentum-atmosphere/proof');
const ORIGIN = process.env.R035_ORIGIN || 'http://127.0.0.1:4173';
mkdirSync(PROOF, { recursive: true });

const report = { mission: 'R035-STUDIO-REST', origin: ORIGIN, activation: 'HOLD', checks: [], ok: false };
const check = (id, ok, detail = {}) => report.checks.push({ id, ok, ...detail });
async function persistStudio(page) {
  const saveBtn = page.locator('footer.atm-studio-foot button', { hasText: /^Enregistrer$/ });
  if ((await saveBtn.count()) && (await saveBtn.isEnabled())) {
    await saveBtn.click();
  }
  await page.waitForTimeout(250);
}

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

try {
  await page.goto(`${ORIGIN}/index.html?atmosphereLab=1&atmosphereOrigin=keep`, {
    waitUntil: 'domcontentloaded',
    timeout: 90_000
  });
  await page.waitForSelector('[data-testid="atmosphere-lab-root"]', { timeout: 90_000 });
  await page.evaluate(() => window.__ATM_SET_EDIT_MODE__?.(true));
  await page.waitForSelector('[data-testid="atmosphere-scene-studio"]');

  await page.locator('.atm-tab', { hasText: 'Calques' }).click();
  await page.locator('.atm-layer-row', { hasText: 'Lecteur' }).locator('.atm-layer-select').click();
  await page.waitForTimeout(200);
  const inspectOpen = await page.evaluate(() =>
    [...document.querySelectorAll('.atm-tab')].some((t) => t.textContent.trim() === 'Inspecteur' && t.getAttribute('data-on') === '1')
  );
  check('contextual_inspect_on_select', inspectOpen, { inspectOpen });
  await page.screenshot({ path: join(PROOF, 'r035_inspect_clock.png') });

  const clockFont = page.locator('[data-testid="atm-clock-font"]');
  if (await clockFont.count()) {
    await clockFont.selectOption({ index: 1 });
  }

  const ySlider = page.locator('.atm-inspect-section', { hasText: 'Position et dimensions' }).locator('input[type="range"]').nth(1);
  if (await ySlider.count()) {
    await ySlider.fill('55');
    await page.waitForTimeout(200);
  }
  const resizeHandle = page.locator('[data-item-id="player"] .atm-handle-se').first();
  await persistStudio(page);
  const beforeGeom = await page.evaluate(() => {
    const pack = JSON.parse(localStorage.getItem('momentum.atmosphere.scenes.v3') || 'null');
    const scene = pack.scenes.find((s) => s.id === pack.activeSceneId) || pack.scenes[0];
    const it = scene.items.find((i) => i.type === 'player');
    return it ? { id: it.id, w: it.w, h: it.h, type: it.type } : null;
  });
  const handleBox = await resizeHandle.boundingBox();
  if (handleBox) {
    await page.evaluate(() => {
      const handle = document.querySelector('[data-item-id="player"] .atm-handle-se');
      const r = handle.getBoundingClientRect();
      const sx = r.x + r.width / 2;
      const sy = r.y + r.height / 2;
      const opts = (x, y, buttons = 1) => ({
        bubbles: true,
        cancelable: true,
        clientX: x,
        clientY: y,
        pointerId: 1,
        pointerType: 'mouse',
        button: 0,
        buttons
      });
      handle.dispatchEvent(new PointerEvent('pointerdown', opts(sx, sy)));
      for (let i = 1; i <= 8; i += 1) {
        window.dispatchEvent(new PointerEvent('pointermove', opts(sx + i * 8, sy + i * 4)));
      }
      window.dispatchEvent(new PointerEvent('pointerup', opts(sx + 64, sy + 32, 0)));
    });
    await page.waitForTimeout(250);
  }
  await persistStudio(page);
  const afterGeom = await page.evaluate(() => {
    const pack = JSON.parse(localStorage.getItem('momentum.atmosphere.scenes.v3') || 'null');
    const scene = pack.scenes.find((s) => s.id === pack.activeSceneId) || pack.scenes[0];
    const it = scene.items.find((i) => i.type === 'player');
    return it ? { id: it.id, w: it.w, h: it.h, type: it.type } : null;
  });
  await page.screenshot({ path: join(PROOF, 'r035_resize.png') });
  const resized = Boolean(
    beforeGeom &&
      afterGeom &&
      (Math.abs(afterGeom.w - beforeGeom.w) > 0.005 || Math.abs(afterGeom.h - beforeGeom.h) > 0.005)
  );
  check('resize_changes_geometry', resized, {
    beforeGeom,
    afterGeom,
    handle: Boolean(await resizeHandle.count()),
    handleBox
  });

  await page.evaluate(() => {
    const PACK_KEY = 'momentum.atmosphere.scenes.v3';
    const pack = JSON.parse(localStorage.getItem(PACK_KEY) || 'null');
    const scene = pack.scenes.find((s) => s.id === pack.activeSceneId) || pack.scenes[0];
    const clock = scene.items.find((i) => i.type === 'clock');
    const date = scene.items.find((i) => i.type === 'date');
    if (clock && date) {
      date.x = clock.x;
      date.y = clock.y;
      date.w = clock.w;
      date.h = clock.h;
      date.anchor = clock.anchor || { x: 'left', y: 'top' };
    }
    localStorage.setItem(PACK_KEY, JSON.stringify(pack));
  });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-testid="atmosphere-lab-root"]');
  await page.evaluate(() => window.__ATM_SET_EDIT_MODE__?.(true));
  await page.waitForSelector('[data-testid="atmosphere-scene-studio"]');
  const ignoreBtn = page.locator('.atm-collision-row .atm-chip', { hasText: 'Ignorer' }).first();
  let ignorePersisted = false;
  if (await ignoreBtn.count()) {
    await page.locator('.atm-collision-row .atm-chip', { hasText: 'Ignorer' }).first().click();
    await page.waitForTimeout(400);
    await persistStudio(page);
    await page.waitForTimeout(300);
    const ignored = await page.evaluate(() => {
      const pack = JSON.parse(localStorage.getItem('momentum.atmosphere.scenes.v3') || 'null');
      const scene = pack.scenes.find((s) => s.id === pack.activeSceneId) || pack.scenes[0];
      return scene.ignoredCollisionPairs || [];
    });
    await page.locator('[data-testid="atm-studio-close"]').click();
    await page.waitForTimeout(200);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForSelector('[data-testid="atmosphere-lab-root"]');
    const ignoredAfter = await page.evaluate(() => {
      const pack = JSON.parse(localStorage.getItem('momentum.atmosphere.scenes.v3') || 'null');
      const scene = pack.scenes.find((s) => s.id === pack.activeSceneId) || pack.scenes[0];
      return scene.ignoredCollisionPairs || [];
    });
    ignorePersisted = ignored.length > 0 && ignoredAfter.length === ignored.length;
    check('collision_ignore_persisted', ignorePersisted, { ignored, ignoredAfter });
    await page.evaluate(() => window.__ATM_SET_EDIT_MODE__?.(true));
  } else {
    check('collision_ignore_persisted', false, { note: 'chevauchement forcé mais bouton Ignorer absent' });
  }

  const fixture = {
    name: 'Historique R035 persist',
    schemaVersion: 3,
    items: [
      { id: 'clock', type: 'clock', x: 0.12, y: 0.12, w: 0.3, h: 0.18, props: { showDate: true, model: 'apple' } },
      { id: 'lyrics', type: 'lyrics', x: 0.5, y: 0.55, w: 0.5, h: 0.22, props: { userOffsetMs: 0, model: 'flow' } }
    ]
  };
  const fixturePath = join(tmpdir(), 'r035_historical_scene_persist.json');
  writeFileSync(fixturePath, JSON.stringify(fixture, null, 2));
  await page.waitForSelector('[data-testid="atmosphere-scene-studio"]');
  await page.locator('.atm-tab', { hasText: 'Scènes' }).click();
  await page.locator('[data-testid="atm-scene-import"]').setInputFiles(fixturePath);
  await page.waitForTimeout(400);
  await persistStudio(page);
  const afterImport = await page.evaluate(() => {
    const pack = JSON.parse(localStorage.getItem('momentum.atmosphere.scenes.v3') || 'null');
    const active = pack.scenes.find((s) => s.id === pack.activeSceneId);
    return {
      name: active?.name,
      offset: active?.items?.find((i) => i.type === 'lyrics')?.props?.userOffsetMs,
      hasDate: active?.items?.some((i) => i.type === 'date')
    };
  });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-testid="atmosphere-lab-root"]');
  const afterReload = await page.evaluate(() => {
    const pack = JSON.parse(localStorage.getItem('momentum.atmosphere.scenes.v3') || 'null');
    const active = pack.scenes.find((s) => s.id === pack.activeSceneId);
    return {
      name: active?.name,
      offset: active?.items?.find((i) => i.type === 'lyrics')?.props?.userOffsetMs,
      hasDate: active?.items?.some((i) => i.type === 'date')
    };
  });
  check(
    'import_persist_reload',
    afterReload.hasDate && afterReload.offset === 0 && afterReload.name === afterImport.name,
    { afterImport, afterReload }
  );

  await page.evaluate(() => window.__ATM_SET_EDIT_MODE__?.(true));
  await page.locator('.atm-tab', { hasText: 'Fonds' }).click();
  await page.waitForSelector('[data-testid="atm-wallpaper-grid"]');
  const appearance = await page.evaluate(() =>
    /apparence du fond/i.test(document.body.innerText || '')
  );
  check('wallpaper_appearance_controls', appearance, { appearance });
  const beforeBg = await page.evaluate(() => document.querySelector('[data-testid="atm-wallpaper"]')?.getAttribute('data-bg-id'));
  await page.locator('.atm-wall-thumb').nth(3).click();
  await page.waitForTimeout(300);
  await page.locator('summary', { hasText: /Apparence du fond/i }).click();
  const blurInput = page.locator('label.atm-field', { hasText: 'Flou' }).locator('input');
  if (await blurInput.count()) {
    await blurInput.fill('0');
  }
  const afterBg = await page.evaluate(() => {
    const el = document.querySelector('[data-testid="atm-wallpaper"]');
    return {
      id: el?.getAttribute('data-bg-id'),
      blur: el?.getAttribute('data-bg-blur'),
      fit: el?.getAttribute('data-bg-fit')
    };
  });
  check('wallpaper_select_changes_scene_only', Boolean(afterBg.id && afterBg.id !== beforeBg), {
    beforeBg,
    afterBg
  });
  await page.screenshot({ path: join(PROOF, 'r035_wallpaper_appearance.png') });

  await page.keyboard.press('Tab');
  const focusVisible = await page.evaluate(() => {
    const el = document.activeElement;
    return { tag: el?.tagName, className: el?.className || '', text: el?.textContent?.slice(0, 40) || '' };
  });
  check('keyboard_tab_moves_focus', Boolean(focusVisible.tag && focusVisible.tag !== 'BODY'), focusVisible);

  await page.locator('.atm-tab', { hasText: 'Paroles' }).click();
  await page.screenshot({ path: join(PROOF, 'r035_tab_paroles.png') });
  await page.locator('.atm-tab', { hasText: 'Inspecteur' }).click();
  await page.screenshot({ path: join(PROOF, 'r035_tab_inspecteur.png') });

  report.ok = report.checks.every((c) => c.ok);
} catch (err) {
  report.error = String(err?.message || err);
  report.ok = false;
} finally {
  writeFileSync(join(PROOF, 'r035_studio_rest.json'), JSON.stringify(report, null, 2));
  await browser.close();
}

console.log(JSON.stringify({ ok: report.ok, failed: report.checks.filter((c) => !c.ok).map((c) => c.id), error: report.error || null }, null, 2));
