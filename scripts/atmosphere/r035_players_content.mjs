/**
 * R035 SSE-10 — 7×5 compositions lecteur avec contenu représentatif.
 * Fixture déterministe étiquetée (`labeledFixture`). Aucune commande Spotify.
 */
import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROOF = join(__dirname, '../../diagnostics/momentum-atmosphere/proof');
const ORIGIN = process.env.R035_ORIGIN || 'http://127.0.0.1:4173';
mkdirSync(PROOF, { recursive: true });

const FAMILIES = ['floating', 'liquid-glass', 'editorial', 'showcase', 'vinyl', 'hifi', 'compact-bar'];
const SIZES = [
  { name: 'horizontal', w: 0.46, h: 0.14 },
  { name: 'vertical', w: 0.18, h: 0.42 },
  { name: 'square', w: 0.28, h: 0.28 },
  { name: 'compact', w: 0.22, h: 0.08 },
  { name: 'xl', w: 0.62, h: 0.24 }
];

const FIXTURE = {
  labeledFixture: true,
  title: 'Titre musical volontairement très long pour tester la troncature et les métadonnées',
  artist: 'Artiste au nom également très long pour la recette R035',
  album: 'Album fixture R035',
  thumbnailDataUrl: '/wallpaper-bank/thumbs/w264.webp'
};

const report = {
  mission: 'R035-PLAYERS-CONTENT',
  origin: ORIGIN,
  fixture: 'r035-representative-long-title',
  fixtureLabeled: true,
  combinations: [],
  checks: [],
  ok: false
};
const check = (id, ok, detail = {}) => report.checks.push({ id, ok, ...detail });

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.addInitScript((fixture) => {
  window.__ATM_R035_FIXTURE__ = fixture;
}, FIXTURE);

try {
  await page.goto(`${ORIGIN}/index.html?atmosphereLab=1&atmosphereOrigin=keep`, {
    waitUntil: 'domcontentloaded',
    timeout: 90_000
  });
  await page.waitForSelector('[data-testid="atmosphere-lab-root"]', { timeout: 90_000 });

  for (const family of FAMILIES) {
    for (const size of SIZES) {
      await page.evaluate(
        ({ family, size }) => {
          const PACK_KEY = 'momentum.atmosphere.scenes.v3';
          const pack = JSON.parse(localStorage.getItem(PACK_KEY) || 'null');
          const scene = pack.scenes.find((s) => s.id === pack.activeSceneId) || pack.scenes[0];
          let player = scene.items.find((i) => i.type === 'player');
          if (!player) {
            player = { id: 'r035-player', type: 'player', visible: true, x: 0.5, y: 0.78, w: size.w, h: size.h, props: {} };
            scene.items.push(player);
          }
          player.visible = true;
          player.x = 0.5;
          player.y = 0.78;
          player.w = size.w;
          player.h = size.h;
          player.props = { ...(player.props || {}), layout: family };
          localStorage.setItem(PACK_KEY, JSON.stringify(pack));
        },
        { family, size }
      );
      await page.reload({ waitUntil: 'domcontentloaded' });
      await page.waitForSelector('[data-testid="atmosphere-lab-player"]', { timeout: 60_000 });
      await page.waitForTimeout(280);
      const info = await page.evaluate(() => {
        const el = document.querySelector('[data-testid="atmosphere-lab-player"]');
        if (!el) return { present: false };
        const r = el.getBoundingClientRect();
        const text = (el.innerText || '').trim();
        return {
          present: true,
          layout: el.getAttribute('data-layout'),
          aspect: el.getAttribute('data-aspect'),
          grid: el.getAttribute('data-grid'),
          composition: el.getAttribute('data-composition'),
          showArt: el.getAttribute('data-show-art'),
          empty: el.getAttribute('data-empty'),
          w: Math.round(r.width),
          h: Math.round(r.height),
          text: text.slice(0, 160),
          hasTitle: /Titre musical volontairement très long/i.test(text),
          emptyState: /Aucun lecteur connecté/i.test(text)
        };
      });
      const shot = join(PROOF, `r035_player_${family}_${size.name}.png`);
      await page.locator('[data-testid="atmosphere-lab-player"]').screenshot({ path: shot }).catch(async () => {
        await page.screenshot({ path: shot });
      });
      report.combinations.push({ family, size: size.name, shot, ...info });
    }
  }

  const rendered = report.combinations.filter((c) => c.present && c.w > 20 && c.h > 16);
  const withTitle = report.combinations.filter((c) => c.hasTitle && !c.emptyState);
  const composed = report.combinations.filter((c) => c.composition && c.aspect && c.grid && c.layout);
  const layoutMatch = report.combinations.filter((c) => c.layout === c.family);
  check('players_35_rendered', rendered.length === 35, { rendered: rendered.length });
  check('players_representative_long_title', withTitle.length === 35, {
    withTitle: withTitle.length,
    note: 'fixture étiquetée labeledFixture — pas une session Spotify'
  });
  check('players_composition_applied_in_dom', composed.length === 35, { composed: composed.length });
  check('players_layout_matches_family', layoutMatch.length === 35, { layoutMatch: layoutMatch.length });
  report.ok = report.checks.every((c) => c.ok);
} catch (err) {
  report.error = String(err?.message || err);
  report.ok = false;
} finally {
  writeFileSync(join(PROOF, 'r035_players_content.json'), JSON.stringify(report, null, 2));
  await browser.close();
}

console.log(JSON.stringify({ ok: report.ok, failed: report.checks.filter((c) => !c.ok).map((c) => c.id), error: report.error || null }, null, 2));
