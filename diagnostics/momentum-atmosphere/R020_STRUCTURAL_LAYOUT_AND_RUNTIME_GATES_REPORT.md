# R020 — Layouts structurels et portes runtime

**Révision exécutée :** Atmosphere Lab · R020  
**Date :** 2026-12-12  
**A3 globale :** **NO-GO**  
**Remplacement écran historique :** interdit sans portes + autorisation  
**Commits Git :** aucun

Export machine : `proof/r020_diagnostic_export.json`

---

## 1. Synthèse

Lot 1 (visuel déterministe) : **progrès mesurable**.  
Les mois 3-colonnes `two-plus-one` ne se recouvrent plus (intersections DOM = 0). Les pistes CSS suivent les hauteurs intrinsèques après `cellPx` final. Les marqueurs d’activité restent présents en compact (`dot-stripe` / `thin-stripe`, jamais `none`). Wall sit affiche `4 × 1 min`. Badge Lab corrigé (REV-01).

Lot 2 (métier Chromium) : **porte franchie en diagnostic, pas en parcours**.  
La sonde refuse correctement le wipe sur le profil agent (stores produit présents). Ce n’est plus un « auth intermittent » vague : premier point de divergence = **profil Chromium non éphémère**.

Lot 3–4 : continuité A4 / PERF-01 / sécurité — **ouverts**, sans simulation.

---

## 2. Calendrier — causes et correctifs

### 2.1 Hypothèse CAL-22 confrontée au DOM

R019 forçait `cellPx ≥ 22` dans des pistes fractionnaires trop basses → débordement / recouvrement.

**Confirmé conceptuellement et corrigé :**

1. Calcul de `cellPx` (min lisible ou scroll).
2. `requiredMonthSize` / `compositionIntrinsicSize` par mois (semaines réelles).
3. `gridTemplateRows` / `gridTemplateColumns` = `minmax(<hauteur requise>px, auto)`.
4. Scroll **après** composition correcte (`overflow: auto` sur `.atm-cal-months` seulement si besoin).

### 2.2 Mesure Chromium (3 mois, two-plus-one, ~398×368)

| Métrique | Valeur |
|---|---|
| `cellPx` | 22 |
| `chromeMeasuredPx` | **84** (DOM, CAL-27) |
| `contentH` / `viewportH` | 338 / 284 |
| `requiresVerticalScroll` | true |
| `warning` immersif | **null** |
| `markerMode` | `dot-stripe` |
| Pistes | `minmax(176px,auto) minmax(152px,auto)` |
| Aires d’intersection mois | **[]** |
| Décembre après scroll | entièrement visible |
| Grilles rognées | non (`clipped: false`) |

Preuves : `proof/r020_lab_calendar_3m.png`, `proof/r020_lab_calendar_dec_scroll.png`.

### 2.3 Flags (CAL-24)

Séparation : `meetsDeclaredCellMinimum`, `fitsWithoutScroll`, `requiresVerticalScroll`, `requiresHorizontalScroll`, `contentFullyReachable`, `hasUnintendedOverlapRisk`.  
`readable` = alias déprécié uniquement.

### 2.4 Marqueurs (CAL-25)

Plus de branche `none` à 22 px. Modes : `thin-stripe` | `dot-stripe` | `stripes`. Trait activité `#ff5c00` conservé.

### 2.5 Préférence manuelle (CAL-26)

`layoutMode: 'manual'` + `preferLayout: 'two-plus-one'` → `manualLayoutHonored: true` (mesuré).

### 2.6 Couleurs / parité Sport

Les cases « bleues » observées sont surtout `kind=empty` ou `kind=data-only` (données Garmin / hors intensité séance), pas une fausse échelle scorebook. Les jours séance portent `kind=intensity` + niveaux 1–7. Matrice complète journée/bandes/Garmin : encore ouverte.

### 2.7 Tests unitaires

`atmosphereCalendarLayoutMatrix.test.js` — 14 pass (R020).

---

## 3. Aujourd’hui — prescriptions (SPORT-LAYOUT-04/05)

