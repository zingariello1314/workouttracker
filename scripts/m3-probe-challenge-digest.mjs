import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { snapshotFingerprint } from '../src/utils/sport/analysisEnvironmentDossier.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const live = JSON.parse(
  fs.readFileSync(
    path.join(root, 'diagnostics/l1d-audit-2026-12-09-ro/replay/LIVE_INPUTS.json'),
    'utf8'
  )
);
const bak = JSON.parse(
  fs.readFileSync(
    path.join(root, 'diagnostics/l1e-backup-2026-12-09-ro/momentum-sport-backup-2026-12-09.json'),
    'utf8'
  )
);
const sources = live.sources;
const arr = bak.data.enduranceData.challenges;
const asObj = {};
arr.forEach((c) => {
  asObj[c.id] = c;
});

function fp(challenges) {
  const endurance = { ...(sources.enduranceData || {}) };
  if (challenges !== undefined) endurance.challenges = challenges;
  const snap = {
    reps: sources.reps,
    checkedExercises: sources.checkedExercises,
    exerciseWeights: sources.exerciseWeights,
    exerciseSetLogs: sources.exerciseSetLogs,
    enduranceData: endurance,
    sessionDurations: sources.sessionDurations || {},
    activeProgram: live.program,
    garminData: live.garmin
  };
  return snapshotFingerprint(snap, {
    activeProgram: live.program,
    garminData: live.garmin,
    nameMap: live.identities?.nameMap
  });
}

const variants = [
  ['array-backup', arr],
  ['objById-backup', asObj],
  ['null', null],
  ['emptyObj', {}],
  ['idOnlyTrue', { [arr[0].id]: true }],
  ['arrayNoProgress', arr.map(({ progress, ...r }) => r)]
];

const out = {
  expected: 'ecc502e6',
  liveSourcesChallenges: sources.challenges,
  variants: variants.map(([label, ch]) => {
    const r = fp(ch);
    return { label, digest: r.digest, challengeKeys: r.challengeKeys, match: r.digest === 'ecc502e6' };
  }),
  conclusion:
    'Aucune variante du défi backup ne reproduit ecc502e6 — le payload exact fingerprinted n’est pas dans LIVE_INPUTS (null) ni identifiable dans le backup 00:27. challengeKeys compte (=1) est restaurable ; digest bit-identique non.'
};

fs.writeFileSync(
  path.join(root, 'diagnostics/m3-p6-reassembly/challenge-digest-probe.json'),
  JSON.stringify(out, null, 2)
);
console.log(JSON.stringify(out, null, 2));
