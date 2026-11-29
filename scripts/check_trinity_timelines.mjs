import { findTimelineLine } from '../src/modules/intelligence/trinity/loadTimeline.js';
import { validateTimeline } from '../src/modules/intelligence/trinity/timelineValidate.js';
import {
  TRAINING_SEQUENCE,
  FINAL_SIMULATION_SEQUENCE,
  FINAL_DIALOGUE_SEQUENCE,
  PERSONAL_CODE_SEQUENCE,
  DISCUSS_SPRINOIR_SEQUENCE,
} from '../src/modules/intelligence/trinity/sequences.js';
import sim from '../src/modules/intelligence/trinity/timelines/simulation.json' with { type: 'json' };
import hillz from '../src/modules/intelligence/trinity/timelines/hillz-end.json' with { type: 'json' };
import train from '../src/modules/intelligence/trinity/timelines/train.json' with { type: 'json' };
import manuel from '../src/modules/intelligence/trinity/timelines/manuel.json' with { type: 'json' };
import init from '../src/modules/intelligence/trinity/timelines/init.json' with { type: 'json' };

const simTexts = [
  'Tous vos taux sont au minimum',
  "Que diriez-vous d'un nouveau programme d'entrainement ?",
  'Le mode hélicoptère :',
  'Ou bien la simulation ?',
  'Tir au sniper :',
  "Arrête de parler dans ma tête, tu m'fais péter les plombs là. T'sais quoi ?",
  'Déconnecte-moi',
  "D'accord.",
  'Choix confirmé',
];

let miss = 0;
for (const t of simTexts) {
  const l = findTimelineLine(sim, t);
  if (!l) {
    console.log('MISS sim', t);
    miss += 1;
  }
}

for (const doc of [hillz, train, sim, manuel, init]) {
  const v = validateTimeline(doc, { allowOverlap: true });
  console.log(doc.id, v.ok ? 'valid' : 'INVALID', v.errors, 'words', v.wordCount);
}

console.log('train steps', TRAINING_SEQUENCE.steps.map((s) => s.lines.length));
console.log(
  'sim text lines',
  FINAL_SIMULATION_SEQUENCE.steps.map((s) => s.lines.filter((l) => l.text || l.words).length)
);
console.log(
  'dialogue',
  FINAL_DIALOGUE_SEQUENCE.dialogueLines.length,
  FINAL_DIALOGUE_SEQUENCE.revealLines.length
);
console.log('personal', PERSONAL_CODE_SEQUENCE.lines.length);
console.log('discuss steps', DISCUSS_SPRINOIR_SEQUENCE.steps.length);
console.log('misses', miss);
if (miss) process.exit(1);
