# CSC-1.7 — Sauvegarde, export, restauration

## Intégration code

Flag on :

- export sport joint `dayJustificationStore` (`records` + meta migration)
- import : si `dayJustificationStore` présent → `importDayJustificationNamespace` ; sinon migrate depuis l’agrégat

Flag off : export/import historiques de `dayJustifications` inchangés.

## Tests

Unitaire : export puis import vers un autre namespace, réimport sans duplication de projection.  
Navigateur Paramètres export/import : non exécuté.  
Restauration réelle : non exécutée, interdite.

## Limites

Un stockage IndexedDB durable n’est pas une sauvegarde externe.  
Tant que le flag réel est off, l’export utilisateur n’inclut pas le store dédié.  
Les tombstones sont exportés dans `records` et réimportés.  
Conflits d’import : skip si révision locale ≥ et motif différent.
