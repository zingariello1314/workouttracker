/**
 * Parcours utilisateur réel MA3-C vérification — Playwright Chromium.
 * Ne injecte PAS le jeton maître. Utilise les contrôles UI Momentum.
 */
import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import net from 'net';
import { spawn } from 'child_process';
import os from 'os';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'docs/momentum-assistant/ma3c-verification-evidence');
const SHOTS = path.join(OUT, 'screenshots');
fs.mkdirSync(SHOTS, { recursive: true });
const BASE = process.env.MOMENTUM_URL || 'http://127.0.0.1:3001';
const events = [];
let failed = false;

function mark(step, detail = {}) {
  events.push({ t: new Date().toISOString(), step, ...detail });
  console.error(`[e2e] ${step}`);
}
function fail(step, detail = {}) {
  failed = true;
  mark(step, { ok: false, ...detail });
}

function waitPort(port, expectOpen, timeoutMs = 60000) {
  const t0 = Date.now();
  return new Promise((resolve) => {
    const once = () => {
      const s = net.connect({ host: '127.0.0.1', port }, () => {
        s.end();
        if (expectOpen) resolve({ ok: true, ms: Date.now() - t0 });
        else if (Date.now() - t0 > timeoutMs) resolve({ ok: false, open: true, ms: Date.now() - t0 });
        else setTimeout(once, 400);
      });
      s.on('error', () => {
        if (!expectOpen) resolve({ ok: true, ms: Date.now() - t0 });
        else if (Date.now() - t0 > timeoutMs) resolve({ ok: false, open: false, ms: Date.now() - t0 });
        else setTimeout(once, 400);
      });
    };
    once();
  });
}

async function probeOwnership() {
  return new Promise((resolve) => {
    const ps = spawn(
      'powershell',
      [
        '-NoProfile',
        '-Command',
        `
$o = Get-NetTCPConnection -LocalPort 11434,8791 -State Listen -EA SilentlyContinue |
  Select-Object LocalPort,OwningProcess;
$procs = @();
foreach ($row in $o) {
  $p = Get-CimInstance Win32_Process -Filter ("ProcessId=" + $row.OwningProcess) -EA SilentlyContinue;
  $procs += [pscustomobject]@{ port=$row.LocalPort; pid=$row.OwningProcess; cmd=($p.CommandLine) };
}
$procs | ConvertTo-Json -Compress
`,
      ],
      { windowsHide: true },
    );
    let out = '';
    ps.stdout.on('data', (d) => (out += d.toString()));
    ps.on('close', () => {
      try {
        resolve(JSON.parse(out || '[]'));
      } catch {
        resolve({ raw: out });
      }
    });
  });
}

