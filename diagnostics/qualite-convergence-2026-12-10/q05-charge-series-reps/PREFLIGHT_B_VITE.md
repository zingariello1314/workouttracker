# Préflight B — `CALENDAR_PHYSICAL_ACTIVITY_COLOR`

## Diagnostic

- Overlay Vite observé en recette Q04 : `Identifier 'CALENDAR_PHYSICAL_ACTIVITY_COLOR' has already been declared` pointant vers un second import dans `CalendarHeatmap.jsx`.
- État actuel du fichier : **un seul** import (L62) depuis `calendarPhysicalActivityStripes.js` ; usage L3778.
- `npx esbuild src/components/CalendarHeatmap.jsx …` : **OK** (bundle sans erreur de syntaxe/redeclaration).

## Correctif

**Aucun correctif source requis** sur l’arbre actuel — la redéclaration n’est plus présente.

Si l’overlay persiste en session HMR : rechargement dur du client Vite (état stale), hors périmètre Q05.

## Non-régression

- Pas de refonte du composant.
- Problème **distinct** de Q05 (charge × séries × reps).

## Verdict préflight B

**RESOLVED_NO_CODE_CHANGE** — compilation JSX OK ; Q05 non bloqué.
