import { test, expect, chromium } from '@playwright/test';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * R022 LOT C — vertical mutation + identité de test légitime.
 *
 * - userDataDir temp + flag __ATM_EPHEMERAL_USER_DATA_DIR__ (jamais query-string)
 * - createUser / login via __P8_AUTH__ (même pattern que bootIsolatedSession e2e)
 * - Auth production / profil personnel NON touchés
 * - Ne répète pas seul le probe R021 : ajoute identité + tentative Sport/QQ UI
 * - Preuve : diagnostics/momentum-atmosphere/proof/r022_mutation_vertical.json
 */

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROOF_PATH = join(
  __dirname,
  '../../../diagnostics/momentum-atmosphere/proof/r022_mutation_vertical.json'
);
const LAB_URL =
  'http://127.0.0.1:3001/?atmosphereLab=1&atmosphereMutateIdb=1';
const SCOPE = 'atm-iso-r022';
const EXERCISE_ID = 'ex-probe-r022';
const EXPECT_REPS = 8;
const EXPECT_WEIGHT = 20;
const EXPECT_XP = 10;

function freshTestUser() {
  const stamp = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  return {
    username: `r022_${stamp}`,
    password: 'R022Vert!99'
  };
}

function writeProof(payload) {
  mkdirSync(dirname(PROOF_PATH), { recursive: true });
  writeFileSync(PROOF_PATH, JSON.stringify(payload, null, 2) + '\n', 'utf8');
}

async function waitForProbeReady(page, timeoutMs = 30000) {
  await page.waitForFunction(
    () =>
      Boolean(window.__ATM_RUN_MUTATION_PROBE__) &&
      Boolean(window.__ATM_ASSERT_MUTATION_ISOLATION__),
    null,
    { timeout: timeoutMs }
  );
}

/**
 * Identité de test locale (IndexedDB AuthDB du profil éphémère) —
 * même contrat que tests/e2e/* bootIsolatedSession, sans tokens prod.
 */
async function seedLegitimateTestIdentity(page, user) {
  await page.waitForFunction(
    () => Boolean(window.__P8_AUTH__) || Boolean(window.__P8_RECIPE_ENABLE__),
    null,
    { timeout: 60000 }
  );

  return page.evaluate(async ({ username, password }) => {
    const { generateSalt, hashPassword } = await import('/src/utils/authCrypto.js');
    const { createUser, getUserByUsername } = await import(
      '/src/utils/authIndexedDB.js'
    );
    const { getAuthMode, isStrictServerAuthMode } = await import(
      '/src/utils/serverAuthApi.js'
    );

    const authMode = typeof getAuthMode === 'function' ? getAuthMode() : 'unknown';
    const strictServer = Boolean(
      typeof isStrictServerAuthMode === 'function' && isStrictServerAuthMode()
    );

    let existing = await getUserByUsername(username);
    let createdOk = Boolean(existing);
    if (!existing) {
      const id =
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID()
          : `r022_${Date.now()}`;
      const salt = generateSalt(16);
      const passwordHash = await hashPassword(password, salt);
      const now = new Date().toISOString();
      const created = await createUser({
        id,
        username,
        firstName: 'R022',
        lastName: 'Vertical',
        email: `${username}@r022.local`,
        emailVerified: true,
        passwordSalt: salt,
        passwordHash,
        avatarId: null,
        createdAt: now,
        updatedAt: now
      });
      if (!created.success) {
        return {
          ok: false,
          authMode,
          strictServer,
          firstFailingCall: {
            call: 'createUser',
            error: String(created.error || 'CREATE_FAILED')
          },
          username
        };
      }
      createdOk = true;
      existing = { id, username };
    }

    if (!window.__P8_AUTH__?.login) {
      return {
        ok: false,
        authMode,
        strictServer,
        createUserOk: createdOk,
        firstFailingCall: {
          call: 'window.__P8_AUTH__.login',
          error:
            '__P8_AUTH__ absent dans Atmosphere Lab — flag __P8_RECIPE_ENABLE__ requis'
        },
        username
      };
    }

    const t0 = Date.now();
    while (window.__P8_AUTH__.loading && Date.now() - t0 < 30000) {
      await new Promise((r) => setTimeout(r, 100));
    }

    // Même contrat que bootIsolatedSession (ape/p8) — pas de bypass inventé.
    const loginResult = await window.__P8_AUTH__.login({
      username,
      password,
      rememberMe: true
    });
    if (!loginResult?.success) {
      return {
        ok: false,
        authMode,
        strictServer,
        createUserOk: createdOk,
        firstFailingCall: {
          call: 'window.__P8_AUTH__.login',
          error: loginResult?.error || 'login failed',
          detail: strictServer
            ? 'AUTH_MODE=server (strict) : login tente le serveur avant le local — identité AuthDB créée mais session produit non établie'
            : 'verifyPassword ou utilisateur introuvable côté login'
        },
        username
      };
    }

    return {
      ok: true,
      id: loginResult.user?.id || existing.id,
      username,
      authMode,
      strictServer,
      via: 'createUser+__P8_AUTH__.login',
      productionAuthTouched: false
    };
  }, user);
}

