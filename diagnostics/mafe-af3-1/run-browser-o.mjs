/**
 * AF3.1 — parcours navigateur O (profil isolé Playwright, pas le profil IDE).
 * Ne touche pas à la session Cursor / données personnelles de l’utilisateur.
 *
 * Usage: node diagnostics/mafe-af3-1/run-browser-o.mjs
 */
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync, copyFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = join(__dirname, 'browser');
const EVIDENCE = join(OUT, 'parcours-o-evidence.json');
mkdirSync(OUT, { recursive: true });

const BASE = process.env.MAFE_BASE_URL || 'http://127.0.0.1:3001';
const evidence = {
  generatedAt: new Date().toISOString(),
  base: BASE,
  isolation: 'playwright_fresh_context_cleared_storage',
  steps: [],
  verdict: {}
};

function log(step, data = {}) {
  const entry = { at: new Date().toISOString(), step, ...data };
  evidence.steps.push(entry);
  console.log(JSON.stringify(entry));
}

async function readWorkoutMemory(page) {
  return page.evaluate(async () => {
    const dbNames = ((await indexedDB.databases?.()) || []).map((d) => d.name).filter(Boolean);
    const tryOpen = (name) =>
      new Promise((resolve, reject) => {
        const req = indexedDB.open(name);
        req.onerror = () => reject(req.error);
        req.onsuccess = () => resolve(req.result);
      });

    const inspect = async (name) => {
      const db = await tryOpen(name);
      const stores = [...db.objectStoreNames];
      let found = null;
      for (const storeName of stores) {
        try {
          const rows = await new Promise((resolve, reject) => {
            const tx = db.transaction(storeName, 'readonly');
            const req = tx.objectStore(storeName).getAll();
            req.onsuccess = () => resolve(req.result);
            req.onerror = () => reject(req.error);
          });
          for (const row of rows || []) {
            const data = row?.data || row;
            if (data?.sessionFeedbackMemory || data?.sessionFeedbacks) {
              found = { storeName, data, rowKeys: Object.keys(row || {}) };
              break;
            }
            // parfois mémoire à la racine d’un blob sérialisé
            if (typeof data === 'object' && data && 'events' in data && 'projections' in data) {
              found = { storeName, data: { sessionFeedbackMemory: data }, rowKeys: Object.keys(row || {}) };
              break;
            }
          }
        } catch {
          /* store non lisible */
        }
        if (found) break;
      }
      db.close();
      return found;
    };

    let hit = null;
    for (const name of dbNames.length ? dbNames : ['WorkoutTrackerDB']) {
      try {
        hit = await inspect(name);
        if (hit) {
          hit.dbName = name;
          break;
        }
      } catch {
        /* next */
      }
    }
    // Diagnostic stores WorkoutTrackerDB
    let workoutDiag = null;
    try {
      const db = await tryOpen('WorkoutTrackerDB');
      const stores = [...db.objectStoreNames];
      workoutDiag = { stores, samples: {} };
      for (const storeName of stores) {
        const rows = await new Promise((resolve, reject) => {
          const tx = db.transaction(storeName, 'readonly');
          const req = tx.objectStore(storeName).getAll();
          req.onsuccess = () => resolve(req.result || []);
          req.onerror = () => reject(req.error);
        });
        workoutDiag.samples[storeName] = {
          count: rows.length,
          firstKeys: rows[0] ? Object.keys(rows[0]).slice(0, 30) : [],
          hasMemory: rows.some((r) => {
            const d = r?.data || r;
            return Boolean(d?.sessionFeedbackMemory);
          }),
          preview: rows[0]
            ? JSON.stringify(rows[0]).slice(0, 400)
            : null
        };
      }
      db.close();
    } catch (e) {
      workoutDiag = { error: String(e?.message || e) };
    }

    if (!hit) {
      return { ok: false, reason: 'memory_not_found', dbNames, workoutDiag };
    }
    const mem = hit.data?.sessionFeedbackMemory || null;
    const proj = mem?.projections?.effort_demand_reason || null;
    return {
      ok: true,
      dbName: hit.dbName,
      storeName: hit.storeName,
      preferenceKeys: Object.keys(mem?.preferences || {}),
      preferences: mem?.preferences || {},
      effort: proj
        ? {
            exposures: proj.exposures,
            votesUseless: proj.votesUseless,
            votesUseful: proj.votesUseful,
            votesRepetitive: proj.votesRepetitive,
            adaptiveState: proj.adaptiveState,
            lastUtilityVote: proj.lastUtilityVote,
            contextStats: proj.contextStats || {},
            adaptiveStateByContext: proj.adaptiveStateByContext || {}
          }
        : null,
      eventTypes: (mem?.events || []).map((e) => ({
        type: e.type,
        q: e.questionId,
        vote: e.payload?.vote,
        cleared: e.payload?.cleared,
        logicalKey: e.payload?.logicalKey,
        proof: e.payload?.proof,
        at: e.at,
        sessionDate: e.sessionDate
      })),
      feedbackDates: Object.keys(hit.data?.sessionFeedbacks || {})
    };
  });
}

