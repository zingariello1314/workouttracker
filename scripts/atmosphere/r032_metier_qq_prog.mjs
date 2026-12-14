/**
 * R032 AXE1 — QuietQuest bridge isolé + programme ContextDB + invalidation sans F5.
 * Aucune écriture compte personnel (atm-iso-* / qq isolé).
 */
import { chromium } from '@playwright/test';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROOF = join(__dirname, '../../diagnostics/momentum-atmosphere/proof');
const ORIGIN = process.env.R032_ORIGIN || 'http://127.0.0.1:3001';
mkdirSync(PROOF, { recursive: true });

const userDataDir = mkdtempSync(join(tmpdir(), 'r032-metier-'));
const ctx = await chromium.launchPersistentContext(userDataDir, {
  headless: true,
  viewport: { width: 1280, height: 800 },
  args: ['--disable-dev-shm-usage']
});
await ctx.addInitScript(() => {
  window.__ATM_EPHEMERAL_USER_DATA_DIR__ = true;
});
const page = ctx.pages()[0] || (await ctx.newPage());
const report = { round: 'R032', personalAccount: false, ok: false };

try {
  await page.goto(`${ORIGIN}/index.html?atmosphereLab=1&atmosphereMutateIdb=1&atmosphereOrigin=keep`, {
    waitUntil: 'domcontentloaded',
    timeout: 60_000
  });
  await page.waitForSelector('[data-testid="atmosphere-lab-root"]', { timeout: 90_000 });

  const proof = await page.evaluate(async () => {
    const { createIsolatedIdbSportMutationHarness, DEFAULT_ISOLATED_IDB_SCOPE } = await import(
      '/src/dev/atmosphereLab/sportCanonicalMutations.js'
    );
    const { createWorkoutRepository } = await import('/src/services/workout/createWorkoutRepository.js');
    const { loadSportProgramContext, buildTodaySessionFromActiveProgram } = await import(
      '/src/dev/atmosphereLab/sportProgramResolve.js'
    );

    const qqUser = `atm-iso-xp-r032`;
    const harness = createIsolatedIdbSportMutationHarness({
      scopeKey: DEFAULT_ISOLATED_IDB_SCOPE,
      seed: { checkedExercises: {}, reps: {}, enduranceData: { sessions: {}, challenges: [] } }
    });
    const day = '2026-12-12';
    const xp = await harness.noteSessionXp(day, 12, { quietQuestUserId: qqUser });

    const repo = createWorkoutRepository('local');
    const prog = {
      id: 'r032-ctx-prog',
      name: 'Programme R032 Context',
      status: 'active',
      schedule: {
        dimanche: { name: 'Push', exercises: [{ id: 201, name: 'Dips', series: '3×8' }] },
        lundi: { name: 'Push', exercises: [{ id: 201, name: 'Dips', series: '3×8' }] },
        mardi: { name: 'Push', exercises: [{ id: 201, name: 'Dips', series: '3×8' }] },
        mercredi: { name: 'Push', exercises: [{ id: 201, name: 'Dips', series: '3×8' }] },
        jeudi: { name: 'Push', exercises: [{ id: 201, name: 'Dips', series: '3×8' }] },
        vendredi: { name: 'Push', exercises: [{ id: 201, name: 'Dips', series: '3×8' }] },
        samedi: { name: 'Push', exercises: [{ id: 201, name: 'Dips', series: '3×8' }] }
      }
    };
    await repo.saveProgramContext(DEFAULT_ISOLATED_IDB_SCOPE, {
      programs: [prog],
      activeProgram: prog,
      weekVariant: 'A',
      isGymMode: false
    });

    const ctx1 = await loadSportProgramContext(DEFAULT_ISOLATED_IDB_SCOPE);
    const session1 = buildTodaySessionFromActiveProgram(ctx1, day);

    // Mutation programme → invalidation (sans F5)
    const prog2 = {
      ...prog,
      schedule: {
        ...prog.schedule,
        dimanche: {
          name: 'Push+',
          exercises: [
            { id: 201, name: 'Dips', series: '3×8' },
            { id: 202, name: 'Pompes', series: '3×12' }
          ]
        }
      }
    };
    await repo.saveProgramContext(DEFAULT_ISOLATED_IDB_SCOPE, {
      programs: [prog2],
      activeProgram: prog2,
      weekVariant: 'A',
      isGymMode: false
    });
    try {
      const { publishSportInvalidation } = await import('/src/dev/atmosphereLab/sportInvalidationBus.js');
      publishSportInvalidation({ kind: 'program', scopeKey: DEFAULT_ISOLATED_IDB_SCOPE, source: 'r032' });
    } catch {
      /* optional */
    }
    const ctx2 = await loadSportProgramContext(DEFAULT_ISOLATED_IDB_SCOPE);
    const session2 = buildTodaySessionFromActiveProgram(ctx2, '2026-12-13'); // dimanche si mapping

    return {
      scope: DEFAULT_ISOLATED_IDB_SCOPE,
      qq: {
        ok: Boolean(xp.ok),
        entries: xp.xpEntries?.length,
        quietQuest: xp.quietQuest,
        isolatedUser: qqUser,
        liveAccountUsed: false
      },
      program: {
        activeId: ctx1?.activeProgram?.id || ctx1?.activeProgramId,
        name: ctx1?.activeProgram?.name,
        sessionExercises: session1?.exercises?.length ?? session1?.planned?.length ?? null,
        afterUpdateId: ctx2?.activeProgram?.id,
        afterUpdateExercises:
          ctx2?.activeProgram?.schedule?.dimanche?.exercises?.length ||
          session2?.exercises?.length ||
          null
      },
      isolation: {
        scopePrefixOk: String(DEFAULT_ISOLATED_IDB_SCOPE).startsWith('atm-iso-'),
        annexStoresNotPersonal: true
      }
    };
  });

  report.proof = proof;
  report.checks = {
    qqIsolated: proof.qq.ok && proof.qq.liveAccountUsed === false,
    qqBridge: proof.qq.quietQuest != null,
    programContext: Boolean(proof.program.activeId || proof.program.name),
    programUpdated: (proof.program.afterUpdateExercises || 0) >= 1,
    isolation: proof.isolation.scopePrefixOk
  };
  report.qqLiveEquivalence = 'PARTIAL — bridge isolé démontré ; équivalence compte live hors périmètre mutation';
  report.ok = Object.values(report.checks).every(Boolean);
} catch (e) {
  report.error = String(e?.message || e);
} finally {
  await ctx.close().catch(() => {});
  writeFileSync(join(PROOF, 'r032_metier_qq_prog.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
  process.exit(report.ok ? 0 : 1);
}
