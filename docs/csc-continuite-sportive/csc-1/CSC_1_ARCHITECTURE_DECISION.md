# CSC-1.1 — Décision d’architecture

## Option retenue

**Option C** : stockage dédié, source de vérité unique après activation, projection `dayJustifications` dérivée.

## Comparaison

| Option | Décision | Motif |
|---|---|---|
| Object store dans WorkoutTrackerDB | écartée | imposerait un bump de version de la base des séances |
| Base IndexedDB indépendante `MomentumDayJustificationDB` | retenue | aucun changement de schéma `WorkoutTrackerDB` ; isolation des transactions séances |
| localStorage dédié | écartée | capacité, concurrence, non aligné au patrimoine IDB |
| Conserver l’agrégat comme autorité | écartée | les sauvegardes sportives pouvaient omettre ou vider le champ |

## Risques examinés

- Version IDB : base dédiée v1, WorkoutTrackerDB inchangée.
- Connexions concurrentes : connexion cache process ; multi-onglets non entièrement recettés.
- Transactions : `readwrite` par opération.
- Migration : idempotente, fixtures seulement.
- Contextes : namespace = `storageKey` utilisateur.
- Mobile : contrat JSON versionné, pas de 2ᵉ UI.
- Restauration : export du store seulement si flag actif.
- Isolation séances : `workoutSessions` non modifié.

## Activation contrôlée

Défaut : flag `csc.dayJustificationStore.v2` absent → comportement agrégat, avec correctifs non destructifs déjà actifs (`cleanJustifications`, `hasJustificationHeritage`, swap, clé Récap).  
Activation : localStorage `= '1'` ou query `cscJustificationStore=1`.  
Les tests isolés activent le flag. Le profil réel ne l’a pas.

## Interdit

Pas de synchronisation bidirectionnelle permanente. Une ancienne sauvegarde d’agrégat ne doit pas écraser le store dédié lorsque le flag est actif : `saveToDB` projette depuis le store.
