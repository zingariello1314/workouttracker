/**
 * R035 C-06 — calendrier SIZE-09 sur plusieurs dimensions. Profil Playwright isolé.
 * N’écrit pas le compte personnel. 127.0.0.1 peut afficher le bandeau IndexedDB.
 */
import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROOF = join(__dirname, '../../diagnostics/momentum-atmosphere/proof');
const ORIGIN = process.env.R035_ORIGIN || 'http://127.0.0.1:4173';
mkdirSync(PROOF, { recursive: true });

const SIZES = [
  { name: '1280x720', w: 1280, h: 720 },
  { name: '1366x768', w: 1366, h: 768 },
  { name: '1920x1080', w: 1920, h: 1080 },
  { name: '2560x1440', w: 2560, h: 1440 }
];

const report = { mission: 'R035-CALENDAR-SIZE', origin: ORIGIN, sizes: [], checks: [], ok: false };
const check = (id, ok, detail = {}) => report.checks.push({ id, ok, ...detail });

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
  await page.locator('.atm-tab', { hasText: 'Scènes' }).click();
  await page.locator('button.atm-style-tile[data-preset="training"]').first().click();
  const saveBtn = page.locator('footer.atm-studio-foot button', { hasText: /^Enregistrer$/ });
  if ((await saveBtn.count()) && (await saveBtn.isEnabled())) await saveBtn.click();
  await page.evaluate(() => window.__ATM_SET_EDIT_MODE__?.(false));

  for (const size of SIZES) {
    await page.setViewportSize({ width: size.w, height: size.h });
    await page.waitForTimeout(400);
    const info = await page.evaluate(() => {
      const cal = document.querySelector('[data-testid="atm-calendar-widget"]');
      const kinds = [...document.querySelectorAll('[data-activity-kinds]')].map((el) => el.getAttribute('data-activity-kinds'));
      const r = cal?.getBoundingClientRect();
      return {
        present: Boolean(cal),
        w: r ? Math.round(r.width) : 0,
        h: r ? Math.round(r.height) : 0,
        kinds,
        text: (cal?.innerText || '').slice(0, 180),
        indexedDbBanner: /IndexedDB ne partage pas/i.test(document.body.innerText || '')
      };
    });
    const shot = join(PROOF, `r035_calendar_${size.name}.png`);
    await page.screenshot({ path: shot });
    report.sizes.push({ ...size, shot, ...info });
  }

  const present = report.sizes.filter((s) => s.present && s.w > 40);
  check('calendar_present_all_sizes', present.length === SIZES.length, { present: present.length });
  const kindsVisible = report.sizes.some((s) => (s.kinds || []).some(Boolean));
  const originBlocked = report.sizes.every((s) => s.indexedDbBanner);
  check('calendar_activity_kinds_attr', kindsVisible, {
    kinds: report.sizes.map((s) => s.kinds),
    originBlocked,
    note: originBlocked
      ? 'widgets montés ; cellules absentes car 127.0.0.1 bloque IndexedDB — SIZE-09 données PARTIAL'
      : 'kinds lus depuis data-activity-kinds'
  });
  report.ok = present.length === SIZES.length;
  report.size09 = originBlocked ? 'PARTIAL' : kindsVisible ? 'GO' : 'PARTIAL';
} catch (err) {
  report.error = String(err?.message || err);
  report.ok = false;
} finally {
  writeFileSync(join(PROOF, 'r035_calendar_size.json'), JSON.stringify(report, null, 2));
  await browser.close();
}

console.log(JSON.stringify({ ok: report.ok, failed: report.checks.filter((c) => !c.ok).map((c) => c.id), error: report.error || null }, null, 2));
