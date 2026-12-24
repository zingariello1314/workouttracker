# CSC-1.6 — Invalidation de cache

## Version dédiée

Le service incrémente une révision mémoire et émet `csc:day-justifications`. Les hooks React Récap n’écoutent pas encore cet événement. L’invalidation observée passe par le snapshot `dayJustifications` dans la clé de cache.

Granularité : changement de justification dans le snapshot courant, pas une version de séances.

## Clé Récap

`buildRecapMetricsKey` inclut désormais `fingerprintDayJustifications(snapshot?.dayJustifications)`.

`checkedVolumeFingerprint` reste insensible aux justifications (CA-01 toujours vrai). La clé complète, elle, change.

Les formules analytiques n’ont pas été modifiées. Un moteur qui ne consomme pas les justifications n’est pas présenté comme contextualisé. P7 lit toujours les feedbacks.

## Matrice d’invalidation

| Consommateur | Invalidé ? | Pourquoi |
|---|---|---|
| Cache bundle Récap | oui | la clé inclut l’empreinte justifs |
| `checkedVolumeFingerprint` | non | volume / coches seulement |
| Ledger musculaire | non requis | pas de dépendance justifs |
| `workoutSessions` | non | patrimoine séances |
| Occurrences | non | cartes séances |
| XP / défis | non forcé | pas de dépendance réelle ajoutée |
| Streak | oui via snapshot | lit `dayJustifications.repos` |
| P7 / P35 | non branchés | CSC-4 |
| Workers | pas de cascade ajoutée | mesures workers vides en perf isolée |

## Huit fenêtres

Navigation DOM : Aujourd’hui, 7 jours, 30 jours, 3 mois, 6 mois, 1 an, 2 ans, Toujours.  
Justification rétroactive hors / dans / frontière : non rejouée comme huit observations indépendantes d’un même événement. Les règles de période restent inchangées.

## Recette étape 15

La recette a ouvert le Récap et vérifié la présence de la justification. L’invalidation de clé est prouvée unitairement, pas par lecture d’un résultat analytique contextualisé.
