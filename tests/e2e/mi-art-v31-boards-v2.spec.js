import { test, expect } from '@playwright/test';
import path from 'path';
import fs from 'fs';

/**
 * Planches correctives MI-ART v3.1 — boards-v2/
 * Ne remplace PAS boards/ ni boards-manifest.json originaux.
 */

const outDir = path.join(process.cwd(), 'docs', 'mi-art-v31', 'boards-v2');
const metaPath = path.join(process.cwd(), 'docs', 'mi-art-v31', 'boards-v2-manifest.json');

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
  particlePixelSize: 3.0,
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
    /* déjà déverrouillé */
  }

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
    const next = { ...JSON.parse(localStorage.getItem(key) || '{}'), ...prefs };
    localStorage.setItem(key, JSON.stringify(next));
    window.dispatchEvent(
      new CustomEvent('miUiPreferencesUpdated', { detail: { prefs: next, userId: null } }),
    );
    localStorage.setItem('intelligence.activeSpace', 'lab');
  }, FIXED);

  await page.evaluate(() => {
    const nav = document.querySelector('[aria-label="Espaces Momentum Intelligence"]');
    Array.from(nav?.querySelectorAll('button') || [])
      .find((b) => /Laboratoire/i.test(b.textContent || ''))
      ?.click();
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

async function waitCanvas(page) {
  await page.waitForFunction(() => !!document.querySelector('.mi-trinity-visual canvas'), {
    timeout: 15000,
  });
  await page.waitForTimeout(700);
}

async function captureScene(page, name, expectedRep) {
  await page.waitForTimeout(400);
  await page.evaluate(() => {
    window.dispatchEvent(new Event('resize'));
  });
  await page.waitForTimeout(300);
  const scene = page.locator('.mi-lab-preview__scene, .mi-trinity-visual').first();
  await scene.screenshot({ path: path.join(outDir, `${name}.png`) });
  const diag = await page.evaluate((rep) => {
    const active = window.__MI_ACTIVE_REP_DIAG__ || null;
    const dataRep = document.querySelector('.mi-trinity-visual')?.getAttribute('data-rep');
    return {
      activeDiag: active,
      dataRep,
      expectedRep: rep,
      attributionOk: !rep || dataRep === rep,
      softDebug: window.__MI_SOFT_PARTICLE_DEBUG__ || null,
      flux: rep === 'flux' ? window.__MI_FLUX_LAST_BUILD__ || null : null,
      spectre: rep === 'spectre' ? window.__MI_SPECTRE_LAST_BUILD__ || null : null,
      constellation:
        rep === 'constellation' ? window.__MI_CONSTELLATION_LAST_BUILD__ || null : null,
      misattributedFluxOnNonFlux:
        rep && rep !== 'flux' && window.__MI_ACTIVE_REP_DIAG__ === 'flux',
    };
  }, expectedRep);
  return { name, file: `boards-v2/${name}.png`, diag };
}

/** Ratio de pixels non-noirs dans la capture (preuve de contenu visible). */
async function nonBlackRatio(filePath) {
  const sharp = (await import('sharp')).default;
  const { data, info } = await sharp(filePath).raw().ensureAlpha().toBuffer({ resolveWithObject: true });
  let lit = 0;
  let total = 0;
  for (let i = 0; i < data.length; i += 16) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    total += 1;
    // Seuil haut : clearColor #0c0b12 (~41) ne compte pas comme contenu
    if (Math.max(r, g, b) > 55) lit += 1;
  }
  return { lit, total, pct: +(100 * (lit / Math.max(1, total))).toFixed(2), w: info.width, h: info.height };
}

test.describe('MI-ART v3.1 planches-v2 (visibilité)', () => {
  test.beforeAll(() => {
    fs.mkdirSync(outDir, { recursive: true });
  });

  test('planches correctives sans écraser boards/', async ({ page }) => {
    test.setTimeout(180000);
    const manifest = {
      generatedAt: new Date().toISOString(),
      supersedesVisibilityOf: 'boards/ (originaux conservés)',
      fixed: FIXED,
      anomalyFixes: [
        'soft points: removed map+alphaMap double multiply',
        'raised opacity and pixel size',
        'Spectre: denser core fill + brighter colors + more particles',
        'diagnostics attributed per representation',
      ],
      boards: [],
      visibilityAudit: {},
      notes: { artisticValidation: 'pending_user', closureCommit: false },
    };

    await openIntelligenceLab(page);
    await waitCanvas(page);

    const layerBoards = [
      ['01-filaments-only', { fluxDebugLayer: 'filaments', showParticles: false, fluxRenderMode: 'lines' }, 'flux'],
      ['02-particles-only', { fluxDebugLayer: 'particles', showParticles: true, fluxRenderMode: 'lines' }, 'flux'],
      ['03-full-lines', { fluxDebugLayer: 'full', showParticles: true, fluxRenderMode: 'lines' }, 'flux'],
      ['04-hybrid', { fluxDebugLayer: 'full', showParticles: true, fluxRenderMode: 'hybrid' }, 'flux'],
      ['05-tubes', { fluxDebugLayer: 'full', showParticles: false, fluxRenderMode: 'tubes' }, 'flux'],
    ];

    for (const [name, patch, rep] of layerBoards) {
      await applyLabPatch(page, { ...FIXED, ...patch, labRepresentation: 'flux' });
      await page.waitForTimeout(900);
      await waitCanvas(page);
      manifest.boards.push(await captureScene(page, name, rep));
    }

    await applyLabPatch(page, {
      ...FIXED,
      fluxDebugLayer: 'full',
      showParticles: true,
      fluxRenderMode: 'lines',
      labRepresentation: 'flux',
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
      manifest.boards.push(await captureScene(page, '06-angle-yaw', 'flux'));
    }

    for (const [name, rep] of [
      ['09-spectre', 'spectre'],
      ['10-constellation', 'constellation'],
    ]) {
      await applyLabPatch(page, { ...FIXED, labRepresentation: rep, fluxDebugLayer: 'full' });
      await page.waitForTimeout(1000);
      await waitCanvas(page);
      manifest.boards.push(await captureScene(page, name, rep));
    }

    for (const key of ['02-particles-only', '03-full-lines', '09-spectre', '10-constellation']) {
      const fp = path.join(outDir, `${key}.png`);
      if (fs.existsSync(fp)) {
        manifest.visibilityAudit[key] = await nonBlackRatio(fp);
      }
    }

    // Seuils : particules / spectre ne doivent plus être quasi noirs
    expect(manifest.visibilityAudit['02-particles-only'].pct).toBeGreaterThan(2);
    expect(manifest.visibilityAudit['09-spectre'].pct).toBeGreaterThan(2);

    const spectreBoard = manifest.boards.find((b) => b.name === '09-spectre');
    expect(spectreBoard?.diag?.misattributedFluxOnNonFlux).toBeFalsy();
    expect(spectreBoard?.diag?.activeDiag).toBe('spectre');

    fs.writeFileSync(metaPath, JSON.stringify(manifest, null, 2));
  });
});
