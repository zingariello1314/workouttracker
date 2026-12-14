/**
 * R027 AXE 2 — spaIndexFallbackPlugin : HTML GET / seulement, pas d'API ni 404 fichiers.
 * Usage : R027_ORIGIN=http://127.0.0.1:3001 node scripts/atmosphere/r027_spa_fallback.mjs
 */
const ORIGIN = process.env.R027_ORIGIN || 'http://127.0.0.1:3001';

async function probe(path, { accept = '*/*', method = 'GET' } = {}) {
  const res = await fetch(`${ORIGIN}${path}`, {
    method,
    headers: { Accept: accept },
    redirect: 'manual'
  });
  const ct = res.headers.get('content-type') || '';
  const text = await res.text();
  return {
    path,
    method,
    accept,
    status: res.status,
    contentType: ct,
    html: /text\/html/i.test(ct) || /<!doctype html/i.test(text.slice(0, 200)),
    snippet: text.slice(0, 80)
  };
}

const rows = [];
try {
  rows.push(await probe('/', { accept: 'text/html' }));
  rows.push(await probe('/?atmosphereLab=1', { accept: 'text/html' }));
  rows.push(await probe('/', { accept: 'application/json' }));
  rows.push(await probe('/this-file-does-not-exist-r027.js', { accept: '*/*' }));
  rows.push(await probe('/api/v1/health', { accept: 'application/json' }));
} catch (e) {
  const out = { ok: false, error: String(e), origin: ORIGIN, rows };
  console.log(JSON.stringify(out, null, 2));
  process.exit(2);
}

const htmlRoot = rows[0];
const htmlQs = rows[1];
const jsonRoot = rows[2];
const missing = rows[3];
const api = rows[4];

const ok =
  htmlRoot.status === 200 &&
  htmlRoot.html &&
  htmlQs.status === 200 &&
  htmlQs.html &&
  (jsonRoot.status !== 200 || !jsonRoot.html) &&
  !(missing.status === 200 && missing.html) &&
  !(api.status === 200 && api.html && /<!doctype html/i.test(api.snippet));

const report = { round: 'R027', origin: ORIGIN, ok, rows };
const fs = await import('node:fs');
fs.mkdirSync('diagnostics/momentum-atmosphere/proof', { recursive: true });
fs.writeFileSync(
  'diagnostics/momentum-atmosphere/proof/r027_spa_fallback.json',
  JSON.stringify(report, null, 2)
);
console.log(JSON.stringify(report, null, 2));
process.exit(ok ? 0 : 1);
