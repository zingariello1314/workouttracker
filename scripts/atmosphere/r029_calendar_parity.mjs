/**
 * R029 CAL — parité familles de marqueurs vs moteur Sport (compte isolé).
 * Exit 1 si kinds/stripes attendus absents.
 */
import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROOF = join(__dirname, '../../diagnostics/momentum-atmosphere/proof');
const ORIGIN = process.env.R029_ORIGIN || 'http://127.0.0.1:3001';
mkdirSync(PROOF, { recursive: true });
const PASSWORD = 'R029Cal!99';

function ymd(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

const today = ymd(new Date());
const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
await context.addInitScript(() => {
  window.__P8_RECIPE_ENABLE__ = true;
});
const page = await context.newPage();
let report = { round: 'R029', origin: ORIGIN, ok: false };
try {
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
    const username = `r029_cal_${Date.now().toString(36)}`;
    const email = `${username}@r029.local`;
    const wait = Date.now();
    while ((!window.__P8_AUTH__?.register || window.__P8_AUTH__.loading) && Date.now() - wait < 30_000) {
      await new Promise((r) => setTimeout(r, 100));
    }
    if (!window.__P8_AUTH__?.register) return { ok: false, error: 'no register' };
    const reg = await window.__P8_AUTH__.register({
      username,
      email,
      password,
      firstName: 'R029',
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
      const yy = dt.getFullYear();
      const mm = String(dt.getMonth() + 1).padStart(2, '0');
      const dd = String(dt.getDate()).padStart(2, '0');
      return `${yy}-${mm}-${dd}`;
    };
    const { createWorkoutRepository } = await import('/src/services/workout/createWorkoutRepository.js');
    const userId = window.__P8_AUTH__?.userId;
    const scope = userId ? `user-${userId}` : null;
    if (!scope) return { ok: false, error: 'no-scope' };
    const repo = createWorkoutRepository('local');
    const workoutDay = shift(1);
    const restDay = shift(2);
    const stretchDay = shift(3);
    const runDay = shift(4);
    const gtgDay = shift(5);
    const mixDay = shift(6);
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
        [restDay]: { reason: 'repos' }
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
              id: 'r029-run',
              date: runDay,
              distanceKm: 5.2,
              durationMin: 28,
              source: 'manual'
            }
          ]
        },
        challenges: [
          {
            id: 'r029-ch-auto',
            name: 'Course 10k',
            type: 'periode',
            mode: 'auto',
            targetValue: 10,
            progress: 5.2,
            status: 'active'
          },
          {
            id: 'r029-ch-man',
            name: 'Pompes manuelles',
            type: 'custom',
            mode: 'manual',
            targetValue: 50,
            progress: 10,
            status: 'active'
          }
        ],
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
      id: 'r029-prog',
      name: 'Programme R029 isolé',
      status: 'active',
      schedule: {
        dimanche: { name: 'Triceps- Épaules', exercises: [{ id: 101, name: 'Pompes', series: '4×10' }] },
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
    return { ok: true, scope, workoutDay, restDay, stretchDay, runDay, gtgDay, mixDay };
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
      if (await page.evaluate(() => Boolean(document.querySelector('[data-testid="atmosphere-lab-root"]')))) {
        break;
      }
      await page.waitForTimeout(1500);
    }
  }
  await page.evaluate(() => window.dispatchEvent(new Event('atm-sport-retry')));
  await page.waitForTimeout(3500);

  const expected = await page.evaluate(async (seedDays) => {
    const { buildCalendarDayAllStripes } = await import('/src/utils/calendarDayAllStripes.js');
    const { createWorkoutRepository } = await import('/src/services/workout/createWorkoutRepository.js');
    const userId = window.__P8_AUTH__?.userId;
    const scope = userId ? `user-${userId}` : null;
    const data = await createWorkoutRepository('local').loadAggregate(scope);
    const byDay = {};
    for (const [label, ds] of Object.entries(seedDays)) {
      if (!ds || label === 'ok' || label === 'scope') continue;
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
      const stripeColors = [...el.querySelectorAll('.atm-cal-markers div')].map((d) =>
        (d.getAttribute('style') || '').match(/background(?:-color)?:\s*([^;]+)/i)?.[1]?.trim()
      ).filter(Boolean);
      const stats = el.querySelector('[data-testid="atm-cal-month-sport-stats"]')?.textContent || '';
      const nums = cells.map((c) => c.querySelector('.atm-cal-daynum')?.getBoundingClientRect());
      let overlap = 0;
      for (let i = 0; i < nums.length; i += 1) {
        for (let j = i + 1; j < nums.length; j += 1) {
          const a = nums[i];
          const b = nums[j];
          if (!a || !b) continue;
          const hit = a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
          if (hit && Math.abs(a.left - b.left) < 4 && Math.abs(a.top - b.top) < 4) overlap += 1;
        }
      }
      return {
        present: true,
        markersMode: el.getAttribute('data-markers-mode'),
        markers: el.getAttribute('data-markers'),
        header: el.getAttribute('data-header'),
        source: el.getAttribute('data-source'),
        kinds: [...new Set(cells.map((c) => c.getAttribute('data-kind')))],
        stripeColors: [...new Set(stripeColors)],
        stripeCount: stripeColors.length,
        statsText: stats,
        dayConsult: Boolean(el.querySelector('[data-testid="atm-day-consult"]')),
        daynums: cells.filter((c) => c.querySelector('.atm-cal-daynum')?.textContent?.trim()).length,
        overlapPairs: overlap
      };
    });
    observations.push({ mode, ...snap });
    const cal = page.locator('[data-testid="atm-calendar-widget"]');
    if (await cal.count()) await cal.screenshot({ path: join(PROOF, `r029_cal_${mode}.png`) });
  }

  const kindsAll = new Set(observations.flatMap((o) => o.kinds || []));
  const stripeAll = new Set(observations.flatMap((o) => o.stripeColors || []));
  const expectedKinds = new Set(
    Object.values(expected?.byDay || {}).flatMap((d) => d.kinds || [])
  );
  const hasRest = kindsAll.has('rest');
  const hasWorkoutStripe = expectedKinds.has('workout');
  const hasStretch = expectedKinds.has('stretch');
  const hasGtg = expectedKinds.has('gtg');
  const hasRun = expectedKinds.has('momentumRun');
  const detailed = observations.find((o) => o.mode === 'detailed');
  const compact = observations.find((o) => o.mode === 'compact');
  const statsOk = Boolean(observations.some((o) => /séances|reps|j\. entraî/i.test(o.statsText || '')));
  const ok =
    ident?.ok &&
    seed?.ok &&
    observations.every((o) => o.present && o.source === 'canonical' && !o.dayConsult) &&
    compact?.markersMode === 'compact' &&
    detailed?.markersMode === 'detailed' &&
    hasRest &&
    hasWorkoutStripe &&
    hasStretch &&
    hasGtg &&
    hasRun &&
    statsOk &&
    observations.every((o) => (o.overlapPairs || 0) === 0);

  report = {
    round: 'R029',
    origin: ORIGIN,
    ident,
    seed,
    expected,
    observations,
    checks: {
      hasRest,
      hasWorkoutStripe,
      hasStretch,
      hasGtg,
      hasRun,
      statsOk,
      expectedKinds: [...expectedKinds],
      kindsAll: [...kindsAll],
      stripeAll: [...stripeAll]
    },
    ok
  };
} catch (e) {
  report = { ...report, ok: false, error: String(e?.message || e).slice(0, 400) };
} finally {
  writeFileSync(join(PROOF, 'r029_calendar_parity.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
  await browser.close();
}
process.exit(report.ok ? 0 : 1);
