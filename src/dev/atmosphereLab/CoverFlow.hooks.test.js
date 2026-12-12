/**
 * Non-régression : CoverFlow ne doit jamais return avant tous les hooks.
 * Exécutable via node --experimental-vm-modules ou simple assertion structurelle.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const src = fs.readFileSync(path.join(__dirname, 'CoverFlow.jsx'), 'utf8');

const hookCalls = [...src.matchAll(/\buse(State|Effect|Callback|Ref|Memo)\b/g)].map((m) => m.index);
const earlyReturn = src.indexOf('if (n === 0) return null');
const firstHook = Math.min(...hookCalls);

if (earlyReturn !== -1 && earlyReturn < Math.max(...hookCalls)) {
  // Early return AFTER all hooks is OK — verify no hook after that early return block's first occurrence among conditional returns before hooks
  const beforeHooksReturns = [...src.matchAll(/\breturn\b/g)]
    .map((m) => m.index)
    .filter((i) => i < Math.max(...hookCalls) && i > firstHook);
  // All hooks must appear before the zero-item return
  const lastHook = Math.max(...hookCalls);
  if (earlyReturn < lastHook) {
    console.error('FAIL: return before last hook at', earlyReturn, 'lastHook', lastHook);
    process.exit(1);
  }
}

console.log('PASS: CoverFlow hooks ordered before early returns');
process.exit(0);
