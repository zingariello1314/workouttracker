# CSC-0.1 — Baseline de performance

## Mesures obtenues

| Action | Contexte | Mesure | Preuve |
|---|---|---|---|
| Chargement page d’accueil | profil Playwright isolé vide, localhost:3001 | 11 177 ms puis 12 785 ms jusqu’à échantillon DOM | navigateur isolé |
| Clic Sport | même profil | navigation tentée ; UI Sport complète non atteinte | navigateur isolé |

## Mesures non obtenues

Calendrier réel, changement de mois, ouverture de journée, ajout/modification de justification, navigation Récap, workers, écritures IDB, invalidations : **bloquées** (verrouillage / bootstrap incomplet du profil isolé ; profil réel non rechargé).

## Distinctions à conserver pour CSC-1

- temps de confirmation de persistance
- temps de recalcul analytique

## Stratégie d’invalidation cible (proposition, non implémentée)

Une modification de justification doit invalider les consommateurs de contexte (streak, enrichment, P7/P35 si branchés, cache Récap).  
Elle ne doit pas reconstruire le ledger musculaire, ni réécrire `workoutSessions`, ni relancer toutes les périodes.

Les budgets futurs devront être mesurés sur le profil de diagnostic isolé une fois le parcours Sport accessible, puis comparés à une session réelle autorisée.
