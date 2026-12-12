import { test } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * APE cost isolation (APE ON vs APE OFF) — profil Playwright isolé, données synthétiques.
 * APE_MODE=on|off|probe  — OFF = module apeScheduleAfterSave remplacé par un no-op via page.route (aucun fichier source modifié).
 * ON = module réel + instrumentation (timestamps schedule/start/end/idle) injectée à la volée.
 */
const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT_DIR = join(__dirname, '../../diagnostics/ape-baseline/recette/perf');
mkdirSync(OUT_DIR, { recursive: true });

const MODE = process.env.APE_MODE || 'probe';
const RUN_TAG = process.env.APE_RUN_TAG || 'run1';
const FIXED_TIME = '2026-11-16T09:00:00.000Z'; // lundi
const EX = [91001, 91002];
const NAMES = { 91001: 'Tractions pronation', 91002: 'Dips' };

function freshUser() {
  return { username: `ape_vert_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`, password: 'ApeVert!99' };
}

let ROUTE_HITS = 0;
async function installRoutes(page, mode) {
  if (mode === 'probe') return;
  await page.route('**/src/utils/sport/ape/apeScheduleAfterSave.js*', async (route) => {
    ROUTE_HITS += 1;
    if (mode === 'off') {
      await route.fulfill({
        status: 200,
        contentType: 'application/javascript',
        body: `export function scheduleApeEvaluateAfterSave(args, onDone){ (window.__APE_PERF__ ||= {events:[]}).events.push({t:performance.now(),type:'scheduled_noop'}); return () => {}; }\n`
      });
      return;
    }
    const resp = await route.fetch();
    let body = await resp.text();
    // instrumentation : mesure compute et publication (onDone) sans changer le calcul
    body = body.replace(
      'const result = evaluateApeAfterConfirmedSave(args);',
      `const __p = (window.__APE_PERF__ ||= {events:[]});
      __p.events.push({t:performance.now(),type:'compute_start'});
      const result = evaluateApeAfterConfirmedSave(args);
      __p.events.push({t:performance.now(),type:'compute_end',proposals:(result&&result.proposals||[]).length,evaluateMs:result&&result.timing&&result.timing.evaluateMs});`
    );
    body = body.replace(
      'if (!cancelled) onDone?.(result);',
      `if (!cancelled) { const __t = performance.now(); onDone?.(result); (window.__APE_PERF__.events).push({t:performance.now(),type:'publish_sync',ms:performance.now()-__t}); }`
    );
    body = body.replace('let idleId = null;', `(window.__APE_PERF__ ||= {events:[]}).events.push({t:performance.now(),type:'scheduled'});\n  let idleId = null;`);
    await route.fulfill({ response: resp, body });
  });
}

