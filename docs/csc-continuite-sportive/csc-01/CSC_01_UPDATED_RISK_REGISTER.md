# CSC-0.1 — Registre cumulatif des risques

Une proposition de correction ne clôture aucun risque.

| ID | Avant | Actuel | Gravité | Probabilité | Preuves | Reproduction | Conséquences | Conservatoire | Phase | Clôture |
|---|---|---|---|---|---|---|---|---|---|---|
| R1 | ouvert | confirmé unitaire ; non observé sur réel actuel (0 justif) | Critique | haute si données anciennes réapparaissent | CJ-03/13, IDB-01 | fixture sans createdAt | perte durable après save | ne pas sauver après load filtrant | CSC-1 | reload conserve l’entrée |
| R2 | ouvert | confirmé statique + simulation saveLike | Critique | moyenne | `saveToDB` 1060-1062, SV-01 | champ absent | écrasement `{}` | ne pas default | CSC-1 | tests absence vs vide |
| R3 | ouvert | non déclenché | Critique | faible si P01 tenu | empreintes inchangées | n/a | altération séances | hors workoutSessions | toutes | empreintes stables |
| R4 | ouvert | fingerprint confirmé ; UI bloquée | Majeure | haute | CA-01, snapshotRevisionOf | justif seule | Récap périmé | reload période | CSC-1 | UI + fingerprint |
| R5 | ouvert | statique | Majeure | haute | CSC-0 | swap | fausse séance manquée | — | CSC-2 | cas R02 |
| R6 | ouvert | pas d’auto-repos | Critique | haute si lancé trop tôt | inventaire 0 auto | — | faux historique | pas de backfill | CSC-2 | règles + mesure |
| R7 | ouvert | pas d’auto aujourd’hui | Critique | faible | code | — | écrasement manuel | priorité manuelle | CSC-2 | tests |
| R8 | ouvert | P7-01/02 unitaires | Majeure | haute | P7 ignore calendrier | maladie sans feedback | miss comportemental | — | CSC-4 | P7 lit les deux canaux |
| R9 | ouvert | inchangé | Majeure | moyenne | textes | — | conclusion médicale | P10 | CSC-4/7 | revue textes |
| R10 | ouvert | 17 snapshots / 138 séances ; 0 révision | Majeure | haute | dump réel | réanalyse passé | réécriture live | incertitude explicite | CSC-2 | scénario jeudi→dimanche |
| R11 | ouvert | flag cloud non vu actif | Majeure | faible | env | merge | swaps | merge profond | plus tard | test merge |
| R12 | ouvert | inchangé | Majeure | moyenne | — | — | divergence mobile | contrat données | CSC-1+ | parité contrat |
| R13 | ouvert | strip non appelé en prod | Moyenne | haute | graft strip | séance + justif | politique incohérente | A5 | CSC-3 | arbitrage |
| R14 | ouvert | dumps hors Git | Majeure | moyenne | .local gitignoré | — | fuite santé | pas d’export externe | toutes | revue artefacts |
| R15 | ouvert | baseline partielle | Moyenne | moyenne | load home 11–13 s | — | régression fluidité | budgets mesurés | CSC-1 | mesures Sport |
| R16 | ouvert | dry-run sans invention | Critique | moyenne si backfill | recovery dry-run | — | faux historique | distinguer reconstruit/retrouvé | CSC-2 | journal |

## Risques nouveaux

| ID | Description | Gravité | Preuve | Phase |
|---|---|---|---|---|
| R17 | Origines localhost vs 127.0.0.1 divergentes | Majeure | dumps | CSC-1 inventaire |
| R18 | Backups LS tronqués pris pour patrimoine | Majeure | LS 4–5 Ko vs IDB réelle | CSC-1 |
| R19 | `programRevisionLog` absent sur données réelles | Majeure | dump | CSC-2 |
| R20 | Profil isolé : verrouillage + stores workout non créés rapidement | Moyenne | sonde UI | CSC-0.1 suite / CSC-1 tests |
| R21 | Copie LevelDB à chaud potentiellement incohérente | Moyenne | manifeste | conservation |
| R22 | Justifications actuellement absentes : récupération réelle impossible | Majeure | inventaire 0 | humain / exports externes |
