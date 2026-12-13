# R026 AXE 1 — CAL-33/34/35 (notes)

## Changements

| Id | Quoi |
|---|---|
| CAL-33 | `markersMode` (compact/standard/detailed) **séparé** de `headerMode` ; `resolveMarkerMode(cellPx, markersMode)` ; Standard = `physicalOnly` ; Détaillé = catégories Sport complètes |
| CAL-34 | `AtmosphereMonthSportStats` sous chaque mois via `computeCalendarMonthSportStats` (moteur Sport) ; hauteur pied dans layout engine |
| CAL-35 | Suppression tiroir `AtmosphereDayConsultPanel` ; cases = surface synthétique (plus de consultation jour) |

## Fichiers

- `calendarLayoutEngine.js`, `AtmosphereCalendarWidget.jsx`, `AtmosphereMonthSportStats.jsx`
- `studio/inspectors/DomainInspectors.jsx`, `AtmosphereStage.jsx`, `styles/calendar.css`

## Preuves unitaires

`atmosphereCalendarLayoutMatrix` + `atmosphereCalendarCells` + `sportDataGateway` : **25/25 PASS**

## Preuve Chromium restante

Comparer Atmosphere vs Sport → Calendrier sur fixtures/auth : jour, intensité, couleurs, modes marqueurs, stats mensuelles (pas la démo layout seule).
