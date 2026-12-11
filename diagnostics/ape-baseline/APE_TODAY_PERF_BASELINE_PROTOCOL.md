# APE — Protocole baseline performance Aujourd’hui

**Objectif :** capturer l’état de fluidité **avant** branchement post-save APE lourd, via le Flight Recorder existant (`src/dev/todayDiagnostics/`).

## Mesures demandées

| Parcours | Marqueur / observation |
|---|---|
| Coche / décoche | interaction + longtask pendant le geste |
| Saisie reps / charges | frappe, debounce, main-thread |
| Autofill | durée jusqu’à UI stable |
| Enregistrer + cascade post-save | `storage` spans + idle après paint |
| Navigation jour | changement `currentDate` sans long task >50 ms APE |
| Cold / warm start | reload onglet Aujourd’hui |

## Comment capturer (navigateur)

1. Ouvrir Momentum → Sport → Aujourd’hui (profil de **test**, pas le profil réel).
2. Ouvrir Diag Aujourd’hui / Flight Recorder V2.
3. Démarrer une capture.
4. Enchaîner les gestes du tableau (sans accepter d’adaptation APE).
5. Exporter `momentum-today-performance-flight-recorder-v2-*.json`.
6. Déposer le fichier dans `diagnostics/ape-baseline/captures/` sous le nom :
   - `baseline-pre-ape-YYYYMMDD-cold.json`
   - `baseline-pre-ape-YYYYMMDD-warm.json`

## Comparaison après APE

Rejouer le **même** scénario sur le même profil de test. Comparer :

- `counters.longTaskCapture`
- interactions p95 (si présent dans l’export)
- spans `storage` / `state` post-save
- absence de recalcul historique sur le chemin coche/frappe

Le script `summarize-today-flight.mjs` (ci-contre) produit un résumé JSON comparable.

## Statut

- Infrastructure de mesure : **existante** (réutilisée, non réécrite).
- Captures navigateur utilisateur : **à coller** si indispensables pour le GO final §16.
- Garde-fou code : APE post-save hors chemin critique (idle / après `force` save uniquement).
