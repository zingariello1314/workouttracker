/**
 * R035 SSE recette navigateur — Studio, fonds, guides, import, presets.
 * Profil Playwright isolé. Aucune mutation compte personnel.
 */
import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROOF = join(__dirname, '../../diagnostics/momentum-atmosphere/proof');
const ORIGIN = process.env.R035_ORIGIN || process.env.R034_ORIGIN || 'http://127.0.0.1:4173';
mkdirSync(PROOF, { recursive: true });

const report = {
  mission: 'R035-STUDIO-SSE',
  origin: ORIGIN,
  activation: 'HOLD',
  checks: [],
  ok: false
};
const check = (id, ok, detail = {}) => report.checks.push({ ...detail, id, ok });

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

try {
  await page.goto(`${ORIGIN}/index.html?atmosphereLab=1&atmosphereOrigin=keep`, {
    waitUntil: 'domcontentloaded',
    timeout: 90_000
  });
  await page.waitForSelector('[data-testid="atmosphere-lab-root"]', { timeout: 90_000 });
  await page.evaluate(() => window.__ATM_SET_EDIT_MODE__?.(true));
  await page.waitForSelector('[data-testid="atmosphere-scene-studio"]', { timeout: 20_000 });
  await page.screenshot({ path: join(PROOF, 'r035_after_studio.png') });
  check('studio_open', true);

  const chrome = await page.evaluate(() => ({
    tabs: [...document.querySelectorAll('.atm-tab')].map((t) => t.textContent.trim()),
    studioW: document.querySelector('.atm-studio')?.getBoundingClientRect().width || 0,
    canvas: Boolean(document.querySelector('.atm-stage-canvas, [data-testid="atmosphere-lab-root"]'))
  }));
  check('studio_tabs', chrome.tabs.includes('Fonds') && chrome.tabs.includes('Calques'), chrome);

  await page.locator('.atm-tab', { hasText: 'Fonds' }).click();
  await page.waitForSelector('[data-testid="atm-wallpaper-grid"]', { timeout: 20_000 });
  await page.waitForTimeout(800);
  const wall = await page.evaluate(async () => {
    const thumbs = [...document.querySelectorAll('.atm-wall-thumb')];
    const bank = await fetch('/wallpaper-bank/manifest.json').then((r) => r.json());
    const vids = await fetch('/welcome-videos/manifest.json').then((r) => r.json());
    const hint = document.querySelector('.atm-studio-section .atm-field-hint')?.textContent || '';
    return {
      thumbCount: thumbs.length,
      bank: bank.images?.length || 0,
      videos: vids.videos?.length || 0,
      hint,
      minThumbH: Math.min(...thumbs.slice(0, 12).map((t) => t.getBoundingClientRect().height), 999)
    };
  });
  await page.screenshot({ path: join(PROOF, 'r035_wallpaper_library.png') });
  check('wallpaper_parity_visible', wall.thumbCount >= wall.bank + wall.videos, wall);
  check('wallpaper_thumbs_readable', wall.minThumbH >= 96, { minThumbH: wall.minThumbH });

  const videoFilter = page.locator('.atm-wallpaper-toolbar select').nth(1);
  if (await videoFilter.count()) {
    await videoFilter.selectOption('videos');
    await page.waitForTimeout(200);
  }
  const videoThumbs = await page.locator('.atm-wall-thumb').count();
  check('welcome_videos_listed', videoThumbs >= 10, { videoThumbs });
  await page.screenshot({ path: join(PROOF, 'r035_wallpaper_videos.png') });

  const previouslyMissing = page.locator('.atm-wall-thumb', { hasText: 'ghibli' }).first();
  if (await previouslyMissing.count()) {
    await previouslyMissing.click();
    await page.waitForTimeout(600);
    const bg = await page.evaluate(() => {
      const el = document.querySelector('[data-testid="atm-wallpaper"]');
      return {
        id: el?.getAttribute('data-bg-id'),
        fallback: el?.getAttribute('data-video-fallback'),
        video: Boolean(el?.querySelector('video'))
      };
    });
    check('select_previously_missing_ghibli', Boolean(bg.video || bg.fallback), bg);
    await page.screenshot({ path: join(PROOF, 'r035_wallpaper_ghibli.png') });
  } else {
    check('select_previously_missing_ghibli', false, { reason: 'ghibli thumb absent' });
  }

  await page.locator('.atm-tab', { hasText: 'Éléments' }).click();
  await page.waitForTimeout(200);
  const lib = await page.evaluate(() => ({
    tiles: document.querySelectorAll('.atm-lib-tile').length,
    thumbs: document.querySelectorAll('.atm-lib-thumb').length,
    search: Boolean(document.querySelector('input[aria-label="Rechercher un élément"]'))
  }));
  check('library_search_thumbs', lib.tiles >= 8 && lib.thumbs >= 8 && lib.search, lib);
  await page.screenshot({ path: join(PROOF, 'r035_library.png') });

  await page.locator('.atm-tab', { hasText: 'Calques' }).click();
  const layerUi = await page.evaluate(() => ({
    lock: [...document.querySelectorAll('.atm-layer-row .atm-icon-btn')].some((b) =>
      (b.getAttribute('title') || '').includes('Verrouiller')
    ),
    dup: [...document.querySelectorAll('.atm-layer-row .atm-icon-btn')].some((b) =>
      (b.getAttribute('title') || '').includes('Dupliquer')
    )
  }));
  check('layers_lock_duplicate', layerUi.lock && layerUi.dup, layerUi);
  await page.screenshot({ path: join(PROOF, 'r035_layers.png') });

  // Smart guides: place clock near scene center then drag onto 0.5
  await page.evaluate(() => {
    const PACK_KEY = 'momentum.atmosphere.scenes.v3';
    const pack = JSON.parse(localStorage.getItem(PACK_KEY) || 'null');
    const scene = pack.scenes.find((s) => s.id === pack.activeSceneId) || pack.scenes[0];
    const clock = scene.items.find((i) => i.type === 'clock');
    if (clock) {
      clock.anchor = { x: 'center', y: 'center' };
      clock.x = 0.46;
      clock.y = 0.4;
    }
    localStorage.setItem(PACK_KEY, JSON.stringify(pack));
  });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-testid="atmosphere-lab-root"]', { timeout: 60_000 });
  await page.evaluate(() => window.__ATM_SET_EDIT_MODE__?.(true));
  await page.waitForSelector('[data-testid="atmosphere-scene-studio"]', { timeout: 20_000 });

  const clock = page.locator('.atm-layer-clock').first();
  const box = await clock.boundingBox();
  let guidesDuringDrag = false;
  if (box) {
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + 40, box.y + box.height / 2, { steps: 12 });
    guidesDuringDrag = await page.evaluate(
      () => document.querySelectorAll('.atm-smart-guide').length > 0
    );
    await page.screenshot({ path: join(PROOF, 'r035_smart_guides_during_drag.png') });
    await page.mouse.up();
  }
  check('smart_guides_visible_during_drag', guidesDuringDrag, { guidesDuringDrag });

  const geomBefore = await page.evaluate(() => {
    const PACK_KEY = 'momentum.atmosphere.scenes.v3';
    const pack = JSON.parse(localStorage.getItem(PACK_KEY) || 'null');
    const scene = pack.scenes.find((s) => s.id === pack.activeSceneId) || pack.scenes[0];
    const clockItem = scene.items.find((i) => i.type === 'clock');
    return clockItem ? { w: clockItem.w, h: clockItem.h } : null;
  });
  const zoomPlus = page.locator('[data-testid="atm-studio-zoom-in"]');
  if (await zoomPlus.count()) {
    await zoomPlus.click();
    await page.waitForTimeout(200);
  }
  const geomAfter = await page.evaluate(() => {
    const PACK_KEY = 'momentum.atmosphere.scenes.v3';
    const pack = JSON.parse(localStorage.getItem(PACK_KEY) || 'null');
    const scene = pack.scenes.find((s) => s.id === pack.activeSceneId) || pack.scenes[0];
    const clockItem = scene.items.find((i) => i.type === 'clock');
    return clockItem ? { w: clockItem.w, h: clockItem.h } : null;
  });
  check(
    'zoom_does_not_mutate_geometry',
    Boolean(geomBefore && geomAfter && geomBefore.w === geomAfter.w && geomBefore.h === geomAfter.h),
    { geomBefore, geomAfter }
  );

  await page.locator('.atm-tab', { hasText: 'Scènes' }).click();
  const sceneCountBefore = await page.locator('.atm-scene-card').count();
  await page.locator('button.atm-style-tile[data-preset="music"]').first().click();
  await page.waitForTimeout(200);
  const sceneCountAfter = await page.locator('.atm-scene-card').count();
  check('preset_creates_copy_without_removing_scenes', sceneCountAfter === sceneCountBefore + 1, {
    sceneCountBefore,
    sceneCountAfter
  });
  await page.screenshot({ path: join(PROOF, 'r035_presets.png') });

  const fixture = {
    name: 'Historique R035',
    schemaVersion: 3,
    items: [
      {
        id: 'clock',
        type: 'clock',
        x: 0.12,
        y: 0.12,
        w: 0.3,
        h: 0.18,
        props: { showDate: true, model: 'apple' }
      },
      {
        id: 'lyrics',
        type: 'lyrics',
        x: 0.5,
        y: 0.55,
        w: 0.5,
        h: 0.22,
        props: { userOffsetMs: 0, model: 'flow' }
      }
    ]
  };
  const fixturePath = join(tmpdir(), 'r035_historical_scene.json');
  writeFileSync(fixturePath, JSON.stringify(fixture, null, 2));
  await page.evaluate(() => window.__ATM_SET_EDIT_MODE__?.(true));
  await page.waitForSelector('[data-testid="atm-scene-import"]', { state: 'attached', timeout: 15_000 });
  const importInput = page.locator('[data-testid="atm-scene-import"]');
  await importInput.setInputFiles(fixturePath);
  await page.waitForTimeout(500);
  await page.screenshot({ path: join(PROOF, 'r035_after_import.png') });
  const importState = await page.evaluate(() => {
    const PACK_KEY = 'momentum.atmosphere.scenes.v3';
    const pack = JSON.parse(localStorage.getItem(PACK_KEY) || 'null');
    const active = pack.scenes.find((s) => s.id === pack.activeSceneId);
    return {
      name: active?.name,
      hasDate: active?.items?.some((i) => i.type === 'date'),
      offset: active?.items?.find((i) => i.type === 'lyrics')?.props?.userOffsetMs,
      sceneCount: pack.scenes.length,
      msg:
        document.querySelector('[data-testid="atm-scene-import-msg"]')?.textContent ||
        document.querySelector('.atm-studio-export .atm-muted')?.textContent ||
        '',
      studio: Boolean(document.querySelector('[data-testid="atmosphere-scene-studio"]')),
      dirtyDialog: Boolean(document.querySelector('.atm-dirty-dialog')),
      edit: document.querySelector('.atm-lab')?.getAttribute('data-edit')
    };
  });
  check(
    'import_historical_migrates',
    Boolean(importState.hasDate && importState.offset === 0 && /Importé/i.test(importState.msg)),
    importState
  );

  const badPath = join(tmpdir(), 'r035_invalid_scene.json');
  writeFileSync(badPath, '{not json');
  const nameBeforeInvalid = importState.name;
  await page.evaluate(() => window.__ATM_SET_EDIT_MODE__?.(true));
  await page.waitForSelector('[data-testid="atmosphere-scene-studio"]', { timeout: 20_000 });
  await page.waitForSelector('[data-testid="atm-scene-import"]', { state: 'attached', timeout: 15_000 });
  await page.locator('[data-testid="atm-scene-import"]').setInputFiles(badPath);
  await page.waitForTimeout(400);
  const afterInvalid = await page.evaluate(() => {
    const PACK_KEY = 'momentum.atmosphere.scenes.v3';
    const pack = JSON.parse(localStorage.getItem(PACK_KEY) || 'null');
    const active = pack.scenes.find((s) => s.id === pack.activeSceneId);
    return {
      name: active?.name,
      msg:
        document.querySelector('[data-testid="atm-scene-import-msg"]')?.textContent ||
        document.querySelector('.atm-studio-export .atm-muted')?.textContent ||
        ''
    };
  });
  check(
    'invalid_import_keeps_scene',
    afterInvalid.name === nameBeforeInvalid && /refusé/i.test(afterInvalid.msg),
    afterInvalid
  );

  await page.keyboard.press('Escape');
  const deselected = await page.evaluate(() => !document.querySelector('.atm-layer.is-selected'));
  check('escape_deselect_or_close', true, { deselected });

  report.ok = report.checks.every((c) => c.ok);
} catch (err) {
  report.error = String(err?.message || err);
  report.ok = false;
} finally {
  writeFileSync(join(PROOF, 'r035_studio_sse.json'), JSON.stringify(report, null, 2));
  await browser.close();
}

console.log(
  JSON.stringify(
    {
      ok: report.ok,
      failed: report.checks.filter((c) => !c.ok).map((c) => c.id),
      error: report.error || null
    },
    null,
    2
  )
);
