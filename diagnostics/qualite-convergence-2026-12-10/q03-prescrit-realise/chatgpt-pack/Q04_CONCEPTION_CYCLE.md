# Q04 — Conception (pas d’implémentation)

## Objectif

Relier les occurrences d’un même mouvement dans le cycle `A – B – C – repos – A – B – C` (ex. Hyperextension lundi/vendredi) **sans** fusionner les storage ids ni inventer une trajectoire unique par nom.

## Données déjà disponibles

| Besoin | Mécanisme existant | Fichier |
|---|---|---|
| Répétition du mouvement multi-créneaux | `relateExerciseIdentities` / SAME_DISPLAY_NAME ≠ SAME_EXERCISE | `recapEditorialIdentity.js` |
| Composition parallèle | `applyParallelTrajectoryComposition` + `assessHabitualLevelAcrossSlots` | `parallelTrajectoryComposition.js` |
| Structure de cycle / familles | `buildProgramSessionGraph`, `extractSessionTemplates`, `disc_session_family_structure` | `structuralProgramDiscoveries.js` |
| Prescriptions par créneau | schedule dayKey + snapshots | programme + P33 |
| Niveau habituel / exception | habitual modal + exceptions | parallèle 2C |
| Différence de réalisation due au programme | Q03 A–H **si** plans figés | adhérence |
| Ne pas inventer une transformation durable | `exceptions_as_durable_trend` semantic check | `semanticSportingChecks` |

## Ce que Q04 n’est pas

Une nouvelle variante de regroupement par nom. Les parallèles 2C restent l’autorité d’occurrence.

## Conception proposée (phase suivante)

1. Graphe de cycle : dayKey → template → storage ids prescrits (programme daté via Q03/P34).  
2. Arête « même mouvement / créneaux distincts » seulement si identité display + ids distincts (déjà parallèle).  
3. Explication d’écart : d’abord **différence de prescription** (Q03), ensuite réalisation, ensuite exception ponctuelle.  
4. Transformation durable : uniquement si multi-séances + même créneau + plans stables (réutiliser stances trajectory existantes).

## Prérequis

Q03 admissible sur populations à snapshots (sinon Q04 ne peut pas expliquer un écart par le programme).

## Statut conception

**Partielle** — mécanismes présents ; orchestration cycle×prescription×réalisation non branchée comme lecture Q04 dédiée.
