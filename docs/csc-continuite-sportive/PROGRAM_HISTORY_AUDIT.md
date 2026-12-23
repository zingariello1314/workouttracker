# PROGRAM_HISTORY_AUDIT — Programme applicable à une date

**Date :** 2026-12-23

---

## 1. Représentations

| Concept | Représentation | Preuve |
|---|---|---|
| Programme actif | `activeProgram` + `programs[]` dans le contexte | `WorkoutContext` |
| Repos | `restConfig.restDay` | `restDayUtils.js` |
| Jours / exercices | `schedule[jour].exercises` | programmes |
| Variantes salle | `semaineA` / `semaineB` | journal P3.4, clés snapshot |
| Séance C distincte | non trouvée comme type dédié dans les modules audités | — |
| Révisions | journal P3.4 `revisions[]` + `applicableFrom` | `programRevisionJournalP34.js` |
| Snapshot jour | `calendarDayPlanSnapshots[date]` | P3.3 |
| Snapshot mois | `calendarMonthPlanSnapshots[YYYY-MM]` | vue année |
| Swap repos | `restDaySwaps` | agrégat |
| Override de jour | `workoutDayOverride` React, éphémère | `WorkoutContext.jsx` |
| Provenance séance | `apeSessionProvenance` | pas de backfill historique |
| Report | `dailyVariations[date].postponed*` | P7 |
| Séance partielle | Q03 `B_PARTIAL`, P35 `partialCount` | |
| Séance libre | override / hors programme | |
| Cycle non hebdomadaire | non trouvé comme modèle de cycle | semaine = lundi |

---

## 2. Reconstruction historique

`resolveHistoricalDayPlanFromJournal` (`programRevisionJournalP34.js:620-736`) :

1. Snapshot P3.3 comparable → démontré  
2. Snapshot frozen non vérifié → probable  
3. Date avant `journalIntroducedAt` → **non reconstructible**  
4. Sinon révision applicable à la date  
5. Intent avec `restDay` de la **révision**, pas le live  
6. Lecture seule (`wrote: false`)

**Limite :** l’intent journal n’applique pas `restDaySwaps`. Un swap hebdo n’est pas rejoué par P3.4 seul. Le backfill calendrier P3.3 passe le repos effectif.

P35 / Q03 / APE s’abstiennent si le plan n’est pas démontré. C’est aligné avec P03 et P12.

---

## 3. Analyses encore recalculées depuis le programme actuel

**Preuve :**

- Worker Récap : `createWorkerProgramWorkoutResolver(activeProgram)` — `schedule` du programme **actif actuel** (`recapPeriodWorkerCompute.js`, `recapWorkerProgramWorkout.js`)
- `computeProgramDayCompletion28` : `activeProgram.schedule` courant (`recapUserAssessment.js:314-346`)
- `aggregateSessionLoadAlignment28` : résolveur live
- Calendrier sans snapshot : fallback live
- `isPlannedRestDay` visuel : programme courant + swaps, y compris dates passées
- `describeRestDay` aujourd’hui : programme actif courant

**Borné :**

- P35 / adhérence / Q03 / APE : snapshots + journal ; live hors dénominateur
- Completion enrichment `alignWithCalendar: true` : snapshot d’abord

**Conséquence P09 :** une partie des lectures Récap 28 j et le worker peuvent encore interpréter le passé avec le programme actuel. Limite à documenter **avant** toute résolution rétroactive massive des repos.

---

## 4. Identité de séance et reports

Pas d’appariement « séance prévue A/B/C ↔ séance réalisée » par composition.  
Pas de statut `postponed` dans P3.3/P3.4/Q03.  
Un report réel aujourd’hui = souvent override + éventuellement swap, sans obligation historique dédiée.

---

## 5. Conclusion

Un historique de plan **existe** (P3.3/P3.4) et doit être réutilisé (P11).  
Il n’est **pas** encore la source unique de toutes les analyses.  
Il ne porte **pas** les justifications utilisateur.  
Toute résolution rétroactive des repos doit s’abstenir hors snapshots / journal fiables.
