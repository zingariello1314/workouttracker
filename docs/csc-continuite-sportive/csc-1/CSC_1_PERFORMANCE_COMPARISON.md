# CSC-1.7 — Comparaison de performance

## Conditions

Origine `http://localhost:3001`, profil isolé, viewport 1440×960, headless, patrimoine fixture.

## Avant correction

| Action | ms | Source |
|---|---|---|
| boot calendrier | 25 084 | PRE_FIX_DOM |
| boot isolé | 25 626 | BROWSER_BOOT |
| ajout justification | 612 | PRE_FIX_DOM |

## Après correction

| Action | ms | Source |
|---|---|---|
| boot | 46 006 | PERF_BASELINE post-fix |
| chargement calendrier | 3 900 | PERF_BASELINE |
| navigation mensuelle | 8 039 | PERF_BASELINE, bruit d’attente sélecteur |
| ouverture journée | 336 | PERF_BASELINE |
| ajout | 654 | PERF_BASELINE |
| modification | 1 096 | PERF_BASELINE |
| navigation Récap | 292 | PERF_BASELINE |
| long tasks > 50 ms | 24, max 880 | PERF_BASELINE |
| workers | aucun listé | PERF_BASELINE |

## Lecture

L’ajout isolé passe de 612 ms à 654 ms. La modification (1 096 ms) inclut confirmation de persistance. Le boot post-fix plus long n’est pas comparable au boot pré-fix sans le même état machine / HMR.

Limite : le fichier de baseline pré-fix complet a été écrasé. Les écritures IDB, invalidations et suppressions n’ont pas toutes des marques avant/après. Aucune régression d’ajout supérieure à ~10 % n’est observée sur la marque comparable.

La persistance confirmée reste distincte du recalcul analytique différé.
