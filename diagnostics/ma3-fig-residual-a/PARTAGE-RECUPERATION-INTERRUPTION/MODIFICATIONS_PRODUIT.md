# Modifications code **produit** (distinctes du banc)

Périmètre : fichiers sous `src/`, `backend/`, `assistant/` dont le diff working tree est **attribuable au chantier MA3 FIG résiduel** (auth réelle, lock / révocation host, relecture privacy).  
Diffs bruts joints dans `diffs-produit/`.

## Inclus dans ce chantier MA3 (à traiter comme produit)

| Fichier | Nature du changement (résumé) | Diff |
|---|---|---|
| `src/components/AuthPage.jsx` | Ajout `name="username"` / `name="password"` + `autoComplete="username"` pour sélecteurs login réel | `AuthPage.jsx.diff` |
| `src/context/AppLockContext.jsx` | Une reprise `privacyLock()` ; propagation `closedOnFailure` / `residualWindow` dans pending local | `AppLockContext.jsx.diff` |
| `assistant/momentum_assistant/pairing.py` | Relecture disque privacy locks dans session / challenge (échec fermé) | `pairing.py.diff` |
| `backend/api_v1_assistant_host.py` | Pont privacy-lock / unlock, filet durable, `closedOnFailure`, retry | `api_v1_assistant_host.py.diff` |

**Stat git (ces 4 fichiers) :** ~+112 / −24 lignes (au moment de la récupération).

## Working tree produit **hors** attribution MA3 résiduel (ne pas confondre)

Présents dans `git status` mais relevant d’autres chantiers (qualité convergence, APE, Today, etc.) — **non copiés** comme preuves MA3 :

- `src/components/ProgramDetailView.jsx`, `TodayTab*`, `SemaineModule*`
- `src/context/WorkoutContext*`, `useWorkoutExercises.js`, `useWorkoutPrograms.js`, `useWorkoutData.js`
- `src/utils/sport/*` (audit, prose, pipeline, todayWeekNav, tests qualité…)
- `src/dev/todayDiagnostics/TodayDiagConsole.jsx`
- Untracked APE panels / `src/utils/sport/ape/` (autres dossiers)

Ces fichiers n’ont **pas** été modifiés dans le cadre de la récupération ; listés uniquement pour éviter l’amalgame.
