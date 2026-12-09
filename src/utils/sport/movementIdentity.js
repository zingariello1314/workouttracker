/**
 * Trois identités restent distinctes :
 * - stockage : la clé qui porte les répétitions ;
 * - occurrence : une ligne dans une prescription datée ;
 * - mouvement : le geste, qui n'est pas prouvé par un homonyme ni par une date dans le titre.
 * Deux lignes de même nom ne sont pas fusionnées (trajectoires / stats).
 * Une parenté documentée peut autoriser certaines questions sans fusion.
 */

/** Portée autorisée d'une affirmation sportive (contrat Livraison 1). */
export const ASSERTION_SCOPE = Object.freeze({
  OCCURRENCE: 'occurrence',
  MOVEMENT_DOCUMENTED: 'movement_documented',
  MOVEMENT_SAME_NAME: 'movement_same_name',
  MOVEMENT_SAME_NAME_UNCONFIRMED: 'movement_same_name_unconfirmed',
  FAMILY: 'family'
});

export const KINSHIP_CONFIDENCE = Object.freeze({
  NONE: 'none',
  NAME_ONLY: 'name_document_only',
  ORIGINAL_ID: 'shared_original_id',
  BANK_KEY: 'shared_bank_key',
  FAMILY_KEY: 'movement_family_key'
});

export function identityRoles({ storageId, occurrenceId = null, movementName = null }) {
  return {
    storageId: storageId == null ? null : String(storageId),
    occurrenceId: occurrenceId == null ? null : String(occurrenceId),
    movementName: movementName || null,
    merged: false
  };
}

/**
 * Qualifie la portée d'une assertion à partir des preuves de parenté disponibles.
 * Ne modifie jamais les clés reps / storage.
 */
export function resolveAssertionScope({
  storageIds = [],
  originalIds = [],
  bankKeys = [],
  movementFamilyKey = null,
  sameNormalizedName = false,
  explicitFamily = false
} = {}) {
  const ids = [...new Set((storageIds || []).map(String).filter(Boolean))];
  const originals = [...new Set((originalIds || []).map(String).filter(Boolean))];
  const banks = [...new Set((bankKeys || []).map(String).filter(Boolean))];
  const multiStorage = ids.length > 1;

  if (explicitFamily && !multiStorage) {
    return {
      assertionScope: ASSERTION_SCOPE.FAMILY,
      kinshipConfidence: KINSHIP_CONFIDENCE.FAMILY_KEY,
      storageIds: ids,
      related: false,
      merged: false
    };
  }

  if (multiStorage && originals.length === 1) {
    return {
      assertionScope: ASSERTION_SCOPE.MOVEMENT_DOCUMENTED,
      kinshipConfidence: KINSHIP_CONFIDENCE.ORIGINAL_ID,
      storageIds: ids,
      originalId: originals[0],
      related: true,
      merged: false
    };
  }

  if (multiStorage && banks.length === 1) {
    return {
      assertionScope: ASSERTION_SCOPE.MOVEMENT_DOCUMENTED,
      kinshipConfidence: KINSHIP_CONFIDENCE.BANK_KEY,
      storageIds: ids,
      exerciseBankKey: banks[0],
      related: true,
      merged: false
    };
  }

  if (multiStorage && (sameNormalizedName || movementFamilyKey)) {
    return {
      assertionScope: ASSERTION_SCOPE.MOVEMENT_SAME_NAME_UNCONFIRMED,
      kinshipConfidence: movementFamilyKey
        ? KINSHIP_CONFIDENCE.FAMILY_KEY
        : KINSHIP_CONFIDENCE.NAME_ONLY,
      storageIds: ids,
      related: true,
      equivalenceEstablished: false,
      merged: false
    };
  }

  if (sameNormalizedName && ids.length <= 1) {
    return {
      assertionScope: ASSERTION_SCOPE.MOVEMENT_SAME_NAME,
      kinshipConfidence: KINSHIP_CONFIDENCE.NAME_ONLY,
      storageIds: ids,
      related: false,
      merged: false
    };
  }

  return {
    assertionScope: ASSERTION_SCOPE.OCCURRENCE,
    kinshipConfidence: KINSHIP_CONFIDENCE.NONE,
    storageIds: ids,
    related: false,
    merged: false
  };
}

/** Attache la portée aux metrics d'une découverte sans écraser une valeur plus précise. */
export function attachAssertionScope(metrics = {}, scopeInfo = null) {
  if (!scopeInfo?.assertionScope) return metrics || {};
  const prev = metrics?.assertionScope;
  if (
    prev === ASSERTION_SCOPE.MOVEMENT_DOCUMENTED &&
    scopeInfo.assertionScope !== ASSERTION_SCOPE.MOVEMENT_DOCUMENTED
  ) {
    return metrics;
  }
  return {
    ...metrics,
    assertionScope: scopeInfo.assertionScope,
    kinshipConfidence: scopeInfo.kinshipConfidence || metrics.kinshipConfidence || null,
    siblingStorageIds: scopeInfo.storageIds || metrics.siblingStorageIds || null,
    kinshipRelated: Boolean(scopeInfo.related),
    kinshipEquivalenceEstablished:
      scopeInfo.equivalenceEstablished === false
        ? false
        : scopeInfo.assertionScope === ASSERTION_SCOPE.MOVEMENT_DOCUMENTED
          ? true
          : metrics.kinshipEquivalenceEstablished ?? null
  };
}

/** Vrai si une autre ligne de stockage, même nom, a été pratiquée dans le trou. */
export function sameNameActiveDuringGap(exercise, exercisesByDate, gapDate, firstInWindow) {
  if (!exercise?.name || !gapDate || !firstInWindow) return false;
  return Object.entries(exercisesByDate || {}).some(([date, list]) => {
    if (date <= gapDate || date >= firstInWindow) return false;
    return (list || []).some(
      (row) =>
        String(row.id) !== String(exercise.id) &&
        row.name &&
        row.name === exercise.name
    );
  });
}