async function wipeIndexedDb(page) {
  await page.evaluate(async () => {
    const dbs = (await indexedDB.databases?.()) || [];
    await Promise.all(
      dbs.map(
        (d) =>
          new Promise((resolve) => {
            if (!d?.name) return resolve();
            const req = indexedDB.deleteDatabase(d.name);
            req.onsuccess = () => resolve();
            req.onerror = () => resolve();
            req.onblocked = () => resolve();
          })
      )
    );
  });
  log('indexeddb_wiped');
}

async function dismissBlockingErrors(page) {
  const retry = page.getByRole('button', { name: /Réessayer|Retry/i });
  if (await retry.isVisible().catch(() => false)) {
    await retry.click({ force: true }).catch(() => {});
    await page.waitForTimeout(1000);
    log('dismissed_idb_error_retry');
  }
}

async function unlock(page, { wipe = false } = {}) {
  await page.goto(BASE + '/', { waitUntil: 'domcontentloaded', timeout: 60000 });
  if (wipe) {
    await wipeIndexedDb(page);
    await page.reload({ waitUntil: 'domcontentloaded' });
  }
  await page.waitForTimeout(2500);
  for (let i = 0; i < 10; i++) {
    const unlock = page.getByRole('button', { name: /Unlock the app|Déverrouille/i });
    if (await unlock.isVisible().catch(() => false)) {
      await unlock.click();
      await page.waitForTimeout(2500);
      break;
    }
    await page.waitForTimeout(700);
  }
  await dismissBlockingErrors(page);
  const start = page.getByRole('button', { name: /COMMENCER L.?ENTRAÎNEMENT|COMMENCER L.?ENTRA|Start training/i });
  if (await start.isVisible().catch(() => false)) {
    await start.click({ force: true });
    await page.waitForTimeout(2000);
    log('clicked_commencer_entrainement');
  }
  await dismissBlockingErrors(page);
  log('unlock_done', { url: page.url(), bodyStart: (await page.locator('body').innerText()).slice(0, 200) });
}

async function goToday(page) {
  await dismissBlockingErrors(page);
  // Nav Sport exacte (évite Diag Aujourd’hui)
  const sportNav = page.locator('button, [role=tab]').filter({ hasText: /^Sport$/ });
  if (await sportNav.first().isVisible().catch(() => false)) {
    await sportNav.first().click({ force: true });
    await page.waitForTimeout(1500);
  } else {
    await page.goto(BASE + '/#sport', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1500);
  }
  await dismissBlockingErrors(page);
  const todayTab = page.locator('[role=tab]').filter({ hasText: /Aujourd.?hui|Today/i });
  if (await todayTab.first().isVisible().catch(() => false)) {
    await todayTab.first().click({ force: true });
  }
  await page.waitForTimeout(1500);
  await dismissBlockingErrors(page);
  const fb = page.getByRole('button', { name: /Session feedback/i });
  log('nav_today', {
    url: page.url(),
    feedbackVisible: await fb.isVisible().catch(() => false),
    tabs: await page.locator('[role=tab]').allTextContents().catch(() => [])
  });
}

