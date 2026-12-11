/**
 * Test ciblé A — HomePage unlock → lockNow → unlock légitime → pair.
 * Timeout global 90s. Aucune campagne complète. Aucun seed auth / privacy-lock direct.
 */
import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';
import http from 'http';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'diagnostics/ma3-fig-residual-a/evidence');
const ISO_HOME = path.join(ROOT, 'diagnostics/ma3-fig-residual-a/assistant-home');
const BASE = process.env.MOMENTUM_URL || 'http://127.0.0.1:3001';
const API = process.env.MOMENTUM_API || 'http://127.0.0.1:8001';
const ASSISTANT = process.env.MOMENTUM_ASSISTANT_URL || 'http://127.0.0.1:8791';
const GLOBAL_MS = Number(process.env.FIG_RESIDUAL_TIMEOUT_MS || 90000);
const cred = JSON.parse(fs.readFileSync(path.join(OUT, 'SYNTH-CREDENTIALS.local.json'), 'utf8'));

const events = [];
const mark = (step, detail = {}) => {
  events.push({ t: new Date().toISOString(), step, ...detail });
  console.error(`[home-lock-pair] ${step}`, Object.keys(detail).length ? JSON.stringify(detail).slice(0, 220) : '');
};

function masterToken() {
  return fs.readFileSync(path.join(ISO_HOME, 'token'), 'utf8').trim();
}

function httpJson(method, url, { token, origin, body } = {}) {
  const u = new URL(url);
  const payload = body != null ? JSON.stringify(body) : null;
  const headers = { Accept: 'application/json', Host: u.host };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (origin) headers.Origin = origin;
  if (payload != null) {
    headers['Content-Type'] = 'application/json';
    headers['Content-Length'] = Buffer.byteLength(payload);
  }
  return new Promise((resolve) => {
    const req = http.request(
      { hostname: u.hostname, port: u.port, path: `${u.pathname}${u.search}`, method, headers },
      (res) => {
        let raw = '';
        res.on('data', (d) => (raw += d));
        res.on('end', () => {
          let json = {};
          try {
            json = raw ? JSON.parse(raw) : {};
          } catch {
            json = { raw: raw.slice(0, 200) };
          }
          resolve({ status: res.statusCode || 0, json });
        });
      },
    );
    req.setTimeout(8000, () => {
      req.destroy();
      resolve({ status: 0, json: { error: 'timeout' } });
    });
    req.on('error', (e) => resolve({ status: 0, json: { error: String(e.message || e) } }));
    if (payload != null) req.write(payload);
    req.end();
  });
}

function clearDurableLockFile() {
  fs.writeFileSync(
    path.join(ISO_HOME, 'privacy_locks.json'),
    JSON.stringify({ lockedOwners: {}, lockEpoch: {}, updatedAt: Date.now() / 1000, contract: 'targeted-clear' }, null, 2) + '\n',
  );
}

