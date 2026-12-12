import fs from 'node:fs';

const p = 'src/utils/sport/exerciseTrajectoryAnalysis.js';
let s = fs.readFileSync(p, 'utf8');
const nl = s.includes('\r\n') ? '\r\n' : '\n';

if (s.includes('q05LoadSeriesRepsInteraction')) {
  console.log('trajectory already patched');
  process.exit(0);
}

function replaceOnce(hay, needle, repl, label) {
  if (!hay.includes(needle)) throw new Error(`missing: ${label}`);
  return hay.replace(needle, repl);
}

s = replaceOnce(
  s,
  `import { formatDayFr } from './recapTrainingTimeline';`,
  `import { formatDayFr } from './recapTrainingTimeline';${nl}import { enrichTrajectoryWithLoadSeriesReps } from './q05LoadSeriesRepsInteraction';`,
  'import'
);

s = replaceOnce(
  s,
  `function buildFindings({${nl}  identity,${nl}  volume,${nl}  setMechanism,${nl}  shape,${nl}  peers,${nl}  installation,${nl}  mode,${nl}  temporalScope = null,${nl}  window = null,${nl}  sessionsTrace = []${nl}})`,
  `function buildFindings({${nl}  identity,${nl}  volume,${nl}  setMechanism,${nl}  shape,${nl}  peers,${nl}  installation,${nl}  mode,${nl}  temporalScope = null,${nl}  window = null,${nl}  sessionsTrace = [],${nl}  loadSeriesReps = null${nl}})`,
  'buildFindings sig'
);

s = replaceOnce(
  s,
  `  const findings = buildFindings({${nl}    identity,${nl}    volume,${nl}    setMechanism,${nl}    shape,${nl}    peers,${nl}    installation,${nl}    mode,${nl}    temporalScope,${nl}    window,${nl}    sessionsTrace${nl}  });`,
  `  const loadSeriesReps = enrichTrajectoryWithLoadSeriesReps({${nl}    snapshot,${nl}    exerciseId: id,${nl}    sessions: mechSource,${nl}    setMechanism,${nl}    volumeAttribution: volume.attribution || null,${nl}    unit: 'reps'${nl}  });${nl}${nl}  const findings = buildFindings({${nl}    identity,${nl}    volume,${nl}    setMechanism,${nl}    shape,${nl}    peers,${nl}    installation,${nl}    mode,${nl}    temporalScope,${nl}    window,${nl}    sessionsTrace,${nl}    loadSeriesReps${nl}  });`,
  'findings call'
);

s = replaceOnce(
  s,
  `    setMechanism,${nl}    shape,${nl}    peers,${nl}    installation,${nl}    findings,${nl}    exclusions,${nl}    diagnostics${nl}  };`,
  `    setMechanism,${nl}    loadSeriesReps,${nl}    shape,${nl}    peers,${nl}    installation,${nl}    findings,${nl}    exclusions,${nl}    diagnostics${nl}  };`,
  'trajectory fields'
);

const positionsMarker = `  const positions = [];`;
if (s.includes(positionsMarker) && !s.includes('q05_load_series_reps')) {
  s = s.replace(
    positionsMarker,
    `  const positions = [];${nl}  if (loadSeriesReps?.proseHint) {${nl}    positions.push({${nl}      claim: 'q05_load_series_reps',${nl}      stance: loadSeriesReps.mayClaimGlobalProgress${nl}        ? 'probable'${nl}        : loadSeriesReps.primaryReading === 'load_up_reps_down' ||${nl}            loadSeriesReps.primaryReading === 'load_down_reps_up'${nl}          ? 'indeterminate'${nl}          : 'established',${nl}      text: loadSeriesReps.proseHint${nl}    });${nl}  }`
  );
}

s = replaceOnce(
  s,
  `  if (f.pathNote?.text) scopeParts.push(f.pathNote.text);${nl}  if (f.peerScope?.text) scopeParts.push(f.peerScope.text);`,
  `  if (f.pathNote?.text) scopeParts.push(f.pathNote.text);${nl}  if (f.peerScope?.text) scopeParts.push(f.peerScope.text);${nl}  const q05Pos = (f.positions || []).find((p) => p.claim === 'q05_load_series_reps');${nl}  if (q05Pos?.text) scopeParts.push(q05Pos.text);${nl}  else if (trajectory.loadSeriesReps?.proseHint) scopeParts.push(trajectory.loadSeriesReps.proseHint);`,
  'scope push'
);

s = replaceOnce(
  s,
  `    setMechanism: trajectory.setMechanism,${nl}    shape: trajectory.shape,`,
  `    setMechanism: trajectory.setMechanism,${nl}    loadSeriesReps: trajectory.loadSeriesReps${nl}      ? {${nl}          schema: trajectory.loadSeriesReps.schema || null,${nl}          primaryReading: trajectory.loadSeriesReps.primaryReading || null,${nl}          mayClaimGlobalProgress: trajectory.loadSeriesReps.mayClaimGlobalProgress === true,${nl}          mayClaimGlobalRegression: trajectory.loadSeriesReps.mayClaimGlobalRegression === true,${nl}          reason: trajectory.loadSeriesReps.reason || null,${nl}          proseHint: trajectory.loadSeriesReps.proseHint || null,${nl}          dimensions: trajectory.loadSeriesReps.dimensions || null${nl}        }${nl}      : null,${nl}    shape: trajectory.shape,`,
  'metrics'
);

fs.writeFileSync(p, s);
console.log('trajectory patched');
