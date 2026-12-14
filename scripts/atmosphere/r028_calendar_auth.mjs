/**
 * R028 CAL — identité isolée register+login + aggregate canonique (pas démo bars).
 */
import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROOF = join(__dirname, '../../diagnostics/momentum-atmosphere/proof');
const ORIGIN = process.env.R028_ORIGIN || 'http://127.0.0.1:3001';
mkdirSync(PROOF, { recursive: true });
const PASSWORD = 'R028Cal!99';

function ymd(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
await context.addInitScript(() => {
  window.__P8_RECIPE_ENABLE__ = true;
});
const page = await context.newPage();
await page.goto(`${ORIGIN}/index.html?atmosphereLab=1`, {
  waitUntil: 'domcontentloaded',
  timeout: 60_000
});
const t0 = Date.now();
while (Date.now() - t0 < 90_000) {
  const lab = await page.evaluate(() =>
    Boolean(document.querySelector('[data-testid="atmosphere-lab-root"]'))
  );
  if (lab) break;
  await page.waitForTimeout(1500);
}

const ident = await page.evaluate(async (password) => {
  const username = `r028_cal_${Date.now().toString(36)}`;
  const email = `${username}@r028.local`;
  const wait = Date.now();
  while ((!window.__P8_AUTH__?.register || window.__P8_AUTH__.loading) && Date.now() - wait < 30_000) {
    await new Promise((r) => setTimeout(r, 100));
  }
  if (!window.__P8_AUTH__?.register) return { ok: false, error: 'no register' };
  const reg = await window.__P8_AUTH__.register({
    username,
    email,
    password,
    firstName: 'R028',
    lastName: 'Cal',
    emailVerifiedAtSignup: true
  });
  if (!reg?.ok && !window.__P8_AUTH__?.isAuthenticated) {
    const login = await window.__P8_AUTH__.login?.({ username, password });
    return { ok: Boolean(login?.ok || window.__P8_AUTH__?.isAuthenticated), username, email, login, reg };
  }
  return {
    ok: Boolean(window.__P8_AUTH__?.isAuthenticated || reg?.ok),
    username,
    email,
    userId: window.__P8_AUTH__?.userId || reg?.user?.id
  };
}, PASSWORD);

const seed = await page.evaluate(async () => {
  const { createWorkoutRepository } = await import('/src/services/workout/createWorkoutRepository.js');
  const userId = window.__P8_AUTH__?.userId;
  const scope = userId ? `user-${userId}` : null;
  if (!scope) return { ok: false, error: 'no-scope' };
  const repo = createWorkoutRepository('local');
  const reps = {};
  const checked = {};
  const now = new Date();
  for (let i = 0; i < 12; i += 1) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const ds = d.toISOString().slice(0, 10);
    if (i % 7 === 3) continue;
    reps[`${ds}_101`] = String(40 + i * 8);
    checked[`${ds}_101`] = true;
    reps[`${ds}_102`] = String(20 + i * 3);
    checked[`${ds}_102`] = i % 2 === 0;
  }
  await repo.saveAggregate(scope, {
    reps,
    checkedExercises: checked,
    exerciseDisplayNames: { 101: 'Pompes', 102: 'Tractions' },
    dailyVariations: {}
  });
  const prog = {
    id: 'r028-prog',
    name: 'Programme R028 isolé',
    status: 'active',
    schedule: {
      dimanche: { name: 'Triceps- Épaules', exercises: [{ id: 101, name: 'Pompes', series: '4×10' }] },
      lundi: { name: 'Dos', exercises: [{ id: 102, name: 'Tractions', series: '5×5' }] },
      mardi: { name: 'Repos', exercises: [] },
      mercredi: { name: 'Pecs', exercises: [{ id: 101, name: 'Pompes', series: '3×12' }] },
      jeudi: { name: 'Tirage', exercises: [{ id: 102, name: 'Tractions', series: '4×8' }] },
      vendredi: { name: 'Push', exercises: [{ id: 101, name: 'Pompes', series: '5×8' }] },
      samedi: { name: 'Pull', exercises: [{ id: 102, name: 'Tractions', series: '3×8' }] }
    }
  };
  await repo.saveProgramContext(scope, {
    programs: [prog],
    activeProgram: prog,
    weekVariant: 'A',
    isGymMode: false
  });
  return { ok: true, scope };
});

