/**
 * R024 — preuves Chromium : resize 8 poignées + lecteur vertical.
 * Usage : node scripts/atmosphere/r024_studio_resize_vertical.mjs
 */
import { chromium } from '@playwright/test';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROOF = join(__dirname, '../../diagnostics/momentum-atmosphere/proof');
const ORIGIN = process.env.R024_ORIGIN || 'http://127.0.0.1:3001';
mkdirSync(PROOF, { recursive: true });

const proof = {
  mission: 'R024-AXE3-studio',
  at: new Date().toISOString(),
  origin: ORIGIN,
  steps: [],
  resize: { handles: {}, pass: false },
  verticalPlayer: { pass: false },
  firstBlocker: null
};
const step = (name, data = {}) => {
  proof.steps.push({ name, ...data, t: Date.now() });
  console.log('[r024]', name, JSON.stringify(data));
};
const blocker = (what, err) => {
  if (!proof.firstBlocker) proof.firstBlocker = { what, error: String(err?.message || err) };
  step(`BLOCKER ${what}`, { error: String(err?.message || err).slice(0, 400) });
};

const userDataDir = mkdtempSync(join(tmpdir(), 'r024-studio-'));
const ctx = await chromium.launchPersistentContext(userDataDir, {
  headless: true,
  viewport: { width: 1440, height: 900 },
  args: ['--disable-dev-shm-usage']
});
const page = ctx.pages()[0] || (await ctx.newPage());

try {
  await page.goto(`${ORIGIN}/?atmosphereLab=1`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForSelector('[data-testid="atmosphere-lab-root"]', { timeout: 45000 });
  step('lab-mounted');

  // Ouvrir studio
  await page.keyboard.press('Control+,');
  await page.waitForTimeout(800);

  // Forcer un item player vertical 21x65 si besoin
  const prep = await page.evaluate(() => {
    const K = 'momentum.atmosphere.scenes.v3';
    const pack = JSON.parse(localStorage.getItem(K) || 'null');
    if (!pack?.scenes?.length) return { ok: false, reason: 'no-pack' };
    const sc = pack.scenes.find((s) => s.id === pack.activeSceneId) || pack.scenes[0];
    let player = sc.items.find((i) => i.type === 'mediaPlayer' || i.type === 'player');
    if (!player) {
      player = {
        id: 'player-r024',
        type: 'mediaPlayer',
        visible: true,
        locked: false,
        zIndex: 40,
        anchor: { x: 'center', y: 'center' },
        x: 0.5,
        y: 0.5,
        w: 0.21,
        h: 0.65,
        minW: 0.08,
        minH: 0.12,
        maxW: 0.95,
        maxH: 0.9,
        opacity: 1,
        props: { layout: 'vertical' }
      };
      sc.items.push(player);
    } else {
      player.w = 0.21;
      player.h = 0.65;
      player.props = { ...(player.props || {}), layout: 'vertical' };
    }
    localStorage.setItem(K, JSON.stringify(pack));
    return { ok: true, id: player.id, type: player.type };
  });
  step('prep-player', prep);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-testid="atmosphere-lab-root"]', { timeout: 45000 });
  await page.keyboard.press('Control+,');
  await page.waitForTimeout(1000);

  // Sélectionner le player
  const playerLayer = page.locator('.atm-layer-player, [data-type="mediaPlayer"], .atm-player').first();
  await playerLayer.click({ timeout: 10000 }).catch(() => {});
  await page.waitForTimeout(400);

  const handles = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];
  const handleResults = {};
  for (const h of handles) {
    const loc = page.locator(`.atm-handle-${h}`).first();
    const box = await loc.boundingBox().catch(() => null);
    const visible = await loc.isVisible().catch(() => false);
    let dragged = false;
    if (box && visible) {
      const start = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
      await page.mouse.move(start.x, start.y);
      await page.mouse.down();
      await page.mouse.move(start.x + (h.includes('e') ? 24 : h.includes('w') ? -24 : 0), start.y + (h.includes('s') ? 24 : h.includes('n') ? -24 : 0), {
        steps: 6
      });
      await page.mouse.up();
      dragged = true;
    }
    handleResults[h] = {
      visible,
      screenW: box ? Math.round(box.width) : null,
      screenH: box ? Math.round(box.height) : null,
      hitOk: Boolean(box && box.width >= 10 && box.height >= 10),
      dragged
    };
  }
  proof.resize.handles = handleResults;
  proof.resize.pass = handles.every((h) => handleResults[h]?.hitOk && handleResults[h]?.dragged);
  step('resize-handles', { pass: proof.resize.pass, handleResults });

  await page.screenshot({ path: join(PROOF, 'r024_resize_handles.png'), fullPage: false });

  const vertical = await page.evaluate(() => {
    const root = document.querySelector('.atm-player[data-layout="vertical"], .atm-player[data-density="tall"]');
    if (!root) return { ok: false, reason: 'no-vertical-player' };
    const art = root.querySelector('.atm-player-art');
    const meta = root.querySelector('.atm-player-meta');
    const btns = root.querySelector('.atm-player-btns');
    const rb = root.getBoundingClientRect();
    const ab = art?.getBoundingClientRect();
    const unused = Array.from(root.querySelectorAll('*')).some((el) =>
      /espace inutilisé/i.test(el.textContent || '')
    );
    return {
      ok: true,
      rootH: Math.round(rb.height),
      rootW: Math.round(rb.width),
      artH: ab ? Math.round(ab.height) : 0,
      artW: ab ? Math.round(ab.width) : 0,
      artRatio: ab && rb.height ? +(ab.height / rb.height).toFixed(3) : 0,
      hasMeta: Boolean(meta),
      hasBtns: Boolean(btns),
      unusedLabel: unused,
      justify: getComputedStyle(root).justifyContent
    };
  });
  proof.verticalPlayer = {
    ...vertical,
    pass: Boolean(
      vertical.ok &&
        vertical.artRatio >= 0.28 &&
        !vertical.unusedLabel &&
        vertical.justify !== 'center'
    )
  };
  step('vertical-player', proof.verticalPlayer);
  await page.screenshot({ path: join(PROOF, 'r024_vertical_player.png'), fullPage: false });
} catch (e) {
  blocker('studio-proof', e);
} finally {
  writeFileSync(join(PROOF, 'r024_studio_resize_vertical.json'), JSON.stringify(proof, null, 2));
  await ctx.close();
  console.log('[r024] wrote proof', proof.resize.pass, proof.verticalPlayer.pass);
}
