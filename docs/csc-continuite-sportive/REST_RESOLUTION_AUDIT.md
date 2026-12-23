# REST_RESOLUTION_AUDIT — Résolution des jours de repos

**Date :** 2026-12-23

---

## 1. Définitions coexistantes

| Notion | Source | Persistée ? | Consommée par |
|---|---|---|---|
| Jour de repos du programme | `restConfig.restDay` ou inférence | Dans le programme | UI, `getEffectiveRestDayForDate` |
| Repos effectif d’une date | programme + `restDaySwaps[programId][weekKey]` | Swap oui ; jour effectif calculé | Calendrier, `describeRestDay` |
| Snapshot mensuel `plannedRestDates` | programme + swaps à la 1ʳᵉ vue année | `calendarMonthPlanSnapshots` | Highlights mois |
| Snapshot jour `plannedRest` | capture P3.3 | `calendarDayPlanSnapshots` | P35, Q03, P7, adhérence |
| Justification `repos` | saisie utilisateur | `dayJustifications` | Streak, enrichment, stats |

Ces notions **ne sont pas équivalentes**.

---

## 2. Algorithmes existants

### 2.1 Inférence du jour de repos

`inferRestDayFromSchedule` : premier jour sans exercices, sinon `jeudi` (`restDayUtils.js:10-18`).  
`normalizeProgramRestConfig` à l’init (`WorkoutContext.jsx:2329-2336`).

### 2.2 Semaine

`getWeekStartKey` : lundi (`restDayUtils.js:35-42`).

### 2.3 Swap

Déclencheur : sauvegarde Today si aujourd’hui = repos effectif et override d’un seul jour (`TodayTab.jsx:502-537`).  
Confirmation `window.confirm` sauf préférence.  
Effet : écrit `restDaySwaps` ; **supprime** une justification `repos` du jour d’entraînement ; **ne crée pas** de justification sur le nouveau repos.

### 2.4 Affichage calendrier

`isPlannedRestDay` = variante sport et nom du jour = repos effectif **du programme courant** (`CalendarHeatmap.jsx:1518-1522`).  
Pour une date passée, le visuel peut donc suivre le programme **actuel**, sauf autre couche snapshot.

### 2.5 Analyses

- Streak : justification `repos` seulement. Un jeudi planifié non justifié **casse** la série.  
- P35 : `plannedRest` du snapshot.  
- `describeRestDay` : aujourd’hui + programme + swap, pas la justification.  
- Enrichment `restDays` : justifications `repos`.

---

## 3. Clôture de journée / semaine / cycle

**Aucun** traitement de clôture de semaine n’écrit de justification `repos`.  
**Aucun** rattrapage automatique des semaines passées pour les justifications.

P3.3 réconcilie les **snapshots de plan** à l’ouverture du calendrier, lookback 14 jours. Ce n’est pas une résolution de justification.

Si l’application reste fermée plusieurs semaines : pas de cron ; rattrapage plan partiel à l’ouverture ; justifications inchangées.

---

## 4. Cas de référence du cadrage (§18)

| Cas | Comportement actuel démontré par le code |
|---|---|
| R01 semaine conforme | Repos jeudi **affiché** si programme le dit. Pas de justification auto. Streak cassé sauf saisie `repos`. P35 peut marquer `planned_rest` si snapshot. |
| R02 repos déplacé au mercredi | Possible via swap **si** l’utilisateur s’entraîne le jour de repos et confirme. Pas d’alignement ABC automatique. Risque de lire C comme manquée si les analyses comparent date à date sans swap. |
| R03 repos en fin de semaine | Swap possible ; pas d’analyse des 6 jours consécutifs comme fait distinct. |
| R04 deux jours vides | P35 conserve l’inconnu si plan non démontré. Pas de choix auto « premier vide = repos ». Ambiguïté **conservée par abstention**, pas par UI de régularisation. |
| R05 maladie pendant repos prévu | Deux couches possibles, **non fusionnées**. Double lecture possible selon le moteur. |
| R06 séance ajoutée après repos | Justification peut rester (strip non branché). Snapshot / analyses à recalculer selon caches. |
| R07 report au cycle suivant | Flags `dailyVariations.postponed*` lus par P7 seulement. Pas d’appariement de cycle. |

---

## 5. Reconnaissance visuelle vs résolution historique

Le calendrier **reconnaît visuellement** un repos planifié.  
Les analyses « repos » historiques utiles au streak / Snapshot exigent une **justification persistée**.  
P35 exige un **snapshot de plan** comparable.

La fonctionnalité « reconnaissance automatique des repos » **existe comme affichage et comme plan**, **pas** comme justification historique fiable.

---

## 6. Dépendance à l’ouverture de l’app

Oui pour la capture P3.3.  
Non pour les justifications (rien ne s’exécute).  
Le swap dépend d’une sauvegarde Today le jour du repos.

---

## 7. Tests

P3.3 / P3.4 / P3.5 / Q03 / `describeRestDay` : tests unitaires présents.  
`applyWeeklyRestDaySwap`, `restDayUtils`, clôture de semaine : **pas de tests** trouvés.
