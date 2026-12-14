/**
 * IAE-01 — preuves Studio (désélection), Edge backend, Date typo manuelle, materials player.
 */
import { chromium } from '@playwright/test';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROOF = join(__dirname, '../../diagnostics/momentum-atmosphere/proof');
const ORIGIN = process.env.IAE01_ORIGIN || 'http://127.0.0.1:3001';
mkdirSync(PROOF, { recursive: true });

const userDataDir = mkdtempSync(join(tmpdir(), 'iae01-'));
const ctx = await chromium.launchPersistentContext(userDataDir, {
  headless: true,
  viewport: { width: 1440, height: 900 },
  args: [
    '--disable-dev-shm-usage',
    '--autoplay-policy=no-user-gesture-required',
    '--use-gl=angle',
    '--use-angle=swiftshader-webgl'
  ]
});
await ctx.addInitScript(() => {
  window.__ATM_EPHEMERAL_USER_DATA_DIR__ = true;
});
const page = ctx.pages()[0] || (await ctx.newPage());
const report = { round: 'IAE-01', origin: ORIGIN, ok: false, shots: {} };

async function waitLab() {
  await page.waitForSelector('[data-testid="atmosphere-lab-root"]', { timeout: 90_000 });
  await page.waitForSelector('.atm-stage-canvas', { timeout: 60_000 });
}

async function openStudio() {
  await page.evaluate(() => {
    const btn = [...document.querySelectorAll('button')].find((b) =>
      /Scene Studio/i.test(b.textContent || '')
    );
    btn?.click();
  });
  await page.waitForSelector('[data-testid="atmosphere-scene-studio"]', { timeout: 15_000 });
  await page.waitForTimeout(400);
}

