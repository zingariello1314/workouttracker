/**
 * R035 EDGE-DT-01 — indépendance temporelle Liquid.
 * Tolérances déclarées AVANT résultats :
 * - énergie restante relative |e_a - e_b| / max(e_a,e_b) <= 0.02 à t=1s
 * - même stimulus, dissipation calibrée 60 Hz via pow(d, dt*60)
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROOF = join(__dirname, '../../diagnostics/momentum-atmosphere/proof');
mkdirSync(PROOF, { recursive: true });

const TOLERANCE = 0.02;
const DISSIPATE = 0.955;
const T = 1;

function remaining(dt, duration, dissipate = DISSIPATE) {
  let e = 1;
  const steps = Math.round(duration / dt);
  for (let i = 0; i < steps; i += 1) {
    e *= dissipate ** (dt * 60);
  }
  return e;
}

function remainingIrregular(samples, dissipate = DISSIPATE) {
  let e = 1;
  let t = 0;
  let i = 0;
  while (t < T - 1e-9) {
    const dt = samples[i % samples.length];
    e *= dissipate ** (dt * 60);
    t += dt;
    i += 1;
  }
  return { energy: e, t, steps: i };
}

const e30 = remaining(1 / 30, T);
const e60 = remaining(1 / 60, T);
const e120 = remaining(1 / 120, T);
const irregular = remainingIrregular([1 / 50, 1 / 28, 1 / 90, 1 / 40, 1 / 75]);

const pairs = [
  ['30_vs_60', e30, e60],
  ['60_vs_120', e60, e120],
  ['30_vs_120', e30, e120],
  ['60_vs_irregular', e60, irregular.energy]
];

const comparisons = pairs.map(([id, a, b]) => {
  const rel = Math.abs(a - b) / Math.max(a, b, 1e-9);
  return { id, a, b, rel, ok: rel <= TOLERANCE };
});

const report = {
  mission: 'R035-LIQUID-DT',
  declaredTolerance: TOLERANCE,
  physicalTimeSec: T,
  dissipateAt60Hz: DISSIPATE,
  energies: { e30, e60, e120, irregular },
  comparisons,
  ok: comparisons.every((c) => c.ok),
  note: 'Campagne formule shader (pow(u_dissipate, dt*60)). Pas une capture GPU pixel. GPU live reste une réserve si soak immersif indisponible.'
};

writeFileSync(join(PROOF, 'r035_liquid_dt.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify({ ok: report.ok, comparisons: report.comparisons }, null, 2));
if (!report.ok) process.exitCode = 1;