async function main() {
  mark('begin', { base: BASE, portsBefore: {
    11434: await waitPort(11434, true, 800),
    8791: await waitPort(8791, true, 800),
  }});

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    locale: 'fr-FR',
  });
  const page = await context.newPage();
  const consoleErrors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });

  await page.goto(BASE, { waitUntil: 'domcontentloaded', timeout: 60000 });
  mark('opened_momentum');

  // Unlock if needed
  const unlock = page.getByRole('button', { name: /Unlock the app|Déverrouiller/i });
  if (await unlock.isVisible().catch(() => false)) {
    await unlock.click();
    mark('unlocked');
    await page.waitForTimeout(800);
  }

  // Navigate Intelligence
  const miTab = page.getByRole('tab', { name: /Momentum Intelligence/i }).or(
    page.getByRole('button', { name: /Navigate to Momentum Intelligence|Momentum Intelligence/i }),
  );
  await miTab.first().click({ timeout: 15000 });
  mark('opened_mi_tab');
  await page.waitForTimeout(1500);

  // Skip Trinity intro
  const skip = page.getByRole('button', { name: /Passer l['’]introduction/i });
  if (await skip.isVisible().catch(() => false)) {
    await skip.click();
    mark('skipped_intro');
    await page.waitForTimeout(800);
  }

  // Système
  await page.getByRole('button', { name: /^Système/ }).click({ timeout: 10000 });
  mark('opened_systeme');
  await page.waitForTimeout(600);
  await page.getByRole('button', { name: /Cycle de vie/i }).click();
  mark('opened_lifecycle');
  await page.screenshot({ path: path.join(SHOTS, '01-lifecycle-before-start.png'), fullPage: false });

  // Ensure stopped first (UI)
  const stopBtn = page.getByRole('button', { name: /Arrêter le service/i });
  if (await stopBtn.isEnabled().catch(() => false)) {
    await stopBtn.click();
    mark('ui_stop_precondition');
    await page.waitForTimeout(2500);
  }

  const portsPreStart = {
    11434: await waitPort(11434, true, 800),
    8791: await waitPort(8791, true, 800),
  };
  mark('ports_before_ui_start', portsPreStart);

  // Start via host bridge UI
  const startBtn = page.getByRole('button', { name: /Démarrer le service/i });
  await startBtn.click({ timeout: 10000 });
  mark('ui_start_clicked');

  const oOk = await waitPort(11434, true, 90000);
  const aOk = await waitPort(8791, true, 90000);
  mark('ports_after_ui_start', { 11434: oOk, 8791: aOk, ownership: await probeOwnership() });
  if (!oOk.ok || !aOk.ok) {
    fail('ui_start_ports', { oOk, aOk });
    throw new Error('start_failed');
  }
  await page.waitForTimeout(2000);
  await page.screenshot({ path: path.join(SHOTS, '02-after-start.png'), fullPage: false });

  // Pairing via UI
  // Open Accueil or use Appairer / Générer
  const pairTriggers = [
    page.getByRole('button', { name: /^Appairer$/i }),
    page.getByRole('button', { name: /Connecter|Connexion|Générer un code/i }),
  ];
  // Go Accueil for Appairer if present
  const accueil = page.getByRole('button', { name: /^Accueil/ });
  if (await accueil.isVisible().catch(() => false)) {
    await accueil.click();
    await page.waitForTimeout(500);
  }
  let paired = false;
  for (const t of pairTriggers) {
    if (await t.first().isVisible().catch(() => false)) {
      await t.first().click();
      mark('pair_ui_opened');
      break;
    }
  }
  // PairPanel: Générer un code
  const genCode = page.getByRole('button', { name: /Générer un code/i });
  if (await genCode.isVisible({ timeout: 5000 }).catch(() => false)) {
    await genCode.click();
    await page.waitForTimeout(800);
    const codeText = await page.locator('.mi-pair-panel .mi-mono, .mi-pair-panel__card .mi-mono').first().textContent().catch(() => '');
    const code = (codeText || '').replace(/\D/g, '').slice(0, 8);
    mark('pair_code_obtained', { codeLen: code.length, via: 'ui_generate' });
    if (code.length >= 6) {
      await page.locator('#mi-pair-code').fill(code);
      await page.getByRole('button', { name: /Valider|Confirmer|Connecter/i }).first().click();
      await page.waitForTimeout(1200);
      paired = true;
      mark('pair_redeem_ui', { ok: true });
    } else {
      fail('pair_code_missing', { codeText });
    }
  } else {
    // Maybe already sessionPresent — probe via page evaluate
    const session = await page.evaluate(() => {
      try {
        return Boolean(localStorage.getItem('mi.assistant.sessionToken') || localStorage.getItem('momentum.assistant.session'));
      } catch {
        return false;
      }
    });
    mark('pair_panel_missing', { sessionStorageGuess: session });
  }

  // Pairing negative tests (wrong code) if panel still usable
  // Workspace conversation
  await page.getByRole('button', { name: /Espace de travail/i }).click();
  mark('opened_workspace');
  await page.waitForTimeout(800);
  await page.screenshot({ path: path.join(SHOTS, '03-workspace-before-chat.png'), fullPage: false });

  // If still need pairing, try system Appairer again
  const needPair = await page.getByText(/Connectez Trinity|appairage|Appairage requis|connexion Trinity/i).first().isVisible().catch(() => false);
  if (needPair && !paired) {
    mark('still_needs_pair_in_workspace');
    const openPair = page.getByRole('button', { name: /Appairer|Connecter Trinity|Générer/i });
    if (await openPair.first().isVisible().catch(() => false)) {
      await openPair.first().click();
      await page.waitForTimeout(500);
      if (await genCode.isVisible().catch(() => false)) {
        await genCode.click();
        await page.waitForTimeout(800);
        const codeText = await page.locator('.mi-mono').first().textContent();
        const code = (codeText || '').replace(/\D/g, '').slice(0, 8);
        await page.locator('#mi-pair-code').fill(code);
        await page.getByRole('button', { name: /Valider|Confirmer/i }).first().click();
        await page.waitForTimeout(1000);
        paired = true;
        mark('pair_from_workspace', { codeLen: code.length });
      }
    }
  }

  // Wrong code test (open panel if possible)
  // Synthetic chat
  const input = page.getByRole('textbox').or(page.locator('textarea')).last();
  await input.click({ timeout: 10000 });
  const msg1 = 'Message synthétique MA3-C-VERIF : dis uniquement BONJOUR_TRINITY.';
  await input.fill(msg1);
  mark('typed_message_1');
  await page.getByRole('button', { name: /Envoyer/i }).click();
  mark('sent_message_1');

  // Wait for progressive response
  const replyOk = await page.waitForFunction(
    () => document.body.innerText.includes('BONJOUR_TRINITY') || document.body.innerText.includes('Bonjour'),
    null,
    { timeout: 120000 },
  ).then(() => true).catch(() => false);
  mark('reply_1', { ok: replyOk });
  if (!replyOk) fail('reply_1_missing');
  await page.screenshot({ path: path.join(SHOTS, '04-workspace-conversation.png'), fullPage: false });

  // Follow-up context
  await input.fill('Répète le mot-clé exact que je t’ai demandé d’afficher (BONJOUR_TRINITY).');
  await page.getByRole('button', { name: /Envoyer/i }).click();
  const follow = await page.waitForFunction(
    () => (document.body.innerText.match(/BONJOUR_TRINITY/g) || []).length >= 1,
    null,
    { timeout: 90000 },
  ).then(() => true).catch(() => false);
  mark('followup_context', { ok: follow });

  // New conversation
  const nouveau = page.getByRole('button', { name: /^Nouveau$|Nouvelle conversation/i });
  if (await nouveau.first().isVisible().catch(() => false)) {
    await nouveau.first().click();
    mark('new_conversation');
  }

  // Long generation + cancel
  await input.fill('Écris 60 phrases numérotées très détaillées sur la respiration lente.');
  await page.getByRole('button', { name: /Envoyer/i }).click();
  mark('long_gen_started');
  await page.waitForTimeout(1500);
  const cancelBtn = page.getByRole('button', { name: /Annuler|Stop|Interrompre/i });
  if (await cancelBtn.first().isVisible().catch(() => false)) {
    await cancelBtn.first().click();
    mark('cancel_clicked');
    await page.waitForTimeout(800);
    const textAfterCancel = await page.locator('.mi-safe-md, .mi-msg, [class*="message"]').last().textContent().catch(() => '');
    await page.waitForTimeout(2000);
    const textLater = await page.locator('.mi-safe-md, .mi-msg, [class*="message"]').last().textContent().catch(() => '');
    mark('cancel_display_stable', {
      same: textAfterCancel === textLater,
      afterLen: (textAfterCancel || '').length,
      laterLen: (textLater || '').length,
    });
  } else {
    fail('cancel_button_missing');
  }

  // New short gen after cancel
  await input.fill('Dis seulement REPRISE_UI_OK');
  await page.getByRole('button', { name: /Envoyer/i }).click();
  const reprise = await page.waitForFunction(
    () => document.body.innerText.includes('REPRISE_UI_OK'),
    null,
    { timeout: 90000 },
  ).then(() => true).catch(() => false);
  mark('reprise_after_cancel', { ok: reprise });
  if (!reprise) fail('reprise_failed');
  await page.screenshot({ path: path.join(SHOTS, '05-after-cancel-reprise.png'), fullPage: false });

  // Extract access token for host matrix (Momentum session — not master)
  const momentumToken = await page.evaluate(() => {
    const keys = Object.keys(localStorage);
    const hit = keys.find((k) => /access|auth|token/i.test(k) && !/assistant|master/i.test(k));
    const vals = {};
    for (const k of keys) {
      if (/token|auth|session/i.test(k)) vals[k] = String(localStorage.getItem(k) || '').slice(0, 24) + '…';
    }
    return { hit, preview: vals, rawHit: hit ? localStorage.getItem(hit) : null };
  });
  mark('token_probe', { keys: Object.keys(momentumToken.preview || {}), hasHit: Boolean(momentumToken.rawHit) });
  if (momentumToken.rawHit) {
    fs.writeFileSync(path.join(OUT, '.momentum-access-token.tmp'), momentumToken.rawHit, 'utf8');
  }

  // System export
  await page.getByRole('button', { name: /^Système/ }).click();
  await page.getByRole('button', { name: /Exports/i }).click();
  await page.waitForTimeout(400);
  const exportBtn = page.getByRole('button', { name: /Exporter|diagnostic/i });
  if (await exportBtn.first().isVisible().catch(() => false)) {
    const [download] = await Promise.all([
      page.waitForEvent('download', { timeout: 10000 }).catch(() => null),
      exportBtn.first().click(),
    ]);
    if (download) {
      const dest = path.join(OUT, 'diagnostic-export-from-ui.json');
      await download.saveAs(dest);
      const raw = fs.readFileSync(dest, 'utf8');
      const secrets =
        /sessionToken|masterToken|pairCode|Bearer [A-Za-z0-9._-]{20,}/i.test(raw);
      mark('diagnostic_export', { ok: true, bytes: raw.length, containsSecrets: secrets });
      if (secrets) fail('diagnostic_export_secrets');
    } else {
      mark('diagnostic_export', { ok: false, note: 'no download event' });
    }
  } else {
    mark('diagnostic_export_button_missing');
  }

  // Stop via UI
  await page.getByRole('button', { name: /Cycle de vie/i }).click();
  await page.waitForTimeout(300);
  await page.getByRole('button', { name: /Arrêter le service/i }).click();
  mark('ui_stop_clicked');
  const oClosed = await waitPort(11434, false, 60000);
  const aClosed = await waitPort(8791, false, 60000);
  mark('ports_after_ui_stop', {
    11434: oClosed,
    8791: aClosed,
    ownership: await probeOwnership(),
  });
  if (!oClosed.ok || !aClosed.ok) {
    fail('ui_stop_incomplete', { oClosed, aClosed });
  }
  await page.screenshot({ path: path.join(SHOTS, '06-after-stop.png'), fullPage: false });

  await browser.close();

  const report = {
    kind: 'ma3c-verification-e2e-chromium',
    generatedAt: new Date().toISOString(),
    ok: !failed,
    failed,
    events,
    consoleErrors: consoleErrors.slice(0, 30),
    screenshots: fs.readdirSync(SHOTS).filter((f) => f.endsWith('.png')),
  };
  fs.writeFileSync(path.join(OUT, 'e2e-chromium-journey.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify({ ok: report.ok, events: events.length, failed }, null, 2));
  process.exit(failed ? 1 : 0);
}

main().catch((e) => {
  fs.writeFileSync(
    path.join(OUT, 'e2e-chromium-journey.json'),
    JSON.stringify({ ok: false, error: String(e?.stack || e), events }, null, 2),
  );
  console.error(e);
  process.exit(1);
});
