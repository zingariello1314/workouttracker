# R021 — Fidélité Scene Studio, Smart Guides, calendrier extensible, portes métier

**Révision :** Atmosphere Lab · R021  
**Date :** 2026-12-12  
**A3 :** ouverte (NO-GO global)  
**A4 :** expérimentale seulement  
**Commits :** aucun

Export : `proof/r021_diagnostic_export.json`  
Preuve Studio : `proof/r021_studio_faithful.png`

---

## Synthèse

| Lot | Résultat |
|---|---|
| A — Studio WYSIWYG + Guides | **Progrès réel** — viewport logique fidèle + magnétisme câblé |
| B — Calendrier 4/6/8 + marqueurs + PROG-05 | **Moteur/UI OK** ; divergence Aujourd’hui **documentée**, non clôturée |
| C — Chromium éphémère vertical | **Ouvert** — wipe perso toujours refusé ; parcours éphémère en cours / à finaliser |
| D — A4 + PERF-01 | **Partiel / non exécuté** |

Les acquis R020 (pistes intrinsèques, marqueurs non `none`, prescriptions typées) sont préservés.

---

## LOT A — Scene Studio

### A1 STUDIO-01 / STUDIO-02 — WYSIWYG

**Cause :** en édition, le canvas se rétractait (`right: studio-w`) → ResizeObserver des widgets voyait une autre boîte → autre disposition interne qu’en immersif.

**Correctif :**

- Aperçu **Fidèle** (défaut) : capture `logicalViewport` à l’ouverture, host + `transform: scale` uniforme.
- Aperçu **Responsive** : comportement volontaire de rétraction.
- Commandes : Fidèle / Responsive / Ajuster / 100 %.

**Mesure Chromium :**

- `data-studio-preview=faithful`
- host + logical présents
- `--atm-logical-w: 1406px`, `--atm-stage-scale ≈ 0.68`

### A2 GUIDE-01 / GUIDE-02 — Smart Guides

Module `smartGuides.js` branché sur le drag existant :

- Centres scène, bords, marges
- Alignement centres/bords widgets
- Magnétisme ~7 px visuels (converti selon largeur stage)
- **Alt** désactive
- Espacements égaux détectés (sans déplacer les voisins)

Tests unitaires : 4 pass.

### A3 — Interactions calendrier en édition

- Poignée `∷` pour drag
- `select` / contrôles internes ne démarrent plus le drag
- `monthCount` patché dans le brouillon scène (`onItemPropsChange`)

---

## LOT B — Calendrier & Aujourd’hui

### B1 CAL-29 — 4 / 6 / 8 mois

- `clampMonthCount` + candidats `grid-2|3|4`
- Options widget + Scene Studio
- Tests unitaires 4/6/8 : pas de suppression silencieuse

### B2 CAL-30 / CAL-31

- Zones séparées numéro / marqueurs (`max-height` bornée)
- Consultation en tiroir bas (overlay), limite hauteur

### B3 PROG-05 — divergence Sport / Atmosphere

**Observation vidéo :** Atmosphere `0/0` repos alors que Sport affiche Cycle 3+1 (9 exercices).  
Source : `C:\Users\zinga\Videos\Enregistrements d'écran\Enregistrement de l'écran 2026-12-12 224939.mp4`

**Premier point de divergence (agent R021) :**

1. Quand `auth_identity_missing` / `availability: auth_missing` → widgets « source indisponible » (pas un repos métier).
2. Quand contexte programme absent → `buildTodaySessionFromActiveProgram` refuse le fallback Cycle 3+1 admin → liste vide.
3. Sur session antérieure **authentifiée** (R020) : Atmosphere affichait bien `Programme Cycle 3+1 · 0/9` avec les 9 prescriptions — donc la divergence vidéo n’est pas « toujours vide », elle dépend de l’identité / contexte.

**Correctifs code :**

- `restDay` seulement si programme actif **et** exercices vides
- flag `contextMissing`
- UI compacte distincte « Programme non résolu » vs repos
- diagnostic `__ATM_SPORT_BUNDLE__` enrichi (`sessionProgress`, `sessionContextMissing`)

**Non démontré ici :** équivalence live + modif séries sans F5 (auth agent absente sur l’onglet de mesure finale).

---

## LOT C — Mutations

- Refus wipe profil personnel (agent) : **conservé** (correct).
- Preuve Playwright éphémère : `proof/r021_mutation_ephemeral.json` + `tests/e2e/atmosphere/r021-ephemeral-mutation.spec.js`.

### Résultats bruts (éphémère)

| Étape | Résultat |
|---|---|
| userDataDir temp | OK |
| wipe `atm-iso-r021` | OK |
| toggleCheck / setReps(8) / setWeight(20) | OK persisté |
| noteSessionXp (+10) | OK (math partagée ; provider QQ UI non monté) |
| reload Chromium + readBack | OK (`checked`, `reps=8`, `weight=20`) |
| Comparaison Sport UI produit | **Échec** — `sportProductUiNavigate` sans auth seedée (pas de bypass) |
| QuietQuest UI / moteur monté | **Échec** — premier appel `__QUIET_QUEST__` absent |

**Verdict LOT C :** mutations IDB isolées + reload = **GO partiel**. Parcours vertical jusqu’à Sport UI / QQ monté = **encore ouvert**.

---

## LOT D — A4 / garanties

| Item | État |
|---|---|
| U10 / UNLOCK-31 | Ouvert — pas de nouvelle capture comparative historique |
| Boot expérimental start→Atmosphere→unlock→accueil | Non rejoué bout-en-bout |
| PERF-01 30 min | **Non exécuté** |
| Campagne WebSocket négative | Ouverte |

---

## Registre (nouveaux)

| ID | Statut |
|---|---|
| STUDIO-01 | mitigé partiel |
| STUDIO-02 | mitigé partiel |
| GUIDE-01 | mitigé partiel |
| GUIDE-02 | mitigé partiel |
| CAL-28 | mitigé partiel |
| CAL-29 | mitigé moteur/UI |
| CAL-30 | mitigé CSS |
| CAL-31 | mitigé CSS |
| PROG-05 | ouvert documenté |

Réserves R019/R020 (MUT-04…08, PERF-01, UNLOCK-30/31, etc.) restent suivies.

---

## Tests

- `smartGuides.test.js` — pass
- `atmosphereCalendarLayoutMatrix.test.js` (+ CAL-29) — pass
- `formatAtmospherePrescription.test.js` — pass
- PERF 30 min — non exécuté
- Parcours vertical Chromium éphémère — non GO

---

## Prochaine porte prioritaire

1. Profil Chromium **éphémère** + identité de test contrôlée → parcours Atmosphere→reload→Sport→QQ.
2. Sur même origin/auth que Sport : rejouer PROG-05 (0/9 vs 9 exercices) et sans-F5.
3. PERF-01 hors HMR.
4. U10 comparaison historique côte-à-côte.

**Principe :** terminer les parcours avant d’ajouter des abstractions.
