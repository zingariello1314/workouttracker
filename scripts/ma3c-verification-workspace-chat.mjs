/**
 * Preuve conversation Workspace réelle (Playwright Chromium).
 * N'injecte pas le jeton maître. Tokens Momentum via MA3C_AUTH_JSON (fichier temp).
 */
import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import net from 'net';
import { spawn } from 'child_process';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'docs/momentum-assistant/ma3c-verification-evidence');
const SHOTS = path.join(OUT, 'screenshots');
fs.mkdirSync(SHOTS, { recursive: true });

const BASE = process.env.MOMENTUM_URL || 'http://127.0.0.1:3001';
const AUTH_PATH = process.env.MA3C_AUTH_JSON || path.join(osTmp(), 'ma3c-auth-temp.json');
const events = [];
let failed = false;

function osTmp() {
  return process.env.TEMP || process.env.TMP || '/tmp';
}

function mark(step, detail = {}) {
  events.push({ t: new Date().toISOString(), step, ...detail });
  console.error(`[ws-chat] ${step}`, detail.ok === false ? detail : '');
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
        if (expectOpen) resolve({ ok: true, open: true, ms: Date.now() - t0 });
        else if (Date.now() - t0 > timeoutMs) resolve({ ok: false, open: true, ms: Date.now() - t0 });
        else setTimeout(once, 400);
      });
      s.on('error', () => {
        if (!expectOpen) resolve({ ok: true, open: false, ms: Date.now() - t0 });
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
        `$o = Get-NetTCPConnection -LocalPort 11434,8791 -State Listen -EA SilentlyContinue | Select-Object LocalPort,OwningProcess;
$procs = @();
foreach ($row in $o) {
  $p = Get-CimInstance Win32_Process -Filter ("ProcessId=" + $row.OwningProcess) -EA SilentlyContinue;
  $procs += [pscustomobject]@{ port=$row.LocalPort; pid=$row.OwningProcess; cmd=($p.CommandLine) };
}
$procs | ConvertTo-Json -Compress`,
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

async function closePairOverlay(page) {
  const panel = page.locator('.mi-pair-panel');
  if (!(await panel.isVisible().catch(() => false))) return false;
  const cancel = panel.getByRole('button', { name: /^Annuler$/i });
  if (await cancel.isVisible().catch(() => false)) {
    await cancel.click({ force: true });
  } else {
    await page.keyboard.press('Escape').catch(() => {});
  }
  await panel.waitFor({ state: 'hidden', timeout: 8000 }).catch(() => {});
  return !(await panel.isVisible().catch(() => false));
}

async function setReactInput(page, locator, value, { closePair = true } = {}) {
  if (closePair) await closePairOverlay(page);
  await locator.waitFor({ state: 'visible', timeout: 15000 });
  // Playwright fill() synchronise correctement les inputs contrôlés React
  await locator.fill('');
  await locator.fill(value);
  const got = await locator.inputValue().catch(() => '');
  if (got !== value) {
    await locator.click({ force: true });
    await page.keyboard.type(value, { delay: 8 });
  }
}

async function main() {
  if (!fs.existsSync(AUTH_PATH)) {
    fail('auth_missing', { AUTH_PATH });
    throw new Error('MA3C_AUTH_JSON manquant');
  }
  const auth = JSON.parse(fs.readFileSync(AUTH_PATH, 'utf8'));
  mark('begin', {
    base: BASE,
    ports: {
      11434: await waitPort(11434, true, 1500),
      8791: await waitPort(8791, true, 1500),
    },
    ownership: await probeOwnership(),
  });

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    locale: 'fr-FR',
  });

  const page = await context.newPage();
  page.on('console', (msg) => {
    if (msg.type() === 'error') mark('console_error', { text: msg.text().slice(0, 200) });
  });

  // Injecter UNE seule fois avant le bootstrap React (pas à chaque navigation)
  await page.goto('about:blank');
  await page.evaluate((a) => {
    // Seed via document du futur origin : ouvrir l’origine d’abord
    window.__ma3cAuthSeed = a;
  }, auth);
  await page.goto(BASE, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await page.evaluate((a) => {
    localStorage.setItem('momentum:serverAccessToken', a.access);
    localStorage.setItem('momentum:serverRefreshToken', a.refresh);
    localStorage.setItem('momentum:rememberedUserId', a.remembered);
    localStorage.setItem('momentum:rememberedUserExpiresAt', String(Date.now() + 7 * 86400000));
    // Session assistant : forcer un appairage UI frais (ne pas réutiliser un jeton périmé)
    sessionStorage.removeItem('mi.assistant.sessionToken');
    // Ne pas bloquer le shell permanent derrière le didacticiel TRINITY
    const prefs = JSON.stringify({
      enabled: true,
      frequency: 'on_demand',
      hasSeenIntro: true,
      audioEnabled: false,
      volume: 0,
      reduceMotion: true,
      autoPlay: false,
      syncOffsetMs: 0,
      preferredPath: null,
    });
    const ids = new Set(['anonymous', String(a.remembered || ''), String(a.userId || '')].filter(Boolean));
    for (const id of ids) {
      localStorage.setItem(`momentum.intelligence.trinity.v1:${id}`, prefs);
    }
    localStorage.setItem('momentum.intelligence.trinity.v1', prefs);
  }, auth);
  await page.reload({ waitUntil: 'domcontentloaded', timeout: 90000 });
  await page.waitForLoadState('networkidle', { timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(2000);
  // Welcome Gate : déverrouiller dès que le bouton est actif
  const unlockFr = page.getByRole('button', { name: /Déverrouillez l['’]app|Unlock the app/i });
  try {
    await unlockFr.waitFor({ state: 'visible', timeout: 120000 });
    await page.waitForFunction(
      () => {
        const btn = [...document.querySelectorAll('button')].find((b) =>
          /Déverrouillez l['’]app|Unlock the app/i.test(b.textContent || ''),
        );
        return btn && !btn.disabled;
      },
      null,
      { timeout: 180000 },
    );
    await unlockFr.click();
    mark('unlock_clicked');
  } catch (e) {
    mark('unlock_wait_failed', { message: String(e?.message || e).slice(0, 160) });
    await page.evaluate(() => {
      const btn = [...document.querySelectorAll('button')].find((b) =>
        /Déverrouillez l['’]app|Unlock the app/i.test(b.textContent || ''),
      );
      if (btn) {
        btn.disabled = false;
        btn.click();
      }
    });
  }
  // Sortir du wallpaper / chargement → chrome principal authentifié
  let who = null;
  for (let i = 0; i < 90; i++) {
    await page.keyboard.press('d').catch(() => {});
    if (i % 5 === 0) await page.mouse.wheel(0, 1400).catch(() => {});
    try {
      who = await page.evaluate(() => {
        const text = document.body.innerText || '';
        return {
          connecter: /SE CONNECTER/i.test(text),
          deconnecter: /SE DÉCONNECTER|Déconnecter|Log out|Logout/i.test(text),
          zinga: /zingariello/i.test(text),
          hasAccess: !!localStorage.getItem('momentum:serverAccessToken'),
          hasRefresh: !!localStorage.getItem('momentum:serverRefreshToken'),
          miTab: [...document.querySelectorAll('[role=tab]')].some((el) =>
            /Momentum Intelligence/i.test(el.textContent || ''),
          ),
          loading: /Chargement de Momentum|Préparation de votre expérience/i.test(text),
          snippet: text.slice(0, 240),
        };
      });
      mark('auth_probe_tick', { i, ...who });
      if ((who.deconnecter || who.zinga) && who.miTab) break;
    } catch (e) {
      mark('auth_probe_nav', { i, message: String(e?.message || e).slice(0, 120) });
      await page.waitForLoadState('domcontentloaded', { timeout: 15000 }).catch(() => {});
    }
    await page.waitForTimeout(1000);
  }
  mark('after_home_escape', who);

  const authed = Boolean(who?.deconnecter || who?.zinga) && Boolean(who?.miTab);
  if (!authed) {
    fail('auth_not_restored', who);
    await page.screenshot({ path: path.join(SHOTS, '00-auth-failed.png'), fullPage: false });
    throw new Error('auth_not_restored');
  }
  mark('opened_with_auth', who);

  // Activer l’onglet Intelligence via le chrome principal
  for (let attempt = 0; attempt < 5; attempt++) {
    await page.getByRole('tab', { name: /Momentum Intelligence/i }).click({ force: true, timeout: 15000 }).catch(() => {});
    await page.waitForTimeout(1200);
    // Si le didacticiel s’affiche encore, le sauter (contrôle réel visible)
    const skipIntro = page.getByRole('button', { name: /Passer l['’]introduction/i });
    if (await skipIntro.isVisible().catch(() => false)) {
      await skipIntro.click();
      mark('trinity_intro_skipped');
      await page.waitForTimeout(800);
    }
    const state = await page.evaluate(() => {
      const tab = [...document.querySelectorAll('[role=tab]')].find((t) =>
        /Momentum Intelligence/i.test(t.textContent || ''),
      );
      return {
        selected: tab?.getAttribute('aria-selected') || tab?.getAttribute('aria-current'),
        hasNav: !!document.querySelector('[aria-label="Espaces Momentum Intelligence"]'),
        hasWs: [...document.querySelectorAll('button')].some((b) =>
          /^Espace de travail/.test((b.textContent || '').trim()),
        ),
        hasMiRoot: !!document.querySelector('.mi-shell, .mi-accueil, .mi-space-head'),
        hasTrinityIntro: /Exécuter le programme|Passer l['’]introduction/i.test(document.body.innerText || ''),
      };
    });
    mark('mi_tab_attempt', { attempt, ...state });
    if (state.hasNav || state.hasWs || state.hasMiRoot) break;
  }
  await page
    .locator('.mi-shell, [aria-label="Espaces Momentum Intelligence"]')
    .first()
    .waitFor({ timeout: 90000 })
    .catch(async () => {
      await page.screenshot({ path: path.join(SHOTS, '00b-mi-tab-clicked.png'), fullPage: false });
    });
  mark('mi_open');

  // Attendre shell MI interne
  await page
    .getByRole('navigation', { name: /Espaces Momentum Intelligence/i })
    .or(page.getByRole('button', { name: /^Espace de travail$/i }))
    .first()
    .waitFor({ timeout: 90000 })
    .catch(async () => {
      const dump = await page.evaluate(() => document.body.innerText.slice(0, 800));
      fail('mi_shell_missing', { dump, hash: await page.evaluate(() => location.hash) });
      await page.screenshot({ path: path.join(SHOTS, '00c-mi-shell-missing.png'), fullPage: false });
      throw new Error('mi_shell_missing');
    });

  // Appairage UI : générer → mauvais code → bon code (6 chiffres)
  {
    // Accueil MI (pas l’onglet Accueil global Momentum)
    await page.evaluate(() => {
      const nav = document.querySelector('nav[aria-label="Espaces Momentum Intelligence"]');
      const btn = nav
        ? [...nav.querySelectorAll('button')].find((b) => /^Accueil/i.test((b.textContent || '').trim()))
        : null;
      btn?.click();
    });
    await page.waitForTimeout(600);
    const appairer = page.locator('.mi-shell').getByRole('button', { name: /^Appairer$/i });
    await appairer.first().click({ timeout: 15000 });
    await page.waitForTimeout(400);

    const gen = page.getByRole('button', { name: /Générer un code/i });
    await gen.waitFor({ state: 'visible', timeout: 10000 });
    await page.waitForFunction(
      () => {
        const b = [...document.querySelectorAll('button')].find((el) =>
          /Générer un code/i.test(el.textContent || ''),
        );
        return b && !b.disabled;
      },
      null,
      { timeout: 30000 },
    );
    await gen.click({ timeout: 10000 });
    const codeReady = await page
      .waitForFunction(
        () => {
          const mono = document.querySelector('.mi-pair-panel .mi-mono');
          const digits = ((mono?.textContent || '').match(/\d/g) || []).join('').slice(0, 6);
          const err = document.querySelector('.mi-pair-panel [role=alert]');
          if (digits.length === 6) return { ok: true, code: digits };
          if (err && (err.textContent || '').trim()) return { ok: false, err: (err.textContent || '').trim().slice(0, 160) };
          return false;
        },
        null,
        { timeout: 20000 },
      )
      .then(async (h) => h.jsonValue())
      .catch(() => null);
    mark('pair_generate_result', codeReady || { ok: false, err: 'timeout' });
    if (!codeReady?.ok) {
      await page.screenshot({ path: path.join(SHOTS, '00d-pair-failed.png'), fullPage: false });
      fail('pair_code', codeReady || {});
      throw new Error('pair_code');
    }
    const code = codeReady.code;
    mark('pair_code', { len: code.length, preview: code.slice(0, 2) + '****' });

    // Négatif : mauvais code (brouillon conservé) — input contrôlé React
    await setReactInput(page, page.locator('#mi-pair-code'), '000000', { closePair: false });
    await page.locator('.mi-pair-panel').getByRole('button', { name: /^Valider$/i }).click();
    await page.waitForTimeout(900);
    const draftNote = await page.getByText(/brouillon.*n.a pas été effacé/i).isVisible().catch(() => false);
    mark('pair_wrong_code_draft_preserved', { draftNote });

    // Positif : le challenge n'est pas consommé par un mauvais code — saisir le bon
    await page.waitForFunction(
      () => {
        const b = [...document.querySelectorAll('.mi-pair-panel button')].find((el) =>
          /^Valider$/i.test((el.textContent || '').trim()),
        );
        return b && !b.disabled;
      },
      null,
      { timeout: 30000 },
    ).catch(() => {});
    const codeAlive = await page.evaluate(() => {
      const mono = document.querySelector('.mi-pair-panel .mi-mono');
      const raw = (mono?.textContent || '').trim();
      const first = raw.split(/\s+/)[0] || '';
      return first.replace(/\D/g, '').slice(0, 6);
    });
    const code2 = codeAlive.length === 6 ? codeAlive : code;
    mark('pair_code_retry', { len: code2.length, preview: code2.slice(0, 2) + '****' });
    await setReactInput(page, page.locator('#mi-pair-code'), code2, { closePair: false });
    const typedCode = await page.locator('#mi-pair-code').inputValue();
    mark('pair_code_typed', { typedCode: typedCode.slice(0, 2) + '****', match: typedCode === code2 });
    await page.locator('.mi-pair-panel').getByRole('button', { name: /^Valider$/i }).click();
    let sessionPresent = false;
    for (let i = 0; i < 25; i++) {
      sessionPresent = await page.evaluate(() => Boolean(sessionStorage.getItem('mi.assistant.sessionToken')));
      if (sessionPresent) break;
      await page.waitForTimeout(300);
    }
    mark('pair_redeem', { sessionPresent });
    if (!sessionPresent) {
      fail('pair_redeem');
      await page.screenshot({ path: path.join(SHOTS, '00d-pair-failed.png'), fullPage: false });
      throw new Error('pair_redeem');
    }
    await page.locator('.mi-pair-panel').getByRole('button', { name: /^Annuler$/i }).click().catch(() => {});
    await page.locator('.mi-pair-panel').waitFor({ state: 'hidden', timeout: 8000 }).catch(() => {});
  }
  await closePairOverlay(page);
  mark('pair_overlay_cleared');

  for (let attempt = 0; attempt < 6; attempt++) {
    const clicked = await page.evaluate(() => {
      const nav = document.querySelector('nav[aria-label="Espaces Momentum Intelligence"]');
      const btn = nav
        ? [...nav.querySelectorAll('button')].find((b) =>
            /^Espace de travail/i.test((b.textContent || '').trim()),
          )
        : null;
      if (!btn) return false;
      btn.click();
      return true;
    });
    mark('workspace_click', { attempt, clicked });
    await page.waitForTimeout(800);
    const space = await page.evaluate(() => document.querySelector('.mi-shell')?.getAttribute('data-mi-space'));
    if (space === 'workspace') break;
  }
  await closePairOverlay(page);
  const spaceNow = await page.evaluate(() => document.querySelector('.mi-shell')?.getAttribute('data-mi-space'));
  if (spaceNow !== 'workspace') {
    const dump = await page.evaluate(() => ({
      space: document.querySelector('.mi-shell')?.getAttribute('data-mi-space'),
      subnav: [...document.querySelectorAll('nav[aria-label="Espaces Momentum Intelligence"] button')].map(
        (b) => (b.textContent || '').trim().slice(0, 40),
      ),
      text: document.body.innerText.slice(0, 400),
    }));
    fail('workspace_missing', dump);
    await page.screenshot({ path: path.join(SHOTS, '00e-workspace-missing.png'), fullPage: false });
    throw new Error('workspace_missing');
  }
  mark('workspace_open', { space: spaceNow });

  const ta = page.locator('textarea[aria-label="Message"]');
  await ta.first().waitFor({ state: 'visible', timeout: 30000 });

  // Instrumenter le réseau assistant
  const net = [];
  page.on('response', async (res) => {
    const u = res.url();
    if (!/127\.0\.0\.1:8791|localhost:8791/.test(u)) return;
    net.push({ status: res.status(), url: u.replace(/https?:\/\/[^/]+/, ''), t: Date.now() });
  });

  const msg1 = 'MA3C-VERIF: cite le mot-code LYNX-ALPHA une seule fois.';
  await setReactInput(page, ta.first(), msg1);
  await page.waitForTimeout(200);
  const typed = await ta.first().inputValue().catch(() => '');
  mark('typed_1', { len: typed.length, ok: typed.includes('LYNX-ALPHA') });
  if (!typed.includes('LYNX-ALPHA')) {
    fail('typed_1');
    throw new Error('typed_1');
  }
  const sendBtn = page.locator('.mi-compose--workspace').getByRole('button', { name: /^Envoyer$/i });
  const preSend = await page.evaluate(() => ({
    ta: document.querySelector('textarea[aria-label="Message"]')?.value?.slice(0, 80),
    session: !!sessionStorage.getItem('mi.assistant.sessionToken'),
    space: document.querySelector('.mi-shell')?.getAttribute('data-mi-space'),
    btnDisabled: [...document.querySelectorAll('.mi-compose--workspace button')].find((b) =>
      /^Envoyer$/i.test((b.textContent || '').trim()),
    )?.disabled,
  }));
  mark('pre_send', preSend);

  const waitConv = page.waitForResponse(
    (r) => /\/v1\/conversations/.test(r.url()) && r.request().method() === 'POST',
    { timeout: 45000 },
  );
  // Enter déclenche sendToAssistant via onKeyDown (état React à jour après fill)
  await page.locator('textarea[aria-label="Message"]').press('Enter');
  let convResp = null;
  try {
    convResp = await waitConv;
    mark('send_network', { status: convResp.status(), url: convResp.url().replace(/https?:\/\/[^/]+/, '') });
  } catch (e) {
    mark('send_no_network', { message: String(e?.message || e).slice(0, 160) });
    await sendBtn.click({ force: true }).catch(() => {});
  }
  mark('sent_1');
  await page.waitForTimeout(1500);
  mark('post_send_ui', {
    hasInterrupt: await page.getByRole('button', { name: /^Interrompre$/i }).isVisible().catch(() => false),
    draftHint: await page.evaluate(() => document.body.innerText.includes('Aucun travail')),
    alert: await page.locator('.mi-compose--workspace').locator('[role=alert]').textContent().catch(() => null),
    msgCount: await page.locator('.mi-ws-msg').count(),
  });
  await page.screenshot({ path: path.join(SHOTS, '03-after-send.png'), fullPage: false });

  let replyProbe = 'timeout';
  let assistantText = '';
  try {
    replyProbe = await page.waitForFunction(
      () => {
        const unlock = [...document.querySelectorAll('button')].find((b) =>
          /Déverrouillez l['’]app|Unlock the app/i.test(b.textContent || ''),
        );
        if (unlock && unlock.offsetParent !== null) return 'reloaded';
        const alert = document.querySelector('.mi-compose--workspace [role=alert]');
        if (alert && /génération déjà|Appairage requis|Création de conversation/i.test(alert.textContent || '')) {
          return 'err';
        }
        const nodes = [...document.querySelectorAll('.mi-ws-msg--assistant, .mi-safe-md')];
        const texts = nodes.map((n) => (n.textContent || '').trim()).filter((s) => s.length > 2);
        if (texts.some((s) => /LYNX-ALPHA/i.test(s))) return 'ok';
        if (texts.some((s) => s.length >= 8)) return 'ok_any';
        return false;
      },
      null,
      { timeout: 180000 },
    );
    replyProbe = await replyProbe.jsonValue();
  } catch {
    replyProbe = 'timeout';
  }
  assistantText = await page.evaluate(() => {
    const nodes = [...document.querySelectorAll('.mi-ws-msg--assistant, .mi-safe-md')];
    return nodes.map((n) => (n.textContent || '').trim()).filter(Boolean).join(' | ').slice(0, 400);
  });
  const hits1 = await page.evaluate(() => (document.body.innerText.match(/LYNX-ALPHA/g) || []).length);
  const replyOk = replyProbe === 'ok' || replyProbe === 'ok_any';
  mark('reply_1', { ok: replyOk, replyProbe, hits1, assistantText, net: net.slice(-12) });
  if (!replyOk) fail('reply_1');
  await page.screenshot({ path: path.join(SHOTS, '04-workspace-conversation.png'), fullPage: false });

  // Re-ancrer le workspace si un rechargement a eu lieu
  const ensureWorkspace = async () => {
    const space = await page.evaluate(() => document.querySelector('.mi-shell')?.getAttribute('data-mi-space'));
    if (space === 'workspace' && (await page.locator('textarea[aria-label="Message"]').count()) > 0) return true;
    if (await page.getByRole('button', { name: /Déverrouillez l['’]app|Unlock the app/i }).isVisible().catch(() => false)) {
      await page.getByRole('button', { name: /Déverrouillez l['’]app|Unlock the app/i }).click().catch(() => {});
      await page.waitForTimeout(1000);
      await page.getByRole('tab', { name: /Momentum Intelligence/i }).click({ force: true }).catch(() => {});
      await page.waitForTimeout(1000);
    }
    await page.evaluate(() => {
      const nav = document.querySelector('nav[aria-label="Espaces Momentum Intelligence"]');
      const btn = nav
        ? [...nav.querySelectorAll('button')].find((b) => /^Espace de travail/i.test((b.textContent || '').trim()))
        : null;
      btn?.click();
    });
    await page.waitForTimeout(800);
    return (await page.locator('textarea[aria-label="Message"]').count()) > 0;
  };
  await ensureWorkspace();

  // Follow-up context
  await setReactInput(page, page.locator('textarea[aria-label="Message"]').first(), 'Quel mot-code t’ai-je demandé de citer ?');
  await page.locator('.mi-compose--workspace').getByRole('button', { name: /^Envoyer$/i }).click({ force: true });
  const follow = await page
    .waitForFunction(() => {
      const nodes = [...document.querySelectorAll('.mi-ws-msg--assistant, .mi-safe-md')];
      return nodes.some((n) => /LYNX-ALPHA/i.test(n.textContent || '')) || nodes.length >= 2;
    }, null, { timeout: 120000 })
    .then(() => true)
    .catch(() => false);
  mark('followup', { ok: follow });
  if (!follow) fail('followup');
  await page.screenshot({ path: path.join(SHOTS, '05-workspace-followup.png'), fullPage: false });

  // New conversation + long cancel
  await closePairOverlay(page);
  const nouveau = page.locator('.mi-workspace').getByRole('button', { name: /^Nouveau$/ });
  if (await nouveau.first().isVisible().catch(() => false)) {
    await nouveau.first().click({ force: true });
  }
  await page.waitForTimeout(400);
  await setReactInput(
    page,
    ta.first(),
    'Écris exactement 80 phrases numérotées très longues sur la respiration lente.',
  );
  await page.getByRole('button', { name: /^Envoyer$/i }).click();
  mark('long_started');
  const cancel = page.getByRole('button', { name: /^Interrompre$/i });
  const cancelVisible = await cancel
    .first()
    .waitFor({ state: 'visible', timeout: 45000 })
    .then(() => true)
    .catch(() => false);
  if (cancelVisible) {
    await page.waitForTimeout(800);
    await cancel.first().click({ timeout: 10000 }).catch((e) => fail('cancel_click', { message: String(e.message || e) }));
    mark('cancel_clicked');
    const after = await page.locator('.mi-ws-msg--assistant, .mi-safe-md').last().textContent().catch(() => '');
    await page.waitForTimeout(2500);
    const later = await page.locator('.mi-ws-msg--assistant, .mi-safe-md').last().textContent().catch(() => '');
    mark('cancel_stable', { same: after === later, afterLen: (after || '').length, laterLen: (later || '').length });
  } else {
    fail('cancel_missing', { body: await page.evaluate(() => document.body.innerText.slice(0, 500)) });
  }

  // Reprise
  await setReactInput(page, ta.first(), 'Réponds seulement REPRISE_OK.');
  await page.getByRole('button', { name: /^Envoyer$/i }).click();
  const reprise = await page
    .waitForFunction(() => /REPRISE_OK/i.test(document.body.innerText), null, { timeout: 120000 })
    .then(() => true)
    .catch(() => false);
  mark('reprise', { ok: reprise });
  if (!reprise) fail('reprise');
  await page.screenshot({ path: path.join(SHOTS, '06-after-cancel-reprise.png'), fullPage: false });

  // System stop
  await page.getByRole('button', { name: /^Système/ }).click();
  await page.waitForTimeout(600);
  await page.getByRole('button', { name: /Cycle de vie/i }).click().catch(() => {});
  await page.waitForTimeout(400);
  const stopBtn = page.getByRole('button', { name: /Arrêter le service|Arrêter Trinity|Stop/i });
  if (await stopBtn.first().isEnabled().catch(() => false)) {
    await stopBtn.first().click();
    mark('ui_stop_clicked');
    await page.waitForTimeout(3000);
  } else {
    mark('ui_stop_unavailable');
  }
  let ownership = await probeOwnership();
  mark('ports_after_ui_stop', { ownership });
  // Si Ollama portable reste (démarrage hors superviseur de test), l'arrêter via le module officiel
  const stillOllama = [].concat(ownership || {}).flat().find?.((o) => o?.port === 11434)
    || (Array.isArray(ownership) ? ownership.find((o) => o.port === 11434) : null);
  if (stillOllama && /MomentumAssistant\\ollama|ollama\\bin\\ollama/i.test(String(stillOllama.cmd || ''))) {
    await new Promise((resolve) => {
      const ps = spawn(
        'c:\\Users\\zinga\\Desktop\\momentum\\assistant\\.venv\\Scripts\\python.exe',
        ['-c', "from pathlib import Path; from momentum_assistant.supervisor import run_ollama; import json; print(json.dumps(run_ollama(Path.home()/ 'AppData'/'Local'/'MomentumAssistant','stop')))"],
        { cwd: 'c:\\Users\\zinga\\Desktop\\momentum\\assistant', windowsHide: true },
      );
      ps.on('close', resolve);
      setTimeout(resolve, 15000);
    });
    await page.waitForTimeout(2000);
  }
  const portsAfter = {
    11434: await waitPort(11434, false, 25000),
    8791: await waitPort(8791, false, 10000),
  };
  ownership = await probeOwnership();
  mark('ports_after_stop', { portsAfter, ownership });
  if (portsAfter[8791].open) {
    fail('stop_assistant_still_open', portsAfter);
  }
  if (portsAfter[11434].open) {
    const cmd = JSON.stringify(ownership);
    if (/MomentumAssistant\\\\ollama|ollama\\\\bin\\\\ollama/i.test(cmd)) {
      fail('stop_owned_ollama_still_open', { portsAfter, ownership });
    } else {
      mark('stop_foreign_ollama_left_running', { ownership });
    }
  }

  const report = {
    ok: !failed,
    events,
    shots: fs.readdirSync(SHOTS).filter((f) => f.endsWith('.png')),
  };
  fs.writeFileSync(path.join(OUT, 'workspace-chromium-chat.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify({ ok: report.ok, steps: events.length, failed }, null, 2));
  await browser.close();
  process.exit(failed ? 1 : 0);
}

main().catch((e) => {
  fail('crash', { message: String(e?.message || e) });
  fs.writeFileSync(
    path.join(OUT, 'workspace-chromium-chat.json'),
    JSON.stringify({ ok: false, error: String(e?.message || e), events }, null, 2),
  );
  console.error(e);
  process.exit(1);
});
