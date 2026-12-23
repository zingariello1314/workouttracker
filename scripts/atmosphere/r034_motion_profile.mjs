/**
 * R034 LOT3 — Auto profil + reduced motion distinct de Économie.
 */
import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROOF = join(__dirname, '../../diagnostics/momentum-atmosphere/proof');
const ORIGIN = process.env.R034_ORIGIN || 'http://127.0.0.1:4173';
mkdirSync(PROOF, { recursive: true });

const report = { mission: 'R034-MOTION-PROFILE', checks: [], ok: false };
const check = (id, ok, detail = {}) => report.checks.push({ id, ok, ...detail });

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
try {
  await page.goto(`${ORIGIN}/index.html?atmosphereLab=1&atmosphereOrigin=keep`, {
    waitUntil: 'domcontentloaded',
    timeout: 90_000
  });
  await page.waitForSelector('[data-testid="atmosphere-lab-root"]', { timeout: 90_000 });

  const seed = async (profile, reduced) => {
    await page.evaluate(
      ({ profile, reduced }) => {
        const PACK_KEY = 'momentum.atmosphere.scenes.v3';
        const pack = JSON.parse(localStorage.getItem(PACK_KEY) || 'null');
        const scene = pack.scenes.find((s) => s.id === pack.activeSceneId) || pack.scenes[0];
        scene.motion = { ...(scene.motion || {}), profile, reduced };
        let edge = scene.items.find((i) => i.type === 'edge');
        if (!edge) {
          edge = { id: 'r034-edge', type: 'edge', visible: true, x: 0, y: 0, w: 1, h: 1, props: {} };
          scene.items.push(edge);
        }
        edge.visible = true;
        edge.props = { ...(edge.props || {}), intensity: 0.7, style: 'ambient' };
        localStorage.setItem(PACK_KEY, JSON.stringify(pack));
      },
      { profile, reduced }
    );
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForSelector('[data-testid="atm-edge-canvas"]', { timeout: 30_000 });
    await page.waitForTimeout(900);
    return page.evaluate(() => {
      const c = document.querySelector('[data-testid="atm-edge-canvas"]');
      return {
        profile: c?.dataset.motionProfile || null,
        reduced: c?.dataset.reducedMotion || null,
        pipeline: c?.dataset.pipeline || null
      };
    });
  };

  const qualityReduced = await seed('quality', true);
  check(
    'reduced_motion_keeps_quality_profile',
    qualityReduced.profile === 'quality' && qualityReduced.reduced === '1',
    qualityReduced
  );

  const economy = await seed('economy', false);
  check(
    'economy_profile_without_reduced_motion',
    economy.profile === 'economy' && economy.reduced === '0',
    economy
  );

  const auto = await seed('auto', false);
  check('auto_profile_resolves_runtime', ['economy', 'balanced', 'quality'].includes(auto.profile), auto);
} catch (e) {
  check('motion_runtime', false, { error: String(e?.message || e).slice(0, 240) });
} finally {
  await browser.close();
}

report.ok = report.checks.every((c) => c.ok);
report.endedAt = new Date().toISOString();
const out = join(PROOF, 'r034_motion_profile.json');
writeFileSync(out, JSON.stringify(report, null, 2));
console.log(JSON.stringify({ ok: report.ok, out, checks: report.checks }, null, 2));