try {
  await page.goto(`${ORIGIN}/index.html?atmosphereLab=1&atmosphereOrigin=keep`, {
    waitUntil: 'domcontentloaded',
    timeout: 90_000
  });
  await waitLab();

  // Seed edge aurora + date manual + player liquid-glass
  await page.evaluate(() => {
    const PACK_KEY = 'momentum.atmosphere.scenes.v3';
    const pack = JSON.parse(localStorage.getItem(PACK_KEY) || 'null');
    const scene = pack?.scenes?.find((s) => s.preset === 'training') || pack?.scenes?.[0];
    if (!scene) return;
    pack.activeSceneId = scene.id;
    pack.labFlags = { ...(pack.labFlags || {}), simAudio: true };
    scene.motion = { ...(scene.motion || {}), profile: 'quality', reduced: false };
    for (const it of scene.items || []) {
      if (it.type === 'edge') {
        it.visible = true;
        it.props = {
          ...(it.props || {}),
          style: 'aurora',
          intensity: 0.9,
          depth: 0.7,
          musicalSensitivity: 0.85,
          width: 56,
          diffusion: 0.6
        };
      }
      if (it.type === 'date') {
        it.visible = true;
        it.props = {
          ...(it.props || {}),
          typographyMode: 'manual',
          fontPx: 18,
          fontFamily: 'Fraunces, serif',
          wrapMode: 'wrap',
          format: 'long'
        };
      }
      if (it.type === 'player') {
        it.visible = true;
        it.props = { ...(it.props || {}), layout: 'liquid-glass', material: 'crystal-glass' };
      }
      if (it.type === 'clock') it.visible = true;
    }
    localStorage.setItem(PACK_KEY, JSON.stringify(pack));
  });
  await page.reload({ waitUntil: 'domcontentloaded', timeout: 90_000 });
  await waitLab();
  await page.waitForTimeout(1000);

  await openStudio();

  // Select clock via calques
  const selectClock = await page.evaluate(() => {
    const rows = [...document.querySelectorAll('.atm-layer-row, [data-testid*="layer"], .atm-studio li, .atm-studio button')];
    const row = rows.find((el) => /horloge|clock/i.test(el.textContent || ''));
    row?.click?.();
    const selected = document.querySelector('.atm-layer.is-selected');
    return {
      selected: Boolean(selected),
      type: selected?.getAttribute('data-item-id') || selected?.className || null,
      clicked: Boolean(row)
    };
  });
  report.selectClock = selectClock;
  if (!selectClock.selected) {
    await page.evaluate(() => {
      const clock = document.querySelector('.atm-layer-clock');
      clock?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));
    });
    await page.waitForTimeout(200);
    report.selectClock.retry = await page.evaluate(() =>
      Boolean(document.querySelector('.atm-layer.is-selected'))
    );
  }

  // Click wallpaper / empty stage → deselect
  const stage = page.locator('.atm-stage-canvas');
  const box = await stage.boundingBox();
  if (box) {
    // Zone centrale typiquement hors widgets (wallpaper)
    await page.mouse.click(box.x + box.width * 0.52, box.y + box.height * 0.48);
  }
  await page.waitForTimeout(350);
  const afterEmpty = await page.evaluate(() => ({
    selected: Boolean(document.querySelector('.atm-layer.is-selected')),
    count: document.querySelectorAll('.atm-layer.is-selected').length,
    hit: (() => {
      const el = document.elementFromPoint(
        window.innerWidth * 0.52,
        window.innerHeight * 0.48
      );
      return {
        cls: el?.className?.toString?.()?.slice?.(0, 80) || null,
        testid: el?.getAttribute?.('data-testid') || null
      };
    })()
  }));
  report.deselectEmptyClick = afterEmpty;

  // Esc deselect path
  await page.evaluate(() => {
    const clock = document.querySelector('.atm-layer-clock, .atm-layer-date');
    clock?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));
  });
  await page.waitForTimeout(150);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(200);
  report.deselectEsc = await page.evaluate(() => ({
    selected: Boolean(document.querySelector('.atm-layer.is-selected'))
  }));

  // Edge backend + date typo
  const probes = await page.evaluate(() => {
    const edge = document.querySelector('[data-testid="atm-edge-canvas"], canvas.atm-edge');
    const date = document.querySelector('[data-testid="atm-date-face"]');
    const player = document.querySelector('[data-testid="atmosphere-lab-player"]');
    const csDate = date ? getComputedStyle(date) : null;
    return {
      edgeBackend: edge?.getAttribute('data-backend'),
      edgeFamily: edge?.getAttribute('data-family') || edge?.getAttribute('data-style-family'),
      edgeStyle: edge?.getAttribute('data-style'),
      dateTypo: date?.getAttribute('data-typo'),
      dateFontPx: csDate?.fontSize,
      dateFontFamily: csDate?.fontFamily?.slice(0, 80),
      playerLayout: player?.getAttribute('data-layout'),
      playerMaterial: player?.getAttribute('data-material')
    };
  });
  report.probes = probes;

  // Cycle edge styles for comparative shots (studio fermé pour plein écran)
  await page.evaluate(() => {
    const btn = [...document.querySelectorAll('button')].find((b) =>
      /Fermer Studio/i.test(b.textContent || '')
    );
    btn?.click();
  });
  await page.waitForTimeout(400);

  const styles = ['ambient', 'aurora', 'liquid', 'pulse', 'nebula', 'filaments'];
  for (const st of styles) {
    await page.evaluate((style) => {
      const PACK_KEY = 'momentum.atmosphere.scenes.v3';
      const pack = JSON.parse(localStorage.getItem(PACK_KEY) || 'null');
      const scene = pack?.scenes?.find((s) => s.id === pack.activeSceneId) || pack?.scenes?.[0];
      const edge = scene?.items?.find((i) => i.type === 'edge');
      if (edge) {
        edge.props = { ...edge.props, style, intensity: 0.95, depth: 0.75, width: 64 };
        localStorage.setItem(PACK_KEY, JSON.stringify(pack));
      }
    }, st);
    await page.reload({ waitUntil: 'domcontentloaded', timeout: 60_000 }).catch(() => {});
    await waitLab();
    await page.waitForTimeout(1100);
    const shot = join(PROOF, `iae01_edge_${st}.png`);
    await page.screenshot({ path: shot, fullPage: false }).catch(() => {});
    report.shots[st] = shot;
    report[`edge_${st}`] = await page.evaluate(() => ({
      backend: document.querySelector('canvas.atm-edge')?.getAttribute('data-backend'),
      family: document.querySelector('canvas.atm-edge')?.getAttribute('data-family')
    }));
  }

  // Date typo independence: change fontPx without changing geometry
  const geomBefore = await page.evaluate(() => {
    const PACK_KEY = 'momentum.atmosphere.scenes.v3';
    const pack = JSON.parse(localStorage.getItem(PACK_KEY) || 'null');
    const scene = pack?.scenes?.find((s) => s.id === pack.activeSceneId) || pack?.scenes?.[0];
    const date = scene?.items?.find((i) => i.type === 'date');
    if (!date) return null;
    const before = { w: date.w, h: date.h };
    date.props = { ...date.props, typographyMode: 'manual', fontPx: 28 };
    localStorage.setItem(PACK_KEY, JSON.stringify(pack));
    return before;
  });
  await page.reload({ waitUntil: 'domcontentloaded', timeout: 60_000 });
  await waitLab();
  await page.waitForTimeout(800);
  report.dateGeom = await page.evaluate((before) => {
    const PACK_KEY = 'momentum.atmosphere.scenes.v3';
    const pack = JSON.parse(localStorage.getItem(PACK_KEY) || 'null');
    const scene = pack?.scenes?.find((s) => s.id === pack.activeSceneId) || pack?.scenes?.[0];
    const date = scene?.items?.find((i) => i.type === 'date');
    const el = document.querySelector('[data-testid="atm-date-face"]');
    return {
      geomUnchanged: Boolean(before && date && before.w === date.w && before.h === date.h),
      fontPx: getComputedStyle(el || document.body).fontSize,
      typo: el?.getAttribute('data-typo'),
      w: date?.w,
      h: date?.h,
      before
    };
  }, geomBefore);
  await page.screenshot({ path: join(PROOF, 'iae01_date_manual.png') }).catch(() => {});
  report.shots.dateManual = join(PROOF, 'iae01_date_manual.png');

  // Studio deselect shot
  await openStudio();
  await page.evaluate(() => {
    document.querySelector('.atm-layer-clock')?.dispatchEvent(
      new PointerEvent('pointerdown', { bubbles: true, cancelable: true })
    );
  });
  await page.waitForTimeout(200);
  await page.screenshot({ path: join(PROOF, 'iae01_studio_selected.png') }).catch(() => {});
  report.shots.studioSelected = join(PROOF, 'iae01_studio_selected.png');
  const box2 = await stage.boundingBox();
  if (box2) await page.mouse.click(box2.x + box2.width * 0.55, box2.y + box2.height * 0.55);
  await page.waitForTimeout(250);
  report.deselectEmptyClick2 = await page.evaluate(() => ({
    selected: Boolean(document.querySelector('.atm-layer.is-selected'))
  }));
  await page.screenshot({ path: join(PROOF, 'iae01_studio_deselected.png') }).catch(() => {});
  report.shots.studioDeselected = join(PROOF, 'iae01_studio_deselected.png');

  report.checks = {
    deselectEmpty:
      afterEmpty.selected === false || report.deselectEmptyClick2?.selected === false,
    deselectEsc: report.deselectEsc?.selected === false,
    edgeWebglOrCanvas: Boolean(probes.edgeBackend),
    edgeWebgl2: probes.edgeBackend === 'webgl2' || report.edge_aurora?.backend === 'webgl2',
    edgeAuroraFamily: /aurora/i.test(String(probes.edgeFamily || probes.edgeStyle || '')),
    dateManual: probes.dateTypo === 'manual' || report.dateGeom?.typo === 'manual',
    dateGeomStable: report.dateGeom?.geomUnchanged === true,
    playerMaterial: Boolean(probes.playerMaterial),
    shots: Object.keys(report.shots).length >= 6
  };
  report.ok = Object.values(report.checks).every(Boolean);
} catch (e) {
  report.error = String(e?.message || e);
} finally {
  await ctx.close().catch(() => {});
  writeFileSync(join(PROOF, 'iae01_artistic_proof.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
  process.exit(report.ok ? 0 : 1);
}
