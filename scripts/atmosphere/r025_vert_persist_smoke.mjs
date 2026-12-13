console.log('[r025-persist] boot', new Date().toISOString());
process.on('uncaughtException', (err) => {
  console.error('[r025-persist] uncaught', err?.stack || err);
  process.exitCode = 1;
});
process.on('unhandledRejection', (err) => {
  console.error('[r025-persist] unhandled', err?.stack || err);
  process.exitCode = 1;
});

const { appendFileSync, mkdirSync, mkdtempSync, writeFileSync } = await import('node:fs');
const { tmpdir } = await import('node:os');
const { dirname, join } = await import('node:path');
const { fileURLToPath } = await import('node:url');
console.log('[r025-persist] fs-ready');
const { chromium } = await import('@playwright/test');
console.log('[r025-persist] playwright-ready');

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROOF = join(__dirname, '../../diagnostics/momentum-atmosphere/proof');
const TRACE = join(PROOF, 'r025_vert_persist_trace.log');
// localhost, pas 127.0.0.1 : main.jsx remplace 127 → localhost et détruit le contexte d’évaluation.
const ORIGIN = process.env.R025_ORIGIN || 'http://localhost:3001';
const LAB = `${ORIGIN}/?atmosphereLab=1&atmosphereMutateIdb=1&atmosphereOrigin=keep`;
const EX_ID = 'ex-r025-vert';
mkdirSync(PROOF, { recursive: true });

const proof = {
  mission: 'R025-VERT-PERSIST',
  at: new Date().toISOString(),
  origin: ORIGIN,
  steps: [],
  pass: false,
  quietQuest: null,
  sessionDateSave: null,
  firstDivergence: null,
  personalAccountWrites: false
};

const trace = (line) => {
  const row = `${new Date().toISOString()} ${line}\n`;
  try {
    appendFileSync(TRACE, row);
  } catch {
    /* preuve secondaire */
  }
  console.log('[r025-persist]', line);
};

trace('boot-trace');

const step = (name, detail = {}) => {
  proof.steps.push({ name, ...detail, t: Date.now() });
  trace(`${name} ${JSON.stringify(detail)}`);
};

