import { test, expect } from '@playwright/test';
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Recette navigateur isolée APE — assertions métier strictes.
 * Profil synthétique uniquement.
 */

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT_DIR = join(__dirname, '../../diagnostics/ape-baseline/recette');
const EX_ID = 91001;
const EX_NAME = 'Tractions pronation';

function freshUser(prefix = 'ape_vert') {
  return {
    username: `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    password: 'ApeVert!99'
  };
}

mkdirSync(OUT_DIR, { recursive: true });

function mondayDates() {
  return {
    mon: ['2026-10-05', '2026-10-12', '2026-10-19', '2026-10-26', '2026-11-02', '2026-11-09'],
    fri: ['2026-10-09', '2026-10-16', '2026-10-23', '2026-10-30', '2026-11-06', '2026-11-13']
  };
}

function fingerprintHistory(payload) {
  const keys = Object.keys(payload.checkedExercises || {})
    .filter((k) => k.includes(String(EX_ID)))
    .sort();
  const rows = keys.map((k) => ({
    key: k,
    checked: Boolean(payload.checkedExercises?.[k]),
    reps: payload.reps?.[k] ?? null,
    sets: (payload.exerciseSetLogs?.[k]?.sets || []).map((s) => ({
      reps: s?.reps ?? null,
      weight: s?.weight ?? null,
      weightMode: s?.weightMode ?? null
    })),
    slot: payload.exerciseSetLogs?.[k]?.sourceSlotId || null
  }));
  const canonical = JSON.stringify(rows);
  return {
    count: rows.length,
    sha256: createHash('sha256').update(canonical).digest('hex'),
    rows
  };
}

async function dismissBootOverlay(page) {
  for (let i = 0; i < 50; i += 1) {
    const state = await page.evaluate(() => {
      const unlock = [...document.querySelectorAll('button')].find((b) =>
        /Unlock the app|Déverrouillez l.?app/i.test(
          `${b.getAttribute('aria-label') || ''} ${b.textContent || ''}`
        )
      );
      return {
        hasUnlock: Boolean(unlock),
        unlockDisabled: unlock ? Boolean(unlock.disabled) : null
      };
    });
    if (!state.hasUnlock) return 'clear';
    if (state.unlockDisabled === false) {
      await page
        .getByRole('button', { name: /Unlock the app|Déverrouillez l.?app/i })
        .click({ force: true })
        .catch(() => {});
      await page.waitForTimeout(800);
      continue;
    }
    await page.waitForTimeout(400);
  }
  await page.evaluate(() => {
    document.querySelectorAll('div.fixed.inset-0').forEach((el) => {
      const z = Number(getComputedStyle(el).zIndex);
      if (
        z >= 10000 &&
        /Préparation|Loading Momentum|Chargement|Unlock|Déverrouillez/i.test(el.textContent || '')
      ) {
        el.remove();
      }
    });
  });
  return 'forced';
}

async function bootIsolatedSession(page, user = freshUser()) {
  await page.addInitScript(() => {
    window.__P8_RECIPE_ENABLE__ = true;
    window.__f70iPub = [];
    window.__APE_RECETTE__ = { events: [] };
    window.__WK_DBG__ = [];
  });

  await page.goto('/', { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.waitForTimeout(1500);
  await page.waitForFunction(
    () => Boolean(window.__P8_AUTH__) || Boolean(window.__P8_RECIPE__),
    null,
    { timeout: 120000 }
  );

  let seeded = null;
  for (let attempt = 0; attempt < 4; attempt += 1) {
    try {
      seeded = await page.evaluate(async ({ username, password }) => {
        const { generateSalt, hashPassword } = await import('/src/utils/authCrypto.js');
        const { createUser, getUserByUsername } = await import('/src/utils/authIndexedDB.js');
        let existing = await getUserByUsername(username);
        if (!existing) {
          const id =
            typeof crypto !== 'undefined' && crypto.randomUUID
              ? crypto.randomUUID()
              : `ape_${Date.now()}`;
          const salt = generateSalt(16);
          const passwordHash = await hashPassword(password, salt);
          const now = new Date().toISOString();
          const created = await createUser({
            id,
            username,
            firstName: 'APE',
            lastName: 'Vert',
            email: `${username}@ape.local`,
            emailVerified: true,
            passwordSalt: salt,
            passwordHash,
            avatarId: null,
            createdAt: now,
            updatedAt: now
          });
          if (!created.success) throw new Error(`createUser: ${created.error}`);
          existing = { id, username };
        }
        if (!window.__P8_AUTH__?.login) throw new Error('__P8_AUTH__ missing');
        const t0 = Date.now();
        while (window.__P8_AUTH__.loading && Date.now() - t0 < 30000) {
          await new Promise((r) => setTimeout(r, 100));
        }
        const loginResult = await window.__P8_AUTH__.login({
          username,
          password,
          rememberMe: true
        });
        if (!loginResult?.success) throw new Error(`login: ${loginResult?.error || 'fail'}`);
        return { id: loginResult.user?.id || existing.id, username };
      }, user);
      break;
    } catch (err) {
      const msg = String(err?.message || err);
      if (
        !/Execution context was destroyed|Target closed|IDB_OPERATION_TIMEOUT/i.test(msg) ||
        attempt === 3
      ) {
        throw err;
      }
      await page.waitForTimeout(800 * (attempt + 1));
      await page.goto('/', { waitUntil: 'domcontentloaded', timeout: 120000 });
      await page.waitForFunction(
        () => Boolean(window.__P8_AUTH__) || Boolean(window.__P8_RECIPE__),
        null,
        { timeout: 120000 }
      );
    }
  }
  if (!seeded) throw new Error('boot failed');

  await page.waitForFunction(
    () =>
      window.__P8_RECIPE__?.isAuthenticated === true &&
      typeof window.__P8_RECIPE__?.updateData === 'function',
    null,
    { timeout: 120000 }
  );
  await page
    .waitForFunction(() => window.__P8_RECIPE__?.isWorkoutDataLoading === false, null, {
      timeout: 60000
    })
    .catch(() => {});

  await dismissBootOverlay(page);
  await page.evaluate(() => window.__P8_RECIPE__?.setActiveTab?.('today'));
  await page.waitForTimeout(600);

  return seeded;
}

async function seedProgramAndHistory(page, { withHistory = true } = {}) {
  const dates = mondayDates();
  await page.evaluate(
    async ({ exId, exName, mon, fri, withHistory }) => {
      const r = window.__P8_RECIPE__;
      const program = {
        id: 'ape_vert_prog',
        name: 'APE Vert Isolé',
        status: 'active',
        startDate: '2026-10-01T00:00:00.000Z',
        updatedAt: new Date().toISOString(),
        schedule: {
          lundi: {
            name: 'Lundi',
            exercises: [
              {
                id: exId,
                storageId: exId,
                originalId: exId,
                name: exName,
                series: '4×5',
                type: 'standard'
              }
            ]
          },
          vendredi: {
            name: 'Vendredi',
            exercises: [
              {
                id: exId,
                storageId: exId,
                originalId: exId,
                name: exName,
                series: '4×5',
                type: 'standard'
              }
            ]
          }
        }
      };
      r.setPrograms([program]);
      r.setActiveProgram(program);
      if (typeof r.persistProgramsPartial === 'function') {
        for (let i = 0; i < 3; i += 1) {
          try {
            await Promise.resolve(
              r.persistProgramsPartial({ programs: [program], activeProgram: program })
            );
            break;
          } catch (e) {
            if (i === 2) throw e;
            await new Promise((res) => setTimeout(res, 500 * (i + 1)));
          }
        }
      }

      const checkedExercises = {};
      const reps = {};
      const exerciseSetLogs = {};
      if (withHistory) {
        const all = [...mon, ...fri];
        for (const d of all) {
          const key = `${d}_${exId}`;
          checkedExercises[key] = true;
          const isPlanRespect = d === '2026-10-19';
          const setCount = isPlanRespect ? 4 : 5;
          const perSet = 5;
          reps[key] = setCount * perSet;
          exerciseSetLogs[key] = {
            sets: Array.from({ length: setCount }, () => ({ reps: perSet })),
            sourceSlotId: mon.includes(d) ? 'slot:lundi|main' : 'slot:vendredi|main',
            inference: { method: 'manual', confidence: 1 }
          };
        }
      }

      const base = r.getDataSnapshot?.() || r.getCurrentData?.() || {};
      for (let i = 0; i < 3; i += 1) {
        try {
          await r.updateData(
            {
              ...base,
              checkedExercises: withHistory ? checkedExercises : base.checkedExercises || {},
              reps: withHistory ? reps : base.reps || {},
              exerciseSetLogs: withHistory ? exerciseSetLogs : base.exerciseSetLogs || {},
              exerciseDisplayNames: { [exId]: exName, [String(exId)]: exName },
              id: 'ape-vert-seed'
            },
            { strict: true, skipCloud: true }
          );
          break;
        } catch (e) {
          if (i === 2) throw e;
          await new Promise((res) => setTimeout(res, 600 * (i + 1)));
        }
      }
    },
    { exId: EX_ID, exName: EX_NAME, mon: dates.mon, fri: dates.fri, withHistory }
  );
  // Attendre que la liste programmes reflète le seed
  await page.waitForFunction(
    () => (window.__P8_RECIPE__?.getPrograms?.() || []).some((p) => p?.id === 'ape_vert_prog'),
    null,
    { timeout: 15000 }
  );
  return dates;
}

/**
 * UI-W1 — recette visuelle navigation hebdomadaire (Aujourd’hui / SemaineModule).
 * Lancer seul : npx playwright test -c playwright.ape.config.js -g "UI-W1"
 */
test.describe('UI-W1 navigation hebdomadaire', () => {
  test('UI-W1 centrage, semaines passées/futures, retour Cette semaine, années, pas de repositionnement au save', async ({
    page
  }) => {
    test.setTimeout(300000);
    const report = { profile: 'playwright-isolated-ui-w1', startedAt: new Date().toISOString(), checks: {} };
    await bootIsolatedSession(page, freshUser('ui_w1'));
    await seedProgramAndHistory(page, { withHistory: true });
    await page.evaluate(() => window.__P8_RECIPE__?.setActiveTab?.('today'));
    await page.waitForSelector('.wk-pills .wk-pill.on', { state: 'visible', timeout: 60000 });

    const probe = () =>
      page.evaluate(() => {
        const c = document.querySelector('.wk-pills');
        const on = c?.querySelector('.wk-pill.on');
        if (!c || !on) return null;
        const cr = c.getBoundingClientRect();
        const pr = on.getBoundingClientRect();
        return {
          scrollLeft: Math.round(c.scrollLeft),
          containerWidth: Math.round(cr.width),
          offCenterPx: Math.round(pr.left + pr.width / 2 - (cr.left + cr.width / 2)),
          selectedTitle: on.textContent.replace(/\s+/g, ' ').trim(),
          selectedIsLive: on.classList.contains('live'),
          info: document.querySelector('.wk-info')?.textContent.replace(/\s+/g, ' ').trim() || '',
          cetteSemaineDisabled:
            [...document.querySelectorAll('.wk-btn')].find((b) =>
              /Cette semaine|Semaine actuelle|Semaine en cours/i.test(b.textContent)
            )?.disabled ?? null
        };
      });
    const settle = (ms = 900) => page.waitForTimeout(ms);
    const centered = (p) =>
      p && Math.abs(p.offCenterPx) <= Math.max(28, (p.containerWidth || 0) * 0.08);
    const waitCentered = async (label) => {
      const t0 = Date.now();
      let last = null;
      while (Date.now() - t0 < 8000) {
        last = await probe();
        if (centered(last)) return last;
        // Attente passive uniquement : aucun scroll forcé par le test (sinon on masquerait le produit).
        await page.waitForTimeout(200);
      }
      return last;
    };

    // 1) Centrage initial sur la semaine courante
    const initial = await waitCentered('initial');
    report.checks.initial = initial;
    report.checks.initialLayout = await page.evaluate(() => {
      const out = [];
      let el = document.querySelector('.wk-pills');
      for (let i = 0; el && i < 7; i += 1, el = el.parentElement) {
        const cs = getComputedStyle(el);
        out.push({
          cls: `${el.tagName.toLowerCase()}.${(el.className || '').toString().split(' ').join('.')}`.slice(0, 60),
          client: el.clientWidth,
          scroll: el.scrollWidth,
          scrollLeft: Math.round(el.scrollLeft),
          overflowX: cs.overflowX,
          display: cs.display,
          minWidth: cs.minWidth
        });
      }
      return { viewport: [window.innerWidth, window.innerHeight], chain: out, dbg: window.__WK_DBG__ || null };
    });
    writeFileSync(join(OUT_DIR, 'UI-W1-WEEK-NAV.json'), JSON.stringify(report, null, 2));
    expect(initial, 'bandeau semaine présent').toBeTruthy();
    expect(initial.selectedIsLive).toBe(true);
    expect(centered(initial), `centrage initial (écart ${initial?.offCenterPx}px)`).toBe(true);

    // 2) Semaines futures : présentes, étiquetées, non navigables (clic = retour semaine courante)
    const strip = await page.evaluate(() =>
      [...document.querySelectorAll('.wk-pills .wk-pill')].map((el) => ({
        text: el.textContent.replace(/\s+/g, ' ').trim(),
        future: el.classList.contains('future'),
        live: el.classList.contains('live')
      }))
    );
    report.checks.stripSize = strip.length;
    report.checks.futureLabels = strip.filter((s) => s.future).map((s) => s.text);
    report.checks.yearLabels = [...new Set(strip.map((s) => (s.text.match(/20\d\d/) || [null])[0]).filter(Boolean))];
    expect(strip.filter((s) => s.future).length).toBeGreaterThanOrEqual(1);
    expect(await page.locator('button[aria-label="Semaine suivante"]').isDisabled()).toBe(true);
    await page.locator('.wk-pills .wk-pill.future').first().click({ force: true });
    await settle();
    const afterFuture = await probe();
    report.checks.afterFutureClick = afterFuture;
    expect(afterFuture.selectedIsLive, 'clic semaine future ne quitte pas la semaine courante').toBe(true);
    expect(centered(afterFuture)).toBe(true);

    // 3) Semaines passées via ‹ : chaque pas reste centré, info mise à jour
    const prevSteps = [];
    for (let i = 0; i < 4; i += 1) {
      await page.locator('button[aria-label="Semaine précédente"]').click();
      await settle();
      const p = await probe();
      prevSteps.push(p);
      expect(p.selectedIsLive).toBe(false);
      expect(centered(p), `centrage semaine passée -${i + 1} (écart ${p.offCenterPx}px)`).toBe(true);
      expect(p.cetteSemaineDisabled).toBe(false);
    }
    report.checks.prevSteps = prevSteps;
    expect(new Set(prevSteps.map((p) => p.info)).size, 'info distincte à chaque semaine').toBe(4);

    // 4) Transition d’année : clic direct sur une semaine de 2025 (étiquetée avec l’année)
    const yearPill = page.locator('.wk-pills .wk-pill', { hasText: /2025/ }).last();
    const hasYearPill = (await yearPill.count()) > 0;
    report.checks.hasPrevYearPill = hasYearPill;
    if (hasYearPill) {
      await yearPill.scrollIntoViewIfNeeded();
      await yearPill.click({ force: true });
      await settle(1200);
      const y = await probe();
      report.checks.prevYear = y;
      expect(y.info).toMatch(/2025/);
      expect(centered(y), `centrage semaine 2025 (écart ${y.offCenterPx}px)`).toBe(true);
    }
    // Passage 2025→2026 : pas ›  jusqu’à franchir le 1er janvier (au plus 60 pas)
    if (hasYearPill) {
      let crossed = null;
      for (let i = 0; i < 60; i += 1) {
        const p = await probe();
        if (!/2025/.test(p.info) && /janv\./.test(p.info)) {
          crossed = p;
          break;
        }
        if (await page.locator('button[aria-label="Semaine suivante"]').isDisabled()) break;
        await page.locator('button[aria-label="Semaine suivante"]').click();
        await page.waitForTimeout(120);
      }
      await settle(1000);
      const afterCross = await probe();
      report.checks.yearTransition = { crossed: Boolean(crossed), after: afterCross };
      expect(crossed, 'franchissement 2025 → janvier 2026 observé (semaine sans suffixe d’année)').toBeTruthy();
      expect(centered(crossed), `centrage juste après le 1er janvier (écart ${crossed.offCenterPx}px)`).toBe(true);
      expect(centered(afterCross)).toBe(true);
    }

    // 5) Retour « Cette semaine »
    await page.getByRole('button', { name: /^Cette semaine$/ }).click();
    await settle(1200);
    const back = await probe();
    report.checks.backToCurrent = back;
    expect(back.selectedIsLive).toBe(true);
    expect(back.cetteSemaineDisabled).toBe(true);
    expect(centered(back), `centrage après retour (écart ${back.offCenterPx}px)`).toBe(true);

    // 6) Pas de repositionnement parasite après sauvegarde (semaine passée décalée volontairement)
    await page.locator('button[aria-label="Semaine précédente"]').click();
    await page.locator('button[aria-label="Semaine précédente"]').click();
    await settle(1200);
    // Décale manuellement le scroll pour détecter tout recentrage non désiré
    await page.evaluate(() => {
      const c = document.querySelector('.wk-pills');
      window.__w1Scrolls = 0;
      c.scrollLeft = Math.max(0, c.scrollLeft - 120);
      c.addEventListener('scroll', () => {
        window.__w1Scrolls += 1;
      });
    });
    await settle(300);
    const beforeSave = await probe();
    await page.evaluate(async (exId) => {
      window.__w1Scrolls = 0;
      const r = window.__P8_RECIPE__;
      const base = r.getDataSnapshot?.() || r.getCurrentData?.() || {};
      const key = `2026-11-30_${exId}`;
      r.updateTempExerciseData(
        {
          ...base,
          checkedExercises: { ...(base.checkedExercises || {}), [key]: true },
          reps: { ...(base.reps || {}), [key]: 20 },
          exerciseSetLogs: {
            ...(base.exerciseSetLogs || {}),
            [key]: { sets: [{ reps: 5 }, { reps: 5 }, { reps: 5 }, { reps: 5 }], sourceSlotId: 'slot:lundi|main', inference: { method: 'manual', confidence: 1 } }
          }
        },
        { silent: true }
      );
      await r.saveExerciseChanges();
    }, EX_ID);
    await settle(2500);
    const afterSave = await probe();
    const scrollEvents = await page.evaluate(() => window.__w1Scrolls);
    report.checks.saveStability = { beforeSave, afterSave, scrollEvents };
    expect(afterSave.selectedTitle).toBe(beforeSave.selectedTitle);
    expect(Math.abs(afterSave.scrollLeft - beforeSave.scrollLeft)).toBeLessThanOrEqual(1);
    expect(scrollEvents, 'aucun scroll programmatique du bandeau pendant/après save').toBe(0);

    await page.locator('.wk').first().screenshot({ path: join(OUT_DIR, 'UI-W1-week-nav.png') });
    await page.screenshot({ path: join(OUT_DIR, 'UI-W1-week-nav-page.png'), fullPage: false });
    report.finishedAt = new Date().toISOString();
    writeFileSync(join(OUT_DIR, 'UI-W1-WEEK-NAV.json'), JSON.stringify(report, null, 2));
  });
});
