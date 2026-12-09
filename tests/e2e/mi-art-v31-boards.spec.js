import { test, expect } from '@playwright/test';
import path from 'path';
import fs from 'fs';

/**
 * Planches comparatives MI-ART v3.1 — conditions contrôlées.
 * Prérequis : frontend http://localhost:3001
 * Ne touche pas TRINITY tutorial / SyncLab / MA.
 */

const outDir = path.join(process.cwd(), 'docs', 'mi-art-v31', 'boards');
const metaPath = path.join(process.cwd(), 'docs', 'mi-art-v31', 'boards-manifest.json');

const FIXED = {
  labRepresentation: 'flux',
  fluxPreset: 'obsidienne',
  fluxShape: 'vortex',
  fluxMaterial: 'obsidian',
  fluxTwist: 1.28,
  fluxTurbulence: 0.42,
  fluxElongation: 1.18,
  fluxAsymmetry: 0.22,
  fluxQuality: 'balanced',
  fluxSeed: 1103,
  labDensity: 0.72,
  labBrightness: 0.88,
  labSize: 0.85,
  showParticles: true,
  particlePixelSize: 1.8,
  fluxDebugLayer: 'full',
  fluxRenderMode: 'lines',
  trinityHidden: false,
  labSection: 'appearance',
};

