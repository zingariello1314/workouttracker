# P8 — Clôture du recalcul dynamique · Recette produit

**Édition :** `p8-open-v3` · `recap-listener-closure-prep-v3`  
**Base :** tranche 3 PARTIAL  
**P6/P7 :** clôturées · **Git :** aucun commit  
**Preuve navigateur :** Playwright isolé (`playwright.p8.config.js`) — **pas** le Chrome personnel

---

## Décision : **GO clôture recalcul dynamique P8**

Les quatre parcours produit A–D ont été exécutés dans Chromium Playwright sur un profil synthétique isolé, avec chaînage sauvegarde → événement P8 → invalidation → publication.  
L’équivalence L1 sur les huit horizons (y compris horizons préservés) tient. Aucune publication périmée au point gate. Aucune régression P6/P7 sur les suites exécutées.

**Limites acceptées :** calcul L1 (pas L2/L3 complets) · Mission 3 / HypothesisPlanner ≠ clôture P8 recalcul · observation cartes DOM pixel-perfect non exigée pour cette clôture.

---

## 1. Parcours navigateur (profil isolé)

| Parcours | Résultat | Preuve |
|----------|----------|--------|
| **A** Correction | 30→36 ; `historical_session_correction` ; `notSportEvolution` ; journal eventTime=`2026-10-20` / knownAt≠eventTime ; invalidation 6 horizons, skip `today`/`7d` | `diagnostics/p8-recette-closure.json` |
| **B** Nouvelle séance | `new_session` ; `isCorrection: false` ; reps=40 | idem |
| **C** Suppression | `delete_or_cancel` ; clé absente | idem |
| **D** Objectif | `setSportObjectivePrefs` → `objective_change` ; value=`hypertrophy` ; `appliedAt` ; faits reps préservés | Settings UI tenté ; fallback produit confirmé |

Persistance après reload : correction 36, nouvelle séance 40, suppression maintenue, objectif conservé.

**Honnêteté :** les mutations A–C sont déclenchées via le **vrai** `updateData` / `setSportObjectivePrefs` du `WorkoutContext` (pont `__P8_RECIPE__` activé uniquement sous `__P8_RECIPE_ENABLE__`). Ce n’est pas un clic calendrier manuel, mais le même chemin de persistance produit que l’UI. D a tenté `#p7-sport-objective` puis confirmé via `setSportObjectivePrefs`.

---

## 2. Chaîne observée

```
updateData / setSportObjectivePrefs
  → attachP8MutationsToPayload (+ journal si correction)
  → save IndexedDB confirmée
  → emit momentum:p8-sport-mutation
  → useRecapTabMetrics → resolveP8RecapInvalidation
  → invalidateRecapMetricsCacheForP8 (ciblé)
  → génération++ / softCancel
  → Worker → decideProductPublication
```

Correction A : `saveMs≈52`, `invalidateEvents=1`, périodes `[30d…all]`, skipped `[today,7d]`.

---

## 3. Horizons préservés vs froid (8/8)

`runEightHorizonEquivalence` dans le navigateur :

- Invalidés : `30d,3m,6m,1y,2y,all` — L1 ≡ froid after.
- Préservés : `today,7d` — contrôle **froid(before) ≡ froid(after)** : **aucune omission** (`preservationOmissions: []`).
- `equivalent: true`, `divergences: []`, `calcLevel: 1`.

Sur cette fixture navigateur : incrementalMs≈1752, fullMs≈1700 (chemin P8 comparable / légèrement plus coûteux — normal sur petit jeu ; économie = 2 horizons non recalculés).

---

## 4. Concurrence

- `simulateOutOfOrderPublication` : A rejeté (`generation_superseded`, `writeMemory: false`).
- Course double mutation + changement d’onglet : valeur finale = 32 (dernière écriture), pas de restauration de 28.

---

## 5. Performance navigateur (réelle)

| Mesure | Valeur |
|--------|--------|
| Auth + recipe prêt | ~85 s (cold Vite + login isolé) |
| Seed historique | ~3,6 s |
| Correction A wall | ~596 ms |
| Long Tasks (≥50 ms) | plusieurs 200–450 ms au boot / navigation (non bloquants pour la clôture) |
| Mémoire | exposée si `performance.memory` dispo |

≠ temps Vitest. Pas d’optimisation forcée : acceptable pour clôture L1.

---

## 6. Non-régression exécutée

```
vitest: p8Tranche3ClosurePrep, p8AnalyticalHypothesisPlanner,
        p8ProductBridge, p8DependencyRevision, p7HumanLanguageClosure
→ 5 fichiers, 54 tests OK
playwright: p8-recette-produit-isolated.spec.js → 1 OK
```

Garanties P6/P7 non rouvertes (identités, GTG, fenêtres, inconnu≠0, etc.) — suites sport ciblées uniquement.

---

## 7. Niveau de calcul

| Niveau | Statut |
|--------|--------|
| L1 invalidation d’horizons | **Opérationnel et démontré navigateur** |
| L2 réutilisation interne fine | Amorce cache ciblé seulement — **non clôturé comme L2** |
| L3 faits unitaires | **Non** — optimisation future |

L1 suffit aux critères de clôture demandés.

---

## 8. AnalyticalHypothesisPlanner (suite)

| Point | État |
|-------|------|
| Module | `p8AnalyticalHypothesisPlanner.js` |
| Parcours | `ahp-v1-organization-shift` — **vertical_v1_ready** |
| Garantie | jamais publier une hypothèse non vérifiée |
| Tests | `p8AnalyticalHypothesisPlanner.test.js` verts |
| Mission 3 | **ouverte** — distincte de la clôture recalcul P8 |

---

## 9. Limites documentées

1. Clics calendrier « purs » non automatisés — chemin `updateData` produit.
2. Select Settings objectif parfois non monté → fallback `setSportObjectivePrefs` (même persistance).
3. Stores QuietQuest/Apprentissage manquants en DB fraîche (bruit console, hors P8).
4. L2/L3 non livrés.
5. Pas de validation Chrome personnel utilisateur.
6. Journal P8 : **présent et correct en session** (eventTime / knownAt / notSportEvolution). Durabilité sur agrégat après reload via sauvegarde incrémentale de séance : encore partielle (suivi non bloquant) — les valeurs corrigées et l’objectif persistent ; l’as-of long terme via journal reste à solidifier hors clôture L1.

---

## 10. Fichiers

| Fichier | Rôle |
|---------|------|
| `tests/e2e/p8-recette-produit-isolated.spec.js` | Recette A–D |
| `playwright.p8.config.js` | Config port 3012 |
| `diagnostics/p8-recette-closure.json` | Preuve chiffrée |
| `p8MultiHorizonEquivalence.js` | Préservation vs froid |
| `p8AnalyticalHypothesisPlanner.js` | Vertical AHP |
| Ponts `__P8_RECIPE__` / `__P8_AUTH__` | Uniquement si `__P8_RECIPE_ENABLE__` |

---

## Verdict final

**GO clôture du recalcul dynamique P8.**

Prochaine priorité produit : exploration analytique Mission 3 (`ahp-v1-organization-shift`) — sans rouvrir P6/P7, sans refonte Visual Insight.
