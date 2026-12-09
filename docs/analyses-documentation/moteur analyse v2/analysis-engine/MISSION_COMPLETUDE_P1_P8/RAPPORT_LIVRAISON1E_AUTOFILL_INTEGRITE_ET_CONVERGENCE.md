# RAPPORT — Livraison 1E — Autofill, intégrité des séries, convergence

**Date :** 9 décembre 2026  
**Référence L1D :** `RAPPORT_LIVRAISON1D_INTEGRITE_QUALITE_PRODUIT.md`  
**Backup sportif :** `diagnostics/l1e-backup-2026-12-09-ro/momentum-sport-backup-2026-12-09.json` (export ~00:27)  
**Audit P6 archive :** `diagnostics/l1d-audit-2026-12-09-ro/` (assemblé 00:08) — **snapshots distincts**  
**URL produit :** `http://localhost:3001` (pas `127.0.0.1`)  
**Playwright isolé :** `http://localhost:3015` (`VITE_AUTH_MODE=local`)  
**Verdict :** **PARTIAL**  
**Commit Git :** aucun  
**Mission 3 :** **ouverte**

---

## 1. Cause exacte des divergences reproduites

### Cause démontrée (chemin Aujourd’hui)

1. **Coche** (`TodayTab.applyExerciseCheck`) : autofill `reps=48` **et** `exerciseSetLogs` via `buildSetLogFromPrescription` → `inference.method=prescription`, 4×12.
2. **Édition du total seul** (`updateLocalReps` → `writeExerciseDraftCell`) : mettait à jour **uniquement** `reps`, **sans** toucher `exerciseSetLogs`.
3. Résultat type Hyperextension 7 déc. : `reps=24` + séries `12/12/12/12` (`prescription`, `actualTotal=48`).

Ce n’est **pas** résolu par « forcer reps = somme des séries » : cela écraserait une réalisation correcte avec un autofill.

### Cause UI associée

`ExerciseSetDetailPanel` forçait `setCount` = prescription (`inferDefaultSetCount`) : pad / slice à 4 séries, **aucun retrait** de série → impossible de valider proprement 2×12.

### Calendrier (code, pas encore E2E 1E)

`CalendarHeatmap.handleSave` / `handleUpdateExerciseRepsFromCalendar` appellent `syncExerciseSetLogTotalReps`.  
Avant L1E, ce sync **inventait** une redistribution prescription.  
Après L1E : même contrat que Today (`reconcileRepsTotalEdit`) — total validé gagne ; autofill contradictoire **retiré**, pas écrasé sur le total.

---

## 2–4. Carte des parcours et contrat

| Étape | Aujourd’hui | Calendrier |
|---|---|---|
| Autofill | Coche → prescription log + reps | Formulaire / sync à la sauvegarde |
| Édition séries | `ExerciseSetDetailPanel` → `applyExerciseSetLog` (manual) | Principalement total (`repsData`) |
| Persistance | Brouillon `useWorkoutExercises` → `saveExerciseChanges` (`today-session-save-exercises`) | `updateData` strict dans `handleSave` |
| Commun | `WorkoutContext.updateData`, `exerciseSetLogs`, `reps` | Idem |
| Divergent | Panel séries + brouillon séance | Formulaire entrée jour + sync totaux |

### Contrat définitif (code)

| Notion | Règle |
|---|---|
| Autofill | Proposition (`prescription` / `habit` / …) — pas une réalisation validée |
| Réalisation totale | Dernière saisie validée de `reps` |
| Réalisation structurée | Uniquement `inference.method=manual` (panel séries) |
| Total-only | Pas d’invention 2×12 ; si autofill diverge → **strip** du log |
| Manual + total | Redistribution proportionnelle (conserve le nombre de séries) |
| Historique 76 | Classification seule — **pas** de migration destructive |

API : `reconcileRepsTotalEdit`, `classifyRepsSetLogConsistency`, `syncExerciseSetLogTotalReps` délègue au reconcile.

---

## 5. Avant / après

| Surface | Avant | Après |
|---|---|---|
| Today total edit | Autofill 4×12 reste si reps→24 | Autofill retiré ; reps=24 ; structure non documentée |
| Today panel 4→2 séries | Impossible (pad prescription) | Retirer / ajouter ; `manual` ; reps=somme |
| Calendar sync total | Redistribue prescription | Même contrat reconcile |

---

## 6–9. Playwright Today / Calendrier / croisé / export

### Scénario A — Aujourd’hui (exécuté, PASS)

Artefact : `diagnostics/l1e-autofill-today-ui-report.json`

| Étape | Résultat |
|---|---|
| Autofill après coche | reps=48, 4×12, `prescription` |
| Après retrait 2 séries | reps=24, [12,12], `manual` |
| Après Enregistrer | source=`persisted`, 24 / 2×12 / manual |
| Après reload | 24 / 2×12 / manual |

