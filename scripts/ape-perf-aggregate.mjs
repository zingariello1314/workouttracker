/**
 * Agrège les runs APE ON/OFF (diagnostics/ape-baseline/recette/perf/ape-run-*.json) → APE-COST-ISOLATION.json
 * Usage : node scripts/ape-perf-aggregate.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dir = path.join(root, 'diagnostics/ape-baseline/recette/perf');
const files = fs.readdirSync(dir).filter((f) => /^ape-run-(on|off)-\w+\.json$/.test(f)).sort();
const runs = files.map((f) => ({ file: f, ...JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')) }));
const by = { on: runs.filter((r) => r.mode === 'on'), off: runs.filter((r) => r.mode === 'off') };

const r2 = (n) => (n == null || Number.isNaN(n) ? null : Math.round(n * 100) / 100);
const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
const pick = (r, p) => p.split('.').reduce((o, k) => (o == null ? o : o[k]), r);
const metrics = {
  'check.nextPaint.p50': 'aggregates.checkNextPaintMs.p50',
  'check.nextPaint.p95': 'aggregates.checkNextPaintMs.p95',
  'check.nextPaint.max': 'aggregates.checkNextPaintMs.max',
  'autofill.wait.p50': 'aggregates.autofillWaitMs.p50',
  'typing.nextPaint.p50': 'aggregates.typingKeyNextPaintMs.p50',
  'typing.nextPaint.p95': 'aggregates.typingKeyNextPaintMs.p95',
  'typing.eventTiming.p50': 'aggregates.typingEventTimingDurationMs.p50',
  'typing.eventTiming.p95': 'aggregates.typingEventTimingDurationMs.p95',
  'save.ui.p50': 'aggregates.saveUiMs.p50',
  'save.ui.max': 'aggregates.saveUiMs.max',
  'longTasks.interactions.count': 'aggregates.longTasksInInteractionSteps.count',
  'longTasks.interactions.over50': 'aggregates.longTasksInInteractionSteps.over50',
  'longTasks.interactions.over100': 'aggregates.longTasksInInteractionSteps.over100',
  'longTasks.interactions.maxMs': 'aggregates.longTasksInInteractionSteps.maxMs',
  'longTasks.interactions.sumMs': 'aggregates.longTasksInInteractionSteps.sumMs',
  'longTasks.wholeSession.sumMs': 'aggregates.longTasksWholeSessionTotal.sumMs',
  'duringApe.nextPaint.p95': 'aggregates.duringApeNextPaintMaxMs.p95',
  'duringApe.nextPaint.max': 'aggregates.duringApeNextPaintMaxMs.max',
  'cold.firstMountMs': 'steps.cold.firstMount.wallMs',
  'warm.remountMs': 'steps.warm.remount.wallMs',
  'warm.reloadToTodayVisibleMs': 'steps.warm.reloadToTodayVisibleMs',
  'cdp.TaskDurationS': 'cdpMetricsDelta.TaskDuration',
  'cdp.ScriptDurationS': 'cdpMetricsDelta.ScriptDuration',
  'phase.totalMs': 'phaseMs'
};
const table = {};
for (const [name, p] of Object.entries(metrics)) {
  const on = by.on.map((r) => pick(r, p)).filter((v) => v != null);
  const off = by.off.map((r) => pick(r, p)).filter((v) => v != null);
  const mOn = mean(on);
  const mOff = mean(off);
  table[name] = { off: off.map(r2), on: on.map(r2), meanOff: r2(mOff), meanOn: r2(mOn), deltaOnMinusOff: mOn != null && mOff != null ? r2(mOn - mOff) : null, withinRunNoiseHint: off.length > 1 ? r2(Math.max(...off) - Math.min(...off)) : null };
}
const compute = by.on.flatMap((r) => (r.ape?.computeRuns || []).map((c) => c.wallMs));
const out = {
  schema: 'momentum.apeCostIsolation.v1',
  label: 'APE cost isolation (ON vs OFF, même profil synthétique/données/env) — PAS une baseline historique pré-APE',
  generatedAt: new Date().toISOString(),
  runs: files,
  method: {
    off: 'scheduleApeEvaluateAfterSave remplacé par no-op via page.route (aucune modification des sources)',
    on: 'module réel, instrumentation compute/publish injectée à la volée via page.route',
    env: 'Vite dev (non minifié) port 3014, Chromium Playwright headless, profil neuf par run, données seedées identiques',
    ordering: 'off#1, on#1, on#2, off#2 (ABBA) pour limiter la dérive'
  },
  table,
  apeCompute: { runs: compute.length, wallMs: compute, mean: r2(mean(compute)), max: compute.length ? r2(Math.max(...compute)) : null, publishSync: by.on.flatMap((r) => (r.ape?.eventsRaw || []).filter((e) => e.type === 'publish_sync').map((e) => r2(e.ms))), proposalsPerRun: by.on.flatMap((r) => (r.ape?.computeRuns || []).map((c) => c.proposals)) },
  interactionsDuringCompute: by.on.map((r) => ({ file: r.file, saves: (r.steps?.saveCascade?.steps || []).map((s) => ({ name: s.name, apeEvents: s.apeEvents, duringApe: s.duringApe })) })),
  flightRecorder: runs.map((r) => ({ file: r.file, ...r.flightRecorder })),
  consoleErrorsSample: [...new Set(runs.flatMap((r) => (r.consoleMsgs || []).filter((m) => m.startsWith('error') || m.startsWith('pageerror')).map((m) => m.slice(0, 120))))].slice(0, 10)
};
fs.writeFileSync(path.join(dir, 'APE-COST-ISOLATION.json'), JSON.stringify(out, null, 2));
console.log(JSON.stringify({ runs: files, table, apeCompute: out.apeCompute }, null, 1));
