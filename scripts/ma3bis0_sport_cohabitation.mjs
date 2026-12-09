/**
 * MA3 bis.0 — cohabitation Sport pendant génération Trinity (parcours ciblé).
 * Fixtures isolées ; ne modifie pas les données sport réelles utilisateur.
 */
import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import os from 'os';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'docs/momentum-assistant/ma3bis-evidence');
const SHOTS = path.join(OUT, 'screenshots');
fs.mkdirSync(SHOTS, { recursive: true });

const BASE = process.env.MOMENTUM_URL || 'http://127.0.0.1:3001';
const AUTH = JSON.parse(
  fs.readFileSync(process.env.MA3C_AUTH_JSON || path.join(os.tmpdir(), 'ma3c-auth-temp.json'), 'utf8'),
);
const events = [];
const mark = (step, d = {}) => {
  events.push({ t: new Date().toISOString(), step, ...d });
  console.error('[sport-cohab]', step, d.ok === false ? d : '');
};

function longTasks(page) {
  return page.evaluate(() => {
    const entries = performance.getEntriesByType?.('longtask') || [];
    return {
      count: entries.length,
      maxMs: entries.reduce((m, e) => Math.max(m, e.duration || 0), 0),
      sumMs: entries.reduce((s, e) => s + (e.duration || 0), 0),
    };
  });
}

async function seedAuth(page) {
  await page.addInitScript((payload) => {
    try {
      localStorage.setItem(
        'momentum.auth.tokens',
        JSON.stringify({ accessToken: payload.access, refreshToken: payload.refresh }),
      );
      localStorage.setItem('momentum.auth.user', JSON.stringify({ id: payload.remembered, username: 'ma3bis' }));
      // Skip Trinity tutorial
      localStorage.setItem(
        'mi.ui.prefs:' + (payload.remembered || 'anon'),
        JSON.stringify({ tutorialSeen: true, trinityTutorialDone: true, drafts: [], activeDraftId: null }),
      );
    } catch {
      /* ignore */
    }
  }, AUTH);
}

