# RAPPORT M3 — Décision finale GO / GO avec réserves / NO-GO

**Date :** 2026-12-09  
**Commit Git :** aucun  
**Mission 3 :** candidature à la clôture — **validation humaine EN ATTENTE**  
**Diagnostics :** `diagnostics/m3-final-acceptance/`  
**Pack revue :** `diagnostics/m3-final-acceptance/chatgpt-review-pack/`

---

## MISSION 3 — CANDIDATURE À LA CLÔTURE

| Dimension | Verdict |
|---|---|
| **Technique** | **GO** |
| **Exactitude sportive** | **GO avec réserves** |
| **Fidélité des mécanismes** | **GO** |
| **Narration** | **GO avec réserves** |
| **Hiérarchie éditoriale** | **GO** |
| **Préservation des conclusions** | **GO avec réserves** |
| **Tests discriminants** | **GO** |
| **Validation humaine** | **EN ATTENTE** |

**Recommandation Cursor :** `GO_CANDIDAT_A_VALIDATION_HUMAINE`  
**La clôture reste exclusivement à l’utilisateur.**

---

## 1. État vs spécification

La Mission 3 devait rendre opérationnelle la chaîne  
observation → qualification → comparaison → mécanisme → conclusion → narration → sélection → inspection,  
avec préservation des conclusions et non-régression P6–P8.

Base technique déjà solide (A/B/C-1, 8 horizons, F5, schéma/intégrité). Cette passe finale corrige les **bloquants de fidélité** restants (titre≠mécanisme, faux échecs validateur, C-2 synthétique, jalons qualifiés) sans ouvrir une Mission 4.

---

## 2. Snapshot final

| Élément | Valeur |
|---|---|
| Digest | `a58e35de` |
| Sources | LIVE_INPUTS + défis backup RO |
| Fin / début | 2026-12-09 / 2026-01-05 |
| Cartes / claims | **758 / 758** |
| Schéma / intégrité | OK / OK |
| Rejeu diagnostic | ≈101 s (≠ latence UI) |
| nameMapDigest | `a51a5bdf` |
| Garmin dans LIVE | `dailyMetrics` seulement — **pas d’activités course** |

Variation 759→758 : documentée, non forcée. Digest ≠ `52cff6af` (sérialisation défis) : identité cohérente, pas une fausse égalité.

---

## 3. Correctifs effectués (causes)

### P0.1 — Titre / mécanisme / corps

**Cause :** `titleFromComposedEvidence` privilégiait `more_sets` / `consolidated_format` **avant** l’attribution fréquentielle de fenêtre → Face pull & Élévations 30j : titre « série supplémentaire », corps « 1→3 séances, moyenne ≈60 ».

**Correctif partagé :**
1. Fréquence pure (`frequency_driven_*`) → titre fréquence  
2. Format consolidé (`more_sets` maintenu) → titre série / format (Cas B 3m)  
3. Combiné seulement si pas de format consolidé  
+ garde-fou hard `format_title_vs_frequency_body`

**Après (édition finale) :**
- 30j Face pull / Élévations : « le total monte surtout parce que tu t’entraînes plus souvent »
- 3m/6m Face pull / Élévations : « volume compatible avec une série supplémentaire » (45→60, 3×15→4×15)

### P0.2 — Validateurs mean×n

**Cause :** `Number(null) === 0` → moyenne absente traitée comme 0 → faux FAIL `0×4≠192`.

**Correctif :** `inconnu ≠ 0` ; statut `incomparable` ; population fenêtre seule (pas `arcLateMean`).

**Après :** édition finale `executed=82`, `fail=0`, `missing_fields=552` (honnêtes).

### P0.3 — Jalons 75

Requalification stricte conservée. Investigation snapshot :

| Jalon | Statut |
|---|---|
| 50 km | Indéterminé / couverture — LIVE sans activités course ; ≠ 10 km |
| 250 km | Couverture insuffisante dans ce snapshot |
| 100 h | Non démontrable (durées quasi absentes ; séances ≠ heures) |
| 10 tractions | Retrait probablement légitime (20 cumulées ≠ max 10 / objectif) |
| Phase collective charge | Parent absent possible ; individus charge à conserver |

