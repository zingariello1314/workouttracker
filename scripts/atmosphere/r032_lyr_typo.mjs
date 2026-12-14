/**
 * R032 LYR-TYPO — stabilité tailles + captures avant/après (mesure + screenshot Lab).
 */
import { chromium } from '@playwright/test';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROOF = join(__dirname, '../../diagnostics/momentum-atmosphere/proof');
const ORIGIN = process.env.R032_ORIGIN || 'http://127.0.0.1:3001';
mkdirSync(PROOF, { recursive: true });

const IRREGULAR = `[ti:R032]
[ar:Test]
[00:00.00]Oi
[00:01.00]Une très longue phrase pour forcer le wrapping sans micro typo
[00:05.00]Hop
[00:06.00]Encore une ligne moyenne de test typographique Atmosphere
[00:10.00]Fin
`;

const userDataDir = mkdtempSync(join(tmpdir(), 'r032-typo-'));
const ctx = await chromium.launchPersistentContext(userDataDir, {
  headless: true,
  viewport: { width: 1400, height: 900 },
  args: ['--disable-dev-shm-usage']
});
await ctx.addInitScript(() => {
  window.__ATM_EPHEMERAL_USER_DATA_DIR__ = true;
});
const page = ctx.pages()[0] || (await ctx.newPage());
const report = { round: 'R032', ticket: 'LYR-TYPO-01/02', ok: false, styles: [], shots: {} };

try {
  await page.goto(`${ORIGIN}/index.html?atmosphereLab=1&atmosphereOrigin=keep`, {
    waitUntil: 'domcontentloaded',
    timeout: 60_000
  });
  await page.waitForSelector('[data-testid="atmosphere-lab-root"]', { timeout: 90_000 });

  const measured = await page.evaluate(async (lrc) => {
    const { resolveLyricsFitPolicy } = await import('/src/dev/atmosphereLab/textFit.js');
    const box = { boxW: 420, boxH: 180, fixedPx: 28, minPx: 14, maxPx: 52, mode: 'auto' };
    const short = resolveLyricsFitPolicy({ ...box, activeText: 'Oi', secondaryTexts: ['a', 'b'] });
    const long = resolveLyricsFitPolicy({
      ...box,
      activeText: 'Une très longue phrase pour forcer le wrapping sans micro typo',
      secondaryTexts: ['a', 'b']
    });
    return {
      short,
      long,
      stableBase: short.basePx === long.basePx,
      shortNotInflated: short.activePx === short.basePx,
      longBounded: long.activePx >= Math.round(long.basePx * 0.85) - 1
    };
  }, IRREGULAR);

  report.measure = measured;

  // Seed lyrics widget + capture
  await page.evaluate((lrc) => {
    const PACK_KEY = 'momentum.atmosphere.scenes.v3';
    const pack = JSON.parse(localStorage.getItem(PACK_KEY) || 'null');
    const scene = pack?.scenes?.find((s) => s.preset === 'training') || pack?.scenes?.[0];
    if (!scene) return;
    pack.activeSceneId = scene.id;
    let lyr = scene.items?.find((i) => i.type === 'lyrics');
    if (!lyr) {
      lyr = {
        id: 'r032-ly',
        type: 'lyrics',
        visible: true,
        x: 80,
        y: 120,
        w: 520,
        h: 220,
        props: {}
      };
      scene.items = [...(scene.items || []), lyr];
    }
    lyr.visible = true;
    lyr.props = {
      ...(lyr.props || {}),
      model: 'monumental',
      localLrcText: lrc,
      autoSync: false,
      fontSizePx: 28,
      fitMode: 'auto',
      showPrevNext: true
    };
    localStorage.setItem(PACK_KEY, JSON.stringify(pack));
  }, IRREGULAR);

  await page.reload({ waitUntil: 'domcontentloaded', timeout: 60_000 });
  await page.waitForSelector('[data-testid="atmosphere-lab-root"]', { timeout: 90_000 });
  await page.waitForTimeout(1500);

  const styles = [
    'monumental',
    'flow',
    'cinema',
    'echo',
    'karaoke',
    'spread',
    'typewriter',
    'minimal'
  ];
  for (const model of styles) {
    await page.evaluate((m) => {
      const PACK_KEY = 'momentum.atmosphere.scenes.v3';
      const pack = JSON.parse(localStorage.getItem(PACK_KEY) || 'null');
      const scene = pack?.scenes?.find((s) => s.id === pack.activeSceneId) || pack?.scenes?.[0];
      const lyr = scene?.items?.find((i) => i.type === 'lyrics');
      if (lyr) {
        lyr.props = { ...lyr.props, model: m };
        localStorage.setItem(PACK_KEY, JSON.stringify(pack));
      }
      window.dispatchEvent(new Event('storage'));
    }, model);
    await page.reload({ waitUntil: 'domcontentloaded', timeout: 60_000 }).catch(() => {});
    await page.waitForTimeout(800);
    const root = page.locator('.atm-lyrics-root').first();
    const present = (await root.count()) > 0;
    let fontSize = null;
    if (present) {
      fontSize = await root.evaluate((el) => getComputedStyle(el).getPropertyValue('--atm-ly-size').trim());
      const shot = join(PROOF, `r032_typo_${model}.png`);
      await root.screenshot({ path: shot }).catch(() => {});
      report.shots[model] = shot;
    }
    report.styles.push({ model, present, fontSize });
  }

  report.ok =
    measured.stableBase &&
    measured.shortNotInflated &&
    measured.longBounded &&
    report.styles.filter((s) => s.present).length >= 6;
} catch (e) {
  report.error = String(e?.message || e);
} finally {
  await ctx.close().catch(() => {});
  writeFileSync(join(PROOF, 'r032_lyr_typo.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
  process.exit(report.ok ? 0 : 1);
}
