/**
 * Hook pour la gestion des justifications de jours
 *
 * CSC-1 : le service dédié devient propriétaire lorsque le contrat v2 est activé.
 * La projection dayJustifications reste le format consommé par l'UI.
 */

import { useCallback } from 'react';
import {
  createJustification,
  updateJustification,
  isValidJustificationDate,
  isValidJustificationReason,
  isValidJustificationNote,
  getDayJustification as getDayJustificationUtil
} from '../../../utils/dayJustificationUtils';
import { isDayJustificationStoreV2Enabled } from '../../../services/sport/dayJustificationActivation.js';
import {
  deleteDayJustification,
  projectDayJustifications,
  upsertDayJustification
} from '../../../services/sport/dayJustificationService.js';

export const useWorkoutJustifications = (getCurrentData, updateData, storageKey = null) => {
  const setDayJustification = useCallback(async (dateStr, reason, note = '') => {
    try {
      if (!isValidJustificationDate(dateStr)) {
        throw new Error('Impossible de justifier une date future');
      }

      if (!isValidJustificationReason(reason)) {
        throw new Error(`Raison invalide: ${reason}`);
      }

      if (!isValidJustificationNote(note)) {
        throw new Error(`Note trop longue (max 200 caractères)`);
      }

      if (isDayJustificationStoreV2Enabled() && storageKey) {
        const currentData = getCurrentData() || {};
        const existing = currentData.dayJustifications?.[dateStr];
        const justification = existing
          ? updateJustification(existing, reason, note)
          : createJustification(reason, note);
        await upsertDayJustification(storageKey, dateStr, {
          ...justification,
          provenance: existing?.provenance || 'user'
        });
        const projection = await projectDayJustifications(storageKey);
        await updateData((prev) => ({
          ...(prev || currentData),
          dayJustifications: projection,
          dayJustificationsVersion: '2.0'
        }), { strict: true });
        return { success: true, persisted: true };
      }

      await updateData((prev) => {
        const currentData = prev || getCurrentData() || {};
        const existingJustification = currentData.dayJustifications?.[dateStr];
        const justification = existingJustification
          ? updateJustification(existingJustification, reason, note)
          : createJustification(reason, note);
        return {
          ...currentData,
          dayJustifications: {
            ...(currentData.dayJustifications || {}),
            [dateStr]: justification
          }
        };
      }, { strict: true });

      return { success: true, persisted: true };
    } catch (error) {
      console.error('[WorkoutContext] ❌ Erreur lors de la sauvegarde de justification:', error);
      throw error;
    }
  }, [getCurrentData, updateData, storageKey]);

  const removeDayJustification = useCallback(async (dateStr) => {
    try {
      if (isDayJustificationStoreV2Enabled() && storageKey) {
        await deleteDayJustification(storageKey, dateStr);
        const projection = await projectDayJustifications(storageKey);
        await updateData((prev) => ({
          ...(prev || getCurrentData() || {}),
          dayJustifications: projection,
          dayJustificationsVersion: '2.0'
        }), { strict: true });
        return { success: true, persisted: true };
      }

      await updateData((prev) => {
        const currentData = prev || getCurrentData() || {};
        const dayJustifications = currentData.dayJustifications || {};
        if (!dayJustifications[dateStr]) return currentData;
        const { [dateStr]: removed, ...rest } = dayJustifications;
        void removed;
        return {
          ...currentData,
          dayJustifications: rest
        };
      }, { strict: true });

      return { success: true, persisted: true };
    } catch (error) {
      console.error('[WorkoutContext] ❌ Erreur lors de la suppression de justification:', error);
      throw error;
    }
  }, [getCurrentData, updateData, storageKey]);

  const getDayJustification = useCallback((dateStr) => {
    const currentData = getCurrentData();
    return getDayJustificationUtil(currentData, dateStr);
  }, [getCurrentData]);

  return {
    setDayJustification,
    removeDayJustification,
    getDayJustification,
  };
};
