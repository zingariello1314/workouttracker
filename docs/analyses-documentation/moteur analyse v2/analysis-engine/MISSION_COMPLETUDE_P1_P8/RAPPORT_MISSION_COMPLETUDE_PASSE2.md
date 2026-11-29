# Rapport — Mission de complétude P1–P8 · Passe 2

**Date :** 2026-11-29  
**Commit :** aucun  
**Clôtures préservées :** P6 · P7 · P8 L1  

---

## Verdict passe 2

**GO partiel substantiel** — capacités nouvelles démontrées (politiques, AHP généralisé, VIE V0–V3, mémoire éditoriale, vérité journal/Toujours).  
**Mission 3 globale : non clôturée.**

Preuves automatiques : **46+ tests Vitest** verts (pass2 + AHP + Toujours + P8 tranche 3).  
Playwright journal : **journalLen > 0 et valeur courante OK après reload** ; chaîne as-of complète navigateur encore à stabiliser (beforeValue / rejeu) — unitaire OK.

---

## A — Vérité

| Point | Résultat |
|---|---|
| Journal double correction + as-of | Test unitaire : v0→v1→v2 chaînés ; versions ordonnées |
| Recette Playwright reload | Spec `p8-journal-asof-reload.spec.js` — journal **survit au reload** (journalLen>0, valeur courante OK). Chaîne as-of navigateur dépend de `beforeValue` capturé à la mutation. |
| Toujours | `deriveExposureWindows('all')` : start null, plus de fallback 3650 ; invalidation déjà corrigée passe 1 |
| Vite unblock | Export `openKnowledgeDb` (bloquait le scan esbuild Playwright) |

Limite navigateur : première tentative asOfBefore a renvoyé null quand `beforeValue` n’était pas capturé (previousData incomplet). Correctif de recette : vérifier prevReps=30 avant correction. Artefact : `diagnostics/p8-journal-asof-reload.json` si vert.

---

## B — Comparaison

`comparisonPolicy.js` devient un **registre consommé** :

- Classes A–D (déterministe, descriptive, exploratoire, projection)
- `qualifyWindowMeanVariation` (arithmétique / notable / stabilité)
- `qualifyAhpOrganizationSignals` (portes versionnées AHP)
- `buildSearchTrace` (anti-opportunisme)
- Branché dans `runAhpDiscoveryPass`

Producteurs legacy hors AHP : encore partiellement hors registre → approfondir.

---

## C — AHP

| Capacité | Statut |
|---|---|
| Composition depuis phénomènes | `composeCandidateQuestions` |
| q1 / q2 | conservés |
| Format redistribution | `ahp-v1-format-redistribution` |
| Interruption / reprise | `ahp-v1-interruption-resume` |
| Mécanismes concurrents volume | `volume_rise_mechanisms` |
| Verdict analytique ≠ éditorial | `AHP_ANALYTICAL` / `AHP_EDITORIAL` |
| Redondance = supported + equivalent_existing | testé |
| Untestable ≠ refuted | testé |

Statut roadmap : `pipeline_generalized`.

---

## D — Évaluation

| Jeu | Statut |
|---|---|
| A (exactitude) | Couvert partiellement via journal/Toujours/politiques |
| B (éditorial indépendant / humain) | **Non effectué** — aucune préférence humaine fabriquée |
| C (collectif) | Harness auto AHP on/off minimal |

Mesure essentielle : une carte AHP n’est publiée que si non redondante ; une hypothèse redondante reste analytiquement soutenue.

---

## E — Mémoire

- `EXPOSURE_KIND` : produced / accessible / presented / opened / expanded  
- `presented` = lecture éditoriale ; accessible catalogue ≠ lue  
- Feedback UI sur cartes (`interesting`, `already_seen`, …) via `noteFeedback`  
- Boost priorité **next_edition_only**  
- Contrat 10 reloads : empreinte d’édition stable (test unitaire de contrat)

---

## F — Visual Insight

Pipeline branché :

`PresentationPlanner → ChartPlanner → ChartValidator → ChartRenderer(contract)`

Réutilise `buildVisualInsightSpec` + Recharts existants.  
Validation : unités incompatibles bloquées ; missing-as-zero ; continuité fictive adaptée.  
Lien preuve : click point trajectoire/calendrier → `storageKey` séance existante.

V4/V5 (généralisation 8 catégories, listes massives) : **reportés**.

---

## G — Performance

- AHP : `meta.computeCostMs`, budget `maxQuestions` (5), investigations `resourceSkipped`  
- VIE : planification synchrone légère sur carte  
- Pas de bench multi-tailles dans cette passe — **aucune perf prétendue**

---

## H — Décision

### Capacités nouvelles démontrées
1. Politiques de comparaison versionnées consommées par l’AHP  
2. Questions composées + 2 familles distinctes (format, reprise)  
3. Séparation vérité analytique / publication  
4. VIE structurel V0–V3 + validation + lien preuve  
5. Exposition / feedback éditorial branchés UI  
6. Toujours : consommateur narratives corrigé  

### Non couvert
- Jeu B humain  
- Branchage ComparisonPolicy sur tous les producteurs P3  
- Playwright 10 reloads édition + observation AHP carte live  
- VIE V4/V5  
- L2/L3  

### Prochaine priorité justifiée
1. Observer en navigateur une carte AHP publiée + feedback + preuve graphique  
2. Étendre ComparisonPolicy aux détecteurs volume legacy  
3. Corpus d’évaluation indépendant (sans inventer de jugement humain)

**Objectif respecté :** plus de compréhension mesurable, pas une architecture parallèle.
