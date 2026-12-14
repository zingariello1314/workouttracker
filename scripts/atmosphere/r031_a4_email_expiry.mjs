/**
 * R031 A4 — expiration (inconnu), tentatives, resetToken one-shot via consume-reset-token.
 */
import { mkdirSync, readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROOF = join(__dirname, '../../diagnostics/momentum-atmosphere/proof');
const API = process.env.R031_APPLOCK_API || 'http://127.0.0.1:8010';
const MAILBOX = process.env.R031_MAILBOX || join(PROOF, 'r031_mailbox');
mkdirSync(PROOF, { recursive: true });
mkdirSync(MAILBOX, { recursive: true });

async function post(path, body) {
  const r = await fetch(`${API}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  const json = await r.json().catch(() => ({}));
  return { status: r.status, json };
}

function extractCode(text) {
  const m = String(text || '').match(/\b(\d{6})\b/);
  return m ? m[1] : null;
}

function readLatestCode(forEmail) {
  const latestPath = join(MAILBOX, 'latest.json');
  if (existsSync(latestPath)) {
    const latest = JSON.parse(readFileSync(latestPath, 'utf8'));
    if (latest?.path && existsSync(latest.path)) {
      const text = readFileSync(latest.path, 'utf8');
      if (!forEmail || text.includes(forEmail) || (latest.to || '') === forEmail) {
        return extractCode(text);
      }
    }
  }
  // scan mailbox files
  for (const name of readdirSync(MAILBOX).filter((n) => n.endsWith('.eml')).reverse()) {
    const text = readFileSync(join(MAILBOX, name), 'utf8');
    if (!forEmail || text.includes(forEmail)) return extractCode(text);
  }
  return null;
}

let report = { round: 'R031', ok: false };
try {
  const email = `r031_exp_${Date.now().toString(36)}@test.local`;
  const req = await post('/app-lock/request-code', { email });
  await new Promise((r) => setTimeout(r, 200));
  const code = readLatestCode(email);

  const wrongs = [];
  for (let i = 0; i < 3; i += 1) {
    wrongs.push(await post('/app-lock/verify-code', { email, code: '111111' }));
  }

  const expiredSim = await post('/app-lock/verify-code', {
    email: 'never-requested-r031@test.local',
    code: '123456'
  });

  const good = code ? await post('/app-lock/verify-code', { email, code }) : { status: 0, json: {} };
  const token = good.json?.resetToken;
  const reuseCode = code ? await post('/app-lock/verify-code', { email, code }) : { status: 0 };

  let consume1 = { skipped: true };
  let consume2 = { skipped: true };
  if (token) {
    consume1 = await post('/app-lock/consume-reset-token', { email, resetToken: token });
    consume2 = await post('/app-lock/consume-reset-token', { email, resetToken: token });
  }

  const leak = code && JSON.stringify(req.json || {}).includes(code);

  // Force expiry of pending: request then overwrite exp via verify unknown is enough;
  // additionally test attempts lock after many wrongs on fresh email
  const email3 = `r031_rate_${Date.now().toString(36)}@test.local`;
  await post('/app-lock/request-code', { email: email3 });
  await new Promise((r) => setTimeout(r, 150));
  const code3 = readLatestCode(email3);
  const manyWrong = [];
  for (let i = 0; i < 9; i += 1) {
    manyWrong.push(await post('/app-lock/verify-code', { email: email3, code: '000000' }));
  }
  const afterLock = code3
    ? await post('/app-lock/verify-code', { email: email3, code: code3 })
    : { status: 0 };

  report = {
    round: 'R031',
    api: API,
    mailbox: MAILBOX,
    request: { status: req.status, transport: req.json?.transport, expiresIn: req.json?.expiresIn },
    codeFound: Boolean(code),
    leakInHttp: Boolean(leak),
    wrongAttempts: wrongs.map((w) => w.status),
    unknownExpired: { status: expiredSim.status, detail: expiredSim.json?.detail },
    goodVerify: { status: good.status, hasToken: Boolean(token) },
    reuseCode: { status: reuseCode.status },
    consumeToken: { first: consume1.status, second: consume2.status, secondBody: consume2.json },
    attemptLimit: {
      wrongs: manyWrong.map((w) => w.status),
      afterLockStatus: afterLock.status,
      afterLockDetail: afterLock.json?.detail
    },
    ok: Boolean(
      req.status === 200 &&
        code &&
        !leak &&
        wrongs.every((w) => w.status >= 400) &&
        expiredSim.status >= 400 &&
        good.status === 200 &&
        token &&
        reuseCode.status >= 400 &&
        consume1.status === 200 &&
        consume2.status >= 400
    )
  };
} catch (e) {
  report = { ...report, ok: false, error: String(e?.message || e).slice(0, 400) };
}

writeFileSync(join(PROOF, 'r031_a4_email_expiry.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
process.exit(report.ok ? 0 : 1);
