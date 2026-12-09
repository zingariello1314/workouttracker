/**
 * Matrice sécurité pont hôte — v2 vérification (toutes routes dont stop).
 * Usage: node scripts/ma3c-host-security-matrix-v2.mjs <accessToken>
 */
import { writeFileSync, mkdirSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const base = process.env.MOMENTUM_API || 'http://127.0.0.1:8000';
const token = process.argv[2] || process.env.MOMENTUM_ACCESS_TOKEN || '';
const outDir = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../docs/momentum-assistant/ma3c-verification-evidence',
);
mkdirSync(outDir, { recursive: true });

const ROUTES = [
  { route: '/api/v1/assistant-host/status', method: 'GET' },
  { route: '/api/v1/assistant-host/start', method: 'POST' },
  { route: '/api/v1/assistant-host/stop', method: 'POST' },
  { route: '/api/v1/assistant-host/pair-challenge', method: 'POST' },
];

async function call(route, { method = 'GET', headers = {}, body, expect } = {}) {
  const t0 = Date.now();
  let status = 0;
  let json = null;
  let error = null;
  try {
    const res = await fetch(`${base}${route}`, {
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
  const pass = expect == null ? true : status === expect;
  const leaked =
    Boolean(json?.masterToken) ||
    Boolean(json?.token && json?.masterTokenExposed) ||
    /[a-f0-9]{32,}/i.test(JSON.stringify(json?.masterToken || ''));
  return {
    route,
    method,
    expect,
    observed: status,
    pass,
    ms: Date.now() - t0,
    detail: json?.detail || json?.error || error,
    masterTokenExposed: leaked,
    okField: json?.ok,
    bodySampleKeys: json && typeof json === 'object' ? Object.keys(json).slice(0, 16) : [],
  };
}

const originOk = { Origin: 'http://127.0.0.1:3001' };
const originBad = { Origin: 'http://evil.example' };
const auth = token ? { Authorization: `Bearer ${token}` } : {};
const authBad = { Authorization: 'Bearer totally-invalid-token' };
const rows = [];

for (const r of ROUTES) {
  rows.push(
    await call(r.route, {
      method: r.method,
      headers: { ...originOk },
      expect: 401,
      label: 'no_auth',
    }),
  );
  rows.push(
    await call(r.route, {
      method: r.method,
      headers: { ...authBad, ...originOk },
      expect: 401,
    }),
  );
  rows.push(
    await call(r.route, {
      method: r.method,
      headers: token ? { ...auth, ...originBad } : { ...originBad },
      expect: token ? 403 : 401,
    }),
  );
}

if (token) {
  for (const r of ROUTES) {
    // status + pair-challenge OK ; start/stop exécutés mais documentés (effets de bord)
    if (r.route.endsWith('/status') || r.route.endsWith('/pair-challenge')) {
      rows.push(
        await call(r.route, {
          method: r.method,
          headers: { ...auth, ...originOk },
          expect: 200,
        }),
      );
    }
  }
  // Unexpected params should not crash / should still auth
  rows.push(
    await call('/api/v1/assistant-host/status', {
      method: 'GET',
      headers: { ...auth, ...originOk, 'X-Executable': 'C:\\evil.exe' },
      expect: 200,
    }),
  );
  // Concurrent pair-challenge burst (rate limit may 429)
  const burst = await Promise.all(
    Array.from({ length: 12 }, () =>
      call('/api/v1/assistant-host/pair-challenge', {
        method: 'POST',
        headers: { ...auth, ...originOk },
      }),
    ),
  );
  rows.push({
    route: '/api/v1/assistant-host/pair-challenge',
    method: 'POST',
    expect: 'some_429_or_all_200_under_limit',
    observed: burst.map((b) => b.observed),
    pass: burst.every((b) => b.observed === 200 || b.observed === 429),
    rateLimited: burst.some((b) => b.observed === 429),
    masterTokenExposed: burst.some((b) => b.masterTokenExposed),
    note: '12 appels concurrents',
  });
}

const report = {
  kind: 'ma3c-verification-host-security-matrix',
  generatedAt: new Date().toISOString(),
  base,
  tokenProvided: Boolean(token),
  coversStop: true,
  note: 'Loopback/Origin/CORS ≠ authentification. Bearer Momentum obligatoire.',
  rows: rows.map((r, i) => ({ id: i + 1, ...r })),
  summary: {
    pass: rows.filter((r) => r.pass).length,
    fail: rows.filter((r) => !r.pass).length,
    anyMasterLeak: rows.some((r) => r.masterTokenExposed),
  },
};

const out = path.join(outDir, 'host-security-matrix.json');
writeFileSync(out, JSON.stringify(report, null, 2));
console.log(JSON.stringify(report.summary, null, 2));
console.log('wrote', out, 'tokenProvided=', Boolean(token));
process.exit(report.summary.fail || report.summary.anyMasterLeak ? 1 : 0);
