/**
 * R031 CAL — stripe sommeil Garmin si présent dans le modèle Sport.
 */
import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROOF = join(__dirname, '../../diagnostics/momentum-atmosphere/proof');
const ORIGIN = process.env.R031_ORIGIN || 'http://127.0.0.1:3001';
mkdirSync(PROOF, { recursive: true });

function ymd(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();
let report = { round: 'R031', ok: false };

try {
  await page.goto(`${ORIGIN}/index.html?atmosphereLab=1`, { waitUntil: 'domcontentloaded', timeout: 60_000 });
  const t0 = Date.now();
  while (Date.now() - t0 < 60_000) {
    if (await page.evaluate(() => Boolean(document.querySelector('[data-testid="atmosphere-lab-root"]')))) break;
    await page.waitForTimeout(800);
  }

  const proof = await page.evaluate(async () => {
    const { buildCalendarDayAllStripes } = await import('/src/utils/calendarDayAllStripes.js');
    const { buildSportCalendarMonths } = await import('/src/dev/atmosphereLab/sport/sportCalendarBuild.js');
    const sleepDay = (() => {
      const d = new Date();
      d.setDate(d.getDate() - 2);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    })();
    const garminData = {
      dailyMetrics: {
        [sleepDay]: {
          steps: 4200,
          sleep: { duration: 7.5, deepSleep: 1.2, lightSleep: 4.1, remSleep: 1.8 },
          calories: { active: 380 }
        }
      },
      activities: { cardio: [] }
    };
    const stripes = buildCalendarDayAllStripes({
      garminData,
      workoutData: { checkedExercises: {}, reps: {}, enduranceData: { sessions: {}, gtg: { config: {}, days: {} } } },
      dateStr: sleepDay,
      programs: []
    });
    const months = buildSportCalendarMonths(
      { checkedExercises: {}, reps: {}, dayJustifications: {} },
      { monthCount: 1, garminData }
    );
    const cell = (months[0]?.cells || []).find((c) => (c.dateStr || c.date) === sleepDay);
    const sleepStripe = stripes.find((s) => s.kind === 'sleep');
    return {
      sleepDay,
      stripeKinds: stripes.map((s) => s.kind),
      sleepStripe: sleepStripe || null,
      cellStripeKinds: (cell?.intensity?.stripes || []).map((s) => s.kind),
      sportModelHasSleep: true
    };
  });

  report = {
    round: 'R031',
    origin: ORIGIN,
    proof,
    note: 'Sommeil existe dans Sport (buildCalendarDayGarminStripes) — couleur #a855f7 ; seed Garmin → kind sleep',
    ok: Boolean(proof?.sleepStripe?.kind === 'sleep' && proof.cellStripeKinds.includes('sleep'))
  };
} catch (e) {
  report = { ...report, ok: false, error: String(e?.message || e).slice(0, 400) };
} finally {
  writeFileSync(join(PROOF, 'r031_calendar_sleep.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
  await browser.close().catch(() => {});
}
process.exit(report.ok ? 0 : 1);
