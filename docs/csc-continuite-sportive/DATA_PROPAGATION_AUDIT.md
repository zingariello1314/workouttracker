# DATA_PROPAGATION_AUDIT — Recalculs, caches, invalidation

**Date :** 2026-12-23

---

## 1. Après création / modification / suppression

| Étape | Comportement | Preuve |
|---|---|---|
| Persistance | `updateData` → `saveToDB` ; modal attend `setDayJustification` | `JustificationModal.jsx:162` ; `useWorkoutJustifications.js` |
| Confirmation UI | succès après await ; pas de lecture IDB `reportOutcome` dans la modal | modal |
| Calendrier | `onSaved` vide `intensityCache` ; invalidation si `dayJustifications` change | `CalendarHeatmap.jsx:1205-1212`, `:7673` |
| Fingerprint analytics global | inclut justifs et swaps | `workoutAnalyticsRevision.js:80-81` |
| Cache Récap | clé `checkedVolumeFingerprint` **sans** justifs ni swaps | `useRecapTabMetrics.js:312-417`, `:531` |
| `snapshotRevisionOf` | reps, coches, poids, GTG, endurance, sommeil — **pas** justifs | `recapComputeScope.js:148-185` |
| Worker | `dataRevision: snapshotRevisionOf` | `useRecapTabMetrics.js` ~1465 |
| P8 | `setDayJustification` : émission P8 **non observée** dans le hook | hypothèse d’absence |

**Conséquence (preuve de code) :** justifier un jour sans changer coches/reps **peut laisser le bundle Récap en cache**. Les barres Snapshot de justifications resteraient périmées jusqu’à un autre changement. **Non rejoué en runtime.**

---

## 2. Concurrence

Sauvegardes sérialisées via `runSerializedSave` sauf certains chemins strict+sessionDay (`useWorkoutData.js:1597-1599`).  
Brouillon Today vs calendrier : overlay des justifications persistées.  
Deux onglets : non audité en runtime.

---

## 3. États obsolètes possibles

- Récap après justification seule  
- Visuel repos planifié basé sur programme actuel  
- P3.4 sans swap  
- `cleanJustifications` mémoire vs IDB brut jusqu’au prochain save  

---

## 4. Sync

Cloud optionnel. Merge par date, cloud gagne.  
API Today distante : code d’écrasement, pas d’appelant prod indexé.

---

## 5. Cible

Réutiliser `fingerprintWorkoutAnalytics` (déjà juste) pour le Récap.  
Invalider après confirmation IDB.  
Recalcul ciblé : jour, semaine, fenêtres contenant la date, streak.