**unjustifiedCount non forcé à 0.**

### P0.4 — C-2

- Live : deepenings conformes ; négatif non déclenché ; C-1 PASS  
- Synthétique : positif / négatif / mixte — **3/3 PASS** (`m3FinalGateC2Synthetic`)

### P1 — Narration Hyper

- « d’Hyperextension », ponctuation 24 / 32, famille « jambes » (plus « legs »)  
- Populations 48 / 24 / 32 intactes ; pas de « moins de séries » assertif

### P1 — Hiérarchie 7d

**Conservée** sans quotas artificiels. Exceptions Hyper hors fenêtre 7d complète → 3m/6m. Pseudo-planche en réserve hors fenêtre.

---

## 4. Tests

| Suite | Résultat |
|---|---|
| Titre/mécanisme (Cas A–D + hard) | 6/6 |
| C-2 synthétique | 3/3 |
| Sémantique discriminant | 6/6 |
| F5 homonymes | 23/23 |
| Fidélité mécanismes | 10/10 |
| Jeux A / B / C-1 (7d) | PASS / PASS / PASS |

---

## 5. Bloquants vs réserves vs futur

### Aucun bloquant démontré restant

Pas de contradiction titre–corps sur les cas ciblés ; pas de série reconstruite présentée comme manuelle certaine ; pas de fusion F5 abusive ; édition finale réellement recalculée ; validateurs sans faux zéros.

### Réserves acceptables (GO avec réserves)

1. Jalons course / 100 h : **données absentes du snapshot LIVE** (pas une preuve de perte sportive certaine) — indéterminés conservés après correction regex 50≠250.  
2. `missing_fields` sémantiques (~552) : champs absents → pas inventés.  
3. Choix éditoriaux 7d subjectivement discutables mais argumentés.  
4. C-2 négatif live absent (couvert synthétiquement).  
5. Formulation L2 encore perfectible ponctuellement.

### Correctif preuves (pré-signature)

Claims jalons (`disc_ms_km` / `pr` / `sessions` / `cumul`) : plus de `value=0`/`unit=reps` silencieux ; empreintes `a58e35de` réconciliées (audit + dossiers période) ; `93eaa437`/`d517d62a` explicités comme artefacts d’export/environnement, pas comme données de calcul. Voir `diagnostics/m3-final-acceptance/RAPPORT_DELTA_PREUVES_AVANT_SIGNATURE.md`.

### Améliorations futures (backlog — hors Mission 3, non bloquant)

- Enrichir la couverture Garmin course (activités, pas seulement `dailyMetrics`) dans les packs de rejeu.  
- Durées de séance pour jalons temporels (100 h).  
- Réduire `missing_fields` classe A uniquement.  
- Affiner L1/L2 sans conseils génériques.  
- Explorer davantage de relations collectives sans changer le contrat actuel.  
- `expectedDigest` historique `52cff6af` vs édition nameMap `a58e35de` : documenter la bascule sans forcer l’égalité.

---

## 6. Conditions exactes de validation humaine

1. Consulter l’édition `a58e35de` dans `diagnostics/m3-final-acceptance/`.  
2. Vérifier Face pull / Élévations 30j vs 3m (titres alignés).  
3. Vérifier Hyper 3m/6m (48 / 24 / 32, français, pas de séries assertives).  
4. Lire le registre jalons + 75 (indéterminés conservés).  
5. Accepter les réserves documentées **ou** refuser avec un bloquant nommé.  
6. **Dire explicitement** : Mission 3 clôturée / clôturée avec réserves / non clôturée.

---

## 7. Pack ChatGPT

`diagnostics/m3-final-acceptance/chatgpt-review-pack/`

- `COMPACT_DECISION.json` — synthèse décisionnelle  
- `corpus-decision.json` — textes complets des cas  
- `hierarchy-eval.json`  
- `jalon-reconciliation.json`  
- `SUMMARY.json`

---

**Cursor recommande la clôture de la Mission 3 en GO candidat avec réserves documentées.**  
**Aucun commit. Aucune validation humaine déclarée ici.**
