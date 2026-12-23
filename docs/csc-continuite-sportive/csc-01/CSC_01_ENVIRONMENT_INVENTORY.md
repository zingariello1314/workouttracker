# CSC-0.1 — Inventaire de l’environnement réel

**Date :** 2026-12-23  
**Méthode :** inspection système + copie de fichiers + dump `favicon.ico` sur copie. L’application React n’a pas été rechargée sur le profil réel.

## Navigateur et profil

| Élément | Constat |
|---|---|
| Navigateur principal des données sportives | Google Chrome |
| Profil | `C:\Users\zinga\AppData\Local\Google\Chrome\User Data\Default` |
| Profile 1 | dossier IndexedDB présent, aucune origine localhost / 127.0.0.1 listée |
| Profile 2 / 3 | pas de dossier IndexedDB |
| Edge Default | aucune origine localhost / 127.0.0.1 listée |
| Navigateur Cursor IDE | distinct du profil Chrome Default ; non utilisé comme source du patrimoine |

## Origine de développement observée

| Origine | Serveur au moment de l’audit | IndexedDB copiée | Dump lecture seule |
|---|---|---|---|
| `http://localhost:3001` | oui (Vite, écoute `0.0.0.0:3001`) | oui, ~33 Mo leveldb + ~703 Mo blobs | oui |
| `http://127.0.0.1:3001` | même port, **origine distincte** | oui, ~28 Ko | oui |
| `http://127.0.0.1:4173` | oui (preview) | oui | oui |
| autres ports 3002 / 3010–3027 / 5173 | non | oui, copies historiques | oui, via serveur statique temporaire sur la copie |

`localhost` et `127.0.0.1` ne partagent pas le stockage. Une séance visible sur l’une peut être absente de l’autre.

## WorkoutTrackerDB

| Origine | Version | Lignes `workouts` | `workoutSessions` | Justifications |
|---|---|---|---|---|
| localhost:3001 | 15 | 1 (`main`) | 138 | 0 |
| 127.0.0.1:3001 | 13 | 0 | 0 | — |
| 127.0.0.1:4173 | 12 | store `workouts` absent | 0 | — |
| localhost:3002 | 15 | 1 | 5 | 0 |
| autres origines dumpées | 11–12 | 0 | 0 | — |

## Authentification / sync

Les fichiers `.env` / `.env.local` inspectés en CSC-0.1 n’exposent pas de flag `VITE_WORKOUT_AGGREGATE_CLOUD_SYNC` actif dans les extraits recherchés.  
Le dump n’a pas ouvert de session cloud.  
La clé de stockage observée sur le patrimoine réel est `main`.

## Namespaces localStorage pertinents (localhost:3001)

`workoutData_backup_main`, `workoutData_backup_prev_main`, `workoutData_backup_anonymous`, `workoutData_preImport_backup`, `workoutData_essential`, `workoutData_savepoints_main`, `workoutData_history_main`, `workoutData_meta_main`, plus horodatages `workoutData_lastSaved*`.

Les backups LS observés font quelques kilo-octets. Ils ne sont pas équivalents à l’agrégat IndexedDB.

## Gitignore

`.local/` est exclu. Les copies brutes et dumps nominatifs restent sous `.local/csc-01/`.
