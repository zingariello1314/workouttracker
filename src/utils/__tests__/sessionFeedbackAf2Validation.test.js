/**
 * AF2 porte de validation — seuils frontières + persistance isolée (fake-indexeddb).
 * Aucune donnée personnelle.
 */
import 'fake-indexeddb/auto';
import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import { ANSWER_STATES, makeAnswer } from '../sessionFeedbackCatalog.js';
import { selectFeedbackQuestions } from '../sessionFeedbackSelection.js';
import {
  commitCatalogFeedback,
  catalogAnswersFromStored,
  reconcileSessionFeedbackEntry
} from '../sessionFeedbackSchema.js';
import {
  commitExerciseAssessments,
  exerciseAssessmentsFromStored
} from '../sessionFeedbackExerciseAssessments.js';

const answered = (value) => makeAnswer(ANSWER_STATES.ANSWERED, value);
const idsOf = (r) => (r.selected || []).map((q) => q.id);

const DB = 'mafe-af2-validation-isolated';
const STORE = 'sessionFeedbacks';

function openIsolatedDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function idbPut(db, key, value) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).put(value, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

function idbGet(db, key) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readonly');
    const req = tx.objectStore(STORE).get(key);
    req.onsuccess = () => resolve(req.result ?? null);
    req.onerror = () => reject(req.error);
  });
}

function idbDelete(db, key) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).delete(key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

describe('AF2 validation — frontières de seuils', () => {
  const cases = [
    {
      label: 'exécution 4 vs 5',
      a: { execution_quality: answered(4) },
      b: { execution_quality: answered(5) },
      expectA: ['technique_limiter', 'technique_sacrificed'],
      expectB: []
    },
    {
      label: 'effort 7 vs 8',
      a: { effort: answered(7) },
      b: { effort: answered(8) },
      expectA: [],
      expectB: ['effort_demand_reason']
    },
    {
      label: 'énergie 3 vs 4',
      a: { energy_before: answered(3) },
      b: { energy_before: answered(4) },
      expectA: ['low_energy_reason'],
      expectB: []
    },
    {
      label: 'expérience 3 + effort 4 vs 5',
      a: { experience: answered(3), effort: answered(4) },
      b: { experience: answered(3), effort: answered(5) },
      expectA: ['dissatisfaction_reason'],
      expectB: []
    }
  ];

  for (const c of cases) {
    it(c.label, () => {
      const ra = selectFeedbackQuestions({ answers: c.a, budget: 2 });
      const rb = selectFeedbackQuestions({ answers: c.b, budget: 2 });
      expect(idsOf(ra)).toEqual(c.expectA);
      expect(idsOf(rb)).toEqual(c.expectB);
    });
  }
});

describe('AF2 validation — persistance isolée IndexedDB', () => {
  let db;

  beforeEach(async () => {
    db = await openIsolatedDb();
  });

  afterEach(async () => {
    db?.close();
    await new Promise((resolve, reject) => {
      const req = indexedDB.deleteDatabase(DB);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
      req.onblocked = () => resolve();
    });
  });

  it('save → reload → modify → clear → anti-résurrection + inapplicable', async () => {
    const date = '2099-01-15';
    const commit1 = commitCatalogFeedback(
      null,
      {
        experience: answered(7),
        execution_quality: answered(3),
        effort: answered(9),
        pain_presence: answered('yes'),
        pain_intensity: answered(4)
      },
      { now: '2099-01-15T10:00:00.000Z' }
    );
    expect(commit1.ok).toBe(true);

    const assessments1 = commitExerciseAssessments(
      null,
      {
        items: {
          squat: {
            exerciseId: 'squat',
            dimensions: { execution_quality: answered(3) }
          }
        }
      },
      {
        now: '2099-01-15T10:00:00.000Z',
        context: { allowedExerciseIds: ['squat'] }
      }
    );

    const entry1 = {
      ...commit1.stored,
      exerciseAssessments: assessments1.stored,
      date
    };
    await idbPut(db, date, entry1);

    const reloaded = await idbGet(db, date);
    expect(reloaded.answers.execution_quality.value).toBe(3);
    expect(reloaded.answers.pain_intensity.value).toBe(4);
    const view = exerciseAssessmentsFromStored(reloaded);
    expect(view.items.squat.dimensions.execution_quality.value).toBe(3);

    // Modification : douleur → no + inapplicable
    const commit2 = commitCatalogFeedback(
      reloaded,
      {
        pain_presence: answered('no'),
        pain_intensity: makeAnswer(ANSWER_STATES.NOT_APPLICABLE, null)
      },
      { now: '2099-01-15T11:00:00.000Z' }
    );
    const entry2 = { ...commit2.stored, exerciseAssessments: reloaded.exerciseAssessments, date };
    await idbPut(db, date, entry2);
    const afterMod = await idbGet(db, date);
    expect(afterMod.answers.pain_presence.value).toBe('no');
    expect(afterMod.answers.pain_intensity.state).toBe(ANSWER_STATES.NOT_APPLICABLE);

    // Clear assessment → tombstone
    const cleared = commitExerciseAssessments(
      afterMod.exerciseAssessments,
      {
        items: {
          squat: { exerciseId: 'squat', clear: true, dimensions: {} }
        }
      },
      {
        now: '2099-01-15T12:00:00.000Z',
        context: { allowedExerciseIds: ['squat'] }
      }
    );
    const entry3 = { ...afterMod, exerciseAssessments: cleared.stored };
    await idbPut(db, date, entry3);

    // Anti-résurrection : remote ancien sans tombstone ne doit pas gagner
    const staleRemote = {
      ...commit1.stored,
      exerciseAssessments: assessments1.stored,
      updatedAt: '2099-01-15T09:00:00.000Z'
    };
    const localFresh = await idbGet(db, date);
    const reconciled = reconcileSessionFeedbackEntry(localFresh, staleRemote);
    const reconView = exerciseAssessmentsFromStored(reconciled);
    expect(reconView.items.squat?.cleared === true || !reconView.items.squat?.dimensions?.execution_quality).toBe(
      true
    );

    // Reload answers
    const cells = catalogAnswersFromStored(reconciled);
    expect(cells.pain_presence.value).toBe('no');

    await idbDelete(db, date);
    expect(await idbGet(db, date)).toBeNull();
  });
});
