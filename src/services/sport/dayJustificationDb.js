/**
 * Base IndexedDB indépendante des séances — CSC-1 option C.
 * Aucune montée de version de WorkoutTrackerDB.
 */

export const DAY_JUSTIFICATION_DB_NAME = 'MomentumDayJustificationDB';
export const DAY_JUSTIFICATION_DB_VERSION = 1;
export const DAY_JUSTIFICATION_STORE = 'records';
export const DAY_JUSTIFICATION_QUARANTINE_STORE = 'quarantine';
export const DAY_JUSTIFICATION_META_STORE = 'meta';

let openPromise = null;
let cachedDb = null;

function requestToPromise(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('IDB_REQUEST_FAILED'));
  });
}

export function resetDayJustificationDbForTests() {
  if (cachedDb) {
    try {
      cachedDb.close();
    } catch {
      /* ignore */
    }
  }
  cachedDb = null;
  openPromise = null;
}

export async function deleteDayJustificationDbForTests() {
  resetDayJustificationDbForTests();
  if (typeof indexedDB === 'undefined') return;
  await new Promise((resolve, reject) => {
    const req = indexedDB.deleteDatabase(DAY_JUSTIFICATION_DB_NAME);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
    req.onblocked = () => resolve();
  });
}

export function openDayJustificationDb() {
  if (typeof indexedDB === 'undefined') {
    return Promise.reject(new Error('JUSTIFICATION_DB_UNAVAILABLE'));
  }
  if (openPromise) return openPromise;
  openPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DAY_JUSTIFICATION_DB_NAME, DAY_JUSTIFICATION_DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(DAY_JUSTIFICATION_STORE)) {
        const store = db.createObjectStore(DAY_JUSTIFICATION_STORE, { keyPath: 'id' });
        store.createIndex('namespace', 'namespace', { unique: false });
        store.createIndex('namespaceDate', ['namespace', 'date'], { unique: true });
      }
      if (!db.objectStoreNames.contains(DAY_JUSTIFICATION_QUARANTINE_STORE)) {
        db.createObjectStore(DAY_JUSTIFICATION_QUARANTINE_STORE, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(DAY_JUSTIFICATION_META_STORE)) {
        db.createObjectStore(DAY_JUSTIFICATION_META_STORE, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => {
      cachedDb = req.result;
      resolve(req.result);
    };
    req.onerror = () => {
      openPromise = null;
      reject(req.error || new Error('JUSTIFICATION_DB_OPEN_FAILED'));
    };
  });
  return openPromise;
}

export async function withJustificationStore(storeNames, mode, fn) {
  const db = await openDayJustificationDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeNames, mode);
    const stores = storeNames.map((name) => tx.objectStore(name));
    Promise.resolve()
      .then(() => fn(...stores, tx))
      .then((value) => {
        tx.oncomplete = () => resolve(value);
        tx.onerror = () => reject(tx.error || new Error('JUSTIFICATION_TX_FAILED'));
        tx.onabort = () => reject(tx.error || new Error('JUSTIFICATION_TX_ABORTED'));
      })
      .catch((err) => {
        try {
          tx.abort();
        } catch {
          /* ignore */
        }
        reject(err);
      });
  });
}

export { requestToPromise };
