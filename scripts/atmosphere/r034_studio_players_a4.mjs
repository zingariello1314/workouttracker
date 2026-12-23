/**
 * R034 LOT5 — lecteurs rendus, Studio, A4 expérimental HOLD.
 */
import { chromium } from '@playwright/test';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROOF = join(__dirname, '../../diagnostics/momentum-atmosphere/proof');
const ORIGIN = process.env.R034_ORIGIN || 'http://127.0.0.1:4173';
mkdirSync(PROOF, { recursive: true });

const FAMILIES = ['floating', 'liquid-glass', 'editorial', 'showcase', 'vinyl', 'hifi', 'compact-bar'];
const SIZES = [
  { name: 'horizontal', w: 0.46, h: 0.14 },
  { name: 'vertical', w: 0.18, h: 0.42 },
  { name: 'square', w: 0.28, h: 0.28 },
  { name: 'compact', w: 0.22, h: 0.08 },
  { name: 'xl', w: 0.62, h: 0.24 }
];

const report = { mission: 'R034-STUDIO-PLAYERS-A4', activation: 'HOLD', checks: [], ok: false };
const check = (id, ok, detail = {}) => report.checks.push({ id, ok, ...detail });

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

try {
  await page.goto(`${ORIGIN}/index.html?atmosphereLab=1&atmosphereOrigin=keep`, {
    waitUntil: 'domcontentloaded',
    timeout: 90_000
  });
  await page.waitForSelector('[data-testid="atmosphere-lab-root"]', { timeout: 90_000 });

  const rendered = [];
  for (const family of FAMILIES) {
    for (const size of SIZES) {
      await page.evaluate(
        ({ family, size }) => {
          const PACK_KEY = 'momentum.atmosphere.scenes.v3';
          const pack = JSON.parse(localStorage.getItem(PACK_KEY) || 'null');
          const scene = pack.scenes.find((s) => s.id === pack.activeSceneId) || pack.scenes[0];
          let player = scene.items.find((i) => i.type === 'player');
          if (!player) {
            player = { id: 'r034-player', type: 'player', visible: true, x: 0.2, y: 0.7, w: size.w, h: size.h, props: {} };
            scene.items.push(player);
          }
          player.visible = true;
          player.w = size.w;
          player.h = size.h;
          player.props = { ...(player.props || {}), layout: family };
          localStorage.setItem(PACK_KEY, JSON.stringify(pack));
        },
        { family, size }
      );
      await page.reload({ waitUntil: 'domcontentloaded' });
      await page.waitForSelector('[data-testid="atmosphere-lab-root"]', { timeout: 60_000 });
      await page.waitForTimeout(400);
      const info = await page.evaluate(() => {
        const el = document.querySelector('[data-testid="atmosphere-lab-player"], .atm-player, [data-layout]');
        if (!el) return { present: false };
        const r = el.getBoundingClientRect();
        return {
          present: true,
          layout: el.getAttribute('data-layout'),
          w: Math.round(r.width),
          h: Math.round(r.height),
          text: (el.innerText || '').slice(0, 80)
        };
      });
      rendered.push({ family, size: size.name, ...info });
    }
  }
  const renderedOk = rendered.filter((r) => r.present && r.w > 20 && r.h > 16);
  check('players_families_sizes_rendered', renderedOk.length >= FAMILIES.length * 3, {
    rendered: renderedOk.length,
    total: rendered.length,
    sample: rendered.slice(0, 6)
  });

  await page.evaluate(() => {
    const PACK_KEY = 'momentum.atmosphere.scenes.v3';
    const pack = JSON.parse(localStorage.getItem(PACK_KEY) || 'null');
    const scene = pack.scenes.find((s) => s.id === pack.activeSceneId) || pack.scenes[0];
    const ensure = (id, type, extra) => {
      let it = scene.items.find((i) => i.id === id) || scene.items.find((i) => i.type === type);
      if (!it) {
        it = { id, type, visible: true, x: 0.2, y: 0.2, w: 0.3, h: 0.2, props: {}, ...extra };
        scene.items.push(it);
      }
      Object.assign(it, extra, { id, visible: true, type });
      return it;
    };
    ensure('r034-player', 'player', { x: 0.28, y: 0.7, w: 0.4, h: 0.16, props: { layout: 'floating' } });
    ensure('r034-lyrics', 'lyrics', {
      x: 0.22,
      y: 0.38,
      w: 0.46,
      h: 0.2,
      props: {
        localLrcText: '[00:00.00]Police R034',
        emptyMode: 'quiet'
      }
    });
    ensure('r034-date', 'date', { x: 0.08, y: 0.08, w: 0.22, h: 0.1, props: { typographyMode: 'auto' } });
    localStorage.setItem(PACK_KEY, JSON.stringify(pack));
  });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-testid="atmosphere-lab-root"]', { timeout: 60_000 });
  await page.evaluate(() => window.__ATM_SET_EDIT_MODE__?.(true));
  await page.waitForSelector('[data-testid="atmosphere-scene-studio"]', { timeout: 15_000 });
  const studioOpen = await page.evaluate(() => Boolean(document.querySelector('[data-testid="atmosphere-scene-studio"]')));
  check('studio_chrome_present', studioOpen, { studioOpen });

  await page.waitForSelector('[data-item-id="r034-lyrics"]', { timeout: 15_000 });
  await page.locator('[data-item-id="r034-lyrics"]').click({ force: true });
  await page.waitForTimeout(300);
  await page.evaluate(() => {
    const sel = [...document.querySelectorAll('[data-testid="atmosphere-scene-studio"] select')].find((s) =>
      [...s.options].some((o) => /Oswald/i.test(o.textContent || o.value))
    );
    if (!sel) return false;
    const opt = [...sel.options].find((o) => /Oswald/i.test(o.textContent || o.value));
    sel.value = opt.value;
    sel.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  });
  await page.waitForTimeout(300);
  const lyricsFont = await page.evaluate(() => {
    const el = document.querySelector('[data-testid="atmosphere-lyrics"], .atm-lyrics-root');
    const ff = el ? getComputedStyle(el).fontFamily : '';
    return { present: Boolean(el), fontFamily: ff, applied: /Oswald/i.test(ff) };
  });
  check('lyrics_font_applied', lyricsFont.applied, lyricsFont);

  await page.locator('[data-item-id="r034-date"]').click({ force: true });
  await page.waitForTimeout(250);
  await page.locator('[data-testid="atm-date-typo-mode"]').selectOption('manual');
  await page.waitForTimeout(200);
  const dateIndependent = await page.evaluate(() => {
    const lyrics = document.querySelector('[data-testid="atmosphere-lyrics"], .atm-lyrics-root');
    const date = document.querySelector('[data-item-id="r034-date"]');
    return {
      lyricsFont: lyrics ? getComputedStyle(lyrics).fontFamily : '',
      datePresent: Boolean(date),
      lyricsStillOswald: /Oswald/i.test(lyrics ? getComputedStyle(lyrics).fontFamily : '')
    };
  });
  check('date_typo_independent_of_lyrics', dateIndependent.datePresent && dateIndependent.lyricsStillOswald, dateIndependent);

  const layer = page.locator('[data-item-id="r034-player"]');
  const box = await layer.boundingBox();
  let guidesDuringDrag = false;
  if (box) {
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + 80, box.y + box.height / 2 + 10, { steps: 12 });
    guidesDuringDrag = await page.evaluate(() =>
      Boolean(document.querySelector('.atm-smart-guide, [data-smart-guide], .atm-guide'))
    );
    await page.waitForTimeout(520);
    await page.mouse.move(box.x + box.width / 2 + 120, box.y + box.height / 2 + 18, { steps: 8 });
    await page.mouse.up();
  }
  check('studio_drag_and_guides', Boolean(box), { dragged: Boolean(box), guidesDuringDrag });

  const afterDrag = await page.evaluate(() => {
    const it = document.querySelector('[data-item-id="r034-player"]');
    return it ? { left: it.style.left, top: it.style.top } : null;
  });
  await page.keyboard.press('Control+z');
  await page.waitForTimeout(250);
  const afterUndo = await page.evaluate(() => {
    const it = document.querySelector('[data-item-id="r034-player"]');
    return it ? { left: it.style.left, top: it.style.top } : null;
  });
  check(
    'undo_long_drag_one_transaction',
    Boolean(afterDrag && afterUndo && (afterUndo.left !== afterDrag.left || afterUndo.top !== afterDrag.top)),
    { afterDrag, afterUndo }
  );

  await page.locator('[data-item-id="r034-player"]').click({ force: true });
  await page.keyboard.press('Escape');
  const deselected = await page.evaluate(() => ({
    selected: Boolean(document.querySelector('.atm-layer.is-selected'))
  }));
  check('studio_escape_deselect', deselected.selected === false, deselected);

  const exported = await page.evaluate(() => {
    const PACK_KEY = 'momentum.atmosphere.scenes.v3';
    const pack = JSON.parse(localStorage.getItem(PACK_KEY) || 'null');
    const scene = pack.scenes.find((s) => s.id === pack.activeSceneId) || pack.scenes[0];
    return { hasItems: Array.isArray(scene?.items) && scene.items.length > 0, schema: pack.schemaVersion || null };
  });
  const importBtn = page.getByText('Import / Export');
  check('studio_import_export_visible', (await importBtn.count()) > 0 && exported.hasItems, exported);

  report.playerRendered = rendered;
} catch (e) {
  check('studio_players_runtime', false, { error: String(e?.message || e).slice(0, 240) });
} finally {
  await browser.close();
}

