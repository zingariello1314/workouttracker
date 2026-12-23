# CSC-0.1 — Propagation et caches

## Deux problèmes distincts

1. **Non-consommation par conception** : P35, P7 produit, ledger, assessment, etc. n’utilisent pas `dayJustifications`.
2. **Consommation + résultat obsolète** : un moteur qui lit les justifications peut rester périmé si sa clé de cache les ignore.

## Preuves unitaires isolées

- CA-01 : `checkedVolumeFingerprint` **identique** après ajout d’une justification seule.
- CA-02 : `fingerprintWorkoutAnalytics` **change** après la même justification.
- `snapshotRevisionOf` (`recapComputeScope.js:148-186`) : reps, coches, poids, GTG, endurance, sommeil — **pas** de justifications ni de swaps.

Le Récap utilise `checkedVolumeFingerprint` / `snapshotRevisionOf` pour le cache et le worker (`useRecapTabMetrics.js:531`, `:1417`, `:1465`).

## Runtime navigateur

Les scénarios DOM (ajout, note, suppression, navigation Calendrier ↔ Récap, changement de période, calcul en cours) sont **bloqués** : profil isolé verrouillé / stores workout non initialisés, profil réel non rechargé volontairement.

## Statut

L’hypothèse CSC-0 d’un cache Récap insensible aux justifications est **confirmée au niveau des fonctions de fingerprint**.  
Elle n’est **pas encore observée** comme résultat UI périmé dans le navigateur.
