# RAPPORT — Livraison 1C — Preuves produit

**Date :** 9 décembre 2026  
**Édition :** `human-language-closure-v5.2` / `p8-open-v3` (inchangées)  
**État initial :** Livraison 1 PARTIAL · Livraison 1B PARTIAL · Mission 3 ouverte  
**Verdict :** **PARTIAL**  
**Commit Git :** aucun  
**Mission 3 globale :** **non clôturée**

Artefacts :
- `diagnostics/l1c-prevu-realise-ui-report.json`
- `diagnostics/l1c-playwright-results.json`
- `diagnostics/l1c-01-today-before.png` … `l1c-06-sets-12.png`
- `diagnostics/livraison1c-fixture-export.json`

---

## 1. Édition et modules réellement modifiés

Acquis L1/L1B conservés (`assertionScope`, `KINSHIP_CONFIDENCE`, gap≠span≠seuil, `ahpStructuralFacts`, `resistance_same_format`, faits volume-constant, budget AHP + `resourceSkipped`, snapshots Rx → P6, inspection `momentum.inspection.v1.1`, non-régression P6/P7/P8). Aucune nouvelle couche analytique, pas d’élargissement `sk.*`.

| Fichier | Rôle |
|---|---|
| `WorkoutContext.jsx` | Pont `__P8_RECIPE__` : `setPrograms` / `setActiveProgram` / `persistProgramsPartial` / `activateProgram` / `saveExerciseChanges` (Today lit l’état programme, pas le blob `updateData`) |
| `TodayTab.jsx` | `data-testid="today-session-save-{kind}"` sur barre Enregistrer |
| `ExerciseSetDetailPanel.jsx` | `data-testid` open/panel/reps (déjà en place) |
| `parallelTrajectoryComposition.js` | `countMondayFridayCyclePairs` — 3 paires lun–ven + lundi 30 non apparié ; prose programme-centrée |
| `tests/e2e/l1c-prevu-realise-ui.spec.js` | Parcours UI isolé 4×15 → 4×10 → reload → calendrier → récap → export → 4×12 → P8 |
| `playwright.l1c.config.js` | Config port 3013, profil isolé |
| `__tests__/livraison1cPreuvesProduit.test.js` | Fixtures Hyper Nov A/B + collectif 9 mouvements + AHP éditorial + export |

---

## 2. Tests navigateur exécutés

### Spec Playwright — **PASSÉ** (2 exécutions OK après correctifs)

`npx playwright test --config=playwright.l1c.config.js`

Profil synthétique isolé (`l1c_*`, IndexedDB local, **pas** Chrome personnel).

| Étape | Résultat |
|---|---|
| Fixture programme 4×15 sur jour calendaire | OK — `activeProgramId: l1c_prog` |
| Coche UI (`#today-ex-check-{numericId}`) | OK — `checkedViaUi: true` |
| Saisie séries UI 10/10/10/10 | OK |
| Bouton **Enregistrer** (`today-session-save-exercises`) | OK — brouillon → persistance |
| `reps` / sets persistés | **40** / `[10,10,10,10]`, inference `manual`, Rx `4×15` |
| Reload | **40** / `10/10/10/10` |
| Calendrier | mention **40** (`mentions40: true`) ; libellé Curl non toujours dans le texte brut extrait |
| Récap | `reps=40`, `setSum=40` (pas 60) |
| Export produit (`prepareSportExportBundle`) | `reps=40`, schema `2.0`, journal présent |
| Correction UI → 4×12 | **48** / `[12,12,12,12]` |
| P8 | 1 événement mutation + `generation_superseded` / `render_committed` sur Recap |
| Isolation | `foreignKeys: []` |

Captures : `diagnostics/l1c-01-today-before.png` … `l1c-06-sets-12.png`.  
Rapport brut : `diagnostics/l1c-prevu-realise-ui-report.json`.

**Verdict UI :** `UI_PATH_OK` (dernière run sans fallback coche).

### Blocages techniques rencontrés puis levés

1. `updateData({ activeProgram: 'id' })` **ne active pas** Today — besoin de `setActiveProgram(objet)` + `persistProgramsPartial`.
2. IDs Today = hash numérique (`convertToStableNumericId`) — clé `2026-12-09_1584913206`.
3. Séries détaillées écrivent un **brouillon** ; sans clic **Enregistrer**, `getDataSnapshot` reste à 0.
4. Cliquer le nom d’exercice peut suppress — coche via checkbox dédiée uniquement.

---

## 3–5. Valeurs prévues / réalisées / P8

| Moment | Prescrit | Réalisé | Sets |
|---|---|---|---|
| Après saisie | 4×15 (=60) | **40** | 10×4 |
| Après reload | 4×15 | **40** | 10×4 |
| Après correction | 4×15 | **48** | 12×4 |

P8 après correction : invalidation/republication observée (`generation_superseded` + commit Recap). Pas de mutation d’un autre profil.

---

## 6–7. Hyperextension A/B (textes produits)

