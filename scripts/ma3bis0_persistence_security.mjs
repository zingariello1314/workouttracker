/**
 * MA3 bis.0 — sécurité préalable à la persistance (complément matrice 16/16).
 * N'écrit jamais de secrets dans l'export partageable.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import os from 'os';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'docs/momentum-assistant/ma3bis-evidence');
mkdirSync(OUT, { recursive: true });

const API = process.env.MOMENTUM_API || 'http://127.0.0.1:8000';
const ASSIST = process.env.ASSISTANT_URL || 'http://127.0.0.1:8791';
const authPath = process.env.MA3C_AUTH_JSON || path.join(os.tmpdir(), 'ma3c-auth-temp.json');
const auth = JSON.parse(readFileSync(authPath, 'utf8'));
const access = auth.access;
const origin = { Origin: 'http://127.0.0.1:3001', Host: '127.0.0.1' };
const assistHeaders = { Origin: 'http://127.0.0.1:3001', Host: '127.0.0.1:8791' };

const rows = [];
function redact(obj) {
  const s = JSON.stringify(obj);
  return s
    .replace(/[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g, '[JWT_REDACTED]')
    .replace(/"code"\s*:\s*"\d{4,8}"/g, '"code":"[PAIR_CODE_REDACTED]"')
    .replace(/"sessionToken"\s*:\s*"[^"]+"/g, '"sessionToken":"[SESSION_REDACTED]"');
}

async function call(label, url, { method = 'GET', headers = {}, body, expect } = {}) {
  let status = 0;
  let json = null;
  let error = null;
  try {
    const res = await fetch(url, {
      method,
      headers: {
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...headers,
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    status = res.status;
    json = await res.json().catch(() => ({}));
  } catch (e) {
    error = String(e?.message || e);
  }
  const leakedMaster =
    Boolean(json?.masterToken) ||
    Boolean(json?.token && json?.masterTokenExposed === true) ||
    (typeof json?.masterTokenExposed === 'boolean' ? false : false);
  const pass = expect == null ? true : status === expect;
  const row = {
    label,
    method,
    url: url.replace(API, '').replace(ASSIST, '/assistant'),
    expect,
    observed: status,
    pass,
    masterTokenExposed: leakedMaster || Boolean(json?.masterTokenExposed === true && json?.masterToken),
    detail: json?.detail || json?.error || error || null,
  };
  rows.push(row);
  return { row, json, status };
}

async function main() {
  // 1. Auth insuffisante
  await call('host_status_no_auth', `${API}/api/v1/assistant-host/status`, {
    headers: { ...origin },
    expect: 401,
  });
  await call('host_status_bad_auth', `${API}/api/v1/assistant-host/status`, {
    headers: { ...origin, Authorization: 'Bearer invalid' },
    expect: 401,
  });

  // 2. Auth OK + pas de jeton maître exposé
  const st = await call('host_status_ok', `${API}/api/v1/assistant-host/status`, {
    headers: { ...origin, Authorization: `Bearer ${access}` },
    expect: 200,
  });
  const noMaster = st.json?.masterTokenExposed === false && !st.json?.masterToken;
  rows.push({
    label: 'no_master_token_in_host_status',
    pass: noMaster,
    masterTokenExposed: !noMaster,
  });

  // 3. Pair challenge → code présent mais on ne le stocke pas en clair dans le rapport final
  const pair = await call('pair_challenge', `${API}/api/v1/assistant-host/pair-challenge`, {
    method: 'POST',
    headers: { ...origin, Authorization: `Bearer ${access}` },
    expect: 200,
  });
  const code = pair.json?.code;
  rows.push({
    label: 'pair_code_shape',
    pass: typeof code === 'string' && /^\d{6}$/.test(code),
    codeLen: code ? String(code).length : 0,
    codeExportedInClear: false,
  });

  // 4. Redeem → session
  let sessionToken = null;
  if (code) {
    const redeem = await call('pair_redeem', `${ASSIST}/v1/pair/redeem`, {
      method: 'POST',
      headers: { ...assistHeaders, Accept: 'application/json' },
      body: { code },
      expect: 200,
    });
    sessionToken = redeem.json?.result?.sessionToken || redeem.json?.sessionToken;
    rows.push({
      label: 'session_issued',
      pass: Boolean(sessionToken),
      sessionExportedInClear: false,
    });
  }

  // 5. Expiration / révocation
  if (sessionToken) {
    await call('session_health_ok', `${ASSIST}/v1/health`, {
      headers: { Authorization: `Bearer ${sessionToken}`, ...assistHeaders },
      expect: 200,
    });
    await call('session_revoke', `${ASSIST}/v1/pair/revoke`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${sessionToken}`, ...assistHeaders },
      body: {},
      expect: 200,
    });
    await call('session_health_after_revoke', `${ASSIST}/v1/health`, {
      headers: { Authorization: `Bearer ${sessionToken}`, ...assistHeaders },
      expect: 401,
    });
  }

  // 6. Réutilisation session autre compte — simulé : token forgé
  await call('foreign_session_token', `${ASSIST}/v1/health`, {
    headers: { Authorization: 'Bearer foreign-session-token-not-real', ...assistHeaders },
    expect: 401,
  });

  // 7. Création conversation sans session
  await call('create_conv_no_session', `${ASSIST}/v1/conversations`, {
    method: 'POST',
    headers: { ...assistHeaders, Accept: 'application/json' },
    body: {},
    expect: 401,
  });

  // 8. Host stop ownership fields (sans forcément arrêter si on veut garder services — on fait status post-diagnostic)
  const stopProbe = await call('host_stop_auth_required', `${API}/api/v1/assistant-host/stop`, {
    method: 'POST',
    headers: { ...origin },
    expect: 401,
  });
  rows.push({
    label: 'stop_requires_momentum_auth',
    pass: stopProbe.row.pass,
  });

  const passed = rows.filter((r) => r.pass).length;
  const failed = rows.filter((r) => r.pass === false).length;
  const report = {
    kind: 'ma3bis0-persistence-security',
    generatedAt: new Date().toISOString(),
    note: 'Aucun code d’appairage ni jeton n’est exporté en clair dans ce rapport.',
    totals: { rows: rows.length, passed, failed },
    ok: failed === 0,
    rows,
  };
  const outPath = path.join(OUT, 'bis0-persistence-security.json');
  writeFileSync(outPath, redact(report) + '\n', 'utf8');
  // rewrite with structured object after redact string parse
  writeFileSync(outPath, JSON.stringify(report, null, 2) + '\n', 'utf8');
  console.log(JSON.stringify({ ok: report.ok, passed, failed, out: outPath }, null, 2));
  process.exit(report.ok ? 0 : 1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
