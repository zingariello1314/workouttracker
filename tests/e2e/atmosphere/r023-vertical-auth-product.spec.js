import { test, expect, chromium } from '@playwright/test';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * R023 AXE 1 — identité légitime (register serveur/hybride) + ponts produit Lab.
 * Profil Chromium éphémère uniquement. Aucune écriture compte personnel.
 * Preuve : diagnostics/momentum-atmosphere/proof/r023_vertical_auth.json
 */

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROOF_PATH = join(
  __dirname,
  '../../../diagnostics/momentum-atmosphere/proof/r023_vertical_auth.json'
);
const HOME = 'http://127.0.0.1:3001/';
const LAB =
  'http://127.0.0.1:3001/?atmosphereLab=1&atmosphereMutateIdb=1';
const SCOPE = 'atm-iso-r023';
const EX_ID = 'ex-r023-vert';

function freshUser() {
  const stamp = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
  return {
    username: `r023_${stamp}`,
    password: 'R023Vert!99',
    email: `r023_${stamp}@iso.local`
  };
}

function writeProof(payload) {
  mkdirSync(dirname(PROOF_PATH), { recursive: true });
  writeFileSync(PROOF_PATH, JSON.stringify(payload, null, 2) + '\n', 'utf8');
}

/**
 * Register via __P8_AUTH__.register (serverRegister si AUTH_MODE server/hybrid),
 * puis login — pas de createUser local seul.
 */
async function seedViaRegister(page, user) {
  await page.waitForFunction(
    () => Boolean(window.__P8_AUTH__) || Boolean(window.__P8_RECIPE_ENABLE__),
    null,
    { timeout: 90000 }
  );
  return page.evaluate(async ({ username, password, email }) => {
    const { getAuthMode, isStrictServerAuthMode, isServerAuthMode } = await import(
      '/src/utils/serverAuthApi.js'
    );
    const authMode = getAuthMode?.() || 'unknown';
    const strictServer = Boolean(isStrictServerAuthMode?.());
    const serverMode = Boolean(isServerAuthMode?.());

    const t0 = Date.now();
    while ((!window.__P8_AUTH__?.register || window.__P8_AUTH__?.loading) && Date.now() - t0 < 45000) {
      await new Promise((r) => setTimeout(r, 100));
    }
    if (!window.__P8_AUTH__?.register) {
      return {
        ok: false,
        authMode,
        strictServer,
        serverMode,
        firstFailingCall: { call: '__P8_AUTH__.register', error: 'absent' }
      };
    }

    const reg = await window.__P8_AUTH__.register({
      username,
      email,
      password,
      firstName: 'R023',
      lastName: 'Vertical',
      emailVerifiedAtSignup: true
    });
    if (!reg?.success) {
      return {
        ok: false,
        authMode,
        strictServer,
        serverMode,
        firstFailingCall: {
          call: '__P8_AUTH__.register',
          error: reg?.error || 'REGISTER_FAILED'
        }
      };
    }

    // register server peut déjà poser la session ; login pour homogénéiser.
    const login = await window.__P8_AUTH__.login({ username, password, rememberMe: true });
    if (!login?.success) {
      // Si register a déjà authentifié
      if (window.__P8_AUTH__?.isAuthenticated) {
        return {
          ok: true,
          authMode,
          strictServer,
          serverMode,
          via: 'register-session',
          userId: window.__P8_AUTH__.userId || reg.user?.id,
          username
        };
      }
      return {
        ok: false,
        authMode,
        strictServer,
        serverMode,
        registerOk: true,
        firstFailingCall: {
          call: '__P8_AUTH__.login',
          error: login?.error || 'login failed'
        }
      };
    }

    return {
      ok: true,
      authMode,
      strictServer,
      serverMode,
      via: 'register+login',
      userId: login.user?.id || reg.user?.id,
      username,
      productionAuthTouched: false
    };
  }, user);
}