async function bootIsolatedSession(page, user) {
  await page.addInitScript(() => {
    window.__P8_RECIPE_ENABLE__ = true;
    window.__APE_PERF__ = window.__APE_PERF__ || { events: [] };
    window.__LT__ = [];
    try {
      new PerformanceObserver((list) => {
        for (const e of list.getEntries()) window.__LT__.push({ start: e.startTime, dur: e.duration, name: e.name });
      }).observe({ type: 'longtask', buffered: true });
    } catch {}
    window.__EVT__ = [];
    try {
      new PerformanceObserver((list) => {
        for (const e of list.getEntries()) window.__EVT__.push({ name: e.name, start: e.startTime, dur: e.duration, proc: e.processingEnd - e.processingStart, delay: e.processingStart - e.startTime, interactionId: e.interactionId });
      }).observe({ type: 'event', durationThreshold: 16, buffered: true });
    } catch {}
  });
  await page.goto('/', { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.waitForTimeout(1500);
  await page.waitForFunction(() => Boolean(window.__P8_AUTH__) || Boolean(window.__P8_RECIPE__), null, { timeout: 120000 });
  for (let attempt = 0; attempt < 4; attempt += 1) {
    try {
      await page.evaluate(async ({ username, password }) => {
        const { generateSalt, hashPassword } = await import('/src/utils/authCrypto.js');
        const { createUser, getUserByUsername } = await import('/src/utils/authIndexedDB.js');
        let existing = await getUserByUsername(username);
        if (!existing) {
          const id = crypto.randomUUID();
          const salt = generateSalt(16);
          const passwordHash = await hashPassword(password, salt);
          const now = new Date().toISOString();
          const created = await createUser({ id, username, firstName: 'APE', lastName: 'Perf', email: `${username}@ape.local`, emailVerified: true, passwordSalt: salt, passwordHash, avatarId: null, createdAt: now, updatedAt: now });
          if (!created.success) throw new Error(`createUser: ${created.error}`);
        }
        const t0 = Date.now();
        while (window.__P8_AUTH__.loading && Date.now() - t0 < 30000) await new Promise((r) => setTimeout(r, 100));
        const res = await window.__P8_AUTH__.login({ username, password, rememberMe: true });
        if (!res?.success) throw new Error(`login: ${res?.error || 'fail'}`);
      }, user);
      break;
    } catch (err) {
      console.log('[boot-attempt]', attempt, String(err?.message || err).slice(0, 200));
      if (!/Execution context was destroyed|Target closed|IDB_OPERATION_TIMEOUT/i.test(String(err?.message || err)) || attempt === 3) throw err;
      await page.waitForTimeout(800 * (attempt + 1));
      await page.goto('/', { waitUntil: 'domcontentloaded', timeout: 120000 });
      await page.waitForFunction(() => Boolean(window.__P8_AUTH__) || Boolean(window.__P8_RECIPE__), null, { timeout: 120000 });
    }
  }
  await page.waitForFunction(() => window.__P8_RECIPE__?.isAuthenticated === true && typeof window.__P8_RECIPE__?.updateData === 'function', null, { timeout: 120000 });
  await page.waitForFunction(() => window.__P8_RECIPE__?.isWorkoutDataLoading === false, null, { timeout: 60000 }).catch(() => {});
}

function lundis() {
  const out = [];
  const d = new Date('2025-01-06T12:00:00Z'); // lundi
  while (d.toISOString().slice(0, 10) < '2026-11-16') {
    out.push(d.toISOString().slice(0, 10));
    d.setUTCDate(d.getUTCDate() + 7);
  }
  return out;
}

async function seed(page) {
  await page.waitForFunction(() => typeof window.__P8_RECIPE__?.setPrograms === 'function' && window.__P8_RECIPE__?.isWorkoutDataLoading === false, null, { timeout: 120000 });
  await page.evaluate(
    async ({ ex, names, mondays }) => {
      const r = window.__P8_RECIPE__;
      const mk = (id) => ({ id, storageId: id, originalId: id, name: names[id], series: '4×5', type: 'standard' });
      const program = {
        id: 'ape_perf_prog', name: 'APE Perf Isolé', status: 'active', startDate: '2026-05-25T00:00:00.000Z', updatedAt: new Date().toISOString(),
        schedule: { lundi: { name: 'Lundi', exercises: ex.map(mk) }, vendredi: { name: 'Vendredi', exercises: [mk(ex[0])] } }
      };
      r.setPrograms([program]);
      r.setActiveProgram(program);
      for (let a = 0; a < 5; a += 1) {
        try { await Promise.resolve(r.persistProgramsPartial({ programs: [program], activeProgram: program })); break; } catch (e) { if (a === 4) throw e; await new Promise((res) => setTimeout(res, 1500 * (a + 1))); }
      }
      const checkedExercises = {}; const reps = {}; const exerciseSetLogs = {};
      for (const d of mondays) {
        for (const id of ex) {
          const key = `${d}_${id}`;
          const sets = d === '2025-03-10' ? 4 : 5;
          checkedExercises[key] = true; reps[key] = sets * 5;
          exerciseSetLogs[key] = { sets: Array.from({ length: sets }, () => ({ reps: 5 })), sourceSlotId: 'slot:lundi|main', inference: { method: 'manual', confidence: 1 } };
        }
      }
      const base = r.getDataSnapshot?.() || {};
      for (let a = 0; a < 5; a += 1) {
        try {
          await r.updateData({ ...base, checkedExercises, reps, exerciseSetLogs, exerciseDisplayNames: Object.fromEntries(ex.map((i) => [i, names[i]])), id: 'ape-perf-seed' }, { strict: true, skipCloud: true });
          break;
        } catch (e) {
          if (a === 4) throw e;
          await new Promise((res) => setTimeout(res, 1500 * (a + 1)));
        }
      }
    },
    { ex: EX, names: NAMES, mondays: lundis() }
  );
}



const RUN_ID = process.env.APE_RUN_ID || '1';
const REPS = Number(process.env.APE_REPS || 5);

const pct = (arr, q) => {
  if (!arr.length) return null;
  const s = [...arr].sort((a, b) => a - b);
  return Math.round(s[Math.min(s.length - 1, Math.floor((q / 100) * (s.length - 1)))] * 100) / 100;
};
const stats = (arr) => ({ n: arr.length, min: arr.length ? Math.round(Math.min(...arr) * 100) / 100 : null, p50: pct(arr, 50), p95: pct(arr, 95), max: arr.length ? Math.round(Math.max(...arr) * 100) / 100 : null, mean: arr.length ? Math.round((arr.reduce((a, b) => a + b, 0) / arr.length) * 100) / 100 : null });

async function toggle(page, sel) {
  const loc = page.locator(sel);
  try {
    await loc.click({ timeout: 6000 });
  } catch {
    await loc.focus();
    await page.keyboard.press('Space');
  }
}

async function nowIn(page) {
  return page.evaluate(() => performance.now());
}

async function cdpMetrics(cdp) {
  const { metrics } = await cdp.send('Performance.getMetrics');
  const m = Object.fromEntries(metrics.map((x) => [x.name, x.value]));
  return { TaskDuration: m.TaskDuration, ScriptDuration: m.ScriptDuration, LayoutDuration: m.LayoutDuration, RecalcStyleDuration: m.RecalcStyleDuration, JSHeapUsedSize: m.JSHeapUsedSize, Nodes: m.Nodes, LayoutCount: m.LayoutCount };
}

async function collectWindow(page, t0, t1) {
  return page.evaluate(({ t0, t1 }) => {
    const lt = (window.__LT__ || []).filter((e) => e.start + e.dur >= t0 && e.start <= t1);
    const ev = (window.__EVT__ || []).filter((e) => e.start >= t0 - 5 && e.start <= t1);
    const np = (window.__NP__ || []).filter((e) => e.t0 >= t0 - 5 && e.t0 <= t1);
    const ape = ((window.__APE_PERF__ && window.__APE_PERF__.events) || []).filter((e) => e.t >= t0 && e.t <= t1);
    return { longTasks: lt, events: ev, nextPaint: np, ape };
  }, { t0, t1 });
}

async function timedStep(page, name, fn) {
  const t0 = await nowIn(page);
  const wall0 = Date.now();
  const extra = await fn();
  const wallMs = Date.now() - wall0;
  const t1 = await nowIn(page);
  const w = await collectWindow(page, t0, t1);
  return { name, t0, t1, wallMs, ...w, extra: extra || null };
}

test.describe(`APE cost isolation ${MODE}`, () => {
  test('mesures', async ({ page }) => {
    test.setTimeout(580000);
    const report = { schema: 'momentum.apeCostIsolation.run.v1', label: 'APE cost isolation (pas de baseline pré-APE historique)', mode: MODE, runId: RUN_ID, startedAt: new Date().toISOString(), profile: 'playwright-isolated-synthetic', port: process.env.APE_PERF_PORT || '3014', fixture: { mondays: lundis().length, exercises: EX.length }, steps: {}, notes: [] };

    await page.addInitScript(() => {
      window.__NP__ = [];
      const stamp = (ev) => {
        const t0 = performance.now();
        requestAnimationFrame(() => requestAnimationFrame(() => window.__NP__.push({ type: ev.type, t0, nextPaintMs: performance.now() - t0 })));
      };
      for (const t of ['click', 'input', 'keydown']) window.addEventListener(t, stamp, { capture: true, passive: true });
    });
    await installRoutes(page, MODE);
    const consoleMsgs = [];
    page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && consoleMsgs.length < 40) consoleMsgs.push(m.type() + ': ' + m.text().slice(0, 220)); });
    page.on('pageerror', (e) => consoleMsgs.push('pageerror: ' + String(e).slice(0, 220)));
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Performance.enable');

    const bootT0 = Date.now();
    await bootIsolatedSession(page, freshUser());
    report.steps.boot = { ms: Date.now() - bootT0 };
    for (let a = 0; a < 4; a += 1) {
      try { await seed(page); break; } catch (e) {
        if (a === 3 || !/Execution context|WORKOUT_STORE_MISSING|Target closed/i.test(String(e))) throw e;
        report.notes.push('seed_retry_' + a + ': ' + String(e).slice(0, 80));
        await page.waitForTimeout(4000);
      }
    }

    // --- Cold : premier montage de l'onglet Aujourd'hui (modules lazy non encore chargés) ---
    const cold = await timedStep(page, 'cold_first_mount_today', async () => {
      await page.evaluate(() => window.__P8_RECIPE__?.setActiveTab?.('today'));
      await page.locator('[data-today-group], #today-ex-check-91001, button:has-text("Lun")').first().waitFor({ state: 'visible', timeout: 60000 });
    });
    await page.getByRole('button', { name: 'Lun', exact: true }).first().click();
    const coldReady = await timedStep(page, 'cold_workout_rows_visible', async () => {
      await page.locator('#today-ex-check-91001').waitFor({ state: 'visible', timeout: 60000 });
    });
    report.steps.cold = { firstMount: summarizeStep(cold), rowsVisible: summarizeStep(coldReady), note: 'cold = premier rendu après login+seed dans un contexte neuf ; serveur Vite déjà démarré (compilation dev non comprise si déjà en cache)' };

    // --- Flight Recorder (existant) ---
    let flightOk = false;
    try {
      flightOk = await page.evaluate(async () => {
        const diag = await import('/src/dev/todayDiagnostics/todayDiag.js');
        diag.startTodayDiagCapture();
        return true;
      });
    } catch (e) {
      report.notes.push(`flight_recorder_start_failed: ${String(e?.message || e).slice(0, 120)}`);
    }

    const m0 = await cdpMetrics(cdp);
    const tPhase0 = await nowIn(page);

    // --- Coche / décoche (+ autofill à la coche) ---
    const checkSteps = [];
    const autofillSteps = [];
    for (let i = 0; i < REPS; i += 1) {
      const repsInput = page.locator('input[placeholder="Reps"]').first();
      const c = await timedStep(page, `check_${i}`, async () => {
        await toggle(page, '#today-ex-check-91001');
        const t = Date.now();
        await page.waitForFunction(() => { const el = document.querySelector('input[placeholder="Reps"]'); return el && String(el.value).trim() !== ''; }, null, { timeout: 8000 }).catch(() => {});
        return { autofillWaitMs: Date.now() - t, repsValue: await repsInput.inputValue().catch(() => null) };
      });
      checkSteps.push(c);
      autofillSteps.push(c.extra?.autofillWaitMs ?? null);
      const u = await timedStep(page, `uncheck_${i}`, async () => {
        await toggle(page, '#today-ex-check-91001');
        await page.waitForTimeout(150);
      });
      checkSteps.push(u);
    }
    report.steps.checkUncheck = { steps: checkSteps.map(summarizeStep) };

    // --- Saisie reps (frappe) ---
    await page.locator('#today-ex-check-91001').check();
    await page.waitForTimeout(400);
    const typingSteps = [];
    for (let i = 0; i < REPS; i += 1) {
      const t = await timedStep(page, `typing_${i}`, async () => {
        const input = page.locator('input[placeholder="Reps"]').first();
        await input.click();
        await input.press('Control+a');
        await input.pressSequentially(String(20 + i), { delay: 40 });
      });
      typingSteps.push(t);
    }
    report.steps.typing = { steps: typingSteps.map(summarizeStep) };

    // --- Enregistrer + cascade post-save + interactions pendant le calcul APE ---
    const saveSteps = [];
    for (let i = 0; i < Math.max(3, REPS - 2); i += 1) {
      // rendre la séance "sale"
      const input = page.locator('input[placeholder="Reps"]').first();
      await input.click();
      await input.press('Control+a');
      await input.pressSequentially(String(25 + i), { delay: 20 });
      await page.waitForTimeout(250);
      const saveBtn = page.locator('[data-testid="today-session-save-exercises"]');
      await saveBtn.waitFor({ state: 'visible', timeout: 10000 });
      await page.evaluate(() => { window.__APE_PERF__ = window.__APE_PERF__ || { events: [] }; window.__APE_PERF__.events.push({ t: performance.now(), type: 'save_click_mark' }); });
      const s = await timedStep(page, `save_${i}`, async () => {
        await saveBtn.click();
        const tClick = Date.now();
        const savedHidden = await saveBtn.waitFor({ state: 'hidden', timeout: 15000 }).then(() => true).catch(() => false);
        const saveUiMs = Date.now() - tClick;
        if (!savedHidden) report.notes.push('save_button_not_hidden_after_15s_' + i + ': ' + (await saveBtn.innerText().catch(() => '?')) + ' disabled=' + (await saveBtn.isDisabled().catch(() => '?')));
        const fermer = page.getByRole('button', { name: 'Fermer', exact: true }).first();
        const modalSeen = await fermer.waitFor({ state: 'visible', timeout: 3000 }).then(() => true).catch(() => false);
        if (modalSeen) await fermer.click({ timeout: 5000 }).catch(() => {});
        // interactions concurrentes pendant la fenêtre idle/compute APE (à +50 ms puis +300 ms)
        const during = [];
        for (const delay of [50, 300]) {
          await page.waitForTimeout(delay);
          const t0 = await nowIn(page);
          await toggle(page, '#today-ex-check-91002');
          await page.waitForTimeout(100);
          await toggle(page, '#today-ex-check-91002');
          const t1 = await nowIn(page);
          during.push({ afterMs: delay, ...(await collectWindow(page, t0, t1)), t0, t1 });
        }
        // attendre idle APE (timeout rIC = 1200 ms) + stabilisation
        await page.waitForTimeout(2200);
        return { saveUiMs, during, feedbackModalSeen: modalSeen };
      });
      saveSteps.push(s);
      // si le brouillon de 91002 est sale, sauver pour repartir propre
      const dirty = await page.locator('[data-testid="today-session-save-exercises"]').isVisible().catch(() => false);
      if (dirty) {
        await page.locator('[data-testid="today-session-save-exercises"]').click({ timeout: 8000 }).catch(() => {});
        await page.locator('[data-testid="today-session-save-exercises"]').waitFor({ state: 'hidden', timeout: 30000 }).catch(() => {});
        await page.waitForTimeout(2200);
      }
    }
    report.steps.saveCascade = { steps: saveSteps.map((s) => ({ ...summarizeStep(s), saveUiMs: s.extra?.saveUiMs, duringApe: (s.extra?.during || []).map((d) => ({ afterMs: d.afterMs, longTasks: d.longTasks.length, longTaskMaxMs: d.longTasks.reduce((m, x) => Math.max(m, x.dur), 0), nextPaintMaxMs: d.nextPaint.reduce((m, x) => Math.max(m, x.nextPaintMs), 0), apeEventsInWindow: d.ape.map((a) => a.type) })) })) };

    // --- Navigation jour ---
    const navSteps = [];
    for (const label of [/^Ven\s*11/, /^Jeu\s*10/, /^Ven\s*11/, /^Sam\s*12/]) {
      const chip = page.locator('button', { hasText: label }).first();
      if (!(await chip.isVisible().catch(() => false))) { navSteps.push({ name: `nav_${label}`, skipped: true }); continue; }
      const n = await timedStep(page, `nav_${label}`, async () => {
        page.once('dialog', (d) => d.accept().catch(() => {}));
        await chip.click();
        await page.waitForTimeout(600);
      });
      navSteps.push(n);
    }
    report.steps.navigation = { steps: navSteps.map((n) => (n.skipped ? n : summarizeStep(n))) };

    const tPhase1 = await nowIn(page);
    const m1 = await cdpMetrics(cdp);
    report.cdpMetricsDelta = Object.fromEntries(Object.keys(m1).map((k) => [k, Math.round((m1[k] - m0[k]) * 1000) / 1000]));
    report.phaseMs = Math.round(tPhase1 - tPhase0);
    const apeEventsPre = await page.evaluate(() => (window.__APE_PERF__ && window.__APE_PERF__.events) || []);
    const ltWholePre = await page.evaluate(() => ({ count: (window.__LT__ || []).length, sumMs: Math.round((window.__LT__ || []).reduce((a, l) => a + l.dur, 0)) }));

    // --- Flight recorder (existant) : analyse AVANT reload ---
    if (flightOk) {
      report.flightRecorder = await page.evaluate(async () => {
        try {
          const diag = await import('/src/dev/todayDiagnostics/todayDiag.js');
          const analysis = diag.analyzeTodayDiag();
          const rows = analysis?.interactions || [];
          const byKind = {};
          for (const r of rows) {
            const k = r.kind || r.type || 'unknown';
            (byKind[k] ||= []).push(r.processingMs ?? null);
          }
          const ev = analysis?.snapshot?.events || [];
          const lts = ev.filter((e) => e.type === 'longtask');
          return {
            available: true,
            interactionCount: rows.length,
            processingMsByKind: Object.fromEntries(Object.entries(byKind).map(([k, v]) => { const n = v.filter((x) => x != null).sort((a, b) => a - b); return [k, { n: n.length, p50: n[Math.floor(n.length / 2)] ?? null, max: n[n.length - 1] ?? null }]; })),
            snapshotEvents: ev.length,
            longTaskEvents: lts.length,
            longTaskOver50: lts.filter((e) => Number(e.dur || e.duration || 0) > 50).length,
            droppedEvents: analysis?.snapshot?.droppedEvents ?? null,
            note: 'Flight Recorder V2 existant (todayDiag), analysé avant reload'
          };
        } catch (e) { return { available: false, error: String(e?.message || e).slice(0, 160) }; }
      });
    }

    // --- Warm : remount Today + reload ---
    const warmRemount = await timedStep(page, 'warm_remount_today', async () => {
      await page.evaluate(() => window.__P8_RECIPE__?.setActiveTab?.('data-entry'));
      await page.waitForTimeout(500);
      await page.evaluate(() => window.__P8_RECIPE__?.setActiveTab?.('today'));
      await page.locator('#today-ex-check-91001, button:has-text("Lun")').first().waitFor({ state: 'visible', timeout: 60000 });
    });
    const reloadT = Date.now();
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.__P8_RECIPE__?.isAuthenticated === true && window.__P8_RECIPE__?.isWorkoutDataLoading === false, null, { timeout: 120000 });
    await page.evaluate(() => window.__P8_RECIPE__?.setActiveTab?.('today'));
    await page.locator('button:has-text("Lun")').first().waitFor({ state: 'visible', timeout: 60000 });
    const reloadMs = Date.now() - reloadT;
    const navTiming = await page.evaluate(() => { const n = performance.getEntriesByType('navigation')[0]; return n ? { domContentLoaded: n.domContentLoadedEventEnd, load: n.loadEventEnd, responseEnd: n.responseEnd } : null; });
    report.steps.warm = { remount: summarizeStep(warmRemount), reloadToTodayVisibleMs: reloadMs, navTiming };

    // --- Agrégats ---
    const all = [...checkSteps, ...typingSteps, ...saveSteps];
    const ltAll = [];
    for (const s of [...checkSteps, ...typingSteps, ...saveSteps]) for (const l of s.longTasks) ltAll.push(l);
    const uniqLt = [...new Map(ltAll.map((l) => [`${Math.round(l.start)}`, l])).values()];
    report.aggregates = {
      checkNextPaintMs: stats(checkSteps.flatMap((s) => s.nextPaint.filter((n) => n.type === 'click').map((n) => n.nextPaintMs))),
      autofillWaitMs: stats(autofillSteps.filter((x) => x != null)),
      typingKeyNextPaintMs: stats(typingSteps.flatMap((s) => s.nextPaint.filter((n) => n.type === 'input').map((n) => n.nextPaintMs))),
      typingEventTimingDurationMs: stats(typingSteps.flatMap((s) => s.events.map((e) => e.dur))),
      saveUiMs: stats(saveSteps.map((s) => s.extra?.saveUiMs).filter((x) => x != null)),
      longTasksInInteractionSteps: { count: uniqLt.length, over50: uniqLt.filter((l) => l.dur > 50).length, over100: uniqLt.filter((l) => l.dur > 100).length, maxMs: uniqLt.reduce((m, l) => Math.max(m, l.dur), 0), sumMs: Math.round(uniqLt.reduce((a, l) => a + l.dur, 0)) },
      longTasksWholeSessionTotal: ltWholePre,
      duringApeNextPaintMaxMs: stats(saveSteps.flatMap((s) => (s.extra?.during || []).flatMap((d) => d.nextPaint.map((n) => n.nextPaintMs))))
    };
    const apeEvents = apeEventsPre;
    const computeRuns = [];
    let cur = null;
    for (const e of apeEvents) {
      if (e.type === 'compute_start') cur = { start: e.t };
      if (e.type === 'compute_end' && cur) { cur.end = e.t; cur.proposals = e.proposals; cur.evaluateMs = e.evaluateMs; computeRuns.push(cur); cur = null; }
    }
    report.ape = {
      eventsRaw: apeEvents,
      computeRuns: computeRuns.map((c) => ({ ...c, wallMs: Math.round((c.end - c.start) * 100) / 100 })),
      computeWallMs: stats(computeRuns.map((c) => c.end - c.start)),
      note: MODE === 'off' ? 'APE OFF : scheduleApeEvaluateAfterSave remplacé par no-op (page.route), aucun calcul' : 'APE ON : module réel + instrumentation injectée à la volée (non committée)'
    };
    report.consoleMsgs = consoleMsgs;
    report.routeHits = ROUTE_HITS;
    report.diagApe = await page.evaluate(async () => { const m = await import('/src/utils/sport/ape/apeScheduleAfterSave.js'); const r = window.__P8_RECIPE__; const p = r?.getActiveProgram?.(); return { scheduleFnSrc: String(m.scheduleApeEvaluateAfterSave).slice(0, 260), activeProgram: p ? { id: p.id, scheduleKeys: Object.keys(p.schedule || {}) } : null, apeMemoryKeys: Object.keys((r?.getDataSnapshot?.() || {}).apeDecisionMemory || {}) }; }).catch((e) => ({ error: String(e).slice(0, 160) }));
    report.finishedAt = new Date().toISOString();
    writeFileSync(join(OUT_DIR, `ape-run-${MODE}-${RUN_ID}.json`), JSON.stringify(report, null, 2));
  });
});

function summarizeStep(s) {
  return {
    name: s.name,
    wallMs: s.wallMs,
    longTasks: s.longTasks.map((l) => Math.round(l.dur)),
    longTaskCount: s.longTasks.length,
    longTaskOver50: s.longTasks.filter((l) => l.dur > 50).length,
    nextPaintMs: s.nextPaint.map((n) => Math.round(n.nextPaintMs * 10) / 10),
    eventTimingMs: s.events.map((e) => Math.round(e.dur)),
    apeEvents: s.ape.map((a) => a.type),
    autofill: s.extra && s.extra.autofillWaitMs != null ? { waitMs: s.extra.autofillWaitMs, value: s.extra.repsValue } : undefined
  };
}








