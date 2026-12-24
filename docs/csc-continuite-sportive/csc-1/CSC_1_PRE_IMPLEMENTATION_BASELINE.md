# CSC-1.0 — Baseline pré-implémentation

## Patrimoine réel, lecture seule

Capture CSC-1.0 : 2026-12-23T21:48:04.480Z  
Origine : `http://localhost:3001`  
WorkoutTrackerDB v15, namespace `main`

| Compteur | Valeur |
|---|---|
| séances | 138 |
| occurrences | 946 |
| séries | 2449 |
| répétitions | 39 334 |
| jours d’entraînement | 131 |
| justifications | 0 |
| snapshots journaliers | 17 |
| snapshots mensuels | 12 |
| révisions programme | 0 |
| GTG jours | 8 |
| lastSaved | `2026-12-23T20:58:00.462Z` |

Empreinte CSC-0.1 reproduite : `d94eb918aa7a3926f0e08bfda80bd815251748322c850477412283e25d6e2f40`.  
Empreinte méthode CSC-1 (séries sans durée) : `dbc0fccdf916eb0ac790ac0bdb72c1370d7f70a8e23a7cc138bf22a09dd52878`.

La différence entre les deux empreintes vient de la méthode, pas d’un changement de patrimoine à 21:48. `FINGERPRINT_METHOD_COMPARE.json` le documente.

Métadonnées volatiles exclues : `lastSaved`, photos, bodyTracking, notes personnelles, blobs Garmin.

La copie LevelDB était à chaud. Elle n’est pas présentée comme sauvegarde atomique. Le dump logique était cohérent.

Les identifiants de séances restent hors Git, sous `.local/csc-1/`.

## Reproductions avant correction

Profil isolé, code pré-correctif justifications / post-correctif encore non appliqué pour ces preuves :

1. Ajout calendrier : réussi, présent en mémoire et IDB (`PRE_FIX_DOM` UI-02b).
2. Reload patrimoine vide : perte (`UI-02c`).
3. Justification ancienne valide / sans `createdAt` après reload : perdues sur profil vide.
4. Avec fixture séance : justification valide survit au reload (`PRE_FIX_FOLLOWUP`).
5. Sans `createdAt` même avec séance : perdue avant correction.
6. Swap : mutation produit d’alors supprimait `repos` (`UI-04`).
7. Cache Récap : navigation des 8 fenêtres possible.
8. Calendrier → Récap → Calendrier : exécuté.
9. Fermeture / réouverture profil test : exécutée ; pertes cohérentes avec le reload.

## Tests CSC-0.1 repris

| ID | CSC-0.1 | CSC-1.0 |
|---|---|---|
| UI-02 | bloqué | exécuté, défaut reload vide confirmé |
| UI-03 | bloqué | navigation exécutée ; invalidation Recap encore insensible au volume seul |
| UI-04 | non exécuté | mutation swap reproduite hors UI Today |
| PERF-01 | bloqué | mesures partielles DOM |
| HIST-01 | non exécuté | toujours hors CSC-1 ; handoff CSC-2 |

## Performance avant correction

Mesures isolées disponibles avant correction :

- boot calendrier : 25 084 ms (`PRE_FIX_DOM`)
- ajout justification : 612 ms
- boot initial isolé : 25 626 ms (`BROWSER_BOOT`)

Le fichier `PERF_BASELINE.json` a été écrasé après correction. La comparaison après correction s’appuie donc sur ces marques pré-fix restantes plus le boot CSC-0.1 d’accueil, et le documente comme limite.
