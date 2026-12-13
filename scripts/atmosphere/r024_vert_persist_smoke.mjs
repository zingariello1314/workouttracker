/**
 * R024/R025 — VERT-PERSIST-01 : mutation Lab → shell, loading doit se libérer.
 * Instrumenté R025 : logs sync dès l’entrée (diagnostiquer abort sans sortie).
 */
import { chromium } from '@playwright/test';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

console.log('[vert-persist] boot', new Date().toISOString());
process.on('uncaughtException', (e) => {
  console.error('[vert-persist] uncaughtException', e);
  process.exitCode = 1;
});
process.on('unhandledRejection', (e) => {
  console.error('[vert-persist] unhandledRejection', e);
  process.exitCode = 1;
});

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROOF = join(__dirname, '../../diagnostics/momentum-atmosphere/proof');
const ORIGIN = process.env.R025_ORIGIN || process.env.R024_ORIGIN || 'http://127.0.0.1:3001';
const LAB = `${ORIGIN}/?atmosphereLab=1&atmosphereMutateIdb=1`;
const EX_ID = 'ex-r025-vert';
mkdirSync(PROOF, { recursive: true });
console.log('[vert-persist] origin', ORIGIN, 'lab', LAB);

const proof = {
  mission: 'R025-VERT-PERSIST',
  at: new Date().toISOString(),
  steps: [],
  pass: false,
  firstDivergence: null
};
const step = (n, d = {}) => {
  proof.steps.push({ name: n, ...d, t: Date.now() });
  console.log('[vert-persist]', n, JSON.stringify(d));
};

const stamp = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
const user = {
  username: `r024_${stamp}`,
  password: 'R024Vert!99',
  email: `r024_${stamp}@iso.local`
};

const userDataDir = mkdtempSync(join(tmpdir(), 'r024-persist-'));
const ctx = await chromium.launchPersistentContext(userDataDir, {
  headless: true,
  viewport: { width: 1280, height: 800 },
  args: ['--disable-dev-shm-usage']
});
const page = ctx.pages()[0] || (await ctx.newPage());
await page.addInitScript((dir) => {
  window.__ATM_EPHEMERAL_USER_DATA_DIR__ = dir;
  window.__P8_RECIPE_ENABLE__ = true;
}, userDataDir);

try {
  await page.goto(LAB, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.waitForTimeout(2000);

  const ident = await page.evaluate(async (u) => {
    const t0 = Date.now();
    while ((!window.__P8_AUTH__?.register || window.__P8_AUTH__?.loading) && Date.now() - t0 < 45000) {
      await new Promise((r) => setTimeout(r, 100));
    }
    if (!window.__P8_AUTH__?.register) return { ok: false, error: 'no register' };
    const reg = await window.__P8_AUTH__.register({
      username: u.username,
      email: u.email,
      password: u.password,
      firstName: 'R024',
      lastName: 'Persist',
      emailVerifiedAtSignup: true
    });
    if (!reg?.success && !window.__P8_AUTH__?.isAuthenticated) {
      return { ok: false, error: reg?.error || 'register failed' };
    }
    const login = await window.__P8_AUTH__.login({
      username: u.username,
      password: u.password,
      rememberMe: true
    });
    return {
      ok: Boolean(login?.success || window.__P8_AUTH__?.isAuthenticated),
      error: login?.error || null,
      userId: window.__P8_AUTH__?.userId || null
    };
  }, user);
  step('identity', ident);
  if (!ident.ok) throw new Error(ident.error || 'identity');

  await page.waitForFunction(() => Boolean(window.__P8_RECIPE__?.updateData), null, { timeout: 60000 });

  const dateStr = new Date().toISOString().slice(0, 10);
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
      const snap = recipe.getDataSnapshot?.() || recipe.getPersistedData?.() || {};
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
  if (!mut.ok) throw new Error('mutation failed');

  await page.goto(`${ORIGIN}/`, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.addInitScript(() => {
    window.__P8_RECIPE_ENABLE__ = true;
  });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(2000);

  await page.evaluate(async (u) => {
    if (window.__P8_AUTH__?.isAuthenticated) return;
    const t0 = Date.now();
    while (!window.__P8_AUTH__?.login && Date.now() - t0 < 20000) await new Promise((r) => setTimeout(r, 100));
    if (window.__P8_AUTH__?.login) {
      await window.__P8_AUTH__.login({ username: u.username, password: u.password, rememberMe: true });
    }
  }, user);

  await page.waitForFunction(() => Boolean(window.__P8_RECIPE__), null, { timeout: 60000 }).catch(() => {});

  const shell = await page.evaluate(async (key) => {
    const t0 = Date.now();
    while (Date.now() - t0 < 25000) {
      const recipe = window.__P8_RECIPE__;
      if (recipe && recipe.isWorkoutDataLoading === false) {
        const snap = recipe.getDataSnapshot?.() || recipe.getPersistedData?.() || {};
        const keys = Object.keys(snap.checkedExercises || {});
        return {
          loading: false,
          storageKey: recipe.storageKey,
          keysSample: keys.slice(0, 8),
          checked: Boolean(snap.checkedExercises?.[key]),
          elapsedMs: Date.now() - t0
        };
      }
      await new Promise((r) => setTimeout(r, 200));
    }
    const recipe = window.__P8_RECIPE__ || {};
    return {
      loading: recipe.isWorkoutDataLoading,
      storageKey: recipe.storageKey || null,
      keysSample: Object.keys(recipe.getPersistedData?.()?.checkedExercises || {}).slice(0, 8),
      timedOut: true
    };
  }, mut.key);

  step('shell-hydrate', shell);
  proof.shell = shell;
  proof.mutation = mut;

  if (shell.timedOut || shell.loading !== false) {
    proof.firstDivergence = {
      point: 'WorkoutProvider.isWorkoutDataLoading',
      note: 'loading not cleared after Lab→shell',
      shell
    };
    proof.pass = false;
  } else if (!shell.checked) {
    proof.firstDivergence = {
      point: 'checkedExercises_missing_after_hydrate',
      note: 'loading settled but mutation key absent — IDB scope or cloud overwrite',
      shell,
      mut
    };
    proof.pass = false;
  } else {
    proof.pass = true;
  }
} catch (e) {
  proof.firstDivergence = { point: 'exception', error: String(e?.message || e) };
  step('BLOCKER', proof.firstDivergence);
} finally {
  writeFileSync(join(PROOF, 'r024_vert_persist.json'), JSON.stringify(proof, null, 2));
  console.log('[vert-persist] pass=', proof.pass, proof.firstDivergence?.point || 'ok');
  await ctx.close();
}
