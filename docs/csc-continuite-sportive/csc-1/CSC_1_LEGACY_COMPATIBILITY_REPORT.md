# CSC-1.3 — Compatibilité historique

## `cleanJustifications`

Avant : une entrée sans `createdAt`, avec `createdAt` invalide, motif `sick` ou motif inconnu était retirée.  
Après : conservation, `createdAtKnown: false`, motif brut conservé, date future / structure illisible en quarantaine mémoire.

## Preuves

- Unitaires CJ-03/04/05/06/09/13 mis à jour et réussis.
- Navigateur isolé flag on : `POST_FIX_LEGACY.json` conserve `repos` valide, `flemme` sans `createdAt`, `maladie` avec `createdAt` invalide, `blessure` inconnue + note.
- Aucune `createdAt` fabriquée : `createdAtKnown: false` et champ `createdAt` absent de la projection.

## Flag off, reload patrimoine vide

`POST_FIX_EMPTY_RELOAD.json` : justification seule conservée après reload, y compris flag off, grâce à `hasJustificationHeritage`.

## Non fait

Aucune justification n’a été inventée sur le patrimoine réel, qui en compte toujours 0.
