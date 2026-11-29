import { readFileSync } from 'fs';
import { snapshotAt } from '../src/modules/intelligence/trinity/wordTimeline.js';

const hillz = JSON.parse(
  readFileSync(
    new URL('../src/modules/intelligence/trinity/timelines/hillz-end.json', import.meta.url)
  )
);
const lines = hillz.steps[3].lines;
console.log('18700', snapshotAt(lines, 18700, 0).texts);
console.log('19000', snapshotAt(lines, 19000, 0).texts);
console.log('19250', snapshotAt(lines, 19250, 0).texts, 'done', snapshotAt(lines, 19250, 0).done);
