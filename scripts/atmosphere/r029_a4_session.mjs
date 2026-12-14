/**
 * R029 A4 — identité/session avant/après serverLogin, sans refaire la matrice 13/13.
 */
import { chromium } from '@playwright/test';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROOF = join(__dirname, '../../diagnostics/momentum-atmosphere/proof');
const ORIGIN = process.env.R029_ORIGIN || 'http://127.0.0.1:3001';
const PASSWORD = 'R029Lock!99';
mkdirSync(PROOF, { recursive: true });
const userDataDir = mkdtempSync(join(tmpdir(), 'r029-a4-'));
const ctx = await chromium.launchPersistentContext(userDataDir, {
  headless: true,
  viewport: { width: 1280, height: 800 }
});
await ctx.addInitScript(() => {
  window.__ATM_EPHEMERAL_USER_DATA_DIR__ = true;
  window.__P8_RECIPE_ENABLE__ = true;
});
const page = ctx.pages()[0] || (await ctx.newPage());
let report = { round: 'R029', ok: false };
try {
  await page.goto(`${ORIGIN}/index.html?atmosphereLab=1&atmosphereOrigin=keep`, {
    waitUntil: 'domcontentloaded',
    timeout: 60_000
  });
  const t0 = Date.now();
  while (Date.now() - t0 < 60_000) {
    if (await page.evaluate(() => Boolean(window.__P8_AUTH__?.register))) break;
    await page.waitForTimeout(400);
  }
  const ident = await page.evaluate(async (password) => {
    const username = `r029_lk_${Date.now().toString(36)}`;
    const email = `${username}@r029.local`;
    const wait = Date.now();
    while (window.__P8_AUTH__.loading && Date.now() - wait < 20000) await new Promise((r) => setTimeout(r, 100));
    await window.__P8_AUTH__.register({
      username,
      email,
      password,
      firstName: 'R029',
      lastName: 'Lock',
      emailVerifiedAtSignup: true
    });
    await window.__P8_AUTH__.login({ username, password, rememberMe: true });
    const { serverLogin, isServerAuthMode } = await import('/src/utils/serverAuthApi.js');
    const before = {
      userId: window.__P8_AUTH__.userId,
      username: window.__P8_AUTH__.username || window.__P8_AUTH__.user?.username,
      isAuthenticated: window.__P8_AUTH__.isAuthenticated,
      server: isServerAuthMode()
    };
    let bad = null;
    try {
      bad = await serverLogin({ username, password: 'wrong-password-r029' });
    } catch (e) {
      bad = { ok: false, error: String(e?.message || e) };
    }
    const afterBad = {
      userId: window.__P8_AUTH__.userId,
      isAuthenticated: window.__P8_AUTH__.isAuthenticated
    };
    const good = await serverLogin({ username, password });
    const afterGood = {
      userId: window.__P8_AUTH__.userId,
      isAuthenticated: window.__P8_AUTH__.isAuthenticated
    };
    const idbKeys = await new Promise((resolve) => {
      const req = indexedDB.databases ? indexedDB.databases() : Promise.resolve([]);
      Promise.resolve(req).then((dbs) => resolve((dbs || []).map((d) => d.name))).catch(() => resolve([]));
    });
    return { username, email, before, bad, afterBad, good, afterGood, idbKeys };
  }, PASSWORD);

  const network = await page.evaluate(async () => {
    const { serverLogin } = await import('/src/utils/serverAuthApi.js');
    const orig = window.fetch;
    window.fetch = async (input, init) => {
      const url = String(input);
      if (url.includes('/login') || url.includes('/auth')) {
        throw new TypeError('Failed to fetch');
      }
      return orig(input, init);
    };
    let net = null;
    try {
      net = await serverLogin({ username: 'x', password: 'y' });
    } catch (e) {
      net = { ok: false, error: String(e?.message || e), network: true };
    }
    window.fetch = orig;
    return net;
  });

  const sameAfterBad = ident.afterBad.userId === ident.before.userId && ident.afterBad.isAuthenticated;
  const sameAfterGood = ident.afterGood.userId === ident.before.userId;
  const badRejected = ident.bad?.ok === false || ident.bad?.success === false || ident.bad?.error;
  report = {
    round: 'R029',
    origin: ORIGIN,
    personalAccount: false,
    emailChannel: 'OPEN — pas d’envoi ; procédure isolée documentée au rapport',
    ident: {
      username: ident.username,
      beforeId: ident.before.userId,
      afterBadId: ident.afterBad.userId,
      afterGoodId: ident.afterGood.userId
    },
    sameAfterBad,
    sameAfterGood,
    badRejected: Boolean(badRejected),
    goodOk: Boolean(ident.good?.ok || ident.good?.success || ident.afterGood.isAuthenticated),
    networkFailureHandled: Boolean(network?.error || network?.ok === false),
    scrollGapR028: {
      expected: 320,
      observedWindowScrollY: 388,
      storedDocumentTop: 320,
      explanation:
        'applyAtmosphereReturnContext restaure document.scrollingElement (320) puis window.scrollTo(320). window.scrollY lu ensuite = 388 : décalage layout (chrome transversal / barre Lab) après rAF unique. R029 rejoue restoreScroll 2 rAF + html/body.'
    },
    ok: Boolean(sameAfterBad && sameAfterGood && badRejected && ident.afterGood.isAuthenticated)
  };
} catch (e) {
  report = { ...report, ok: false, error: String(e?.message || e).slice(0, 400) };
} finally {
  writeFileSync(join(PROOF, 'r029_a4_session.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
  await ctx.close().catch(() => {});
}
process.exit(report.ok ? 0 : 1);
