# RAPPORT P7 V5.1 — Garanties de clôture

**Édition :** `p7-open-v5.1` · `p7: closure-guarantees-v5.1`  
**Base :** export réel `momentum.p7EightPeriodDossier.v1` (113 Ko, 31 sorties)  
**P6 clôturée · P8 non ouverte · aucun commit Git.**  
**Suite :** clôture actée en `p7-open-v5.2` — voir `RAPPORT_P7_CLOTURE_LANGAGE_HUMAIN_V5_2.md`.

---

## 1. Cause des champs comportementaux absents

**Diagnostic (cas 4 + 5) :** les agrégats étaient **calculés** (`applyP7Layer` + `buildBehavioralContextFromProduct`) et partiellement placés dans `periodDiscoveries.p7`, mais :

1. la couche `p7` du bundle était **trop mince** (pas d’identité/empreinte/qualification compactes) ;
2. `buildPeriodAuditDossier` **ne sérialisait pas** `discoveries.p7` ;
3. le collecteur `p7EightPeriodDossier` lisait `periodDossier.p7` → toujours absent → `null` / `absent_from_period_pack`.

Ce n’était **pas** une absence réelle de calcul ni une abstention légitime non documentée : **perte à la sérialisation / collecteur**.

### Correction

- Enrichir `periodDiscoveries.p7` (identité, footprint, qualification avec `status`, arbitrage détaillé, nutrition, épisode).
- Sérialiser `p7` dans le dossier d’audit période.
- Collecteur : statuts explicites (`computed` / `abstention_justified` / `not_applicable` / `absent_from_period_pack` / `not_ready`).
- Propager `analysisRunId` + `fingerprint` à chaque période.
- `episode=null` avec `episodeAbsenceReason: no_admissible_behavioral_episode` quand légitime.
- Plan historique absent → `qualification.status=abstention_justified` + note, **pas** une rangée de `null` silencieux.

---

## 2. passGate

Ancien critère insuffisant (« ≥1 sortie ») remplacé par garanties :

| Garantie | Sens |
|----------|------|
| outputsAvailable | Sorties P7 extractibles |
| evidenceTraceable | Références de règles présentes |
| qualificationDocumented | Status ≠ absent silencieux |
| identityTemporalCoherent | Identité ready ou not_ready explicite |
| publicationDescribed | Provenance par période |
| domVerifiedOrExplicitlyNot | DOM vérifié **ou** non rendu déclaré |
| runIdentityPresent | analysisRunId + fingerprint |

Statuts : `INCOMPLETE` · `PARTIAL` · `READY_FOR_CLOSURE_REVIEW`.

**31 sorties seules ne suffisent plus** → reste `PARTIAL` si la couche comportementale manque.

---

## 3. Implications atypiques (sens)

`buildOutlierImplication` affirmait toujours un « recul » (ex. Pompes diamant 30,3→41,3).

- Direction : `up` / `down` / `indeterminate` via métriques + flèche textuelle.
- Textes distincts : `await_next_observations_before_uptrend|downtrend|trend`.
- Cartes `disc_structural_*` : plus d’implication outlier autonome (réduit la répétition générique).

---

## 4. Graphique

Contributions **uniquement en reps** sur l’axe.  
Jours (12→18) et reps/jour (≈371→≈339) en `contextComparisons` / note — **jamais** mélangés à l’axe.  
Flag `forbidMixedUnitsOnAxis`.

---

## 5. Familles / Laspeyres

Identité brute vérifiée : `(n1−n0)·a0 + n1·(a1−a0) = ΔV` quand `volume = days × mean`.  
L’arrondi d’affichage residualise le contenu ; **pas** une falsification des sources.

Footers familles : libellés éditoriaux courts (`Street Workout · Endurance (+n)`), plus de concaténations slash saturées.

Cartes : L1 (`leadThesis`) en première lecture ; relation total/classique accessible.

---

## 6. Répétitivité inter-horizons

- Moins d’implications outlier sur satellites structurels.
- Export : `crossHorizon.role = primary_or_first_seen | confirmation_on_wider_horizon`.
- `summary.crossHorizonRepeatedCodes` liste les codes répétés ≥3 horizons.

Pas de quota artificiel ; les découvertes P6 restent.

---

## 7. Tests

`p7ClosureGuarantees.test.js` + suites P7 v1–v5 : **84 PASS** (fichier ciblé + 5 suites).

---

## 8. Téléchargement (Chrome)

1. Récap musculaire → Analyse  
2. Exports → **Exporter le dossier P7 (8 périodes)**  
3. Fichier `momentum-p7-eight-period-dossier-p7-open-v5.1-<stamp>.json`

Cursor ne produit pas votre export.

---

## 9. Décision de clôture P7

| Critère | État après v5.1 |
|---------|-----------------|
| Export compact utilisateur | OK (bouton) |
| Traçabilité preuves / règles | OK |
| Qualification / identité exportables | Corrigé (recalcul édition requis) |
| Sens outlier | Corrigé |
| Unités graphiques | Corrigé |
| passGate honnête | PARTIAL vs READY_FOR_CLOSURE_REVIEW |
| Objectif absent / épisode null / nutrition | Qualifiés, non traités comme bugs |

**Clôture P7 recommandée après un unique nouvel export Chrome** vérifiant :

- `periods.*.qualification.status` ≠ `absent_from_period_pack`
- `identity` / `footprint` renseignés ou `not_ready` explicite
- `passGate` ≠ simple READY_FOR_RECIPE à une sortie
- outlier hausse sans « recul »
- graphique sans jours sur l’axe reps

Si ces points tiennent sur votre export, **P7 peut être clôturée** et **P8 ouverte**. Sinon : rester en `PARTIAL` documenté — sans nouvelle architecture.
