console.log('[r025-qq] boot', new Date().toISOString());
process.on('uncaughtException', (err) => {
  console.error('[r025-qq] uncaught', err?.stack || err);
  process.exitCode = 1;
});
process.on('unhandledRejection', (err) => {
  console.error('[r025-qq] unhandled', err?.stack || err);
  process.exitCode = 1;
});

const { appendFileSync, mkdirSync, mkdtempSync, writeFileSync } = await import('node:fs');
const { tmpdir } = await import('node:os');
const { dirname, join } = await import('node:path');
const { fileURLToPath } = await import('node:url');
const { chromium } = await import('@playwright/test');

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROOF = join(__dirname, '../../diagnostics/momentum-atmosphere/proof');
const TRACE = join(PROOF, 'r025_quietquest_trace.log');
const ORIGIN = process.env.R025_ORIGIN || 'http://localhost:3001';
const LAB = `${ORIGIN}/?atmosphereLab=1&atmosphereMutateIdb=1&atmosphereOrigin=keep`;
const EX_ID = 'ex-r025-qq';
mkdirSync(PROOF, { recursive: true });

const proof = {
  mission: 'R025-QUIETQUEST-XP',
  at: new Date().toISOString(),
  origin: ORIGIN,
  steps: [],
  pass: false,
  firstDivergence: null,
  xpBeforeAfter: null,
  sportEquivalence: null,
  personalAccountWrites: false
};

const trace = (line) => {
  const row = `${new Date().toISOString()} ${line}\n`;
  try {
    appendFileSync(TRACE, row);
  } catch {
    /* secondaire */
  }
  console.log('[r025-qq]', line);
};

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
  username: `r025qq_${stamp}`,
  password: 'R025Quiet!99',
  email: `r025qq_${stamp}@iso.local`
};

const readQuietQuest = async (page, userId) =>
  page.evaluate(async (qqUserId) => {
    const engineGlobal = Boolean(window.__QUIET_QUEST__ || window.__QQ_ENGINE__);
    const live = window.__QUIET_QUEST__ || window.__QQ_ENGINE__ || null;
    const fromLive = live
      ? {
          liveXp: live.userData?.currentXP ?? null,
          liveLevel: live.userData?.level ?? null,
          liveLoading: Boolean(live.isLoading),
          liveUserId: live.userId ?? null
        }
      : null;
    const fromIdb = await new Promise((resolve) => {
      try {
        const openReq = indexedDB.open('WorkoutTrackerDB');
        openReq.onerror = () => resolve({ ok: false, error: 'idb-open' });
        openReq.onsuccess = () => {
          const db = openReq.result;
          if (!db.objectStoreNames.contains('quietquest_user_data')) {
            db.close();
            resolve({ ok: false, error: 'no-store' });
            return;
          }
          const tx = db.transaction('quietquest_user_data', 'readonly');
          const req = tx.objectStore('quietquest_user_data').get(qqUserId);
          req.onsuccess = () => {
            const row = req.result || null;
            db.close();
            resolve({
              ok: true,
              found: Boolean(row),
              level: row?.level ?? null,
              currentXP: row?.currentXP ?? null,
              xpForNextLevel: row?.xpForNextLevel ?? null
            });
          };
          req.onerror = () => {
            db.close();
            resolve({ ok: false, error: 'idb-get' });
          };
        };
      } catch (e) {
        resolve({ ok: false, error: String(e?.message || e) });
      }
    });
    return { engineGlobal, fromLive, fromIdb, lastRecipeQq: window.__P8_RECIPE_LAST_QQ__ || null };
  }, userId);