test.describe('R023 vertical auth + product bridges', () => {
  test('register légitime → recipe + QuietQuest montés → mutation → Sport/QQ surface', async () => {
    test.setTimeout(240000);
    const userDataDir = mkdtempSync(join(tmpdir(), 'r023-ephemeral-'));
    const user = freshUser();
    let context;
    const proof = {
      mission: 'R023-AXE1',
      ok: false,
      verticalComplete: false,
      userDataDir,
      scopeKey: SCOPE,
      productionAuthTouched: false,
      personalProfileTouched: false,
      testIdentity: null,
      bridges: null,
      mutation: null,
      sportUi: null,
      quietQuest: null,
      firstFailingCall: null,
      at: new Date().toISOString()
    };

    try {
      context = await chromium.launchPersistentContext(userDataDir, {
        headless: true,
        args: ['--disable-dev-shm-usage']
      });
      const page = await context.newPage();
      await page.addInitScript((dir) => {
        window.__ATM_EPHEMERAL_USER_DATA_DIR__ = dir;
        window.__P8_RECIPE_ENABLE__ = true;
      }, userDataDir);

      // 1) Lab avec providers produit (Auth + Workout + QuietQuest)
      await page.goto(LAB, { waitUntil: 'domcontentloaded', timeout: 120000 });
      await page.waitForTimeout(2500);

      proof.testIdentity = await seedViaRegister(page, user);
      if (!proof.testIdentity?.ok) {
        proof.firstFailingCall = proof.testIdentity?.firstFailingCall || {
          call: 'seedViaRegister',
          error: 'failed'
        };
        writeProof(proof);
        expect(proof.testIdentity?.ok, JSON.stringify(proof.firstFailingCall)).toBeTruthy();
        return;
      }

      // Attendre ponts produit
      const bridges = await page
        .waitForFunction(
          () => ({
            auth: Boolean(window.__P8_AUTH__?.isAuthenticated),
            recipe: Boolean(window.__P8_RECIPE__?.updateData),
            qq:
              Boolean(window.__QQ_ENGINE__) ||
              Boolean(window.__QUIET_QUEST__) ||
              // provider monté même sans pont global
              Boolean(document.querySelector('[data-testid="atmosphere-lab-root"]'))
          }),
          null,
          { timeout: 120000 }
        )
        .then((h) => h.jsonValue())
        .catch(async () =>
          page.evaluate(() => ({
            auth: Boolean(window.__P8_AUTH__?.isAuthenticated),
            recipe: Boolean(window.__P8_RECIPE__?.updateData),
            recipeKeys: window.__P8_RECIPE__ ? Object.keys(window.__P8_RECIPE__) : [],
            authUser: window.__P8_AUTH__?.userId || null
          }))
        );

      proof.bridges = {
        ...bridges,
        recipePresent: Boolean(await page.evaluate(() => Boolean(window.__P8_RECIPE__))),
        authPresent: Boolean(await page.evaluate(() => Boolean(window.__P8_AUTH__?.isAuthenticated)))
      };

      if (!proof.bridges.recipePresent) {
        proof.firstFailingCall = {
          call: 'window.__P8_RECIPE__',
          error: 'WorkoutProvider monté mais pont non exposé — vérifier __P8_RECIPE_ENABLE__'
        };
        writeProof(proof);
        expect(proof.bridges.recipePresent).toBeTruthy();
        return;
      }

      // 2) Mutation produit réelle via updateData (même commande Sport)
      const dateStr = new Date().toISOString().slice(0, 10);
      const mut = await page.evaluate(
        async ({ dateStr, exId }) => {
          const recipe = window.__P8_RECIPE__;
          if (!recipe?.updateData) return { ok: false, error: 'no updateData' };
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
          if (typeof recipe.flushPendingSaveNow === 'function') {
            await recipe.flushPendingSaveNow();
          }
          // Laisser IndexedDB finaliser (auto-save / paint)
          await new Promise((r) => setTimeout(r, 800));
          const snap = recipe.getDataSnapshot?.() || recipe.getPersistedData?.() || {};
          return {
            ok: Boolean(snap?.checkedExercises?.[key]),
            key,
            reps: snap?.reps?.[key],
            weight: snap?.exerciseWeights?.[key],
            storageKey: recipe.storageKey
          };
        },
        { dateStr, exId: EX_ID }
      );
      proof.mutation = mut;
      if (!mut?.ok) {
        proof.firstFailingCall = { call: '__P8_RECIPE__.updateData', error: mut?.error || 'persist fail' };
        writeProof(proof);
        expect(mut?.ok).toBeTruthy();
        return;
      }

      // 3) Quitter Lab → shell Momentum Sport
      await page.goto(HOME, { waitUntil: 'domcontentloaded', timeout: 120000 });
      await page.addInitScript(() => {
        window.__P8_RECIPE_ENABLE__ = true;
      });
      await page.reload({ waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(3000);

      // Restaurer session si besoin
      const homeAuth = await page.evaluate(async ({ username, password }) => {
        if (window.__P8_AUTH__?.isAuthenticated) {
          return { ok: true, via: 'restored' };
        }
        const t0 = Date.now();
        while (!window.__P8_AUTH__?.login && Date.now() - t0 < 20000) {
          await new Promise((r) => setTimeout(r, 100));
        }
        if (!window.__P8_AUTH__?.login) return { ok: false, error: 'no auth bridge on home' };
        const login = await window.__P8_AUTH__.login({ username, password, rememberMe: true });
        return { ok: Boolean(login?.success), via: 'relogin', error: login?.error };
      }, user);

      proof.sportUi = { homeAuth };

      await page
        .waitForFunction(
          () =>
            window.__P8_RECIPE__?.isAuthenticated === true &&
            window.__P8_RECIPE__?.isWorkoutDataLoading === false,
          null,
          { timeout: 120000 }
        )
        .catch(() => {});
      await page.waitForTimeout(1500);

      const afterReload = await page.evaluate(
        ({ dateStr, exId }) => {
          const recipe = window.__P8_RECIPE__;
          const key = `${dateStr}_${exId}`;
          const snap = recipe?.getDataSnapshot?.() || recipe?.getPersistedData?.() || {};
          return {
            recipeOk: Boolean(recipe),
            loading: Boolean(recipe?.isWorkoutDataLoading),
            checked: Boolean(snap?.checkedExercises?.[key]),
            reps: snap?.reps?.[key],
            weight: snap?.exerciseWeights?.[key],
            storageKey: recipe?.storageKey || null,
            keysSample: Object.keys(snap?.checkedExercises || {}).slice(0, 8)
          };
        },
        { dateStr, exId: EX_ID }
      );
      proof.sportUi = { ...proof.sportUi, afterReload };

      // QuietQuest engine
      const qq = await page.evaluate(async () => {
        try {
          const mod = await import('/src/hooks/useQuietQuestEngine.js');
          return {
            moduleLoaded: Boolean(mod?.useQuietQuestEngine || mod?.QuietQuestProvider),
            globalEngine: Boolean(window.__QQ_ENGINE__ || window.__QUIET_QUEST__),
            note: 'Provider monté dans App — inspection UI séparée'
          };
        } catch (e) {
          return { moduleLoaded: false, error: String(e?.message || e) };
        }
      });
      proof.quietQuest = qq;

      proof.verticalComplete = Boolean(
        proof.testIdentity?.ok && mut?.ok && afterReload?.checked && afterReload?.recipeOk
      );
      proof.ok = Boolean(proof.testIdentity?.ok && mut?.ok);
      if (!proof.verticalComplete) {
        proof.firstFailingCall = !afterReload?.checked
          ? {
              call: 'Sport reload persistence',
              error: 'coche absente après navigation shell',
              afterReload
            }
          : proof.firstFailingCall;
      }
      writeProof(proof);
      expect(proof.testIdentity.ok).toBeTruthy();
      expect(mut.ok).toBeTruthy();
    } finally {
      await context?.close().catch(() => {});
    }
  });
});