Calendrier fidèle : ven 6/13/20/27 + lun 9/16/23/30 nov 2026 ; analyse au 2026-12-02.  
Ven = 192 · Lun = 168 (48+48+24+48). Rx commune `4×12`.

**Paires :** Mon9–Fri13, Mon16–Fri20, Mon23–Fri27 (3) ; **lun 30 non apparié** ; ven 6 sans lundi amont dans la fenêtre.

### A — écourtée documentée (texte réel)

> **Titre :** Hyperextension : régularité de programme préservée malgré une séance écourtée  
> **Corps :** … 168 et 192 … prescription commune 4×12 … Trois paires lundi–vendredi entièrement observées. Le lundi 2026-11-30 n’est pas apparié … séance du 2026-11-23 documentée comme écourtée (24 contre 48) …

### B — 24 reps sans cause (texte réel)

> **Titre :** Hyperextension : réalisation proche sur deux créneaux, un écart ponctuel non expliqué  
> **Corps :** … aucune justification n’est disponible — on ne peut pas affirmer une séance volontairement écourtée, ni en déduire une baisse de capacité …

Détails + `weekdayPairs` : `diagnostics/livraison1c-fixture-export.json`.

---

## 8. Collectif représentatif

Neuf mouvements (épaules / dos / pecs / bras), retour 11 nov, autre créneau 8 nov, confirmations 18 nov + 2 déc, gap participant 28, span 0, seuil 14 **en inspection seulement**.

Texte produit (extrait) : réinstallation collective autour du 2026-11-11, noms listés, familles musculaires, interruption ≠ absence générale (occurrences 8 nov), confirmations ultérieures — sans jargon « seuil de regroupement » en L1.

---

## 9. AHP dans l’interface

| Cas | Preuve |
|---|---|
| Format volume-constant (5×20 → 4×25) | **Unitaire** : verdict analytique + `editorialDecision` explicites (`livraison1cPreuvesProduit`) |
| Résistance / curl marteau dans le navigateur | **Non exécuté** en parcours navigateur dédié cette livraison |
| Abstention séries reconstruites | Non rejoué UI |

La publication pipeline AHP reste celle de L1B ; le rendu carte + inspection v1.1 dans le browser n’a pas été re-démontré ici (priorité E2E prévu/réalisé).

---

## 10. Huit horizons

**Non exécuté** en campagne navigateur dédiée. Le parcours E2E a touché Recap (horizon `today`) avec republication P8 après correction. Pas de preuve des 8 vues + assertionScope UI.

---

## 11. Qualité conclusions secondaires

**Non exécutée** sur profil utilisateur personnel (lecture seule) ni campagne exhaustive post-correctifs. Les fixtures Hyper/collectif/AHP valident la qualité des cartes de référence, pas le catalogue secondaire des 60 conclusions.

---

## 12. Inspection ↔ texte affiché

- Collectif : seuil 14 dans `serializeConclusion` / inspection ; corps sans « seuil de regroupement ».
- Hyper : séries, Rx, paires et écarts dans `sessionAnalysis` / inspection ; prose centrée régularité / écarts.
- E2E : sets `manual` alignés sur `reps` persistés.

---

## 13. Régressions, perfs, limites

- P6/P7/P8 non rouverts.
- E2E ~3 min (Vite 3013 + parcours complet).
- Calendrier : valeur 40 visible ; distinction visuelle prescrit/réalisé non assertée pixel-perfect.
- Backup 30 nov **absent** du dépôt Cursor — chantier §8 non engagé (conditionné).
- Export inspection Hyper/collectif historiques utilisateur non fournis — pas de comparaison avant/après réelle.

---

## 14. Tests exécutés / échoués / non exécutés

| Item | Statut |
|---|---|
| Playwright L1C prévu/réalisé UI | **PASS** |
| Vitest `livraison1cPreuvesProduit` (5) | **PASS** |
| AHP UI navigateur (3 cas) | Non exécuté |
| Campagne 8 horizons UI | Non exécuté |
| Qualité secondaires profil | Non exécuté |
| Rejeu backup 30 nov | Non exécuté (fichier absent) |

---

## 15. Verdict

**PARTIAL**

Critère principal partiellement rempli :
- Preuve produit E2E prévu/réalisé **démontrée** (UI, persistance, export, correction, P8, isolation).
- Fixtures Hyper Nov + collectif représentatives **avec textes produits**.
- AHP UI, 8 horizons UI, secondaires et backup restent ouverts.

Mission 3 globale : **toujours ouverte**.

---

## 16. Prochaine action strictement nécessaire

1. Parcours Playwright isolé **AHP** (curl 7→8 kg, pompes volume-constant, abstention) : ouvrir carte publiée + inspection v1.1 + effet correction.  
2. Puis campagne **huit horizons** sur le même profil de test.  
3. Si le backup du 30 novembre est fourni : rejeu lecture seule Bent-Arm 40/60.

Ne pas élargir le référentiel ni fermer Mission 3 avant ces preuves navigateur.