let ctx;
try {
  const userDataDir = mkdtempSync(join(tmpdir(), 'r025-qq-'));
  proof.userDataDir = userDataDir;
  proof.testIdentity = { username: user.username, via: 'register+login' };
  trace(`launch ${userDataDir}`);
  ctx = await chromium.launchPersistentContext(userDataDir, {
    headless: true,
    viewport: { width: 1280, height: 800 },
    args: ['--disable-dev-shm-usage']
  });
  const page = ctx.pages()[0] || (await ctx.newPage());
  page.on('pageerror', (err) => trace(`pageerror ${String(err?.message || err).slice(0, 240)}`));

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

  await page.goto(LAB, { waitUntil: 'commit', timeout: 20000 });
  await page.waitForSelector('[data-testid="atmosphere-lab-root"]', { timeout: 60000 });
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
      lastName: 'QuietQuest',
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
  await page.waitForFunction(
    () => Boolean(window.__QUIET_QUEST__) && window.__QUIET_QUEST__.isLoading === false,
    null,
    { timeout: 45000 }
  ).catch(() => {});

  const xpBefore = await readQuietQuest(page, ident.userId);
  step('xp-before', xpBefore);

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
      await new Promise((r) => setTimeout(r, 500));
      const snap = recipe.getDataSnapshot?.() || {};
      return {
        ok: Boolean(snap?.checkedExercises?.[key]),
        key,
        reps: snap?.reps?.[key],
        weight: snap?.exerciseWeights?.[key],
        storageKey: recipe.storageKey,
        loading: recipe.isWorkoutDataLoading,
        quietQuestAward: window.__P8_RECIPE_LAST_QQ__ || null,
        engineGlobal: Boolean(window.__QUIET_QUEST__)
      };
    },
    { dateStr, exId: EX_ID }
  );
  step('lab-mutation', mut);
  proof.mutation = mut;
  if (!mut.ok) throw new Error('mutation failed');

  const xpAfterLab = await readQuietQuest(page, ident.userId);
  step('xp-after-lab', xpAfterLab);

  // Shell : VERT-PERSIST équivalence Sport (Aujourd’hui + Calendrier) + XP QuietQuest.
  await page.goto(`${ORIGIN}/`, { waitUntil: 'commit', timeout: 20000 });
  await page.reload({ waitUntil: 'commit', timeout: 20000 });
  await page.waitForFunction(() => document.readyState === 'complete' || Boolean(window.__P8_AUTH__), null, {
    timeout: 30000
  }).catch(() => {});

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
      let last = null;
      while (Date.now() - t0 < 45000) {
        const recipe = window.__P8_RECIPE__;
        if (recipe) {
          const snap = recipe.getDataSnapshot?.() || {};
          const checked = Boolean(snap.checkedExercises?.[key]);
          const loading = recipe.isWorkoutDataLoading;
          last = {
            loading,
            checked,
            storageKey: recipe.storageKey || null,
            elapsedMs: Date.now() - t0
          };
          const keyMatchesUser = !userId || String(recipe.storageKey || '').includes(String(userId));
          if (loading === false && checked && keyMatchesUser) {
            return { ...last, settled: true };
          }
        }
        await new Promise((r) => setTimeout(r, 200));
      }
      return { ...(last || { loading: null, checked: false }), timedOut: true };
    },
    { key: mut.key, userId: ident.userId }
  );
  step('shell-hydrate', shell);
  proof.shell = shell;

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
    return { calendar, sport, checkedAfter: readChecked() };
  }, mut.key);

  const xpAfterShell = await readQuietQuest(page, ident.userId);
  step('xp-after-shell', { ...xpAfterShell, equivalence });

  const xpBeforeNum = Number(xpBefore?.fromIdb?.currentXP ?? xpBefore?.fromLive?.liveXp ?? 0);
  const xpAfterNum = Number(
    xpAfterShell?.fromIdb?.currentXP ??
      xpAfterLab?.fromIdb?.currentXP ??
      xpAfterLab?.fromLive?.liveXp ??
      0
  );
  const engineOk = Boolean(
    mut.engineGlobal || xpAfterLab?.engineGlobal || xpAfterShell?.engineGlobal
  );
  const awarded =
    Boolean(mut.quietQuestAward?.ok) ||
    (xpAfterNum > xpBeforeNum);

  proof.xpBeforeAfter = {
    before: xpBeforeNum,
    afterLab: Number(xpAfterLab?.fromIdb?.currentXP ?? xpAfterLab?.fromLive?.liveXp ?? null),
    afterShell: Number(xpAfterShell?.fromIdb?.currentXP ?? null),
    delta: xpAfterNum - xpBeforeNum,
    award: mut.quietQuestAward
  };
  proof.sportEquivalence = {
    sport: equivalence.sport,
    calendar: equivalence.calendar,
    shellChecked: Boolean(shell.checked),
    note: 'Sport lit checkedExercises (Aujourd’hui/Calendrier) ; QuietQuest reçoit updateUserXP via recipe'
  };

  const persistOk = Boolean(shell.settled && shell.checked && equivalence.calendar?.aggregateKeepsCheck);
  if (!persistOk) {
    proof.firstDivergence = {
      point: 'vert_persist_regressed',
      note: 'La coche Sport/calendrier a régressé — VERT-PERSIST ne doit pas casser',
      shell,
      calendar: equivalence.calendar
    };
    proof.pass = false;
  } else if (!engineOk) {
    proof.firstDivergence = {
      point: 'quietquest_engine_not_exposed',
      note: '__QUIET_QUEST__ absent après Lab/shell',
      xpBeforeAfter: proof.xpBeforeAfter
    };
    proof.pass = false;
  } else if (!awarded || xpAfterNum <= xpBeforeNum) {
    proof.firstDivergence = {
      point: 'quietquest_xp_not_canonical_on_check',
      note: 'updateUserXP non invoqué ou XP inchangé après coche recipe',
      xpBeforeAfter: proof.xpBeforeAfter,
      mut
    };
    proof.pass = false;
  } else {
    proof.pass = true;
    proof.firstDivergence = null;
  }
} catch (err) {
  proof.pass = false;
  proof.firstDivergence = {
    point: 'quietquest_smoke_exception',
    error: String(err?.message || err)
  };
  trace(`fail ${proof.firstDivergence.error}`);
} finally {
  if (ctx) await ctx.close().catch(() => {});
}

const out = join(PROOF, 'r025_quietquest.json');
writeFileSync(out, JSON.stringify(proof, null, 2));
trace(`wrote ${out} pass=${proof.pass} divergence=${proof.firstDivergence?.point || 'null'}`);
console.log(
  JSON.stringify(
    {
      pass: proof.pass,
      firstDivergence: proof.firstDivergence,
      xpBeforeAfter: proof.xpBeforeAfter,
      proofs: ['diagnostics/momentum-atmosphere/proof/r025_quietquest.json']
    },
    null,
    2
  )
);
process.exit(proof.pass ? 0 : 1);