const sceneSwitch = await page.evaluate(() => {
  const PACK_KEY = 'momentum.atmosphere.scenes.v3';
  let pack;
  try {
    pack = JSON.parse(localStorage.getItem(PACK_KEY) || 'null');
  } catch {
    pack = null;
  }
  if (!pack?.scenes) return { ok: false, error: 'no-pack' };
  const training = pack.scenes.find((s) => s.preset === 'training' || s.name === 'Training');
  if (!training) {
    return { ok: false, error: 'no-training', names: pack.scenes.map((s) => s.name) };
  }
  pack.activeSceneId = training.id;
  pack.labFlags = { ...(pack.labFlags || {}), simAudio: false };
  localStorage.setItem(PACK_KEY, JSON.stringify(pack));
  return { ok: true, id: training.id, name: training.name };
});
await page.reload({ waitUntil: 'domcontentloaded', timeout: 60_000 });
{
  const t1 = Date.now();
  while (Date.now() - t1 < 90_000) {
    const lab = await page.evaluate(() =>
      Boolean(document.querySelector('[data-testid="atmosphere-lab-root"]'))
    );
    if (lab) break;
    await page.waitForTimeout(1500);
  }
}

await page.evaluate(() => window.dispatchEvent(new Event('atm-sport-retry')));
await page.waitForTimeout(3500);

const monthCounts = [1, 2, 3, 4, 6, 8];
const monthObs = [];
const monthSelect = page.locator('select[aria-label="Nombre de mois civils"]');
if (await monthSelect.count()) {
  for (const n of monthCounts) {
    await monthSelect.selectOption(String(n));
    await page.waitForTimeout(250);
    const nMonths = await page.locator('[data-testid="atm-cal-month"]').count();
    monthObs.push({ requested: n, rendered: nMonths });
  }
  await monthSelect.selectOption('1');
}

const modes = ['compact', 'standard', 'detailed'];
const observations = [];
for (const mode of modes) {
  const select = page.locator('[data-testid="atm-cal-markers-mode"]');
  if (await select.count()) {
    await select.selectOption(mode);
    await page.waitForTimeout(400);
  }
  const snap = await page.evaluate(() => {
    const el = document.querySelector('[data-testid="atm-calendar-widget"]');
    if (!el) return { present: false, sport: window.__ATM_SPORT_BUNDLE__ || null };
    const cells = [...el.querySelectorAll('.atm-cal-sport-cell')];
    const nums = cells.map((c) => (c.querySelector('.atm-cal-daynum')?.textContent || '').trim());
    return {
      present: true,
      markers: el.getAttribute('data-markers'),
      markersMode: el.getAttribute('data-markers-mode'),
      header: el.getAttribute('data-header'),
      source: el.getAttribute('data-source'),
      months: el.querySelectorAll('[data-testid="atm-cal-month"]').length,
      cells: cells.length,
      daynums: nums.filter(Boolean).length,
      kinds: [...new Set(cells.map((c) => c.getAttribute('data-kind')))],
      monthStats: el.querySelectorAll('.atm-cal-month-sport-stats').length,
      dayConsult: Boolean(el.querySelector('[data-testid="atm-day-consult"]')),
      sportMode: window.__ATM_SPORT_BUNDLE__?.mode,
      sessionName: window.__ATM_SPORT_BUNDLE__?.sessionName
    };
  });
  observations.push({ mode, ...snap });
  const cal = page.locator('[data-testid="atm-calendar-widget"]');
  if (await cal.count()) {
    await cal.screenshot({ path: join(PROOF, `r028_cal_${mode}.png`) });
  }
}

const report = {
  round: 'R028',
  origin: ORIGIN,
  ident,
  seed,
  sceneSwitch,
  monthObs,
  observations,
  ok:
    ident?.ok &&
    seed?.ok &&
    sceneSwitch?.ok &&
    observations.some((o) => o.present && o.source === 'canonical') &&
    observations.every((o) => !o.dayConsult) &&
    (monthObs.length === 0 || monthObs.every((m) => m.rendered === m.requested))
};
writeFileSync(join(PROOF, 'r028_calendar_auth.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
await browser.close();
process.exit(report.ok ? 0 : 1);
