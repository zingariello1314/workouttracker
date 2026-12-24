# CSC-1.4 — Contrat de projection

`dayJustifications` est une projection mémoire reconstructible.

| Cas | Comportement attendu | Preuve |
|---|---|---|
| absente | hydrate depuis le store | load flag on |
| vide | store vide ou tout tombstone | recette après delete |
| obsolète | reload / hydrate reconstruit | recette reload |
| corrompue | le store reste autorité | unit empty migrate |
| après modification | projection relue | recette 12–13 |
| après suppression | absente mémoire, tombstone store | recette 19–21 |
| après import | projection des records live | POST_FIX_LEGACY |

La projection persistée dans l’agrégat, lorsque le flag est actif, est une copie de compatibilité. `saveToDB` la recalcule depuis le store. Elle n’a pas d’autorité indépendante.

Si la projection store échoue, `saveToDB` conserve la copie agrégat existante plutôt que d’écrire `{}`.
