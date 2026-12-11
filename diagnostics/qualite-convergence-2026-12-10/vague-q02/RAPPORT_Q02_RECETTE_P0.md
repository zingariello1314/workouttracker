# Q02 — Recette P0 définitive après Vague 2C

**Fingerprint cible** : `a58e35de`  
**Autorité calcul** : rejeu read-only end=`2026-12-11` Europe/Paris (digest identique 2C) + confrontations DOM localhost  
**Mission 3** : non signée, non rouverte · **Commit** : aucun · **Producteur nouveau** : aucun · **IDB** : non mutée

---

## Verdict

### **Q02 : GO avec réserves**

| Critère gate | Statut |
|---|---|
| Pas de défaut factuel critique Node / parallèle 2C | **OK** |
| Tests ± / holdouts P0 | **OK** (17/17) |
| Sorties utilisateur (DOM) concordantes | **GO avec réserves** — H2–H7 PASS ; H1 réserve compteurs ; H8 qualitatif |
| Inconnues documentées | **OK** |

Pas de NO-GO. Strict PASS global non déclaré (écarts H1 ±1–2 + résidu 975 hors claim parallèle).

---

## 1. Comparaison à conditions identiques

| Dimension | Valeur |
|---|---|
| Fin calendaire | **2026-12-11** (UI et Node alignés) |
| Fuseau | Europe/Paris (`windowFor`) |
| Digest | `a58e35de` (identique Vague 2C) |
| Sources | LIVE_INPUTS read-only / localhost — pas de mutation |

Artefacts : `REPLAY_END_2026-12-11_SUMMARY.json`, `REPLAY_END_2026-12-11_ACCESSIBLE_IDS.json`, `COUNTER_ID_DIFF_END11.json`.

Différences résiduelles après alignement : **compteurs UI filtre ALL** vs **published Node** (−2 / −1 / −1 sur 7d / 3m / 6m). Titres UI échantillonnés **tous présents** côté Node (priorité+réserve). ≠ perte de cartes.

---

## 2. H1–H8

| Check | Statut | Preuve |
|---|---|---|
| **H1** comptes | **PASS_WITH_RESERVE** | UI ALL 58/119/125 vs Node 60/120/126 ; IDs/titres dans `COUNTER_ID_DIFF_END11.json` |
| **H2** Dips parallèle | **PASS** | Body + OV 612/660 ; pas 528 |
| **H3** Hyper 7d | **PASS** | Fenêtre d’observation ≠ période affichée, explicite |
| **H4** Curl 6m | **PASS** | Carte ouverte : 6+22+11 / 3 occ. — `evidence/H4_CURL_MARTEAU_6M_CARD.png` |
| **H5** Today | **PASS** | `disc_pending_session`, pas repos — `REST_VS_PENDING_2026-12-11.json` |
| **H6** Inspecteur | **PASS** | Inspecteur Dips ouvert — `H6_DIPS_PARALLEL_INSPECTOR.png`, `H6_DIPS_INSPECTOR_PREUVES_OV.png` |
| **H7** sommeil | **PASS** | Nuance / abstention |
| **H8** latence | **PASS_QUALITATIVE** | Fluide ; ms non instrumentées |

Détail machine : `DOM_VERIFICATION.json` (v3).

---

## 3. Dips 975 (hors parallèle)

Deux cartes non-parallèles 6m citent encore 975 :

1. **`disc_repertoire`** — métrique `repsNow:ex:503=975` (« cette période » vs `monthReps=192`). Population single-slot répertoire.
2. **`disc_exercise_progress`** — `windowTotalReps=975`, `sessionCount=21`, mean `46.4`. Distinct de `slotWindowTotal` parallèle **612** (13 séances).

**Verdict** : autre cumul single-slot, pas le claim parallèle. **Ne pas supprimer** sans preuve d’erreur. Tension interne progress (body 8 séances vs OV 21/975) + `memberFingerprints` parallèle encore à 975 → réserve Q03.  
Détail : `DIPS_975_AUDIT.json`.

---

## 4. Repos vs absence d’enregistrement (11/12)

UI : vendredi 11 décembre, séance planifiée, 0 activité.  
Moteur : **`disc_pending_session`** (« séance en attente ») ; **`disc_rest_day` absent**.  
→ Pas de confusion repos programmé / non-enregistré.

---

## 5. Origine navigateur

`127.0.0.1` ≠ `localhost` (IndexedDB). Cause du faux guest : **CONFIRMÉE**. Recette sur `http://localhost:3001`.

---

## 6. Suite

Q02 clos en **GO avec réserves**. Enchaîner **Q03–Q05** (dont dual-authority 975 / memberFingerprints). Mission 3 inchangée.
