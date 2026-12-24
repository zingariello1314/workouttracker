# CSC-1.3 — Dry-run de migration

Migration exécutée uniquement sur profil isolé / fake-indexeddb.

## Cas couverts

| Cas | Résultat |
|---|---|
| Agrégat vide | n’efface pas le store (`emptyAggregate`) |
| Agrégat avec 4 formats | import 4 dates, provenance `legacy-aggregate` |
| Store déjà alimenté | skip / conflit, pas d’écrasement |
| Tombstone | skip, pas de résurrection |
| Réexécution | idempotente côté tests unitaires |
| Patrimoine réel | non migré |

Rapport isolé : `POST_FIX_LEGACY.json` → `imported` 4 dates, `quarantined` vide, `conflicts` vide au premier import.

Interruption au milieu d’une migration réelle : non simulée sur 138 séances. Le mécanisme écrit date par date et journalise `meta`.

Aucune activation automatique sur le profil utilisateur.