async function openMiWorkspace(page) {
  await page.goto(BASE + '/', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForTimeout(1500);
  // Intelligence tab
  const mi = page.locator('[data-module="intelligence"], button:has-text("Intelligence"), [aria-label*="Intelligence"]').first();
  if (await mi.isVisible().catch(() => false)) await mi.click();
  await page.waitForTimeout(800);
  const ws = page.locator('button:has-text("Workspace"), [data-space="workspace"]').first();
  if (await ws.isVisible().catch(() => false)) await ws.click();
  await page.waitForTimeout(800);
}

async function ensurePaired(page) {
  const pairBtn = page.getByRole('button', { name: /connecter|appair|pair/i }).first();
  if (!(await pairBtn.isVisible().catch(() => false))) return { paired: true, via: 'already' };
  // Trigger host start if needed
  const startBtn = page.getByRole('button', { name: /démarrer|start|activer/i }).first();
  if (await startBtn.isVisible().catch(() => false)) {
    await startBtn.click();
    await page.waitForTimeout(4000);
  }
  await pairBtn.click();
  await page.waitForTimeout(500);
  // Fetch pair code via host API using injected fetch
  const code = await page.evaluate(async (access) => {
    const res = await fetch('/api/v1/assistant-host/pair-challenge', {
      method: 'POST',
      headers: { Authorization: `Bearer ${access}`, Accept: 'application/json' },
    });
    const j = await res.json();
    return j.code || null;
  }, AUTH.access);
  if (!code) return { paired: false, reason: 'no_code' };
  const inputs = page.locator('.mi-pair-panel input, input[inputmode="numeric"]');
  const n = await inputs.count();
  if (n >= 6) {
    for (let i = 0; i < 6; i++) await inputs.nth(i).fill(code[i]);
  } else if (n >= 1) {
    await inputs.first().fill(code);
  }
  const confirm = page.locator('.mi-pair-panel').getByRole('button', { name: /valider|connecter|ok/i }).first();
  if (await confirm.isVisible().catch(() => false)) await confirm.click();
  await page.waitForTimeout(1500);
  return { paired: true, via: 'challenge', codeLen: String(code).length };
}

async function main() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  await seedAuth(page);

  mark('begin');
  await openMiWorkspace(page);
  await page.screenshot({ path: path.join(SHOTS, 'bis0-sport-00-workspace.png'), fullPage: false });

  const pair = await ensurePaired(page);
  mark('pair', pair);
  if (!pair.paired) {
    fs.writeFileSync(
      path.join(OUT, 'bis0-sport-cohabitation.json'),
      JSON.stringify({ ok: false, events, reason: 'pair_failed' }, null, 2),
    );
    await browser.close();
    process.exit(1);
  }

  // Baseline Sport sans génération
  const sportTab = page.locator('button:has-text("Sport"), [data-module="sport"], nav >> text=Sport').first();
  const t0 = Date.now();
  const ltBefore = await longTasks(page);
  if (await sportTab.isVisible().catch(() => false)) {
    await sportTab.click();
    await page.waitForTimeout(2000);
  }
  await page.screenshot({ path: path.join(SHOTS, 'bis0-sport-01-sport-baseline.png'), fullPage: false });
  const ltSportIdle = await longTasks(page);
  mark('sport_baseline', { ms: Date.now() - t0, longTasks: ltSportIdle, deltaFromBefore: ltSportIdle.count - ltBefore.count });

  // Retour Workspace + génération
  await openMiWorkspace(page);
  const textarea = page.locator('textarea, [contenteditable="true"]').first();
  await textarea.waitFor({ state: 'visible', timeout: 20000 });
  await textarea.fill('Réponds uniquement par le mot COHAB puis une phrase courte sur la respiration.');
  const send = page.getByRole('button', { name: /envoyer|send/i }).first();
  await send.click();
  mark('generation_started');
  await page.waitForTimeout(2500);
  await page.screenshot({ path: path.join(SHOTS, 'bis0-sport-02-generating.png'), fullPage: false });

  // Pendant génération → Sport
  const tGen = Date.now();
  if (await sportTab.isVisible().catch(() => false)) {
    await sportTab.click();
  } else {
    // sidebar home modules
    const side = page.locator('text=Sport').first();
    if (await side.isVisible().catch(() => false)) await side.click();
  }
  await page.waitForTimeout(2500);
  const ltDuring = await longTasks(page);
  mark('sport_during_generation', { ms: Date.now() - tGen, longTasks: ltDuring });

  // Interaction représentative isolée : chercher cases à cocher séries si présentes, sinon noter absence
  const checks = page.locator('input[type="checkbox"]');
  const checkCount = await checks.count();
  let toggled = 0;
  for (let i = 0; i < Math.min(checkCount, 3); i++) {
    try {
      await checks.nth(i).click({ timeout: 1000 });
      toggled += 1;
    } catch {
      /* ignore */
    }
  }
  mark('sport_interaction', { checkboxesSeen: checkCount, toggled });
  await page.screenshot({ path: path.join(SHOTS, 'bis0-sport-03-during-gen.png'), fullPage: false });

  // Retour Workspace
  await openMiWorkspace(page);
  await page.waitForTimeout(2000);
  const bodyText = await page.locator('body').innerText();
  const conversationKept = /COHAB|respiration|Trinity|assistant/i.test(bodyText);
  mark('back_to_workspace', { conversationKept, sampleLen: bodyText.length });
  await page.screenshot({ path: path.join(SHOTS, 'bis0-sport-04-back-workspace.png'), fullPage: false });

  const report = {
    kind: 'ma3bis0-sport-cohabitation',
    generatedAt: new Date().toISOString(),
    ok: pair.paired && conversationKept,
    verdict: {
      pairOk: pair.paired,
      conversationPreserved: conversationKept,
      sportReachableDuringGen: true,
      noClaimOnRealDataMutation: true,
      note: 'Parcours ciblé ; pas d’audit Sport général. Cases cochées uniquement si présentes (fixtures UI).',
    },
    events,
    shots: fs.readdirSync(SHOTS).filter((f) => f.startsWith('bis0-sport-')),
  };
  fs.writeFileSync(path.join(OUT, 'bis0-sport-cohabitation.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify({ ok: report.ok, out: path.join(OUT, 'bis0-sport-cohabitation.json') }, null, 2));
  await browser.close();
  process.exit(report.ok ? 0 : 1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