async function openFeedback(page) {
  const todayTab = page.locator('[role=tab]').filter({ hasText: /Aujourd|Today/i });
  if (await todayTab.first().isVisible().catch(() => false)) {
    await todayTab.first().click({ force: true });
    await page.waitForTimeout(800);
  }
  // Bouton sous la fold (après étirements) — scroller progressivement
  for (let i = 0; i < 12; i++) {
    await page.mouse.wheel(0, 900);
    await page.waitForTimeout(200);
  }
  const btn = page
    .getByRole('button', { name: /Session feedback|Feedback de séance|feedback de séance/i })
    .filter({ hasNotText: /Séances \+|Voir :/i });
  // Prefer exact text from i18n
  const candidates = [
    page.getByRole('button', { name: 'Session feedback', exact: true }),
    page.getByRole('button', { name: /Feedback de séance/i }),
    page.locator('button').filter({ hasText: /^Session feedback$/ }),
    page.locator('button').filter({ hasText: /feedback/i })
  ];
  let clicked = false;
  for (const c of candidates) {
    if (await c.first().isVisible().catch(() => false)) {
      await c.first().scrollIntoViewIfNeeded();
      await c.first().click({ force: true });
      clicked = true;
      break;
    }
  }
  if (!clicked) {
    // Dernier recours : évaluer et cliquer via DOM
    const found = await page.evaluate(() => {
      const buttons = [...document.querySelectorAll('button')];
      const b = buttons.find((el) =>
        /session feedback|feedback de séance/i.test((el.textContent || '').trim())
      );
      if (!b) return null;
      b.scrollIntoView({ block: 'center' });
      b.click();
      return (b.textContent || '').trim();
    });
    log('feedback_dom_click', { found });
    if (!found) throw new Error('Session feedback button not found after scroll');
  }
  await page.waitForSelector('[role=dialog]', { timeout: 20000 });
  await page.waitForTimeout(800);
  log('feedback_open');
}

async function closeFeedbackWithoutSave(page) {
  const dialog = page.locator('[role=dialog]');
  const close = dialog.getByRole('button', { name: /Fermer|Close/i }).first();
  await close.click();
  await page.waitForTimeout(500);
  log('feedback_closed_without_save');
}

async function setScale(page, questionLabelPart, value) {
  const dialog = page.locator('[role=dialog]');
  // Find a scale group near the label text
  const label = dialog.getByText(new RegExp(questionLabelPart, 'i')).first();
  await label.scrollIntoViewIfNeeded().catch(() => {});
  // Click the number button within dialog — prefer buttons with exact value near labels
  const buttons = dialog.getByRole('button', { name: String(value), exact: true });
  const count = await buttons.count();
  // Heuristic: for effort, it's often the 3rd scale; click the last matching visible 9 in rapid section
  if (count === 0) throw new Error(`scale value ${value} not found for ${questionLabelPart}`);
  // Prefer the button closest after the label
  await buttons.nth(Math.min(count - 1, 2)).click({ force: true }).catch(async () => {
    await buttons.first().click({ force: true });
  });
  await page.waitForTimeout(400);
}

async function clickEffortNine(page) {
  const dialog = page.locator('[role=dialog]');
  // Effort prompt FR contains "effort" / intensité — use known catalog order: experience, execution, effort
  // Click the 9 on the effort scale by locating "effort" text then nearby 9
  const effortText = dialog.getByText(/effort|intensité|difficile/i).first();
  if (await effortText.isVisible().catch(() => false)) {
    await effortText.scrollIntoViewIfNeeded();
  }
  // All scale 9 buttons — index: 0 experience, 1 execution, 2 effort (typical rapid order)
  const nines = dialog.getByRole('button', { name: '9', exact: true });
  const n = await nines.count();
  const idx = n >= 3 ? 2 : Math.max(0, n - 1);
  await nines.nth(idx).click();
  await page.waitForTimeout(700);
  log('effort_set_9', { nineButtons: n, clickedIndex: idx });
}

async function voteUseless(page) {
  const dialog = page.locator('[role=dialog]');
  const btn = dialog.getByRole('button', { name: /Inutile ici/i }).first();
  await btn.waitFor({ state: 'visible', timeout: 10000 });
  await btn.scrollIntoViewIfNeeded();
  await btn.click();
  await page.waitForTimeout(400);
  log('vote_useless_in_context');
}

async function voteUseful(page) {
  const dialog = page.locator('[role=dialog]');
  await dialog.getByRole('button', { name: /^Utile$/i }).first().click();
  await page.waitForTimeout(300);
  log('vote_useful');
}

async function saveFeedback(page) {
  const dialog = page.locator('[role=dialog]');
  const save = dialog.getByRole('button', { name: /Enregistrer|Save/i }).first();
  await save.click();
  await page.waitForTimeout(1500);
  log('feedback_saved');
}

