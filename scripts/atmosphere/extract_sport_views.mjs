/**
 * Extract buildCanonical* view builders from sportDataGateway → sport/sportCanonicalViews.js
 */
import fs from 'fs';

const gatewayPath = 'src/dev/atmosphereLab/sportDataGateway.js';
const outPath = 'src/dev/atmosphereLab/sport/sportCanonicalViews.js';
let s = fs.readFileSync(gatewayPath, 'utf8');

const start = s.indexOf('function parseSeriesToSets');
const end = s.indexOf('export async function loadAtmosphereSportBundle');
if (start < 0 || end < 0) {
  console.error('markers', start, end);
  process.exit(1);
}

// Include JSDoc immediately above loadAtmosphereSportBundle by cutting before its comment
const commentStart = s.lastIndexOf('/**', end);
const cutAt = commentStart > start ? commentStart : end;
const body = s.slice(start, cutAt).trimEnd() + '\n';

const moduleSrc = `/**
 * Vues Sport canoniques (séance / défis / GTG) — logique pure hors loaders IDB.
 */
import { buildPlannedExerciseListForDateStr } from '../../../utils/programCompletionBonus.js';
import {
  normalizeGtgData,
  buildGtgDayPlan,
  getGtgExerciseLabel
} from '../../../services/endurance/gtgService.js';
import { computeGtgQuotaCompletion } from '../../../utils/calendarGtgCompletion.js';
import { parseSeriesToTypedSets } from '../formatAtmospherePrescription.js';
import { ymd } from './sportCalendarBuild.js';

${body}`;

fs.writeFileSync(outPath, moduleSrc, 'utf8');

// Remove from gateway and add re-exports
s = `${s.slice(0, start)}export {
  buildCanonicalTodaySession,
  buildCanonicalChallenges,
  buildCanonicalGtg
} from './sport/sportCanonicalViews.js';

${s.slice(cutAt)}`;

// Remove unused imports from gateway if only used by extracted views
// Keep parseSeriesToTypedSets import only if still used in gateway
if (!s.includes('parseSeriesToTypedSets(') && s.includes("from './formatAtmospherePrescription.js'")) {
  s = s.replace(
    /import \{ parseSeriesToTypedSets \} from '\.\/formatAtmospherePrescription\.js';\n/,
    ''
  );
}
// gtg imports — check if still needed in gateway
const gtgStill =
  s.includes('normalizeGtgData') ||
  s.includes('buildGtgDayPlan') ||
  s.includes('getGtgExerciseLabel') ||
  s.includes('computeGtgQuotaCompletion');
if (!gtgStill) {
  s = s.replace(
    /import \{\n  normalizeGtgData,\n  buildGtgDayPlan,\n  getGtgExerciseLabel\n\} from '\.\.\/\.\.\/services\/endurance\/gtgService\.js';\n/,
    ''
  );
  s = s.replace(
    /import \{ computeGtgQuotaCompletion \} from '\.\.\/\.\.\/utils\/calendarGtgCompletion\.js';\n/,
    ''
  );
}
if (!s.includes('buildPlannedExerciseListForDateStr')) {
  s = s.replace(
    /import \{ buildPlannedExerciseListForDateStr \} from '\.\.\/\.\.\/utils\/programCompletionBonus\.js';\n/,
    ''
  );
}

fs.writeFileSync(gatewayPath, s, 'utf8');
console.log('wrote', outPath, 'lines', moduleSrc.split('\n').length);
console.log('gateway lines', s.split('\n').length);