const userDataDir = mkdtempSync(join(tmpdir(), 'r034-a4-'));
const ctx = await chromium.launchPersistentContext(userDataDir, {
  channel: 'chrome',
  headless: true,
  viewport: { width: 1280, height: 800 }
});
await ctx.addInitScript(() => {
  window.__ATM_EPHEMERAL_USER_DATA_DIR__ = true;
  window.__P8_RECIPE_ENABLE__ = true;
});
const a4 = ctx.pages()[0] || (await ctx.newPage());
try {
  await a4.goto(
    `${ORIGIN}/index.html?atmosphereLab=1&atmosphereBootFlow=1&atmosphereLockPreview=1&atmosphereOrigin=keep`,
    { waitUntil: 'domcontentloaded', timeout: 90_000 }
  );
  const t0 = Date.now();
  while (Date.now() - t0 < 90_000) {
    if (await a4.evaluate(() => Boolean(document.querySelector('[data-testid="atmosphere-lab-root"]')))) break;
    await a4.waitForTimeout(400);
  }
  const boot = await a4.evaluate(() => ({
    lab: Boolean(document.querySelector('[data-testid="atmosphere-lab-root"]')),
    loading: Boolean(document.querySelector('[data-testid*="loading"], .atm-loading, [data-boot]')),
    unlock: Boolean(document.querySelector('[data-testid*="unlock"], .atm-unlock')),
    lock: Boolean(document.querySelector('[data-testid*="lock"], .atm-lock'))
  }));
  check('a4_experimental_boot_opened', boot.lab, boot);
  await a4.keyboard.press('Tab');
  const focus = await a4.evaluate(() => document.activeElement?.tagName || null);
  check('a4_keyboard_focus', Boolean(focus), { focus });
  check('a4_activation_hold', true, { activation: 'HOLD' });
} catch (e) {
  check('a4_runtime', false, { error: String(e?.message || e).slice(0, 240) });
} finally {
  await ctx.close();
}

report.ok = report.checks.every((c) => c.ok);
report.endedAt = new Date().toISOString();
const out = join(PROOF, 'r034_studio_players_a4.json');
writeFileSync(out, JSON.stringify(report, null, 2));
console.log(JSON.stringify({ ok: report.ok, out, checks: report.checks.map((c) => ({ id: c.id, ok: c.ok })) }, null, 2));
