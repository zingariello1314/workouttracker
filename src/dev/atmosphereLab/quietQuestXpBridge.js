/**
 * Pont XP Atmosphere → QuietQuest (MUT-05).
 *
 * Ne crée PAS un second registre XP.
 * Pour le profil isolé Chromium : userId doit être un compte de test dédié.
 * Jamais d’écriture sur le compte personnel depuis les tests automatiques.
 *
 * Le moteur vivant reste useQuietQuestEngine.updateUserXP / validations.
 * Ici : lecture/écriture ciblée du store user_data pour preuves isolées.
 */

import { openQuietQuestDB } from '../../services/quietquest/quietQuestDbGateway.js';
import { applyQuietQuestXpDelta } from './quietQuestXpMath.js';

const ISOLATED_USER_PREFIX = 'atm-iso-xp-';

export function assertIsolatedQuietQuestUser(userId) {
  const id = String(userId || '');
  if (!id.startsWith(ISOLATED_USER_PREFIX)) {
    return {
      ok: false,
      code: 'qq_user_forbidden',
      reason: `QuietQuest XP isolé exige userId préfixe ${ISOLATED_USER_PREFIX}`
    };
  }
  return { ok: true };
}

/**
 * Attribution XP isolée avec dédup par (userId, dateStr, kind, sourceKey).
 * @returns {Promise<object>}
 */
export async function awardIsolatedSessionXp({
  userId,
  dateStr,
  amount = 10,
  sourceKey = 'session',
  origin = 'atmosphere'
}) {
  const gate = assertIsolatedQuietQuestUser(userId);
  if (!gate.ok) return gate;

  const db = await openQuietQuestDB();
  if (!db) {
    return { ok: false, code: 'qq_db_unavailable', reason: 'QuietQuestDB indisponible' };
  }

  const dedupeId = `${userId}|${dateStr}|${sourceKey}`;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(['quietquest_user_data'], 'readwrite');
      const store = tx.objectStore('quietquest_user_data');
      const getReq = store.get(userId);
      getReq.onsuccess = () => {
        const prev = getReq.result || {
          userId,
          level: 1,
          currentXP: 0,
          xpForNextLevel: 100,
          atmosphereAwards: {}
        };
        const awards = { ...(prev.atmosphereAwards || {}) };
        if (awards[dedupeId]) {
          resolve({
            ok: true,
            awarded: false,
            deduped: true,
            amount: 0,
            currentXP: prev.currentXP,
            engine: 'QuietQuestDB'
          });
          return;
        }
        awards[dedupeId] = { at: new Date().toISOString(), amount, origin };
        // Même courbe de niveau que useQuietQuestEngine.updateUserXP
        const leveled = applyQuietQuestXpDelta(prev, amount);
        const next = {
          ...prev,
          userId,
          ...leveled,
          atmosphereAwards: awards
        };
        store.put(next);
        resolve({
          ok: true,
          awarded: true,
          deduped: false,
          amount,
          currentXP: leveled.currentXP,
          level: leveled.level,
          engine: 'QuietQuestDB+sharedXpMath',
          note: 'XP math aligned with updateUserXP; full engine (validations/rewards) still requires QuietQuest provider mount'
        });
      };
      getReq.onerror = () => resolve({ ok: false, code: 'qq_read_failed' });
    } catch (e) {
      resolve({ ok: false, code: 'qq_tx_failed', reason: String(e?.message || e) });
    }
  });
}

export { ISOLATED_USER_PREFIX };
