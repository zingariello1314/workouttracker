/**
 * R030 CAL — repos justifié vs empty, stripes Sport, stats mensuelles, sommeil si Garmin.
 */
import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROOF = join(__dirname, '../../diagnostics/momentum-atmosphere/proof');
const ORIGIN = process.env.R030_ORIGIN || process.env.R034_HMR_ORIGIN || 'http://127.0.0.1:3001';
mkdirSync(PROOF, { recursive: true });
const PASSWORD = 'R030Cal!99';

function ymd(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

const today = ymd(new Date());
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
await context.addInitScript(() => {
  window.__P8_RECIPE_ENABLE__ = true;
});
const page = await context.newPage();
let report = { round: 'R030', origin: ORIGIN, ok: false };
try {
  await page.goto(`${ORIGIN}/index.html?atmosphereLab=1`, {
    waitUntil: 'domcontentloaded',
    timeout: 60_000
  });
  const t0 = Date.now();
  while (Date.now() - t0 < 90_000) {
    if (await page.evaluate(() => Boolean(document.querySelector('[data-testid="atmosphere-lab-root"]')))) break;
    await page.waitForTimeout(1500);
  }

  const ident = await page.evaluate(async (password) => {
    const username = `r030_cal_${Date.now().toString(36)}`;
    const email = `${username}@r030.local`;
    const wait = Date.now();
    while ((!window.__P8_AUTH__?.register || window.__P8_AUTH__.loading) && Date.now() - wait < 30_000) {
      await new Promise((r) => setTimeout(r, 100));
    }
    if (!window.__P8_AUTH__?.register) return { ok: false, error: 'no register' };
    const reg = await window.__P8_AUTH__.register({
      username,
      email,
      password,
      firstName: 'R030',
      lastName: 'Cal',
      emailVerifiedAtSignup: true
    });
    if (!reg?.ok && !reg?.success && !window.__P8_AUTH__?.isAuthenticated) {
      const login = await window.__P8_AUTH__.login?.({ username, password });
      return { ok: Boolean(login?.ok || login?.success || window.__P8_AUTH__?.isAuthenticated), username, email };
    }
    return {
      ok: Boolean(window.__P8_AUTH__?.isAuthenticated || reg?.ok || reg?.success),
      username,
      email,
      userId: window.__P8_AUTH__?.userId || reg?.user?.id
    };
  }, PASSWORD);

  const seed = await page.evaluate(async (todayYmd) => {
    const shift = (n) => {
      const [y, m, d] = todayYmd.split('-').map(Number);
      const dt = new Date(y, m - 1, d - n);
      return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
    };
    const { createWorkoutRepository } = await import('/src/services/workout/createWorkoutRepository.js');
    const { createJustification } = await import('/src/utils/dayJustificationUtils.js');
    const userId = window.__P8_AUTH__?.userId;
    const scope = userId ? `user-${userId}` : null;
    if (!scope) return { ok: false, error: 'no-scope' };
    const repo = createWorkoutRepository('local');
    const workoutDay = shift(1);
    const restDay = shift(2);
    const emptyDay = shift(7);
    const stretchDay = shift(3);
    const runDay = shift(4);
    const gtgDay = shift(5);
    const mixDay = shift(6);
    const restJust = createJustification
      ? createJustification('repos', 'R030 repos justifié')
      : { reason: 'repos', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
    await repo.saveAggregate(scope, {
      reps: {
        [`${workoutDay}_101`]: '40',
        [`${mixDay}_101`]: '24'
      },
      checkedExercises: {
        [`${workoutDay}_101`]: true,
        [`${mixDay}_101`]: true
      },
      checkedStretches: {
        [`${stretchDay}_stretch_matin_hamstring`]: true,
        [`${mixDay}_stretch_soir_hip`]: true
      },
      dayJustifications: {
        [restDay]: restJust
      },
      enduranceData: {
        sessions: {
          boxing: [],
          pushups: [],
          gainage: [],
          swimming: [],
          jumprope: [],
          running: [
            {
              id: 'r030-run',
              date: runDay,
              distanceKm: 5.2,
              durationMin: 28,
              source: 'manual'
            }
          ]
        },
        challenges: [],
        gtg: {
          config: { selectedIds: ['101'] },
          days: {
            [gtgDay]: {
              exercises: {
                101: { slots: { a: { done: true, reps: 5 } } }
              }
            }
          },
          workoutSync: {}
        }
      }
    });
    const prog = {
      id: 'r030-prog',
      name: 'Programme R030 isolé',
      status: 'active',
      schedule: {
        dimanche: { name: 'Triceps', exercises: [{ id: 101, name: 'Pompes', series: '4×10' }] },
        lundi: { name: 'Dos', exercises: [{ id: 101, name: 'Pompes', series: '5×5' }] },
        mardi: { name: 'Repos', exercises: [] },
        mercredi: { name: 'Pecs', exercises: [{ id: 101, name: 'Pompes', series: '3×12' }] },
        jeudi: { name: 'Tirage', exercises: [{ id: 101, name: 'Pompes', series: '4×8' }] },
        vendredi: { name: 'Push', exercises: [{ id: 101, name: 'Pompes', series: '5×8' }] },
        samedi: { name: 'Pull', exercises: [{ id: 101, name: 'Pompes', series: '3×8' }] }
      }
    };
    await repo.saveProgramContext(scope, {
      programs: [prog],
      activeProgram: prog,
      weekVariant: 'A',
      isGymMode: false
    });
    return { ok: true, scope, workoutDay, restDay, emptyDay, stretchDay, runDay, gtgDay, mixDay, restJust };
  }, today);

  await page.evaluate(() => {
    const PACK_KEY = 'momentum.atmosphere.scenes.v3';
    const pack = JSON.parse(localStorage.getItem(PACK_KEY) || 'null');
    const training = pack?.scenes?.find((s) => s.preset === 'training' || s.name === 'Training');
    if (training) {
      pack.activeSceneId = training.id;
      localStorage.setItem(PACK_KEY, JSON.stringify(pack));
    }
  });
  await page.reload({ waitUntil: 'domcontentloaded', timeout: 60_000 });
  {
    const t1 = Date.now();
    while (Date.now() - t1 < 90_000) {
      if (await page.evaluate(() => Boolean(document.querySelector('[data-testid="atmosphere-lab-root"]')))) break;
      await page.waitForTimeout(1500);
    }
  }
  await page.evaluate(() => window.dispatchEvent(new Event('atm-sport-retry')));
  await page.waitForTimeout(3500);

  const cellProbe = await page.evaluate(async (seedDays) => {
    const { resolveAtmosphereSportCell } = await import('/src/dev/atmosphereLab/atmosphereCalendarCells.js');
    const months = window.__ATM_SPORT_BUNDLE__?.months || [];
    const byDate = {};
    for (const m of months) {
      for (const c of m.cells || []) {
        const ds = c.dateStr || c.date;
        if (!ds || c.type === 'pad') continue;
        const resolved = resolveAtmosphereSportCell(c.intensity || {}, {
          isToday: false,
          isFuture: Boolean(c.isFuture)
        });
        byDate[ds] = {
          kind: resolved.kind,
          status: c.intensity?.status,
          justification: c.intensity?.justification?.reason || null,
          level: c.intensity?.level,
          stripes: (c.intensity?.stripes || []).map((s) => s.kind)
        };
      }
    }
    const rest = byDate[seedDays.restDay] || null;
    const empty = byDate[seedDays.emptyDay] || null;
    const domRest = document.querySelectorAll('.atm-cal-sport-cell[data-kind="rest"]').length;
    return { rest, empty, domRest, sampleDates: Object.keys(byDate).slice(0, 5), restDay: seedDays.restDay };
  }, seed);

  const expected = await page.evaluate(async (seedDays) => {
    const { buildCalendarDayAllStripes } = await import('/src/utils/calendarDayAllStripes.js');
    const { createWorkoutRepository } = await import('/src/services/workout/createWorkoutRepository.js');
    const userId = window.__P8_AUTH__?.userId;
    const scope = userId ? `user-${userId}` : null;
    const data = await createWorkoutRepository('local').loadAggregate(scope);
    const byDay = {};
    for (const [label, ds] of Object.entries(seedDays)) {
      if (!ds || typeof ds !== 'string' || label === 'ok' || label === 'scope') continue;
      const stripes = buildCalendarDayAllStripes({
        garminData: null,
        workoutData: data,
        dateStr: ds,
        programs: []
      });
      byDay[label] = { date: ds, kinds: stripes.map((s) => s.kind), colors: stripes.map((s) => s.color) };
    }
    return { byDay, garminStatus: window.__ATM_SPORT_BUNDLE__?.coverage || null };
  }, seed);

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
      if (!el) return { present: false };
      const cells = [...el.querySelectorAll('.atm-cal-sport-cell')];
      const stripeColors = [...el.querySelectorAll('.atm-cal-markers div')]
        .map((d) => (d.getAttribute('style') || '').match(/background(?:-color)?:\s*([^;]+)/i)?.[1]?.trim())
        .filter(Boolean);
      const stats = el.querySelector('[data-testid="atm-cal-month-sport-stats"]')?.textContent || '';
      return {
        present: true,
        markersMode: el.getAttribute('data-markers-mode'),
        kinds: [...new Set(cells.map((c) => c.getAttribute('data-kind')))],
        stripeColors: [...new Set(stripeColors)],
        statsText: stats,
        restCells: cells.filter((c) => c.getAttribute('data-kind') === 'rest').length,
        emptyCells: cells.filter((c) => c.getAttribute('data-kind') === 'empty').length
      };
    });
    observations.push({ mode, ...snap });
    const cal = page.locator('[data-testid="atm-calendar-widget"]');
    if (await cal.count()) await cal.screenshot({ path: join(PROOF, `r030_cal_${mode}.png`) });
  }

  const kindsAll = new Set(observations.flatMap((o) => o.kinds || []));
  const expectedKinds = new Set(Object.values(expected?.byDay || {}).flatMap((d) => d.kinds || []));
  const hasRest =
    kindsAll.has('rest') ||
    cellProbe?.rest?.kind === 'rest' ||
    cellProbe?.rest?.status === 'rest' ||
    (cellProbe?.domRest || 0) > 0;
  const restVsEmpty =
    hasRest &&
    (observations.some((o) => (o.emptyCells || 0) > 0) ||
      cellProbe?.empty?.kind === 'empty' ||
      cellProbe?.empty?.kind === 'future');
  const hasWorkoutStripe = expectedKinds.has('workout');
  const hasStretch = expectedKinds.has('stretch');
  const hasGtg = expectedKinds.has('gtg');
  const hasRun = expectedKinds.has('momentumRun');
  const statsOk = Boolean(observations.some((o) => /séances|reps|j\. entraî/i.test(o.statsText || '')));
  const detailed = observations.find((o) => o.mode === 'detailed');
  const ok =
    ident?.ok &&
    seed?.ok &&
    hasRest &&
    restVsEmpty &&
    hasWorkoutStripe &&
    hasStretch &&
    hasGtg &&
    hasRun &&
    statsOk &&
    detailed?.markersMode === 'detailed';

  report = {
    round: 'R030',
    origin: ORIGIN,
    ident,
    seed: { ...seed, restJust: seed?.restJust?.reason },
    cellProbe,
    expected,
    observations,
    checks: {
      hasRest,
      restVsEmpty,
      hasWorkoutStripe,
      hasStretch,
      hasGtg,
      hasRun,
      statsOk,
      expectedKinds: [...expectedKinds],
      kindsAll: [...kindsAll],
      sleepNote: 'sommeil uniquement si Garmin sleep dans le modèle — absent ici (pas inventé)'
    },
    ok
  };
} catch (e) {
  report = { ...report, ok: false, error: String(e?.message || e).slice(0, 400) };
} finally {
  writeFileSync(join(PROOF, 'r030_calendar_parity.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
  await browser.close();
}
process.exit(report.ok ? 0 : 1);
