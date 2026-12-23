# CSC-0.1 — Contrat d’implémentation CSC-1

**CSC-1 n’est pas autorisé par ce document.** Il attend une autorisation explicite.

## Objectif

Fiabiliser la conservation et la propagation des justifications, sans modifier la persistance des séances.

## Sous-phases proposées

1. **CSC-1.0** Gel : baseline empreintes + copie brute déjà faite.
2. **CSC-1.1** Lecture/écriture non destructive de `dayJustifications` (plus de drop `createdAt` silencieux ; journaliser).
3. **CSC-1.2** `saveToDB` : absence ≠ vide ≠ suppression ; `hasWorkoutContent` inclut justifications / swaps / snapshots.
4. **CSC-1.3** Store dédié + projection `dayJustifications` (option C), migration idempotente sur copie d’abord.
5. **CSC-1.4** Invalidation cache Récap / `snapshotRevisionOf` / `checkedVolumeFingerprint`.
6. **CSC-1.5** Non-régression patrimoine + perf ciblée.

## Dépendances

- Autorisation humaine d’implémenter.
- Arbitrages A5, A6, A8 déjà éclairés ; A1–A4, A7, A9, A10 encore ouverts mais non bloquants pour 1.1–1.2.
- Accès à un profil de test déverrouillé pour les preuves DOM.

## Hors périmètre

Auto-repos, épisodes, nouvelles formules, refonte UI, modification `workoutSessions`, backfill historique, CSC-2+.

## Clôture CSC-1

- Justifications valides survivent reload et save séance.
- Entrée sans `createdAt` conservée ou migrée, jamais perdue en silence.
- Justification seule invalide le Récap.
- Empreintes séances = baseline CSC-0.1, hors activité utilisateur légitime.
- Aucune justification inventée.
- Tests DOM + IDB + unitaires.
