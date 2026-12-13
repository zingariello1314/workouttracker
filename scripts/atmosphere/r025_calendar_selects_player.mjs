/**
 * R025 — preuves DOM : menus ouverts lisibles + barres calendrier + pochette vertical contain/ambient.
 */
import { chromium } from '@playwright/test';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROOF = join(__dirname, '../../diagnostics/momentum-atmosphere/proof');
const ORIGIN = process.env.R025_ORIGIN || 'http://127.0.0.1:3001';
mkdirSync(PROOF, { recursive: true });

console.log('[r025] start', ORIGIN);
const proof = {
  mission: 'R025-cal-select-player',
  at: new Date().toISOString(),
  origin: ORIGIN,
  selects: { pass: false },
  calendar: { pass: false },
  verticalPlayer: { pass: false }
};

const dir = mkdtempSync(join(tmpdir(), 'r025-ui-'));
const ctx = await chromium.launchPersistentContext(dir, {
  headless: true,
  viewport: { width: 1440, height: 900 },
  args: ['--disable-dev-shm-usage']
});
const page = ctx.pages()[0] || (await ctx.newPage());

try {
  // commit + abort fonts : évite hang DCL (R024/R025)
  await page.route('**://fonts.googleapis.com/**', (route) => route.abort());
  await page.route('**://fonts.gstatic.com/**', (route) => route.abort());
  const labUrl = `${ORIGIN}/?atmosphereLab=1&atmosphereCalLayoutDemo=1&atmosphereOrigin=keep`;
  await page.goto(labUrl, { waitUntil: 'commit', timeout: 25000 });
  await page.waitForSelector('[data-testid="atmosphere-lab-root"]', { timeout: 45000 });
  console.log('[r025] lab mounted');

  // Ensure calendar + player in scene
  await page.evaluate(() => {
    const K = 'momentum.atmosphere.scenes.v3';
    const pack = JSON.parse(localStorage.getItem(K) || 'null');
    if (!pack?.scenes?.length) return { ok: false };
    const sc = pack.scenes.find((s) => s.id === pack.activeSceneId) || pack.scenes[0];
    const ensure = (type, patch) => {
      let it = sc.items.find((i) => i.type === type);
      if (!it) {
        it = {
          id: `${type}-r025`,
          type,
          visible: true,
          locked: false,
          zIndex: 20,
          anchor: { x: 'left', y: 'top' },
          x: 0.2,
          y: 0.35,
          w: 0.36,
          h: 0.55,
          minW: 0.12,
          minH: 0.2,
          maxW: 0.9,
          maxH: 0.9,
          opacity: 1,
          props: {}
        };
        sc.items.push(it);
      }
      Object.assign(it, patch);
      it.visible = true;
      it.props = { ...(it.props || {}), ...(patch.props || {}) };
    };
    ensure('calendar', {
      w: 0.42,
      h: 0.62,
      props: { monthCount: 2, headerMode: 'standard', view: 'sport' }
    });
    ensure('player', {
      type: 'player',
      x: 0.72,
      y: 0.45,
      w: 0.21,
      h: 0.65,
      props: { layout: 'vertical' }
    });
    localStorage.setItem(K, JSON.stringify(pack));
    return { ok: true };
  });
  await page.reload({ waitUntil: 'commit', timeout: 25000 });
  await page.waitForSelector('[data-testid="atmosphere-lab-root"]', { timeout: 45000 });
  await page.waitForTimeout(2000);

  // SELECTS — open first atm-select and sample option colors
  const selectProbe = await page.evaluate(() => {
    const sel =
      document.querySelector('[data-testid="atm-calendar-widget"] select.atm-select') ||
      document.querySelector('.atm-lab select.atm-select') ||
      document.querySelector('.atm-lab select');
    if (!sel) return { ok: false, reason: 'no-select' };
    sel.focus();
    const cs = getComputedStyle(sel);
    const opt = sel.options?.[0];
    // Native option styles are limited; check color-scheme + select bg contrast
    const bg = cs.backgroundColor;
    const color = cs.color;
    const scheme = cs.colorScheme;
    return {
      ok: true,
      bg,
      color,
      scheme,
      optionCount: sel.options?.length || 0,
      optionText: opt?.textContent || null,
      darkScheme: scheme === 'dark' || /oklch\(0\.2|rgb\(\s*(2[0-9]|3[0-9]|4[0-5])/.test(bg)
    };
  });
  proof.selects = { ...selectProbe, pass: Boolean(selectProbe.ok && selectProbe.darkScheme) };
  console.log('[r025] selects', proof.selects);

  // Force header standard if present
  const headerSel = page.locator('[data-testid="atm-cal-header-mode-inline"]');
  if (await headerSel.count()) {
    await headerSel.selectOption('standard');
    await page.waitForTimeout(600);
  }

  const cal = await page.evaluate(() => {
    const root = document.querySelector('[data-testid="atm-calendar-widget"]');
    if (!root) return { ok: false, reason: 'no-cal' };
    const layout = window.__ATM_CAL_LAYOUT__ || null;
    const markers = root.getAttribute('data-markers');
    const stripeBars = root.querySelectorAll('.atm-cal-markers > div > div');
    const activityMarks = root.querySelectorAll('.atm-cal-activity-mark');
    const days = root.querySelectorAll('.atm-cal-sport-cell');
    let barVisible = 0;
    stripeBars.forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.height >= 2 && r.width >= 4) barVisible += 1;
    });
    return {
      ok: true,
      markers,
      cellPx: layout?.cellPx ?? null,
      density: layout?.density ?? null,
      headerMode: layout?.headerMode ?? root.getAttribute('data-header'),
      dayCount: days.length,
      stripeBarNodes: stripeBars.length,
      barVisible,
      activityMarks: activityMarks.length,
      pass: barVisible > 0 || activityMarks.length > 0
    };
  });
  proof.calendar = cal;
  console.log('[r025] calendar', cal);

  const player = await page.evaluate(() => {
    const p =
      document.querySelector('.atm-player[data-layout="vertical"]') ||
      document.querySelector('.atm-player[data-density="tall"]');
    if (!p) return { ok: false, reason: 'no-vertical' };
    const art = p.querySelector('.atm-player-art');
    const cs = art ? getComputedStyle(art) : null;
    return {
      ok: true,
      artFit: p.getAttribute('data-art-fit'),
      bgSize: cs?.backgroundSize || null,
      pass: p.getAttribute('data-art-fit') === 'ambient' || cs?.backgroundSize === 'contain'
    };
  });
  proof.verticalPlayer = player;
  console.log('[r025] player', player);

  await page.screenshot({ path: join(PROOF, 'r025_calendar_selects_player.png'), fullPage: false });
  proof.pass = Boolean(proof.selects.pass && proof.calendar.pass && proof.verticalPlayer.pass);
} catch (e) {
  proof.error = String(e?.message || e);
  console.log('[r025] ERROR', proof.error);
} finally {
  writeFileSync(join(PROOF, 'r025_calendar_selects_player.json'), JSON.stringify(proof, null, 2));
  await ctx.close();
  console.log('[r025] done pass=', proof.pass);
}
