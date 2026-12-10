import fs from 'fs';
import path from 'path';

const root = 'src/utils/sport';
const revision = '3e8cf38f';

function walk(d, acc = []) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) {
      if (e.name === '__tests__' || e.name === 'node_modules') continue;
      walk(p, acc);
    } else if (/\.(js|jsx|mjs|ts|tsx)$/.test(e.name)) acc.push(p);
  }
  return acc;
}

const files = walk(root);
const kindRe = /kind:\s*['"]([a-zA-Z0-9_]+)['"]/g;
const kindAssign = /kind\s*=\s*['"]([a-zA-Z0-9_]+)['"]/g;
const byKind = new Map();

for (const f of files) {
  const t = fs.readFileSync(f, 'utf8');
  const lines = t.split(/\r?\n/);
  lines.forEach((line, i) => {
    for (const re of [kindRe, kindAssign]) {
      re.lastIndex = 0;
      let m;
      while ((m = re.exec(line))) {
        const k = m[1];
        if (!k.startsWith('disc_') && !k.startsWith('th_')) continue;
        if (!byKind.has(k)) byKind.set(k, []);
        byKind.get(k).push({
          file: f.replace(/\\/g, '/'),
          line: i + 1
        });
      }
    }
  });
}

const kinds = [...byKind.keys()].sort();
const out = {
  schema: 'momentum.auditKindsInventory.v1',
  revision,
  producedAt: new Date().toISOString(),
  productionFilesScanned: files.length,
  distinctKinds: kinds.length,
  kinds: Object.fromEntries(
    kinds.map((k) => [
      k,
      {
        occurrences: byKind.get(k).length,
        sites: byKind.get(k).slice(0, 12)
      }
    ])
  )
};

fs.mkdirSync('diagnostics/audit-code-reel-analyses', { recursive: true });
fs.writeFileSync(
  'diagnostics/audit-code-reel-analyses/INVENTAIRE_KINDS_BRUT.json',
  JSON.stringify(out, null, 2)
);
console.log(
  JSON.stringify(
    {
      files: files.length,
      kinds: kinds.length,
      sample: kinds.slice(0, 50),
      last: kinds.slice(-30)
    },
    null,
    2
  )
);
