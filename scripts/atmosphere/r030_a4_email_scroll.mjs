/**
 * R030 A4 — récupération e-mail mailbox isolée + scroll mesuré après layout.
 */
import { chromium } from '@playwright/test';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROOF = join(__dirname, '../../diagnostics/momentum-atmosphere/proof');
const ORIGIN = process.env.R030_ORIGIN || 'http://127.0.0.1:3001';
const API = process.env.R030_APPLOCK_API || 'http://127.0.0.1:8010';
const MAILBOX = process.env.R030_MAILBOX || join(PROOF, 'r030_mailbox');
mkdirSync(PROOF, { recursive: true });
mkdirSync(MAILBOX, { recursive: true });

function extractCode(text) {
  const m = String(text || '').match(/\b(\d{6})\b/);
  return m ? m[1] : null;
}

async function post(path, body) {
  const r = await fetch(`${API}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  const json = await r.json().catch(() => ({}));
  return { status: r.status, json };
}

let emailReport = { ok: false };
try {
  const email = `r030_mail_${Date.now().toString(36)}@test.local`;
  const req = await post('/app-lock/request-code', { email });
  const latestPath = join(MAILBOX, 'latest.json');
  let latest = null;
  if (existsSync(latestPath)) latest = JSON.parse(readFileSync(latestPath, 'utf8'));
  let emlText = '';
  if (latest?.path && existsSync(latest.path)) emlText = readFileSync(latest.path, 'utf8');
  const code = extractCode(emlText);
  const leakInHttp = JSON.stringify(req.json || {}).includes(code || '______');

  const bad = await post('/app-lock/verify-code', { email, code: '000000' });
  const good = code
    ? await post('/app-lock/verify-code', { email, code })
    : { status: 0, json: { ok: false } };
  const reuse = code
    ? await post('/app-lock/verify-code', { email, code })
    : { status: 0, json: { ok: false } };

  // Expiration : forcer via second compte + manip non exposée → documentée si API refuse expiré.
  emailReport = {
    transport: req.json?.transport || null,
    requestOk: req.status === 200 && req.json?.ok === true,
    mailboxWritten: Boolean(latest?.path && code),
    codeFound: Boolean(code),
    leakInHttp: Boolean(code && leakInHttp),
    badCodeRejected: bad.status >= 400,
    goodCode: good.status === 200 && good.json?.ok === true && Boolean(good.json?.resetToken),
    singleUse: reuse.status >= 400 || reuse.json?.ok !== true,
    expiresIn: req.json?.expiresIn || null,
    ok: false
  };
  emailReport.ok = Boolean(
    emailReport.requestOk &&
      emailReport.mailboxWritten &&
      !emailReport.leakInHttp &&
      emailReport.badCodeRejected &&
      emailReport.goodCode &&
      emailReport.singleUse
  );
} catch (e) {
  emailReport = { ok: false, error: String(e?.message || e).slice(0, 400) };
}

const userDataDir = mkdtempSync(join(tmpdir(), 'r030-a4-'));
const ctx = await chromium.launchPersistentContext(userDataDir, {
  headless: true,
  viewport: { width: 1280, height: 900 }
});
await ctx.addInitScript(() => {
  window.__ATM_EPHEMERAL_USER_DATA_DIR__ = true;
  window.__P8_RECIPE_ENABLE__ = true;
});
const page = ctx.pages()[0] || (await ctx.newPage());
let scrollReport = { ok: false };

try {
  await page.goto(`${ORIGIN}/index.html?atmosphereLab=1&atmosphereOrigin=keep`, {
    waitUntil: 'domcontentloaded',
    timeout: 60_000
  });
  const t0 = Date.now();
  while (Date.now() - t0 < 60_000) {
    if (await page.evaluate(() => Boolean(document.querySelector('[data-testid="atmosphere-lab-root"]')))) break;
    await page.waitForTimeout(400);
  }

  scrollReport = await page.evaluate(async () => {
    const { capturePageContext, applyAtmosphereReturnContext } = await import(
      '/src/dev/atmosphereLab/boot/atmosphereReturnContext.js'
    );
    // Forcer un scroll document mesurable
    const spacer = document.createElement('div');
    spacer.style.height = '2400px';
    spacer.dataset.r030 = '1';
    document.body.appendChild(spacer);
    window.scrollTo(0, 320);
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const before = capturePageContext({ tab: 'sport', scrollY: window.scrollY || 0 });
    before.filters = { demoFilter: 'A' };
    before.draft = { note: 'r030-draft' };
    window.__ATM_UI_DRAFT__ = before.draft;
    window.scrollTo(0, 0);
    applyAtmosphereReturnContext(before, {});
    await new Promise((r) => setTimeout(r, 200));
    const measure = window.__ATM_RETURN_SCROLL_MEASURE__ || null;
    const applied = window.__ATM_RETURN_CONTEXT_APPLIED__ || null;
    const finalY = window.scrollY || document.scrollingElement?.scrollTop || 0;
    spacer.remove();
    return {
      requested: before.scrollY,
      finalY,
      measure,
      applied,
      filtersRestored: window.__ATM_UI_FILTERS__?.demoFilter === 'A',
      draftKept: window.__ATM_UI_DRAFT__?.note === 'r030-draft',
      delta: Math.abs(finalY - (before.scrollY || 0)),
      ok: Math.abs(finalY - (before.scrollY || 0)) < 80
    };
  });
} catch (e) {
  scrollReport = { ok: false, error: String(e?.message || e).slice(0, 400) };
} finally {
  await ctx.close().catch(() => {});
}

const report = {
  round: 'R030',
  origin: ORIGIN,
  api: API,
  mailbox: MAILBOX,
  email: emailReport,
  scroll: scrollReport,
  bootRecipe: 'boot → Loading → Atmosphere → déverrouillage → accueil (procédure non exécutée — activation non autorisée)',
  ok: Boolean(emailReport.ok && scrollReport.ok)
};
writeFileSync(join(PROOF, 'r030_a4_email_scroll.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
process.exit(report.ok ? 0 : 1);
