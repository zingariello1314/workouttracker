/**
 * R034 LOT4 — QuietQuest canonique via widget Atmosphere, compte serveur isolé.
 * Profil Playwright éphémère. Aucune mutation du compte personnel.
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
const PASSWORD = 'R034Qq!Canonical';

function ymd(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const userDataDir = mkdtempSync(join(tmpdir(), 'r034-qq-'));
const ctx = await chromium.launchPersistentContext(userDataDir, {
  channel: 'chrome',
  headless: true,
  viewport: { width: 1440, height: 900 },
  args: ['--disable-dev-shm-usage']
});
await ctx.addInitScript(() => {
  window.__ATM_EPHEMERAL_USER_DATA_DIR__ = true;
  window.__P8_RECIPE_ENABLE__ = true;
});
const page = ctx.pages()[0] || (await ctx.newPage());
const report = {
  mission: 'R034-QQ-CANONICAL',
  personalAccount: false,
  isolatedServerAccount: true,
  origin: ORIGIN,
  ok: false,
  checks: []
};
const check = (id, ok, detail = {}) => report.checks.push({ id, ok, ...detail });

try {
  await page.goto(`${ORIGIN}/index.html?atmosphereLab=1&atmosphereCanonicalMutate=1&atmosphereOrigin=keep`, {
    waitUntil: 'domcontentloaded',
    timeout: 90_000
  });
  await page.waitForSelector('[data-testid="atmosphere-lab-root"]', { timeout: 90_000 });

  const ident = await page.evaluate(async (password) => {
    const username = `r034_qq_${Date.now().toString(36)}`;
    const email = `${username}@r034.local`;
    const t0 = Date.now();
    while ((!window.__P8_AUTH__?.register || window.__P8_AUTH__.loading) && Date.now() - t0 < 30_000) {
      await new Promise((r) => setTimeout(r, 120));
    }
    if (!window.__P8_AUTH__?.register) return { ok: false, error: 'no_register' };
    const reg = await window.__P8_AUTH__.register({
      username,
      email,
      password,
      firstName: 'R034',
      lastName: 'Iso',
      emailVerifiedAtSignup: true
    });
    if (!window.__P8_AUTH__?.isAuthenticated) {
      await window.__P8_AUTH__.login?.({ username, password });
    }
    return {
      ok: Boolean(window.__P8_AUTH__?.isAuthenticated),
      username,
      email,
      userId: window.__P8_AUTH__?.userId || reg?.user?.id || null,
      personal: false
    };
  }, PASSWORD);
  check('isolated_account_authenticated', ident.ok && ident.userId, ident);
  if (!ident.ok) throw new Error('auth_failed');

  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-testid="atmosphere-lab-root"]', { timeout: 90_000 });

  const today = ymd();
  const seed = await page.evaluate(async ({ today, userId }) => {
    const scope = userId ? `user-${userId}` : null;
    if (!scope) return { ok: false, error: 'no_scope' };
    const prog = {
      id: 'r034-canon-prog',
      name: 'Programme R034 canonique',
      status: 'active',
      schedule: Object.fromEntries(
        ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'].map((d) => [
          d,
          { name: 'Push', exercises: [{ id: 901, name: 'Dips R034', series: '3×8' }] }
        ])
      )
    };
    const put = (dbName, store, value) =>
      new Promise((resolve, reject) => {
        const req = indexedDB.open(dbName);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(store)) db.createObjectStore(store, { keyPath: 'id' });
        };
        req.onsuccess = () => {
          const db = req.result;
          const tx = db.transaction(store, 'readwrite');
          tx.objectStore(store).put(value);
          tx.oncomplete = () => resolve(true);
          tx.onerror = () => reject(tx.error);
        };
        req.onerror = () => reject(req.error);
      });
    await put('WorkoutTrackerContextDB', 'contextData', {
      id: `context:${scope}`,
      programs: [prog],
      activeProgram: prog,
      weekVariant: 'A',
      isGymMode: false,
      lastSaved: new Date().toISOString()
    });
    await put('WorkoutTrackerDB', 'workouts', {
      id: scope,
      reps: {},
      checkedExercises: {},
      enduranceData: { sessions: {}, challenges: [] },
      lastSaved: new Date().toISOString()
    });
    return { ok: true, scope, today };
  }, { today, userId: ident.userId });
  check('program_seeded_isolated_scope', seed.ok, seed);

  await page.evaluate(() => {
    const PACK_KEY = 'momentum.atmosphere.scenes.v3';
    const pack = JSON.parse(localStorage.getItem(PACK_KEY) || 'null');
    const scene = pack.scenes.find((s) => s.id === pack.activeSceneId) || pack.scenes[0];
    let sess = scene.items.find((i) => i.type === 'sessionToday' || i.type === 'session');
    if (!sess) {
      sess = {
        id: 'r034-session',
        type: 'sessionToday',
        visible: true,
        x: 0.05,
        y: 0.2,
        w: 0.28,
        h: 0.55,
        props: {}
      };
      scene.items.push(sess);
    }
    sess.type = 'sessionToday';
    sess.visible = true;
    let cal = scene.items.find((i) => i.type === 'calendar');
    if (!cal) {
      cal = { id: 'r034-calendar', type: 'calendar', visible: true, x: 0.62, y: 0.18, w: 0.34, h: 0.5, props: {} };
      scene.items.push(cal);
    }
    cal.visible = true;
    localStorage.setItem(PACK_KEY, JSON.stringify(pack));
  });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-testid="atm-session-widget"]', { timeout: 60_000 });
  await page.waitForTimeout(1500);

  const beforeXp = await page.evaluate(() => window.__QUIET_QUEST__?.userData?.currentXP ?? window.__QUIET_QUEST__?.currentXP ?? null);
  const engine = await page.evaluate(() => ({
    present: Boolean(window.__QUIET_QUEST__?.awardSportSessionXp),
    engine: 'updateUserXP',
    userId: window.__QUIET_QUEST__?.userId || null
  }));
  check('quietquest_engine_live', engine.present, engine);

  const clicked = await page.evaluate(() => {
    const btn =
      document.querySelector('[data-testid="atm-session-check-901"]') ||
      document.querySelector('[data-testid^="atm-session-check-"]');
    if (!btn) return { ok: false, reason: 'no_check' };
    btn.click();
    const save = document.querySelector('[data-testid="atm-session-save"]');
    save?.click();
    return { ok: true, disabled: btn.disabled, save: Boolean(save) };
  });
  check('widget_check_and_save_clicked', clicked.ok, clicked);
  await page.waitForTimeout(1500);

  const afterSave = await page.evaluate(async ({ today, userId }) => {
    const scope = `user-${userId}`;
    const agg = await new Promise((resolve, reject) => {
      const req = indexedDB.open('WorkoutTrackerDB');
      req.onsuccess = () => {
        const db = req.result;
        const tx = db.transaction('workouts', 'readonly');
        const g = tx.objectStore('workouts').get(scope);
        g.onsuccess = () => resolve(g.result || null);
        g.onerror = () => reject(g.error);
      };
      req.onerror = () => reject(req.error);
    });
    const qq = window.__QUIET_QUEST__;
    return {
      checked: agg?.checkedExercises || agg?.data?.checkedExercises || null,
      xp: qq?.userData?.currentXP ?? qq?.currentXP ?? null,
      today
    };
  }, { today, userId: ident.userId });
  const checkedNow = Boolean(
    afterSave.checked && Object.keys(afterSave.checked).some((k) => k.startsWith(today) && afterSave.checked[k])
  );
  check('widget_action_persisted_canonical', checkedNow, afterSave);
  const awarded = afterSave.xp != null && beforeXp != null ? afterSave.xp >= beforeXp + 10 : afterSave.xp != null && afterSave.xp >= 10;
  check('quietquest_canonical_award', awarded, { beforeXp, afterXp: afterSave.xp });

  await page.evaluate(() => document.querySelector('[data-testid="atm-session-save"]')?.click());
  await page.waitForTimeout(800);
  const afterDup = await page.evaluate(() => window.__QUIET_QUEST__?.userData?.currentXP ?? window.__QUIET_QUEST__?.currentXP ?? null);
  check('no_double_award', afterDup === afterSave.xp, { afterSave: afterSave.xp, afterDup });

  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1500);
  const afterReload = await page.evaluate(async ({ today, userId }) => {
    const scope = `user-${userId}`;
    const agg = await new Promise((resolve, reject) => {
      const req = indexedDB.open('WorkoutTrackerDB');
      req.onsuccess = () => {
        const db = req.result;
        const tx = db.transaction('workouts', 'readonly');
        const g = tx.objectStore('workouts').get(scope);
        g.onsuccess = () => resolve(g.result || null);
        g.onerror = () => reject(g.error);
      };
      req.onerror = () => reject(req.error);
    });
    return {
      checked: agg?.checkedExercises || agg?.data?.checkedExercises || null,
      xp: window.__QUIET_QUEST__?.userData?.currentXP ?? null,
      widget: document.querySelector('[data-testid="atm-session-widget"]')?.innerText?.slice(0, 200) || null,
      today
    };
  }, { today, userId: ident.userId });
  check(
    'reload_persists',
    Boolean(afterReload.checked && Object.keys(afterReload.checked).some((k) => afterReload.checked[k])),
    afterReload
  );

  const calAfter = await page.evaluate(() => {
    const cal = document.querySelector('[data-testid="atm-calendar-widget"]');
    return {
      present: Boolean(cal),
      text: cal?.innerText?.slice(0, 240) || null,
      marked: Boolean(cal && /[1-9]/.test(cal.innerText || ''))
    };
  });
  check('calendar_widget_present_after_session', calAfter.present, calAfter);

  await page.goto(`${ORIGIN}/index.html`, { waitUntil: 'domcontentloaded', timeout: 90_000 });
  await page.waitForTimeout(1200);
  await page.keyboard.press('d');
  await page.waitForTimeout(2200);
  const todayUi = await page.evaluate((today) => {
    const body = document.body?.innerText || '';
    return {
      hasDips: /Dips R034/i.test(body),
      hasToday: /Aujourd|séance|exercice/i.test(body),
      snippet: body.slice(0, 280),
      today
    };
  }, today);
  check('sport_today_shows_canonical_exercise', Boolean(todayUi.hasDips), todayUi);

  await page.goto(`${ORIGIN}/index.html?atmosphereLab=1&atmosphereCanonicalMutate=1&atmosphereOrigin=keep`, {
    waitUntil: 'domcontentloaded'
  });
  await page.waitForSelector('[data-testid="atmosphere-lab-root"]', { timeout: 90_000 });
  const ctxRefresh = await page.evaluate(async ({ userId }) => {
    const scope = `user-${userId}`;
    const prog = {
      id: 'r034-canon-prog',
      name: 'Programme R034 actualisé',
      status: 'active',
      schedule: Object.fromEntries(
        ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'].map((d) => [
          d,
          { name: 'Pull', exercises: [{ id: 902, name: 'Tractions R034', series: '4×6' }] }
        ])
      )
    };
    await new Promise((resolve, reject) => {
      const req = indexedDB.open('WorkoutTrackerContextDB');
      req.onsuccess = () => {
        const db = req.result;
        const tx = db.transaction('contextData', 'readwrite');
        tx.objectStore('contextData').put({
          id: `context:${scope}`,
          programs: [prog],
          activeProgram: prog,
          weekVariant: 'A',
          isGymMode: false,
          lastSaved: new Date().toISOString()
        });
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => reject(tx.error);
      };
      req.onerror = () => reject(req.error);
    });
    window.dispatchEvent(new Event('atm-sport-retry'));
    await new Promise((r) => setTimeout(r, 1800));
    const widget = document.querySelector('[data-testid="atm-session-widget"]')?.innerText || '';
    return { widgetHasNew: /Tractions R034/i.test(widget), widget: widget.slice(0, 240) };
  }, { userId: ident.userId });
  check('contextdb_refresh_without_f5', ctxRefresh.widgetHasNew, ctxRefresh);

  report.ok = report.checks.every((c) => c.ok);
} catch (e) {
  report.ok = false;
  report.error = String(e?.message || e).slice(0, 400);
} finally {
  await ctx.close();
  const out = join(PROOF, 'r034_qq_canonical.json');
  writeFileSync(out, JSON.stringify(report, null, 2));
  console.log(JSON.stringify({ ok: report.ok, out, checks: report.checks.map((c) => ({ id: c.id, ok: c.ok })) }, null, 2));
  process.exit(report.ok ? 0 : 1);
}
