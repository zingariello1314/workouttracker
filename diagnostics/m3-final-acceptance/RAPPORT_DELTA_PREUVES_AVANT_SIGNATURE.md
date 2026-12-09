# M3 — Delta preuves avant signature

**Verdict :** GO avec réserves documentées (non bloquantes)  
**Édition calcul :** `a58e35de` · 758 cartes · 758 claims · schema/intégrité OK · 0 fail sémantique

---

## 1. Assertions structurées des jalons

**Cause :** `Number(null) === 0` dans `assertionFrom` (via `returnReps`/`priorAvg`/`value` nuls injectés) + unité par défaut `reps` + `threshold` poussé en `hours` par défaut ; métriques jalons non stampées (km/seuil/PR).

**Correctif :** `finiteNum` null-safe ; branche jalons (`threshold_crossed` / `documentary_present`) ; stamp `threshold`/`unit`/`value` dans `recapMilestoneEngine` ; `thresholdUnit` sans défaut `hours` ; tests discriminants.

| Famille | Avant | Après |
|---|---|---|
| `disc_ms_km` | `present`, value=0, unit=`reps`, observed=[] | `threshold_crossed`, value=12.5, ref=10, unit=`km` |
| `disc_ms_sessions` | `present`, 0/`reps`, threshold unit=`hours` | `threshold_crossed`, 100/`sessions` |
| `disc_ms_cumul` | `present`, 0/`reps`, threshold unit=`hours` | `threshold_crossed`, 25022/25000/`reps` |
| `disc_ms_pr` | `present`, 0/`reps` | `increase`, 12→10/`reps` |

**Tests :** `milestoneClaimAssertions.test.js` — 6/6 pass.

---

## 2. Réconciliation des jalons

**Cause :** `/50\s*km cumul/i` matchait aussi « 250 km » ; parcours Garmin plat seulement.

**Correctif :** regex ancrée `(^|[^\d])50\s*km\s*cumul` ; aplatissement catégories/tableaux imbriqués ; `collectRunTimeline` idem.

| Jalon | Statut |
|---|---|
| 50 km | `indeterminate_garmin_activities_absent` |
| 250 km | `indeterminate_garmin_activities_absent` |
| 100 h | `likely_invalid_if_based_on_session_count_without_durations` |
| 10 tractions | abstention légitime si objectif inféré |
| Phase collective | parent absente OK si individus préservés |

LIVE = `dailyMetrics` seulement (pas d’activités course) → indéterminés **conservés**.

---

## 3. Traçabilité d’édition

| Empreinte | Rôle |
|---|---|
| `a58e35de` (nameMap=119) | **Données de calcul** — édition canonique |
| `d517d62a` (nameMap=0) | Ancien audit sans `nameMap` passé au fingerprint — **corrigé** (audit = `a58e35de`) |
| `93eaa437` (sources vides) | Ancien export période **sans snapshot** — **corrigé** (périodes = `a58e35de`, 37727 reps) |

Ne jamais présenter une empreinte vide comme données de calcul. Couches explicitées dans `SUMMARY.fingerprintLayers`.

---

## 4. Conservation des 758 conclusions

Multiset `(period, kind, title, body)` vs HEAD précédent : **bagSame=758**, **bagOnlyPrev=0**, **bagOnlyCurr=0**.  
Écarts de clés d’identité (34) = remapping de registre, **textes inchangés**. Claims structurés seuls ont changé.

---

## 5. Recette

- Tests discriminants claims : OK  
- Rejeu P6 final-acceptance : 758/758, schemaOk, integrityOk, semanticFails=0  
- Jalons requalifiés : OK  
- Empreintes réconciliées : OK  
