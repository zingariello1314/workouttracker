# CSC-0.1 — Cohérence des représentations du repos

## Sources

1. `restConfig.restDay`
2. `restDaySwaps`
3. snapshots mensuels
4. snapshots journaliers P3.3
5. `dayJustifications.repos`
6. programme live du calendrier (`isPlannedRestDay`)

Sur la copie réelle localhost:3001 : `restDaySwaps` vide, 0 justification `repos`, 17 snapshots jour, 12 snapshots mois.

## Matrice de vérité (preuves mixtes)

| Scénario | Repos prévu | Swap | Activité | Justif | Calendrier | Streak | P35/P36 | Récap |
|---|---|---|---|---|---|---|---|---|
| Repos planifié, rien saisi | oui si programme | non | non | non | repos live possible | **cassé** (RS-01, unitaire) | `planned_rest` si snapshot | ignore justif |
| Repos justifié manuellement | quelconque | non | non | `repos` | justif | **préservé** (RS-02) | ignore justif | cache peut ignorer |
| Maladie | quelconque | non | non | `maladie` | justif | **cassé** (RS-03) | `planned_missed` possible (P35-01) | ignore justif |
| Swap jeudi→vendredi | jeudi | oui | — | — | repos effectif vendredi (RR-01) | inchangé sans justif | snapshot ancien possible | swaps hors fingerprint volume |
| Swap + justif `repos` le jour source | — | oui | séance | `repos` | — | — | — | code `applyWeeklyRestDaySwap` **supprime** la justif `repos` (`WorkoutContext.jsx:762-766`) |
| Swap + `maladie` | — | oui | — | `maladie` | — | — | — | simulation SW-02 : conservée |

## Contradictions démontrées

- Un repos planifié n’est pas un repos de streak.
- Une maladie n’est pas un repos de streak.
- P35 ne lit pas `dayJustifications`.
- Le swap peut supprimer une déclaration `repos`.
- Le calendrier historique peut encore s’appuyer sur le programme courant hors snapshot.

Les scénarios UI swap / annulation / semaine à cheval sur deux mois **n’ont pas été rejoués dans le DOM**.