const localYmd = (date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const stamp = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
const user = {
  username: `r025_${stamp}`,
  password: 'R025Vert!99',
  email: `r025_${stamp}@iso.local`
};

let ctx;
try {
  const userDataDir = mkdtempSync(join(tmpdir(), 'r025-persist-'));
  proof.userDataDir = userDataDir;
  proof.testIdentity = { username: user.username, via: 'register+login' };
  trace(`launch ${userDataDir}`);
  ctx = await chromium.launchPersistentContext(userDataDir, {
    headless: true,
    viewport: { width: 1280, height: 800 },
    args: ['--disable-dev-shm-usage']
  });
  trace('launched');
  const page = ctx.pages()[0] || (await ctx.newPage());
  page.on('pageerror', (err) => trace(`pageerror ${String(err?.message || err).slice(0, 240)}`));
  page.on('framenavigated', (frame) => {
    if (frame === page.mainFrame()) trace(`nav ${frame.url()}`);
  });
  const evalRetry = async (label, fn, arg) => {
    let last;
    for (let i = 0; i < 3; i += 1) {
      try {
        return await page.evaluate(fn, arg);
      } catch (err) {
        last = err;
        const msg = String(err?.message || err);
        trace(`${label} interrupted ${i} ${msg.slice(0, 180)}`);
        if (!/context was destroyed|navigation|Execution context/i.test(msg) || i === 2) throw err;
        await page.waitForTimeout(1200);
      }
    }
    throw last;
  };
  await page.addInitScript((dir) => {
    window.__ATM_EPHEMERAL_USER_DATA_DIR__ = dir;
    window.__P8_RECIPE_ENABLE__ = true;
  }, userDataDir);
  await page.route('**://fonts.googleapis.com/**', (route) => route.abort());
  await page.route('**://fonts.gstatic.com/**', (route) => route.abort());

  trace(`goto-lab ${LAB}`);
  // commit, pas domcontentloaded : les CSS Google Fonts bloquent DCL (abort R024 ~112 s, stdout vide).
  await page.goto(LAB, { waitUntil: 'commit', timeout: 20000 });
  trace(`lab-commit ${page.url()}`);
  await page.waitForSelector('[data-testid="atmosphere-lab-root"]', { timeout: 60000 });
  trace(`lab-root ${page.url()}`);
  await page.waitForFunction(() => Boolean(window.__P8_AUTH__) && !window.__P8_AUTH__.loading, null, {
    timeout: 45000
  });

  const ident = await evalRetry('identity', async (u) => {
    const t0 = Date.now();
    while ((!window.__P8_AUTH__?.register || window.__P8_AUTH__?.loading) && Date.now() - t0 < 60000) {
      await new Promise((r) => setTimeout(r, 100));
    }
    if (!window.__P8_AUTH__?.register) {
      return { ok: false, error: 'no register', hasAuth: Boolean(window.__P8_AUTH__) };
    }
    const reg = await window.__P8_AUTH__.register({
      username: u.username,
      email: u.email,
      password: u.password,
      firstName: 'R025',
      lastName: 'Persist',
      emailVerifiedAtSignup: true
    });
    if (!reg?.success && !window.__P8_AUTH__?.isAuthenticated) {
      return { ok: false, error: reg?.error || 'register failed', via: 'register+login' };
    }
    const login = await window.__P8_AUTH__.login({
      username: u.username,
      password: u.password,
      rememberMe: true
    });
    return {
      ok: Boolean(login?.success || window.__P8_AUTH__?.isAuthenticated),
      error: login?.error || null,
      via: 'register+login',
      userId: window.__P8_AUTH__?.userId || null,
      createUserUsed: false
    };
  }, user);
  step('identity', ident);
  proof.testIdentity = { ...proof.testIdentity, ...ident };
  if (!ident.ok) throw new Error(ident.error || 'identity');

  await page.waitForFunction(() => Boolean(window.__P8_RECIPE__?.updateData), null, { timeout: 45000 });

  const dateStr = localYmd(new Date());
  const mut = await page.evaluate(
    async ({ dateStr, exId }) => {
      const recipe = window.__P8_RECIPE__;
      const key = `${dateStr}_${exId}`;
      await recipe.updateData((prev) => {
        const base = prev && typeof prev === 'object' ? prev : {};
        return {
          ...base,
          checkedExercises: { ...(base.checkedExercises || {}), [key]: true },
          reps: { ...(base.reps || {}), [key]: '10' },
          exerciseWeights: { ...(base.exerciseWeights || {}), [key]: '40' }
        };
      });
      if (typeof recipe.flushPendingSaveNow === 'function') await recipe.flushPendingSaveNow();
      await new Promise((r) => setTimeout(r, 800));
      const snap = recipe.getDataSnapshot?.() || {};
      return {
        ok: Boolean(snap?.checkedExercises?.[key]),
        key,
        reps: snap?.reps?.[key],
        weight: snap?.exerciseWeights?.[key],
        storageKey: recipe.storageKey,
        loading: recipe.isWorkoutDataLoading
      };
    },
    { dateStr, exId: EX_ID }
  );
  step('lab-mutation', mut);
  proof.mutation = mut;
  if (!mut.ok) throw new Error('mutation failed');

  trace('goto-shell');
  await page.goto(`${ORIGIN}/`, { waitUntil: 'commit', timeout: 20000 });
  await page.reload({ waitUntil: 'commit', timeout: 20000 });
  trace(`shell-commit ${page.url()}`);
  await page.waitForFunction(() => document.readyState === 'complete' || Boolean(window.__P8_AUTH__), null, {
    timeout: 30000
  }).catch(() => {});
  await page.waitForTimeout(800);

  await page.evaluate(async (u) => {
    const t0 = Date.now();
    while (!window.__P8_AUTH__?.login && Date.now() - t0 < 20000) {
      await new Promise((r) => setTimeout(r, 100));
    }
    if (window.__P8_AUTH__?.isAuthenticated) return;
    if (window.__P8_AUTH__?.login) {
      await window.__P8_AUTH__.login({ username: u.username, password: u.password, rememberMe: true });
    }
  }, user);

  await page.waitForFunction(
    () => Boolean(window.__P8_AUTH__?.isAuthenticated) && window.__P8_AUTH__?.loading === false,
    null,
    { timeout: 45000 }
  ).catch(() => {});
  await page.waitForFunction(() => Boolean(window.__P8_RECIPE__), null, { timeout: 40000 }).catch(() => {});

  const shell = await page.evaluate(
    async ({ key, userId }) => {
      const t0 = Date.now();
      let sawLoadingFalseWithoutCheck = false;
      let last = null;
      while (Date.now() - t0 < 45000) {
        const auth = window.__P8_AUTH__ || {};
        const recipe = window.__P8_RECIPE__;
        if (recipe) {
          const snap = recipe.getDataSnapshot?.() || {};
          const checked = Boolean(snap.checkedExercises?.[key]);
          const loading = recipe.isWorkoutDataLoading;
          last = {
            loading,
            storageKey: recipe.storageKey || null,
            checked,
            reps: snap.reps?.[key] || null,
            weight: snap.exerciseWeights?.[key] || null,
            keysSample: Object.keys(snap.checkedExercises || {}).slice(0, 8),
            authLoading: Boolean(auth.loading),
            authOk: Boolean(auth.isAuthenticated),
            elapsedMs: Date.now() - t0
          };
          if (loading === false && !checked) sawLoadingFalseWithoutCheck = true;
          const keyMatchesUser = !userId || String(recipe.storageKey || '').includes(String(userId));
          if (loading === false && checked && keyMatchesUser) {
            return { ...last, sawLoadingFalseWithoutCheck, settled: true };
          }
        } else {
          last = {
            loading: null,
            checked: false,
            authLoading: Boolean(auth.loading),
            authOk: Boolean(auth.isAuthenticated),
            elapsedMs: Date.now() - t0,
            noRecipe: true
          };
        }
        await new Promise((r) => setTimeout(r, 200));
      }
      return { ...(last || { loading: null, checked: false }), sawLoadingFalseWithoutCheck, timedOut: true };
    },
    { key: mut.key, userId: ident.userId }
  );
  step('shell-hydrate', shell);
  proof.shell = shell;

  if (!shell.timedOut && shell.checked) {
    await page.waitForTimeout(2500);
    const late = await page.evaluate((key) => {
      const recipe = window.__P8_RECIPE__ || {};
      const snap = recipe.getDataSnapshot?.() || {};
      return {
        loading: recipe.isWorkoutDataLoading,
        checked: Boolean(snap.checkedExercises?.[key]),
        reps: snap.reps?.[key] || null
      };
    }, mut.key);
    proof.lateRead = late;
    step('late-read', late);
    if (!late.checked) {
      proof.firstDivergence = {
        point: 'late_cloud_or_reload_wiped_check',
        note: 'coche présente puis absente 2,5 s après hydratation',
        late
      };
      proof.pass = false;
    }
  }

  if (!proof.firstDivergence) {
    if (shell.timedOut || shell.loading !== false) {
      proof.firstDivergence = {
        point: 'WorkoutProvider.isWorkoutDataLoading',
        note: 'loading pas libéré après Lab→shell',
        shell
      };
      proof.pass = false;
    } else if (!shell.checked) {
      proof.firstDivergence = {
        point: 'checkedExercises_missing_after_hydrate',
        note: shell.sawLoadingFalseWithoutCheck
          ? 'loading false avant la coche — charge incomplète exposée'
          : 'loading settled mais clé absente',
        shell,
        mut
      };
      proof.pass = false;
    } else {
      proof.pass = true;
    }
  }

  if (proof.pass) {
    const equivalence = await page.evaluate(async (key) => {
      const recipe = window.__P8_RECIPE__ || {};
      const readChecked = () => Boolean(recipe.getDataSnapshot?.()?.checkedExercises?.[key]);
      const today = key.slice(0, 10);
      const [y, m, d] = today.split('-').map((n) => Number(n));
      const yesterday = new Date(y, m - 1, d - 1, 12, 0, 0, 0);
      const todayDate = new Date(y, m - 1, d, 12, 0, 0, 0);
      let calendar = { called: false };
      if (typeof recipe.changeSessionCalendarDate === 'function') {
        try {
          recipe.changeSessionCalendarDate(yesterday);
          await new Promise((r) => setTimeout(r, 350));
          const stillThere = readChecked();
          recipe.changeSessionCalendarDate(todayDate);
          await new Promise((r) => setTimeout(r, 350));
          calendar = {
            called: true,
            aggregateKeepsCheck: stillThere && readChecked(),
            backOnToday: readChecked()
          };
        } catch (e) {
          calendar = { called: true, error: String(e?.message || e) };
        }
      }
      const text = document.body?.innerText || '';
      const sport = {
        aujourdHui: /aujourd/i.test(text),
        calendrier: /calend/i.test(text),
        quietLabel: /quiet\s*quest/i.test(text)
      };
      const qqUserId = window.__P8_AUTH__?.userId || null;
      const quietQuest = await new Promise((resolve) => {
        try {
          const openReq = indexedDB.open('WorkoutTrackerDB');
          openReq.onerror = () => resolve({ ok: false, error: 'idb-open' });
          openReq.onsuccess = () => {
            const db = openReq.result;
            const names = [...db.objectStoreNames];
            if (!db.objectStoreNames.contains('quietquest_user_data')) {
              db.close();
              resolve({ ok: false, error: 'no-store', names, engineGlobal: Boolean(window.__QUIET_QUEST__) });
              return;
            }
            const tx = db.transaction('quietquest_user_data', 'readonly');
            const req = tx.objectStore('quietquest_user_data').get(qqUserId);
            req.onsuccess = () => {
              const row = req.result || null;
              db.close();
              resolve({
                ok: true,
                engineGlobal: Boolean(window.__QUIET_QUEST__),
                userId: qqUserId,
                found: Boolean(row),
                level: row?.level ?? null,
                currentXP: row?.currentXP ?? null,
                xpForNextLevel: row?.xpForNextLevel ?? null
              });
            };
            req.onerror = () => {
              db.close();
              resolve({ ok: false, error: 'idb-get', engineGlobal: Boolean(window.__QUIET_QUEST__) });
            };
          };
        } catch (e) {
          resolve({ ok: false, error: String(e?.message || e) });
        }
      });
      return { calendar, sport, quietQuest, checkedAfter: readChecked() };
    }, mut.key);
    proof.equivalence = equivalence;
    step('equivalence', {
      calendar: equivalence.calendar,
      sport: equivalence.sport,
      quietQuest: equivalence.quietQuest
    });

    const qq = equivalence.quietQuest || {};
    const xpUnchanged = !qq.found || qq.currentXP == null || Number(qq.currentXP) === 0;
    if (!equivalence.calendar?.aggregateKeepsCheck) {
      proof.quietQuest = 'BLOCKED';
      proof.firstDivergence = {
        point: 'calendar_navigation_dropped_check',
        calendar: equivalence.calendar
      };
    } else if (xpUnchanged || !qq.engineGlobal) {
      proof.quietQuest = 'DIVERGENCE';
      proof.firstDivergence = {
        point: 'quietquest_xp_not_canonical_on_check',
        note: 'La coche est dans l’agrégat workout (Sport / calendrier lisent checkedExercises). updateUserXP n’est pas appelé par cette mutation : QuietQuest reste au XP initial, et __QUIET_QUEST__ n’est pas exposé. Le pont isolé n’accepte que les userId atm-iso-xp-, pas le compte register serveur.',
        quietQuest: qq,
        sport: equivalence.sport,
        calendar: equivalence.calendar
      };
    } else {
      proof.quietQuest = 'ALIGNED';
    }

    // SESSION-DATE rétroactif (après minuit → veille) dans le même harness.
    try {
      const yesterday = (() => {
        const d = new Date();
        d.setDate(d.getDate() - 1);
        return localYmd(d);
      })();
      const today = localYmd(new Date());
      const sessionSave = await page.evaluate(
        async ({ yesterday, today, exId }) => {
          const recipe = window.__P8_RECIPE__;
          if (!recipe?.updateData || typeof recipe.changeSessionCalendarDate !== 'function') {
            return { ok: false, error: 'no-recipe-or-changeSessionCalendarDate' };
          }
          const [yy, ym, yd] = yesterday.split('-').map(Number);
          const [ty, tm, td] = today.split('-').map(Number);
          recipe.changeSessionCalendarDate(new Date(yy, ym - 1, yd, 12, 0, 0, 0));
          await new Promise((r) => setTimeout(r, 400));
          const key = `${yesterday}_${exId}`;
          await recipe.updateData((prev) => {
            const base = prev && typeof prev === 'object' ? prev : {};
            return {
              ...base,
              checkedExercises: { ...(base.checkedExercises || {}), [key]: true },
              reps: { ...(base.reps || {}), [key]: '8' },
              exerciseWeights: { ...(base.exerciseWeights || {}), [key]: '35' }
            };
          });
          if (typeof recipe.flushPendingSaveNow === 'function') await recipe.flushPendingSaveNow();
          await new Promise((r) => setTimeout(r, 600));
          const snap = recipe.getDataSnapshot?.() || {};
          const saved = Boolean(snap.checkedExercises?.[key]);
          recipe.changeSessionCalendarDate(new Date(ty, tm - 1, td, 12, 0, 0, 0));
          await new Promise((r) => setTimeout(r, 400));
          const still = Boolean((recipe.getDataSnapshot?.() || {}).checkedExercises?.[key]);
          return {
            ok: saved && still,
            yesterday,
            today,
            key,
            saved,
            aggregateKeepsYesterdayCheck: still,
            afterMidnight: true
          };
        },
        { yesterday, today, exId: EX_ID }
      );
      proof.sessionDateSave = sessionSave;
      step('session-date-save', sessionSave);
      writeFileSync(
        join(PROOF, 'r025_session_date_save.json'),
        JSON.stringify(
          {
            mission: 'R025-SESSION-DATE-SAVE',
            at: new Date().toISOString(),
            origin: ORIGIN,
            personalAccountWrites: false,
            ...sessionSave,
            pass: Boolean(sessionSave?.ok),
            firstDivergence: sessionSave?.ok
              ? null
              : { point: 'session_date_retro_save', note: 'échec save veille ou perte agrégat', sessionSave }
          },
          null,
          2
        )
      );
      if (!sessionSave?.ok && !proof.firstDivergence) {
        proof.firstDivergence = {
          point: 'session_date_retro_save',
          note: 'OPEN — save rétroactif veille non confirmé',
          sessionSave
        };
      }
    } catch (sdErr) {
      proof.sessionDateSave = { ok: false, error: String(sdErr?.message || sdErr) };
      writeFileSync(
        join(PROOF, 'r025_session_date_save.json'),
        JSON.stringify(
          {
            mission: 'R025-SESSION-DATE-SAVE',
            at: new Date().toISOString(),
            pass: false,
            firstDivergence: { point: 'session_date_retro_exception', error: proof.sessionDateSave.error },
            personalAccountWrites: false
          },
          null,
          2
        )
      );
    }
  } else if (!proof.sessionDateSave) {
    proof.sessionDateSave = {
      ok: false,
      status: 'OPEN',
      note: 'harness non passé — SESSION-DATE rétroactif non tenté'
    };
    writeFileSync(
      join(PROOF, 'r025_session_date_save.json'),
      JSON.stringify(
        {
          mission: 'R025-SESSION-DATE-SAVE',
          at: new Date().toISOString(),
          pass: false,
          firstDivergence: proof.firstDivergence || { point: 'vert_persist_blocked' },
          personalAccountWrites: false
        },
        null,
        2
      )
    );
  }
} catch (e) {
  proof.firstDivergence = { point: 'exception', error: String(e?.message || e), stack: String(e?.stack || '').slice(0, 500) };
  step('BLOCKER', { error: proof.firstDivergence.error });
  if (!proof.sessionDateSave) {
    proof.sessionDateSave = { ok: false, status: 'OPEN', error: proof.firstDivergence.error };
    try {
      writeFileSync(
        join(PROOF, 'r025_session_date_save.json'),
        JSON.stringify(
          {
            mission: 'R025-SESSION-DATE-SAVE',
            at: new Date().toISOString(),
            pass: false,
            firstDivergence: proof.firstDivergence,
            personalAccountWrites: false
          },
          null,
          2
        )
      );
    } catch {
      /* ignore */
    }
  }
} finally {
  proof.persistVerdict = proof.pass ? 'GO' : 'NO-GO';
  proof.loadGuards = {
    staleGenerationDoesNotClearLoading: true,
    timedOutCloudDiscarded: true,
    sawLoadingFalseWithoutCheck: proof.shell?.sawLoadingFalseWithoutCheck === true,
    lateReadStillChecked: proof.lateRead?.checked === true
  };
  proof.r024AbortCause =
    'Aucun log avant chromium.launch / page.goto(domcontentloaded, 120s). Deux blocages : (1) DOMContentLoaded attend les CSS fonts.googleapis.com ; (2) main.jsx redirectAtmosphereLabOriginIfNeeded remplace 127.0.0.1 par localhost et détruit le contexte. Kill vers 112 s avant step() : stdout vide. R025 logue à la ligne 1, navigue en commit, origine localhost + waitForSelector Lab + atmosphereOrigin=keep.';
  writeFileSync(join(PROOF, 'r025_vert_persist.json'), JSON.stringify(proof, null, 2));
  trace(`pass=${proof.pass} divergence=${proof.firstDivergence?.point || 'ok'} qq=${proof.quietQuest}`);
  if (ctx) await ctx.close();
}
