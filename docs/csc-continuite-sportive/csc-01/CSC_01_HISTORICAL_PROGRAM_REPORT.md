# CSC-0.1 — Programme historique P3.3 / P3.4

## Copie réelle localhost:3001

- 17 snapshots journaliers
- 12 snapshots mensuels
- `programRevisionLog` **absent** → 0 révision
- 138 séances

Conséquence : pour la majorité des 138 séances, P3.4 ne peut pas démontrer le programme applicable via le journal. L’incertitude doit rester explicite. Aucun snapshot rétroactif n’a été créé.

## Mécanismes (inspection + CSC-0, code inchangé)

`resolveHistoricalDayPlanFromJournal` :

1. snapshot P3.3 comparable → démontré
2. snapshot frozen non vérifié → probable
3. date avant journal → non reconstructible
4. sinon révision applicable
5. lecture seule

Le calendrier `isPlannedRestDay` reste lié au programme **courant** + swap (CSC-0, `CalendarHeatmap.jsx`).

## Scénario jeudi → dimanche

Le scénario isolé complet (programme initial, journées, révision, réanalyse) **n’a pas été exécuté dans l’application**.  
Il reste une exigence de CSC-1/CSC-2.  
Les consommateurs qui lisent le live program restent un risque R10, confirmé statiquement, non rejoué bout-en-bout ici.

## Garmin / programme

`ensureDayPlanSnapshot` peut figer un plan avec `plannedRest: false` lors d’une capture performance. À surveiller : un jour de repos réel pourrait être snapshoté comme non-repos si la capture part des exercices live.