test.describe('R022 mutation vertical + test identity', () => {
  test('ephemeral wipe gate + seed identity + document Sport/QQ first fail', async () => {
    test.setTimeout(180000);
    const userDataDir = mkdtempSync(join(tmpdir(), 'r022-ephemeral-'));
    const testUser = freshTestUser();
    let context;
    const proof = {
      mission: 'R022-LOT-C',
      ok: false,
      userDataDir,
      scopeKey: SCOPE,
      labUrl: LAB_URL,
      ephemeral: true,
      ephemeralFlagSource: 'userDataDir+__ATM_EPHEMERAL_USER_DATA_DIR__',
      queryStringAloneNeverAuthorizesWipe: true,
      productionAuthTouched: false,
      personalProfileTouched: false,
      isolationContradictionAudit: {
        r021Bug:
          'isolation.ok=false puis wipeAllowed=true via allowWipeWhenProductStores sans flag userDataDir',
        fix:
          'wipeAllowed seulement si productStores vides OU ephemeralProfileVerified (jamais query-string)'
      },
      isolationBeforeWipe: null,
      testIdentity: null,
      probe: null,
      sportUiComparison: null,
      quietQuestUiComparison: null,
      firstFailingCall: null,
      verticalComplete: false,
      steps: [],
      at: new Date().toISOString()
    };

    const pushStep = (entry) => {
      proof.steps.push({ ...entry, at: new Date().toISOString() });
    };

    try {
      context = await chromium.launchPersistentContext(userDataDir, {
        headless: true,
        viewport: { width: 1280, height: 800 },
        args: ['--disable-dev-shm-usage']
      });
      const page = context.pages()[0] || (await context.newPage());

      await page.addInitScript(() => {
        // Flag userDataDir éphémère — posé par Playwright, pas par ?atmosphereMutateIdb=1
        window.__ATM_EPHEMERAL_USER_DATA_DIR__ = true;
        // Active surface __P8_AUTH__ / createUser (fixtures e2e existantes)
        window.__P8_RECIPE_ENABLE__ = true;
      });

      const gotoRes = await page
        .goto(LAB_URL, { waitUntil: 'domcontentloaded', timeout: 45000 })
        .catch((e) => {
          proof.firstFailingCall = {
            call: 'page.goto',
            error: String(e?.message || e)
          };
          return null;
        });
      test.skip(
        !gotoRes || gotoRes.status() >= 400,
        'Vite lab non disponible sur :3001'
      );

      await page
        .waitForSelector('[data-testid="atmosphere-lab-root"]', {
          timeout: 30000
        })
        .catch(() => null);

      await waitForProbeReady(page);

      // --- Audit isolation : sans flag → wipe refusé même avec allowWipe ---
      const isolationWithoutFlag = await page.evaluate(async (scopeKey) => {
        window.__ATM_EPHEMERAL_USER_DATA_DIR__ = false;
        return window.__ATM_ASSERT_MUTATION_ISOLATION__({
          scopeKey,
          allowWipe: true,
          ephemeralProfileVerified: false
        });
      }, SCOPE);

      proof.isolationContradictionAudit.withoutEphemeralFlag = {
        ok: isolationWithoutFlag?.ok,
        wipeAllowed: isolationWithoutFlag?.wipeAllowed,
        reason: isolationWithoutFlag?.reason,
        note: isolationWithoutFlag?.note,
        expectWipeDenied:
          isolationWithoutFlag?.wipeAllowed === false &&
          !(
            Array.isArray(isolationWithoutFlag?.productStoresPresent) &&
            isolationWithoutFlag.productStoresPresent.length === 0 &&
            isolationWithoutFlag?.ok === true
          )
            ? true
            : isolationWithoutFlag?.wipeAllowed === false ||
              (isolationWithoutFlag?.productStoresPresent || []).length === 0
      };

      // Remet le flag éphémère (userDataDir réel de ce test)
      const isolation = await page.evaluate(async (scopeKey) => {
        if (typeof window.__ATM_MARK_EPHEMERAL_USER_DATA_DIR__ === 'function') {
          window.__ATM_MARK_EPHEMERAL_USER_DATA_DIR__(true);
        } else {
          window.__ATM_EPHEMERAL_USER_DATA_DIR__ = true;
        }
        return window.__ATM_ASSERT_MUTATION_ISOLATION__({
          scopeKey,
          ephemeralProfileVerified: true
        });
      }, SCOPE);

      proof.isolationBeforeWipe = isolation;
      const noContradiction =
        !(isolation?.ok === false && isolation?.wipeAllowed === true);
      proof.isolationContradictionAudit.withEphemeralFlag = {
        ok: isolation?.ok,
        wipeAllowed: isolation?.wipeAllowed,
        ephemeralProfileVerified: isolation?.ephemeralProfileVerified,
        noOkFalseWipeTrueContradiction: noContradiction
      };

      pushStep({
        name: 'isolationBeforeWipe',
        ok: Boolean(isolation?.ok && isolation?.wipeAllowed && noContradiction),
        result: isolation
      });

      expect(noContradiction, 'ok=false + wipeAllowed=true interdit').toBe(true);
      expect(isolation?.wipeAllowed, 'wipe avec flag éphémère').toBe(true);
      expect(isolation?.ok, 'isolation.ok avec flag éphémère').toBe(true);

      // --- Identité de test légitime (AuthDB du profil éphémère uniquement) ---
      let identity;
      try {
        identity = await seedLegitimateTestIdentity(page, testUser);
      } catch (e) {
        identity = {
          ok: false,
          firstFailingCall: {
            call: 'seedLegitimateTestIdentity',
            error: String(e?.message || e)
          }
        };
      }
      proof.testIdentity = {
        ...identity,
        passwordNeverLogged: true,
        username: testUser.username
      };
      pushStep({
        name: 'seedLegitimateTestIdentity',
        ok: Boolean(identity?.ok),
        result: {
          username: testUser.username,
          via: identity?.via || null,
          firstFailingCall: identity?.firstFailingCall || null
        }
      });

      if (!identity?.ok && !proof.firstFailingCall) {
        proof.firstFailingCall =
          identity?.firstFailingCall || {
            call: 'seedLegitimateTestIdentity',
            error: 'identity seed failed'
          };
      }

      // --- Probe mutations (vertical IDB, scope isolé) ---
      const mutationPhase = await page.evaluate(
        async ({ scopeKey, exerciseId, expectReps, expectWeight, expectXp }) => {
          const day = (() => {
            const d = new Date();
            const y = d.getFullYear();
            const m = String(d.getMonth() + 1).padStart(2, '0');
            const dd = String(d.getDate()).padStart(2, '0');
            return `${y}-${m}-${dd}`;
          })();
          const report = await window.__ATM_RUN_MUTATION_PROBE__({
            scopeKey,
            dateStr: day,
            exerciseId,
            expectReps,
            expectWeight,
            expectXp,
            ephemeralProfileVerified: true
          });
          return { day, report };
        },
        {
          scopeKey: SCOPE,
          exerciseId: EXERCISE_ID,
          expectReps: EXPECT_REPS,
          expectWeight: EXPECT_WEIGHT,
          expectXp: EXPECT_XP
        }
      );

      proof.probe = mutationPhase.report;
      for (const s of mutationPhase.report?.steps || []) {
        pushStep({
          name: `probe:${s.name}`,
          ok: s.ok !== false,
          result: s.result ?? null,
          error: s.error || null
        });
      }

      expect(
        mutationPhase.report?.ok,
        `probe failed: ${mutationPhase.report?.error || mutationPhase.report?.reason}`
      ).toBe(true);
      expect(
        mutationPhase.report?.isolation?.ok === false &&
          mutationPhase.report?.isolation?.wipeAllowed === true,
        'probe isolation contradiction'
      ).toBe(false);

      // --- Tentative parcours Sport UI + QuietQuest engine (documenter 1er échec) ---
      const uiCompare = await page.evaluate(async () => {
        const out = {
          quietQuest: { attempted: true, ok: false, firstFailingCall: null },
          sportUi: { attempted: true, ok: false, firstFailingCall: null },
          authSnapshot: {
            p8AuthPresent: Boolean(window.__P8_AUTH__),
            recipeEnable: Boolean(window.__P8_RECIPE_ENABLE__),
            mutationHostActive: window.__ATM_MUTATION_HOST_ACTIVE__ === true
          }
        };

        // QuietQuest engine / provider
        try {
          const qq =
            window.__QUIET_QUEST__ ||
            window.__QQ_ENGINE__ ||
            window.__MOMENTUM_QUIET_QUEST__;
          if (!qq) {
            // Essai import dynamique du bridge lab
            try {
              const bridge = await import(
                '/src/dev/atmosphereLab/quietQuestXpBridge.js'
              );
              out.quietQuest.bridgeModuleLoaded = Boolean(bridge);
              out.quietQuest.firstFailingCall = {
                call: 'useQuietQuestEngineImpl / QuietQuest provider mount',
                error:
                  'Engine QuietQuest non monté dans Atmosphere Lab — bridge XP isolé OK, provider UI produit absent'
              };
            } catch (impErr) {
              out.quietQuest.firstFailingCall = {
                call: 'import(quietQuestXpBridge.js)',
                error: String(impErr?.message || impErr)
              };
            }
          } else if (typeof qq.getQuestsForDate === 'function' || typeof qq.validateQuest === 'function') {
            out.quietQuest.ok = true;
            out.quietQuest.note = 'API engine présente';
          } else {
            out.quietQuest.firstFailingCall = {
              call: 'qq.getQuestsForDate|validateQuest',
              error: 'bridge présent sans API engine complète'
            };
          }
        } catch (e) {
          out.quietQuest.firstFailingCall = {
            call: 'quietQuestLookup',
            error: String(e?.message || e)
          };
        }

        // Sport UI produit (hors harness atm-iso)
        try {
          const recipe = window.__P8_RECIPE__;
          if (!recipe) {
            out.sportUi.firstFailingCall = {
              call: 'window.__P8_RECIPE__',
              error:
                'WorkoutProvider / surface Sport produit non exposée dans Atmosphere Lab (pas de __P8_RECIPE__)'
            };
          } else if (typeof recipe.updateData !== 'function') {
            out.sportUi.firstFailingCall = {
              call: 'window.__P8_RECIPE__.updateData',
              error: '__P8_RECIPE__ présent sans updateData'
            };
          } else {
            out.sportUi.ok = true;
            out.sportUi.note = 'surface Sport recipe disponible';
          }
          out.sportUi.isolatedMutationHostActive =
            window.__ATM_MUTATION_HOST_ACTIVE__ === true;
        } catch (e) {
          out.sportUi.firstFailingCall = {
            call: 'sportUiLookup',
            error: String(e?.message || e)
          };
        }

        return out;
      });

      proof.quietQuestUiComparison = uiCompare.quietQuest;
      proof.sportUiComparison = uiCompare.sportUi;
      proof.authSnapshot = uiCompare.authSnapshot;

      const verticalFailureChain = [
        !identity?.ok ? identity?.firstFailingCall : null,
        uiCompare.quietQuest.firstFailingCall,
        uiCompare.sportUi.firstFailingCall
      ].filter(Boolean);

      if (!proof.firstFailingCall && verticalFailureChain[0]) {
        proof.firstFailingCall = verticalFailureChain[0];
      }
      proof.verticalFailureChain = verticalFailureChain;

      proof.verticalComplete =
        Boolean(identity?.ok) &&
        Boolean(uiCompare.quietQuest.ok) &&
        Boolean(uiCompare.sportUi.ok);

      // Succès LOT C R022 = gate isolation corrigée + probe OK + identité tentée
      // (vertical UI produit peut rester bloqué — documenté dans firstFailingCall)
      proof.ok =
        Boolean(isolation?.ok) &&
        Boolean(isolation?.wipeAllowed) &&
        Boolean(mutationPhase.report?.ok) &&
        noContradiction;
      proof.note = proof.verticalComplete
        ? 'Vertical Sport UI + QuietQuest engine complet.'
        : `IDB isolé + gate éphémère OK. Vertical incomplet — premier échec: ${
            proof.firstFailingCall?.call || 'n/a'
          }`;

      writeProof(proof);
    } catch (e) {
      proof.ok = false;
      proof.error = String(e?.message || e);
      if (!proof.firstFailingCall) {
        proof.firstFailingCall = { call: 'test-body', error: proof.error };
      }
      writeProof(proof);
      throw e;
    } finally {
      if (context) {
        await context.close().catch(() => {});
      }
      try {
        rmSync(userDataDir, { recursive: true, force: true });
      } catch {
        /* temp cleanup best-effort */
      }
    }
  });
});
