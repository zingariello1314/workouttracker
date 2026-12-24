# CSC-1.5 — Suppressions, conflits, écritures

## États distincts

| État | Signification |
|---|---|
| champ absent | non chargé ou jamais écrit |
| objet vide | aucune justification active |
| load error | `dayJustificationLoadStatus: 'error'` ; pas de save vide |
| tombstone | suppression volontaire persistée |
| conflit révision | `JUSTIFICATION_REVISION_CONFLICT` si `expectedRevision` fourni |
| conflit métier | ex. `rest-swap` |

Ces états ne sont pas interchangeables.

## Suppression volontaire

`deleteDayJustification` écrit un tombstone (`deletedAt`, `deletedRevision`, `revision+1`). La projection omet l’entrée. Un import legacy de la même date est ignoré.

Conservation des tombstones : durée de vie du store, sans purge automatique en CSC-1. Limite : croissance du store ; pas de compactage.

## Écritures obsolètes

Chaque upsert incrémente `revision`. `expectedRevision` est disponible pour l’appelant. L’UI actuelle n’envoie pas encore `expectedRevision`. Deux onglets : dernier écrivain gagne au niveau IDB, sans horloge seule comme unique stratégie, mais sans verrou inter-onglets démontré.

Tests exécutés : suppression puis import, recette résurrection, modifications successives de la recette (révision 1→2→3).  
Non exécutés : deux onglets, quota, transaction interrompue navigateur, fermeture pendant écriture.

## Contextes

Namespaces isolés par `storageKey`. Pas de fusion localhost / 127.0.0.1. Pas de sync cloud nouvelle.
