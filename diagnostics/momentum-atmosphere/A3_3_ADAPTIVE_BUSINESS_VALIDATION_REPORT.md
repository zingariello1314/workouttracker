# Atmosphere — A3.3 Adaptive & Business Validation

**Date :** 2026-12-12  
**Révision :** `a3.3-adaptive-business`  
**Export :** `diagnostics/momentum-atmosphere/proof/a3_3_adaptive_business_diagnostic.json`  
**Commit Git :** aucun  
**A4 :** NO-GO

## Verdicts

| Porte | Verdict |
|---|---|
| Programme actif | **GO partiel** — source ContextDB + sélecteur partagé ; invalidation BroadcastChannel livrée |
| Actualisation prescriptions | **PARTIAL** — bus d’invalidation branché ; preuve E2E fixture isolée restante |
| Couleurs calendrier | **PARTIAL** — `visualContext.composite01` branché ; Garmin/complet Sport non encore parité totale |
| Layout calendrier | **PARTIAL** — taille de case bornée (`--atm-cal-cell`) ; overlaps 0 mesurés |
| Mutations live | **NO-GO** — harness Memory OK ; activation réelle non ouverte |
| Perf 30 min | **NO-GO** — non exécuté cette passe |
| **A3 globale** | **NO-GO** |
| **A4** | **NO-GO** |

---

## A. Programme actif (PROG-01 / PROG-02)

### Cause exacte

`buildCanonicalTodaySession` lisait `data.programs` (agrégat workouts, souvent vide) puis tombait dans `buildPlannedExerciseListForDateStr` → fallback **`workoutProgram` / « Cycle 3+1 »** intégré, sans `getTodayWorkoutWrapper` ni ContextDB.

### Emplacement réel

| Élément | Store |
|---|---|
| Historique / checks | `WorkoutTrackerDB` / `workouts` |
| **Programme actif** | `WorkoutTrackerContextDB` / `contextData` → `context:{scope}` |

### Correctif

- `sportProgramResolve.js` : `loadSportProgramContext` + `buildTodaySessionFromActiveProgram`
- Pas de `getTodayWorkout` admin (évite le Cycle intégré)
- Sans programme actif → liste vide (plus de fallback silencieux)
- Invalidation : `sportInvalidationBus` + publish depuis `persistProgramsPartial`

### Preuve Cursor (localhost)

ContextDB `context:main` :

- Actif : **Programme Cycle 3+1** (`default-program`, status active)
- Samedi : 9 exercices (Développé couché incliné, Pompes inclinées, curls…)
- Atmosphere session : `data-source=active-program`, même liste

Si l’utilisateur attend un autre programme, c’est le **programme actif** dans Sport → Programme qu’il faut changer ; Atmosphere suit désormais ce même actif.

### Tests

`sportProgramResolve.test.js` — 2/2 verts.

---

## B. Calendrier (CAL-14 / SIZE-09)

### Couleurs

Cause : intensité réduite à `level` 0–4 reps sans `visualContext.composite01`.  
Correctif : `computeCalendarDayVisualContext` alimente chaque jour ; `resolveAtmosphereSportCell` consomme déjà `composite01`.

Réserve : sans Garmin / kcal / pas / completion programme, la teinte reste une approximation force-only.

### Chevauchements

Cause : `aspect-ratio:1` + `min-height:18–140` > hauteur de piste.  
Correctif : `--atm-cal-cell` calculé (12–36 px) ; pistes = taille de case ; **0 overlap** mesuré (92 cellules, 3 mois).

### Consultation

Détail jour humanisé (date longue, intensité n/7) — plus de `intensity:ramp1` brut.

---

## C. Adaptive Widget Engine

- Densités séance compact/standard (WIDGET-01)
- Défis : libellés utilisateur (WIDGET-02)
- AUTH-01 : CTA « Se connecter » si `auth_identity_missing` ; « Ouvrir sur localhost » seulement si origin non préférée

---

## D. Mutations (SPORT-05)

Harness Memory : 3 tests.  
Live : `canMutate` / `allowPersist` toujours false.  
Bus d’invalidation prêt pour après activation.

---

## E–G. Ergonomie / Sécurité / Perf

Inchangés vs rapport final précédent pour WS complets et runner 30 min.

---

## H. Registre

| ID | Statut |
|---|---|
| PROG-01 | Corrigé (source ContextDB) |
| PROG-02 | Partiel (BroadcastChannel) |
| PROG-03 | Ouvert |
| CAL-14 | Partiel |
| CAL-15 / SIZE-09 | Corrigé (mesure 0 overlap) |
| CAL-16–18 | Partiel |
| AUTH-01 | Corrigé |
| WIDGET-01/02 | Partiel |
| SPORT-05 | Ouvert |
| PERF-01 | Ouvert |

---

## I. Instructions utilisateur

1. Lab : `http://localhost:3001/?atmosphereLab=1`
2. Vérifier Aujourd’hui = même programme que Sport → Aujourd’hui
3. Modifier une prescription dans Sport → Programme → Atmosphere doit se rafraîchir sans F5
4. Calendrier : 1/2/3 mois ; cases sans chevauchement
5. Diagnostic : `await window.__ATM_EXPORT_SPORT_DIAG__()`

**A3 reste ouverte. NO-GO A4.**
