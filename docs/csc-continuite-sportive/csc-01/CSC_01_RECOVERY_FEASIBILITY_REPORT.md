# CSC-0.1 — Faisabilité de récupération

**Aucune restauration réelle n’a été exécutée.**

## Données réelles accessibles

Aucune justification n’est présente dans les sources accessibles.  
Il n’existe donc **aucun plan de restauration réel** à appliquer.

Une reconstruction de repos planifiés à partir du programme actuel serait une **dérivation**, pas une récupération de déclaration utilisateur (P09, R16).

## Catégories théoriques (si des copies futures en contiennent)

| Catégorie | Format source | Cible potentielle | Transformation | Manques | Conflit / doublon | Provenance | Réversible |
|---|---|---|---|---|---|---|---|
| Valide actuelle | `{reason, note?, createdAt, updatedAt}` | identique | aucune | — | date déjà occupée | conserver | oui, copie |
| Sans `createdAt` | `{reason, note?}` | conserver + `createdAtUnknown` | ne pas inventer de date | date de création | faible | `recoveredFromRaw` | oui |
| `createdAt` invalide | idem | idem, `createdAt=null` | ne pas parser de force | date de création | faible | oui | oui |
| Motif legacy `sick` | raison hors liste | mapping explicite vers `maladie` seulement après arbitrage | mapping | sémantique | moyen | oui | oui |
| Motif inconnu | ex. `blessure` | quarantaine, pas d’UI actuelle | aucune auto | taxonomie A7 | moyen | oui | oui |
| Backup LS | agrégat partiel | fusion manuelle | ne pas écraser IDB | LS souvent tronqué | élevé | oui | oui |
| Autre origine | autre `workouts` | copie isolée d’abord | ne pas fusionner auto | namespace | élevé | oui | oui |

## Dates à distinguer

- date de la journée concernée
- date de création de la justification
- date de récupération
- date de migration éventuelle

Une `createdAt` inconnue reste inconnue.