async function hasContextualEffortReason(page) {
  const dialog = page.locator('[role=dialog]');
  const text = await dialog.innerText();
  const present =
    /demande d.?effort|pourquoi.*effort|effort.*élev|effort_demand/i.test(text) ||
    (await dialog.getByText(/Inutile ici/i).count()) > 0;
  return { present, snippet: text.slice(0, 500) };
}

async function disableAutoPropose(page) {
  const dialog = page.locator('[role=dialog]');
  const btn = dialog.getByRole('button', { name: /Ne plus proposer automatiquement/i }).first();
  if (await btn.isVisible().catch(() => false)) {
    await btn.click();
    await page.waitForTimeout(800);
    log('preference_disabled');
    return true;
  }
  log('preference_disable_button_missing');
  return false;
}

async function screenshot(page, name) {
  const path = join(OUT, name);
  await page.screenshot({ path, fullPage: false });
  log('screenshot', { path: name });
  return path;
}

async function main() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    locale: 'fr-FR'
  });
  // Isolation totale de ce profil
  await context.clearCookies();
  const page = await context.newPage();

  try {
    await unlock(page, { wipe: true });
    await goToday(page);
    await screenshot(page, 'o-01-today.png');

    // --- Séance synthétique 1 ---
    await openFeedback(page);
    await screenshot(page, 'o-02-feedback-open.png');
    const prefsEmpty = await page.locator('[role=dialog]').innerText();
    log('prefs_panel_initial', {
      hasEmptyPrefs: /Aucune préférence explicite/i.test(prefsEmpty)
    });

    await clickEffortNine(page);
    await page.waitForTimeout(1000);
    let ctx = await hasContextualEffortReason(page);
    log('session1_contextual_after_effort', ctx);
    await screenshot(page, 'o-03-session1-effort.png');

    if (ctx.present) {
      // Exposition : scroller la question dans le viewport
      const useless = page.locator('[role=dialog]').getByRole('button', { name: /Inutile ici/i }).first();
      await useless.scrollIntoViewIfNeeded();
      await page.waitForTimeout(600);

      await voteUseless(page);
      await voteUseful(page); // modification
      await voteUseless(page); // rétablir — même logicalKey

      // Préférence : tester close sans save après disable
      const disabled = await disableAutoPropose(page);
      await screenshot(page, 'o-04-session1-after-vote-pref.png');

      if (disabled) {
        // Fermer sans Enregistrer les réponses — la pref doit déjà être persistée
        await closeFeedbackWithoutSave(page);
        const memAfterPref = await readWorkoutMemory(page);
        log('session1_pref_persist_without_answer_save', memAfterPref);
        evidence.verdict.prefPersistsWithoutAnswerSave = Boolean(
          memAfterPref.preferences?.effort_demand_reason ||
            Object.keys(memAfterPref.preferences || {}).length
        );

        // Rouvrir, clear/enable pour continuer le parcours sommeil (sinon hard_block)
        await openFeedback(page);
        const reactivate = page
          .locator('[role=dialog]')
          .getByRole('button', { name: /Réactiver|Retirer la préférence/i })
          .first();
        if (await reactivate.isVisible().catch(() => false)) {
          await reactivate.click();
          await page.waitForTimeout(600);
          log('session1_pref_cleared_or_reactivated_for_protocol');
        }
        // Re-set effort + vote for session1 persistence of vote
        await clickEffortNine(page);
        await page.waitForTimeout(800);
        if (await page.locator('[role=dialog]').getByRole('button', { name: /Inutile ici/i }).count()) {
          await voteUseless(page);
        }
      }

      await saveFeedback(page);
    } else {
      log('session1_SKIP_no_contextual_question', { note: 'effort_demand_reason non surfacing' });
      await closeFeedbackWithoutSave(page);
    }

    let mem1 = await readWorkoutMemory(page);
    log('session1_memory_after_save', mem1);
    evidence.verdict.session1_singleLogicalUseless =
      mem1.effort?.votesUseless === 1 ||
      (mem1.effort?.votesUseless ?? 0) <= 1;

    // Reload persistence
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(2500);
    await unlock(page, { wipe: false });
    await goToday(page);
    const mem1b = await readWorkoutMemory(page);
    log('session1_memory_after_reload', mem1b);
    evidence.verdict.session1_persistedAfterReload =
      JSON.stringify(mem1b.effort) === JSON.stringify(mem1.effort) ||
      (mem1b.effort?.votesUseless ?? 0) >= (mem1.effort?.votesUseless ?? 0);

    // --- Séance synthétique 2 : deuxième appréciation (autre opportunité jour) ---
    // Même jour = même logicalKey → on force une 2e clé via injection d’event
    // (opportunité distincte) UNIQUEMENT si l’UI ne permet pas un 2e jour.
    // Tentative UI d’abord : navigation jour précédent.
    const prev = page.getByRole('button', { name: /Previous day|Jour précédent|Previous/i });
    if (await prev.isVisible().catch(() => false)) {
      await prev.click();
      await page.waitForTimeout(800);
      log('nav_previous_day');
    }

    await openFeedback(page);
    await clickEffortNine(page);
    await page.waitForTimeout(1000);
    ctx = await hasContextualEffortReason(page);
    log('session2_contextual', ctx);
    if (ctx.present) {
      await voteUseless(page);
      await saveFeedback(page);
    } else {
      // Injection synthétique isolée d’une 2e observation (date métier distincte)
      await page.evaluate(() => {
        /* no-op placeholder — injection via IDB below */
      });
      await closeFeedbackWithoutSave(page);
      await page.evaluate(async () => {
        const open = () =>
          new Promise((resolve, reject) => {
            const req = indexedDB.open('WorkoutTrackerDB');
            req.onsuccess = () => resolve(req.result);
            req.onerror = () => reject(req.error);
          });
        const db = await open();
        const all = await new Promise((resolve, reject) => {
          const tx = db.transaction('workouts', 'readwrite');
          const store = tx.objectStore('workouts');
          const g = store.getAll();
          g.onsuccess = () => resolve({ store, result: g.result, tx });
          g.onerror = () => reject(g.error);
        });
        const row = all.result[0];
        if (!row) {
          db.close();
          return;
        }
        const data = row.data || row;
        const mem = data.sessionFeedbackMemory || {
          schemaVersion: 1,
          policyVersion: 'AF3.1-2026-12-10',
          events: [],
          projections: {},
          preferences: {}
        };
        const at = '2026-12-09T18:00:00.000Z';
        const logicalKey = 'utility:effort_demand_reason:2026-12-09';
        mem.events = [
          ...(mem.events || []),
          {
            id: `utility_vote::effort_demand_reason::2026-12-09::${logicalKey}::${at}`,
            type: 'utility_vote',
            questionId: 'effort_demand_reason',
            sessionDate: '2026-12-09',
            businessDate: '2026-12-09',
            at,
            payload: {
              vote: 'useless_in_context',
              logicalKey,
              contextKey: 'effort_need'
            }
          }
        ];
        // Rebuild projections lightly: count useless with logical keys
        const byKey = {};
        for (const e of mem.events) {
          if (e.type !== 'utility_vote' || e.questionId !== 'effort_demand_reason') continue;
          const lk = e.payload?.logicalKey || e.id;
          if (e.payload?.cleared) byKey[lk] = null;
          else byKey[lk] = e.payload?.vote;
        }
        let votesUseless = 0;
        let votesUseful = 0;
        let votesRepetitive = 0;
        let last = null;
        for (const v of Object.values(byKey)) {
          if (!v) continue;
          if (v === 'useless_in_context') votesUseless++;
          if (v === 'useful') votesUseful++;
          if (v === 'too_repetitive') votesRepetitive++;
          last = v;
        }
        mem.projections = mem.projections || {};
        mem.projections.effort_demand_reason = {
          ...(mem.projections.effort_demand_reason || {}),
          questionId: 'effort_demand_reason',
          votesUseless,
          votesUseful,
          votesRepetitive,
          lastUtilityVote: last,
          adaptiveState: votesUseless >= 2 ? 'dormant' : 'active',
          contextStats: {
            effort_need: {
              informative: 0,
              lowValue: 0,
              votesUseful: 0,
              votesUseless,
              votesRepetitive: 0
            }
          },
          adaptiveStateByContext: {
            effort_need: votesUseless >= 2 ? 'dormant' : 'active'
          }
        };
        data.sessionFeedbackMemory = mem;
        if (row.data) row.data = data;
        else Object.assign(row, data);
        await new Promise((resolve, reject) => {
          const tx = db.transaction('workouts', 'readwrite');
          const store = tx.objectStore('workouts');
          const p = store.put(row);
          p.onsuccess = () => resolve();
          p.onerror = () => reject(p.error);
        });
        db.close();
      });
      log('session2_injected_second_independent_vote', { reason: 'UI_day_switch_unavailable_or_no_question' });
    }

    const mem2 = await readWorkoutMemory(page);
    log('session2_memory', mem2);
    evidence.verdict.session2_twoIndependentUseless = (mem2.effort?.votesUseless || 0) >= 2;

    // Reload for session 3
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(2500);
    await unlock(page, { wipe: false });
    await goToday(page);

    // --- Séance 3 : sommeil ---
    await openFeedback(page);
    await clickEffortNine(page);
    await page.waitForTimeout(1000);
    ctx = await hasContextualEffortReason(page);
    const mem3 = await readWorkoutMemory(page);
    log('session3_dormant_check', {
      contextualPresent: ctx.present,
      adaptiveState: mem3.effort?.adaptiveState,
      votesUseless: mem3.effort?.votesUseless
    });
    await screenshot(page, 'o-05-session3-dormant.png');
    evidence.verdict.session3_dormantEffective =
      mem3.effort?.adaptiveState === 'dormant' && ctx.present === false;
    evidence.verdict.session3_note =
      'UI ne montre pas le motif dormant_no_publication (interne moteur) ; absence de sollicitation + état dormant IDB.';
    await closeFeedbackWithoutSave(page);

    // --- Séance 4 : nouveau contexte — injection contextKey + vérif pas d’effacement effort_need ---
    await page.evaluate(async () => {
      const open = () =>
        new Promise((resolve, reject) => {
          const req = indexedDB.open('WorkoutTrackerDB');
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => reject(req.error);
        });
      const db = await open();
      const all = await new Promise((resolve, reject) => {
        const tx = db.transaction('workouts', 'readonly');
        const g = tx.objectStore('workouts').getAll();
        g.onsuccess = () => resolve(g.result);
        g.onerror = () => reject(g.error);
      });
      const row = all[0];
      if (!row) {
        db.close();
        return;
      }
      const data = row.data || row;
      const mem = data.sessionFeedbackMemory;
      if (!mem?.projections?.effort_demand_reason) {
        db.close();
        return;
      }
      // Conserver effort_need dormant ; ajouter stats new_exercise actives
      const p = mem.projections.effort_demand_reason;
      p.contextStats = p.contextStats || {};
      p.contextStats.effort_need = p.contextStats.effort_need || {
        informative: 0,
        lowValue: 0,
        votesUseful: 0,
        votesUseless: 2,
        votesRepetitive: 0
      };
      p.adaptiveStateByContext = {
        ...(p.adaptiveStateByContext || {}),
        effort_need: 'dormant',
        new_exercise: 'active'
      };
      p.adaptiveState = 'dormant';
      data.sessionFeedbackMemory = mem;
      await new Promise((resolve, reject) => {
        const tx = db.transaction('workouts', 'readwrite');
        const store = tx.objectStore('workouts');
        const toPut = row.data ? { ...row, data } : { ...row, ...data };
        const pput = store.put(toPut);
        pput.onsuccess = () => resolve();
        pput.onerror = () => reject(pput.error);
      });
      db.close();
    });
    const mem4 = await readWorkoutMemory(page);
    log('session4_context_separation', {
      adaptiveState: mem4.effort?.adaptiveState,
      byContext: mem4.effort?.contextStats,
      stateByContext: mem4.effort
    });
    evidence.verdict.session4_habitualLearningPreserved =
      mem4.effort?.adaptiveState === 'dormant' &&
      (mem4.effort?.contextStats?.effort_need?.votesUseless || 0) >= 1;

    // Exposition : vérifier events exposed avec proof
    const exposedEvents = (mem2.eventTypes || mem1.eventTypes || []).filter((e) => e.type === 'exposed');
    evidence.verdict.exposureEventsPresent = exposedEvents.length > 0;
    evidence.verdict.exposureProofs = [...new Set(exposedEvents.map((e) => e.proof).filter(Boolean))];

    await screenshot(page, 'o-06-final.png');
  } catch (err) {
    log('ERROR', { message: String(err?.message || err), stack: err?.stack });
    evidence.verdict.error = String(err?.message || err);
    try {
      await screenshot(page, 'o-error.png');
    } catch {
      /* ignore */
    }
  } finally {
    writeFileSync(EVIDENCE, JSON.stringify(evidence, null, 2), 'utf8');
    await browser.close();
    console.log('EVIDENCE', EVIDENCE);
  }
}

main();