Config : `playwright.l1e.config.js` · test : `tests/e2e/l1e-autofill-integrity-ui.spec.js`

### Scénarios B–H Calendrier / croisé / incomplets

**Non exécutés** dans cette passe (Priorité A + contrat code d’abord).

---

## 10. P8 après modification

Non rejoué en 1E (reste ouvert depuis 1D : `render_committed` ≠ republication terminée).

---

## 11–14. Les 76 divergences + cas nommés

Backup 00:27 : **645** comparables, **76** discordances (chiffres confirmés).

| Cause classifiée | n |
|---|---:|
| `unlabeled_sets_below_reps` | 26 |
| `prescription_sets_below_reps_total` | 21 |
| `autofill_prescription_retained_after_total_edit` | 15 |
| `unlabeled_sets_above_reps` | 10 |
| `habit_sets_below_reps_total` | 3 |
| `fatigue_fallback_mismatch` | 1 |

Artefacts : `diagnostics/l1e-76-divergences.json`, `diagnostics/l1e-76-classification.json`

### Hyperextension 7 déc. (`703294235`)

- `reps=24` (confirmé utilisateur)  
- Séries 4×12 prescription, sum=48  
- Classe : **`autofill_prescription_retained_after_total_edit`**  
- **Ne pas** aligner 24 → 48. Mécanisme nouveau : strip autofill à l’édition du total.

### 30 nov. (même ID)

- `reps=48`, séries habit 2×12=24  
- Classe : **`habit_sets_below_reps_total`**  
- **UNRESOLVED_AS_OF** sur la vérité historique (24 vs 48).

### Bent-Arm

**UNRESOLVED_AS_OF** conservé (`prescription` ≠ preuve d’absence de modification utilisateur).

---

## 15–16. Réassemblage P6 + jeux A/B/C

**Non exécuté.** Archive 00:08 intacte ; integrity archive toujours en échec sur la divergence L1D tant que non réassemblée.  
Correctifs producteurs L1D/L1E **ne remplacent pas** un rejeu des 703 cartes.

Jeux live A/B/C : **non rejoués** sur nouvel état.

---

## 17–18. AHP navigateur + huit horizons

Restent ouverts (1D) : `cardCount=0`, inspecteur non ouvert, compteurs/fingerprint absents, fallback période.  
Non repris en preuve 1E.

---

## 19. Textes complets liés aux correctifs séries

Pas de carte analytique réécrite ici. Comportement données :

- Autofill : « 4×12 / 48 / prescription »  
- Après validation utilisateur 2×12 : **reps=24**, séries **12+12**, **manual** (voir rapport UI).

---

## 20. Tests

| Test | Statut |
|---|---|
| `livraison1eAutofillIntegrity` | PASS |
| `exerciseSetLogUtils` / `correctionsAnalysesUx` (contrat L1E) | PASS |
| Playwright Today scénario A | **PASS** |
| Playwright Calendrier B–H | Non exécuté |
| Réassemblage audit 703 + jeux A/B/C | Non exécuté |
| AHP inspectable / P8 DOM / 8 horizons compteurs | Non exécuté |

---

## 21. Performance / non-régression

- Validation au point d’édition / sauvegarde (`reconcileRepsTotalEdit`) — pas de recalcul à chaque frappe hors panel.
- Autofill conservé à la coche.
- Identités de stockage intactes.
- Aucune migration de masse des 76.

---

## 22. Limites restantes

1. E2E Calendrier + croisé Today↔Calendrier.  
2. Réassemblage audit P6 + integrity=true + jeux C.  
3. AHP carte ouverte + inspection kg/load.  
4. P8 republication `ready` + fingerprint.  
5. Huit horizons avec compteurs/édition.  
6. Cas historiques UNRESOLVED (30 nov., Bent-Arm).

---

## 23. Verdict

**PARTIAL**

**Prouvé :** cause racine des écarts autofill/total ; contrat non destructif ; UI retrait de séries ; Playwright Today 4×12→2×12 persisté après reload ; classification des 76 sans réécriture.

**Non prouvé :** Calendrier E2E, convergence audit 703, AHP/P8/horizons publication réelle.

---

## 24. Conditions Mission 3

1. Terminer recettes B–H (Calendrier + croisé).  
2. Réassembler l’audit sur LIVE_INPUTS / backup cohérent → integrity OK + jeux A/B/C.  
3. Démontrer AHP + P8 + 8 horizons avec preuves DOM (pas seulement `ready`).  
4. Conserver UNRESOLVED_AS_OF où l’historique ne tranche pas.  
5. Recette indépendante prévue par la spécification — toujours requise pour clôturer Mission 3.