- Badge **Consultation** une seule fois (header).
- Lignes = prescription métier seule via `formatAtmospherePrescriptionLine`.
- Bug Wall sit `4 × 1` → **`4 × 1 min`** (`parseSeriesToTypedSets` priorise les motifs temporels).
- Tests : `formatAtmospherePrescription.test.js` — 3 pass.

---

## 4. Mutations — porte runtime (MUT-04 / 07 / 08)

### 4.1 Sonde R020

Assertions explicites ; `undefined` ≠ succès ; date **locale** ; wipe refusé sans isolation.

### 4.2 Exécution sur le Lab agent

```
isolation.ok = false
reason = product-stores-present
productStoresPresent = [QuietQuestDB, WorkoutTrackerContextDB, WorkoutTrackerDB]
wipeAllowed = false
probe.ok = false
```

**Premier point de divergence (MUT-08) :** le navigateur agent charge le **profil personnel** (tokens `momentum:rememberedUserId` / `serverAccessToken` + IDB produit). Ce n’est pas un Chromium éphémère. La lecture Sport canonique fonctionne ; la mutation isolée est **correctement bloquée**.

**Non validé :** Atmosphere → coche → autofill → séries → reload navigateur → Sport → QuietQuest moteur complet.

### 4.3 QuietQuest

Formule XP partagée ≠ moteur `useQuietQuestEngine` complet — MUT-05 reste ouvert.

### 4.4 Programme sans F5

Non exécuté dans cette session (dépend de la même porte isolation / host).

---

## 5. Scene Studio / REV-01

Badge `Atmosphere Lab · R018` observé en R019 = **label obsolète**. Corrigé en **R020**. Captures R018/R019 ne sont plus preuves runtime actuelles.

---

## 6. A4 / sécurité / perf

| Item | État |
|---|---|
| U10 / UNLOCK-31 | Panneau expérimental présent ; comparaison module historique côte-à-côte **ouverte** |
| UNLOCK-30 | Ouvert |
| Loading L01–L07 | Préparation ; pas de faux % |
| Host A4.3 | Prep sous providers ; pas de swap définitif |
| PERF-01 30 min | **Non exécuté** — échantillon 8 s antérieur non probant |

---

## 7. Registre (extrait)

| ID | Statut R020 |
|---|---|
| CAL-22 | mitigé (pistes intrinsèques) |
| CAL-23 | mitigé (overlap DOM 0) |
| CAL-24 | corrigé (flags) |
| CAL-25 | mitigé (marqueurs) |
| CAL-26 | corrigé (manuel) |
| CAL-27 | mitigé (chrome DOM) |
| SPORT-LAYOUT-05 | mitigé (unités) |
| MUT-07 | ouvert — assertions prêtes |
| MUT-08 | ouvert — documenté (profil produit) |
| REV-01 | corrigé |
| MUT-04, PERF-01, UNLOCK-31 | ouverts |

---

## 8. Conditions de réussite R020

| Priorité | Résultat |
|---|---|
| 1. Mois sans recouvrement | **Oui** (mesuré) |
| 2. Marqueurs préservés | **Oui** (`dot-stripe`) |
| 3. Dispositions cohérentes | **Oui** (manuel + intrinsèque) |
| 4. Parcours métier Chromium complet | **Non** (porte isolation) |
| 5. Progression intégration | **Partielle** (REV, host, prescriptions) |
| 6. Preuves sécu / perf | **Partielles** / PERF non run |

**Objectif produit :** terminer Atmosphere — le lab ne remplace pas les portes métier.

---

## 9. Prochaine étape verticale (sans action utilisateur destructive)

1. Lancer Chromium **éphémère** (profil vide) sur `127.0.0.1`.
2. Activer `atmosphereMutateIdb=1` + scope `atm-iso-*`.
3. Vérifier `isolation.wipeAllowed === true`.
4. Exécuter assertions + **vrai** reload + comparaison Sport UI.
5. Brancher QuietQuest via moteur canonique.
6. PERF-01 sur build stable sans HMR.