async function main() {
  const t0 = Date.now();
  const hardStop = setTimeout(() => {
    mark('GLOBAL_TIMEOUT', { ms: GLOBAL_MS });
    fs.writeFileSync(
      path.join(OUT, 'HOME-LOCK-PAIR.json'),
      JSON.stringify({ ok: false, reason: 'global_timeout', events, ms: Date.now() - t0 }, null, 2),
    );
    process.exit(124);
  }, GLOBAL_MS);

  try {
    // Préflight : unlock propriétaire + fichier vide (réutilise assistant déjà up)
    clearDurableLockFile();
    const preUnlock = await httpJson('POST', `${ASSISTANT}/v1/privacy/unlock`, {
      token: masterToken(),
      body: { durableOwnerId: cred.userId },
    });
    mark('preflight_unlock', { status: preUnlock.status });
    const ch0 = await httpJson('POST', `${ASSISTANT}/v1/pair/challenge`, {
      token: masterToken(),
      body: { durableOwnerId: cred.userId },
    });
    mark('challenge_before_browser', {
      status: ch0.status,
      hasCode: Boolean(ch0.json?.result?.code),
      error: ch0.json?.error?.code || ch0.json?.error,
    });
    if (ch0.status !== 200 || !ch0.json?.result?.code) {
      throw new Error('assistant_not_ready_for_challenge');
    }

    const browser = await chromium.launch({ headless: true });
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: 'fr-FR' });
    const apiPort = String(new URL(API).port || '8001');
    // Réécriture fiable 8000→8001 (VITE_AUTH_SERVER_BASE pointe encore localhost:8000).
    await context.route(/https?:\/\/(127\.0\.0\.1|localhost):8000\//, async (route) => {
      const req = route.request();
      const url = req.url().replace(/:8000(\/|$)/, `:${apiPort}$1`);
      try {
        const res = await route.fetch({ url });
        await route.fulfill({ response: res });
      } catch (e) {
        mark('route_8000_fail', { url: req.url(), error: String(e?.message || e) });
        await route.abort();
      }
    });
    const page = await context.newPage();
    await page.addInitScript((apiBase) => {
      window.__MOMENTUM_API = apiBase;
      window.__figAppLocked = false;
      window.addEventListener('momentum:app-locked', () => {
        window.__figAppLocked = true;
      });
    }, API);

    const privacyHits = [];
    const hostReqs = [];
    page.on('request', (req) => {
      const u = req.url();
      if (u.includes('/assistant-host/') || u.includes('/privacy/')) {
        hostReqs.push({ t: Date.now() - t0, method: req.method(), url: u });
        mark('host_req', hostReqs.at(-1));
      }
    });
    page.on('response', async (res) => {
      if (res.url().includes('/assistant-host/privacy-lock')) {
        const json = await res.json().catch(() => ({}));
        privacyHits.push({
          t: Date.now() - t0,
          status: res.status(),
          ok: json?.ok,
          error: json?.error,
          url: res.url(),
        });
        mark('privacy_lock_http', privacyHits.at(-1));
      }
    });
    page.on('console', (msg) => {
      if (/privacy|lock|assistant-host|error/i.test(msg.text())) {
        mark('console', { type: msg.type(), text: msg.text().slice(0, 180) });
      }
    });

    // Login réel AuthPage (sélecteurs name= ajoutés produit ; auth déjà prouvée en campagne)
    await page.goto(BASE, { waitUntil: 'domcontentloaded', timeout: 20000 });
    for (let i = 0; i < 10; i++) {
      const unlock = page.getByRole('button', { name: /Unlock the app|Déverrouillez l'app/i });
      if (await unlock.isVisible().catch(() => false) && (await unlock.isEnabled().catch(() => false))) {
        await unlock.click({ timeout: 3000 }).catch(() => {});
        await page.waitForTimeout(600);
        break;
      }
      if (await page.getByRole('button', { name: /Se connecter/i }).first().isVisible().catch(() => false)) break;
      await page.waitForTimeout(400);
    }
    await page.getByRole('button', { name: /Se connecter/i }).first().click({ force: true, timeout: 8000 });
    const user = page.locator('input[name="username"]').or(page.getByLabel(/Nom d['’]utilisateur/i));
    const pass = page.locator('input[name="password"]').or(page.getByLabel(/Mot de passe/i));
    await user.first().waitFor({ state: 'visible', timeout: 10000 });
    await user.first().fill(cred.username, { timeout: 5000 });
    await pass.first().fill(cred.password, { timeout: 5000 });
    await page.locator('form').getByRole('button', { name: /Se connecter/i }).click({ timeout: 5000 });
    await page.waitForFunction(() => Boolean(localStorage.getItem('momentum:serverAccessToken')), null, {
      timeout: 15000,
    });
    mark('login_ok', {
      guest: await page.evaluate(() => /@guest/i.test(document.body.innerText)),
      remembered: await page.evaluate(() => localStorage.getItem('momentum:rememberedUserId')),
    });

    // Configurer PIN (mode requis par isLockConfigured)
    await page.evaluate(async ({ pin }) => {
      const userId = localStorage.getItem('momentum:rememberedUserId');
      const enc = new TextEncoder();
      const saltBuf = crypto.getRandomValues(new Uint8Array(16));
      const salt = [...saltBuf].map((b) => b.toString(16).padStart(2, '0')).join('');
      const digest = await crypto.subtle.digest('SHA-256', enc.encode(`${pin}:${salt}`));
      const codeHash = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
      await new Promise((res, rej) => {
        const r = indexedDB.open('MomentumAppLockDB', 1);
        r.onupgradeneeded = (e) => {
          const db = e.target.result;
          if (!db.objectStoreNames.contains('appLockByUser')) {
            db.createObjectStore('appLockByUser', { keyPath: 'userId' });
          }
        };
        r.onsuccess = () => {
          const db = r.result;
          const tx = db.transaction(['appLockByUser'], 'readwrite');
          tx.objectStore('appLockByUser').put({
            userId,
            mode: 'pin4',
            codeHash,
            salt,
            updatedAt: new Date().toISOString(),
          });
          tx.oncomplete = () => {
            db.close();
            res();
          };
          tx.onerror = () => rej(tx.error);
        };
        r.onerror = () => rej(r.error);
      });
    }, { pin: '2580' });
    mark('pin_configured');

    // Attendre lockReady (Header) puis verrouiller via contrôle Momentum réel.
    // Cause banc pleine campagne : waitHomeReady clique « Unlock the app » →
    // HomePage.onUnlockHomeWelcome → lockNow() si lockReady (même chaîne AppLock→host).
    clearDurableLockFile();
    await httpJson('POST', `${ASSISTANT}/v1/privacy/unlock`, {
      token: masterToken(),
      body: { durableOwnerId: cred.userId },
    });
    await page.reload({ waitUntil: 'domcontentloaded', timeout: 20000 });
    // Sortir du shell home plein écran pour monter le Header authentifié.
    for (const name of [/Today|Aujourd/i, /Sport/i, /Momentum Intelligence/i]) {
      const tab = page.getByRole('tab', { name }).or(page.getByRole('button', { name }));
      if (await tab.first().isVisible().catch(() => false)) {
        await tab.first().click({ force: true }).catch(() => {});
        await page.waitForTimeout(800);
        break;
      }
    }
    const lockBtn = page.getByRole('button', { name: /Verrouiller l['’]application/i });
    let lockReadyUi = false;
    for (let i = 0; i < 30; i++) {
      if (await lockBtn.first().isVisible().catch(() => false)) {
        lockReadyUi = true;
        break;
      }
      // Forcer navigation Sport périodiquement
      if (i === 10 || i === 20) {
        await page.evaluate(() => {
          const b = [...document.querySelectorAll('button,[role=tab]')].find((el) =>
            /Sport/i.test((el.getAttribute('aria-label') || '') + (el.textContent || '')),
          );
          b?.click();
        });
      }
      await page.waitForTimeout(400);
    }
    const diag = await page.evaluate(async () => {
      const remembered = localStorage.getItem('momentum:rememberedUserId');
      let idbRow = null;
      try {
        idbRow = await new Promise((res, rej) => {
          const r = indexedDB.open('MomentumAppLockDB', 1);
          r.onsuccess = () => {
            const db = r.result;
            if (![...db.objectStoreNames].includes('appLockByUser')) {
              db.close();
              res({ missingStore: true });
              return;
            }
            const tx = db.transaction(['appLockByUser'], 'readonly');
            const g = tx.objectStore('appLockByUser').get(remembered);
            g.onsuccess = () => {
              db.close();
              res(g.result || null);
            };
            g.onerror = () => {
              db.close();
              rej(g.error);
            };
          };
          r.onerror = () => rej(r.error);
        });
      } catch (e) {
        idbRow = { error: String(e?.message || e) };
      }
      return {
        remembered,
        guest: /@guest/i.test(document.body.innerText),
        hasLockAria: Boolean(document.querySelector('[aria-label*="Verrouiller"]')),
        idbRow,
      };
    });
    mark('lock_ready_header', { lockReadyUi, diag });
    if (!lockReadyUi) throw new Error(`lock_button_not_ready_after_pin:${JSON.stringify(diag).slice(0, 300)}`);

    const hitsBefore = privacyHits.length;
    // Parcours A : si bouton home unlock présent, le cliquer (repro banc complet)
    const unlockHome = page.getByRole('button', { name: /Unlock the app|Déverrouillez l'app/i });
    let via = null;
    if (await unlockHome.isVisible().catch(() => false) && (await unlockHome.isEnabled().catch(() => false))) {
      await unlockHome.click({ timeout: 5000 });
      via = 'home_unlock_welcome';
    } else {
      // Clic DOM réel (handler React) — évite force:true sur nœud détaché/overlay.
      const clicked = await page.evaluate(() => {
        const btn = document.querySelector('[aria-label="Verrouiller l\'application"]');
        if (!btn) return { ok: false, reason: 'no_aria_btn' };
        btn.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window }));
        return { ok: true, tag: btn.tagName, disabled: btn.disabled };
      });
      via = 'header_lock_button';
      mark('header_lock_dom_click', clicked);
      if (!clicked.ok) {
        await lockBtn.first().click({ timeout: 5000 });
      }
    }

    // Attendre signal produit (événement) puis HTTP privacy-lock (max 6s).
    const waitDeadline = Date.now() + 6000;
    let appLockedEvt = false;
    while (Date.now() < waitDeadline) {
      appLockedEvt = await page.evaluate(() => Boolean(window.__figAppLocked));
      if (privacyHits.length > hitsBefore) break;
      await page.waitForTimeout(200);
    }
    const lockUi = await page.evaluate(() => ({
      appLockedEvt: Boolean(window.__figAppLocked),
      privacyEpoch: localStorage.getItem('mi.assistant.privacyEpoch'),
      hasPinPad: Boolean(
        document.querySelector('[aria-label*="PIN"], input[inputmode="numeric"], [data-testid*="lock"]'),
      ),
      bodySnippet: (document.body?.innerText || '').slice(0, 120),
    }));
    mark('product_lock_invoked', { via, appLockedEvt, lockUi, hostReqsAfter: hostReqs.slice(-8) });

    const residualFile = JSON.parse(fs.readFileSync(path.join(ISO_HOME, 'privacy_locks.json'), 'utf8'));
    const lockedByProduct =
      privacyHits.length > hitsBefore ||
      Boolean(residualFile?.lockedOwners && Object.keys(residualFile.lockedOwners).length);
    mark('relock_after_product_lock', {
      lockedByProduct,
      via,
      privacyHits: privacyHits.slice(hitsBefore),
      hostReqs: hostReqs.filter((h) => h.t >= (hostReqs[0]?.t || 0)).slice(-12),
      file: residualFile,
      classificationHint:
        !appLockedEvt && privacyHits.length === hitsBefore
          ? 'banc_click_sans_lockNow'
          : appLockedEvt && privacyHits.length === hitsBefore
            ? 'produit_lockNow_sans_http_ou_route'
            : lockedByProduct
              ? 'produit_AppLock_host_ok'
              : 'indetermine',
    });

    // Challenge pendant verrou (doit 403 owner_locked)
    const chLocked = await httpJson('POST', `${ASSISTANT}/v1/pair/challenge`, {
      token: masterToken(),
      body: { durableOwnerId: cred.userId },
    });
    const errCode =
      (typeof chLocked.json?.error === 'object' && chLocked.json.error?.code) ||
      chLocked.json?.error ||
      chLocked.json?.result?.error;
    mark('challenge_while_product_locked', { status: chLocked.status, errCode });

    // Déverrouillage légitime propriétaire (API privacy/unlock — pas un contournement)
    const unlock = await httpJson('POST', `${ASSISTANT}/v1/privacy/unlock`, {
      token: masterToken(),
      body: { durableOwnerId: cred.userId },
    });
    clearDurableLockFile();
    mark('owner_unlock', { status: unlock.status });

    const chAfter = await httpJson('POST', `${ASSISTANT}/v1/pair/challenge`, {
      token: masterToken(),
      body: { durableOwnerId: cred.userId },
    });
    mark('challenge_after_owner_unlock', {
      status: chAfter.status,
      hasCode: Boolean(chAfter.json?.result?.code),
    });

    // Redeem navigateur
    let paired = false;
    if (chAfter.json?.result?.code) {
      const red = await page.evaluate(async (code) => {
        const res = await fetch('http://127.0.0.1:8791/v1/pair/redeem', {
          method: 'POST',
          headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
          body: JSON.stringify({ code }),
        });
        const json = await res.json().catch(() => ({}));
        if (json?.result?.sessionToken) {
          sessionStorage.setItem('mi.assistant.sessionToken', json.result.sessionToken);
        }
        return { status: res.status, hasToken: Boolean(json?.result?.sessionToken) };
      }, chAfter.json.result.code);
      paired = red.hasToken;
      mark('redeem_browser', red);
    }

    await browser.close();

    const verdict = {
      ok:
        lockedByProduct &&
        chLocked.status === 403 &&
        String(errCode).includes('owner_locked') &&
        chAfter.status === 200 &&
        paired,
      classification: {
        relockSourceCode: 'HomePage.onUnlockHomeWelcome → lockNow() si lockReady (HomePage.jsx)',
        relockSourceBankFullCampaign: 'waitHomeReady clique Unlock the app après PIN → même lockNow',
        verifiedNow: via,
        nature: 'comportement_produit_AppLock_vers_host',
        bankMust: 'apres_lock_produit_privacy_unlock_legitime_avant_pair',
        not: 'pas_privacy-lock_direct_de_test_ni_contournement',
      },
      ms: Date.now() - t0,
      privacyHits,
      events,
    };
    fs.writeFileSync(path.join(OUT, 'HOME-LOCK-PAIR.json'), JSON.stringify(verdict, null, 2));
    mark('done', { ok: verdict.ok, ms: verdict.ms });
    clearTimeout(hardStop);
    process.exit(verdict.ok ? 0 : 1);
  } catch (e) {
    clearTimeout(hardStop);
    mark('FATAL', { error: String(e?.stack || e) });
    fs.writeFileSync(
      path.join(OUT, 'HOME-LOCK-PAIR.json'),
      JSON.stringify({ ok: false, error: String(e?.stack || e), events, ms: Date.now() - t0 }, null, 2),
    );
    process.exit(2);
  }
}

main();
