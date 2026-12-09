/**
 * Matrice sécurité pont hôte MA3-C.
 * Usage: node scripts/ma3c-host-security-matrix.mjs [accessToken]
 */
import { writeFileSync, mkdirSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const base = process.env.MOMENTUM_API || 'http://127.0.0.1:8000';
const token = process.argv[2] || process.env.MOMENTUM_ACCESS_TOKEN || '';
const outDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../docs/momentum-assistant/ma3c-evidence');
mkdirSync(outDir, { recursive: true });

async function call(route, { method = 'GET', headers = {}, expect } = {}) {
  const t0 = Date.now();
  let status = 0;
  let body = null;
  let error = null;
  try {
    const res = await fetch(`${base}${route}`, { method, headers });
    status = res.status;
    body = await res.json().catch(() => ({}));
  } catch (e) {
    error = String(e?.message || e);
  }
  const observed = status;
  const pass = expect == null ? true : observed === expect;
  return {
    route,
    method,
    expect,
    observed,
    pass,
    ms: Date.now() - t0,
    bodyKeys: body && typeof body === 'object' ? Object.keys(body).slice(0, 12) : [],
    detail: body?.detail || body?.error || error,
    masterTokenExposed: Boolean(body?.masterToken || body?.masterTokenExposed === true && body?.token),
  };
}

const auth = token ? { Authorization: `Bearer ${token}` } : {};
const originOk = { Origin: 'http://127.0.0.1:3001' };
const originBad = { Origin: 'http://evil.example:9999' };

const rows = [];

rows.push(
  await call('/api/v1/assistant-host/status', {
    method: 'GET',
    headers: {},
    expect: 401,
  }),
);
rows.push(
  await call('/api/v1/assistant-host/start', {
    method: 'POST',
    headers: { ...originOk },
    expect: 401,
  }),
);
rows.push(
  await call('/api/v1/assistant-host/pair-challenge', {
    method: 'POST',
    headers: { ...originOk },
    expect: 401,
  }),
);
rows.push(
  await call('/api/v1/assistant-host/status', {
    method: 'GET',
    headers: { ...auth, ...originBad },
    expect: token ? 403 : 401,
  }),
);

if (token) {
  rows.push(
    await call('/api/v1/assistant-host/status', {
      method: 'GET',
      headers: { ...auth, ...originOk },
      expect: 200,
    }),
  );
  rows.push(
    await call('/api/v1/assistant-host/pair-challenge', {
      method: 'POST',
      headers: { ...auth, ...originOk },
      expect: 200,
    }),
  );
}

const report = {
  kind: 'ma3c-host-security-matrix',
  generatedAt: new Date().toISOString(),
  base,
  tokenProvided: Boolean(token),
  note: 'Loopback seul ne suffit pas : Bearer Momentum + Origin/Host contrôlés.',
  rows,
  summary: {
    pass: rows.filter((r) => r.pass).length,
    fail: rows.filter((r) => !r.pass).length,
    anyMasterLeak: rows.some((r) => r.masterTokenExposed),
  },
};

const out = path.join(outDir, 'host-security-matrix.json');
writeFileSync(out, JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
console.log('wrote', out);
process.exit(report.summary.fail ? 1 : 0);