async function openIntelligenceLab(page) {
  await page.addInitScript((prefs) => {
    try {
      localStorage.setItem(
        'momentum.intelligence.trinity.v1:anonymous',
        JSON.stringify({
          enabled: true,
          frequency: 'first_open',
          hasSeenIntro: true,
          audioEnabled: false,
          volume: 0,
          reduceMotion: true,
        }),
      );
      // Clés scopées usuelles — ne pas inventer d’utilisateur
      for (const k of Object.keys(localStorage)) {
        if (k.startsWith('momentum.intelligence.trinity.v1')) {
          const cur = JSON.parse(localStorage.getItem(k) || '{}');
          localStorage.setItem(
            k,
            JSON.stringify({ ...cur, hasSeenIntro: true, audioEnabled: false, reduceMotion: true }),
          );
        }
      }
      localStorage.setItem(
        'momentum.intelligence.ui.v1:anonymous',
        JSON.stringify({ ...prefs, labSection: 'appearance' }),
      );
      localStorage.setItem('intelligence.activeSpace', 'lab');
      localStorage.setItem('momentum.activeTab', 'intelligence');
    } catch {
      /* ignore */
    }
  }, FIXED);

  await page.goto('/');
  await page.waitForTimeout(2500);

  const unlock = page.getByRole('button', { name: /Unlock the app/i });
  try {
    await unlock.waitFor({ state: 'visible', timeout: 20000 });
    await expect(unlock).toBeEnabled({ timeout: 30000 });
    await unlock.click();
    await page.waitForTimeout(800);
  } catch {
    /* déjà déverrouillé ou écran différent */
  }

  // Forcer l'onglet Intelligence (évite nav compacte)
  await page.evaluate(() => {
    localStorage.setItem('momentum.activeTab', 'intelligence');
    window.dispatchEvent(
      new CustomEvent('navStorageKeyUpdated', {
        detail: { key: 'activeTab', value: 'intelligence' },
      }),
    );
  });

  const navBtn = page.getByRole('button', { name: /Momentum Intelligence/i });
  if (await navBtn.count()) {
    await navBtn.first().click({ timeout: 5000 }).catch(() => {});
  } else {
    await page.evaluate(() => {
      const buttons = [...document.querySelectorAll('button, a, [role="tab"]')];
      buttons.find((el) => /intelligence|trinity/i.test(el.textContent || ''))?.click();
    });
  }

  await page.waitForTimeout(2000);

  const skip = page.getByRole('button', { name: /Passer l'introduction|Passer|Skip/i }).first();
  if (await skip.isVisible().catch(() => false)) {
    await skip.click().catch(() => {});
    await page.waitForTimeout(500);
  }

  await page.evaluate((prefs) => {
    const key =
      Object.keys(localStorage).find((k) => k.includes('momentum.intelligence.ui.v1')) ||
      'momentum.intelligence.ui.v1:anonymous';
    const prev = JSON.parse(localStorage.getItem(key) || '{}');
    const next = { ...prev, ...prefs };
    localStorage.setItem(key, JSON.stringify(next));
    window.dispatchEvent(
      new CustomEvent('miUiPreferencesUpdated', { detail: { prefs: next, userId: null } }),
    );
    localStorage.setItem('intelligence.activeSpace', 'lab');
  }, FIXED);

  await page.evaluate(() => {
    const nav = document.querySelector('[aria-label="Espaces Momentum Intelligence"]');
    const lab = Array.from(nav?.querySelectorAll('button') || []).find((b) =>
      /Laboratoire/i.test(b.textContent || ''),
    );
    lab?.click();
  });
  await page.waitForTimeout(1500);
}

async function applyLabPatch(page, patch) {
  return page.evaluate((p) => {
    const key = Object.keys(localStorage).find((k) => k.includes('momentum.intelligence.ui.v1'));
    const prefs = { ...JSON.parse(localStorage.getItem(key) || '{}'), ...p };
    localStorage.setItem(key, JSON.stringify(prefs));
    window.dispatchEvent(
      new CustomEvent('miUiPreferencesUpdated', { detail: { prefs, userId: null } }),
    );
    return prefs;
  }, patch);
}

async function waitFlux(page) {
  await page.waitForFunction(() => !!document.querySelector('.mi-trinity-visual canvas'), {
    timeout: 15000,
  });
  await page.waitForTimeout(600);
}

async function captureScene(page, name) {
  const scene = page.locator('.mi-lab-preview__scene, .mi-trinity-visual').first();
  await scene.screenshot({ path: path.join(outDir, `${name}.png`) });
  const build = await page.evaluate(() => window.__MI_FLUX_LAST_BUILD__ || null);
  return { name, file: `boards/${name}.png`, build };
}

test.describe('MI-ART v3.1 planches', () => {
  test.beforeAll(() => {
    fs.mkdirSync(outDir, { recursive: true });
  });

  test('planches couches + modes + angles (caméra fixe puis orbit)', async ({ page }) => {
    test.setTimeout(180000);
    const manifest = {
      generatedAt: new Date().toISOString(),
      fixed: FIXED,
      versions: null,
      boards: [],
      notes: {
        artisticValidation: 'pending_user',
        closureCommit: false,
      },
    };

    await openIntelligenceLab(page);
    await waitFlux(page);

    manifest.versions = await page.evaluate(() => ({
      dpr: window.devicePixelRatio,
      userAgent: navigator.userAgent,
    }));

    const layerBoards = [
      ['01-filaments-only', { fluxDebugLayer: 'filaments', showParticles: false, fluxRenderMode: 'lines' }],
      ['02-particles-only', { fluxDebugLayer: 'particles', showParticles: true, fluxRenderMode: 'lines' }],
      ['03-full-lines', { fluxDebugLayer: 'full', showParticles: true, fluxRenderMode: 'lines' }],
      ['04-hybrid', { fluxDebugLayer: 'full', showParticles: true, fluxRenderMode: 'hybrid' }],
      ['05-tubes', { fluxDebugLayer: 'full', showParticles: false, fluxRenderMode: 'tubes' }],
    ];

    for (const [name, patch] of layerBoards) {
      await applyLabPatch(page, { ...FIXED, ...patch });
      await page.waitForTimeout(900);
      await waitFlux(page);
      manifest.boards.push(await captureScene(page, name));
    }

    // Multi-angles — même config full lines, rotations Orbit via molette/drag simulés
    await applyLabPatch(page, {
      ...FIXED,
      fluxDebugLayer: 'full',
      showParticles: true,
      fluxRenderMode: 'lines',
    });
    await page.waitForTimeout(700);

    const canvas = page.locator('.mi-lab-preview__scene canvas, .mi-trinity-visual canvas').first();
    const box = await canvas.boundingBox();
    if (box) {
      const cx = box.x + box.width / 2;
      const cy = box.y + box.height / 2;
      await page.mouse.move(cx, cy);
      await page.mouse.down();
      await page.mouse.move(cx + 120, cy + 20, { steps: 12 });
      await page.mouse.up();
      await page.waitForTimeout(500);
      manifest.boards.push(await captureScene(page, '06-angle-yaw'));

      await page.mouse.move(cx, cy);
      await page.mouse.down();
      await page.mouse.move(cx - 40, cy + 100, { steps: 12 });
      await page.mouse.up();
      await page.waitForTimeout(500);
      manifest.boards.push(await captureScene(page, '07-angle-pitch'));

      await page.mouse.wheel(0, -400);
      await page.waitForTimeout(400);
      manifest.boards.push(await captureScene(page, '08-angle-zoom-in'));
    }

    // Spectre / Constellation smoke
    for (const [name, rep] of [
      ['09-spectre', 'spectre'],
      ['10-constellation', 'constellation'],
    ]) {
      await applyLabPatch(page, { ...FIXED, labRepresentation: rep, fluxDebugLayer: 'full' });
      await page.waitForTimeout(900);
      await waitFlux(page);
      manifest.boards.push(await captureScene(page, name));
    }

    // Rebuild stats snapshot
    manifest.rebuildStats = await page.evaluate(() => window.__MI_FLUX_REBUILD_STATS__ || null);
    manifest.lastBuild = await page.evaluate(() => window.__MI_FLUX_LAST_BUILD__ || null);

    // Vérifier anti-fuite : Accueil ignore fluxDebugLayer filaments
    await applyLabPatch(page, { fluxDebugLayer: 'filaments', showParticles: true });
    await page.evaluate(() => {
      const nav = document.querySelector('[aria-label="Espaces Momentum Intelligence"]');
      Array.from(nav?.querySelectorAll('button') || [])
        .find((b) => /Accueil/i.test(b.textContent || ''))
        ?.click();
    });
    await page.waitForTimeout(1000);
    const accueilLayer = await page.evaluate(
      () => document.querySelector('.mi-trinity-visual')?.getAttribute('data-layer') || null,
    );
    manifest.accueilIgnoresLabIsolation = {
      labDebugLayerPref: 'filaments',
      accueilDataLayer: accueilLayer,
      expected: 'full',
      observedOk: accueilLayer === 'full',
    };

    const accueilScene = page.locator('.mi-accueil-scene .mi-trinity-visual, .mi-trinity-visual').first();
    if (await accueilScene.count()) {
      await accueilScene.screenshot({ path: path.join(outDir, '11-accueil-ignores-isolation.png') });
      manifest.boards.push({
        name: '11-accueil-ignores-isolation',
        file: 'boards/11-accueil-ignores-isolation.png',
        build: null,
      });
    }

    fs.writeFileSync(metaPath, JSON.stringify(manifest, null, 2));
    expect(manifest.boards.length).toBeGreaterThanOrEqual(5);
    expect(manifest.accueilIgnoresLabIsolation.observedOk).toBe(true);
  });
});
