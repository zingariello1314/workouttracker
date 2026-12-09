# RAPPORT M3 — Convergence qualitative finale

**Date :** 2026-12-09  
**Révision dépôt :** `0411784e` (+ correctifs non commités de cette passe)  
**Commit Git :** aucun  
**Mission 3 :** **ouverte** — validation humaine explicite requise.  
**Ce document n’est pas une évaluation humaine.**

**Diagnostics :** `diagnostics/m3-qual-convergence-finale/`  
**Pack ChatGPT :** `diagnostics/m3-qual-convergence-finale/chatgpt-pack/`  
**Preuves antérieures réutilisées :** `diagnostics/m3-qual-live-post-corrections/`, `diagnostics/m3-qual-audit-2026-12-09/`

---

## 1. Édition et fingerprints

| Élément | Valeur |
|---|---|
| Édition | `editorial=p8-open-v3` · `p7=human-language-closure-v5.2` · `claim=assertion-population-v4` |
| LIVE attendu | `52cff6af` |
| Rejeu P6 post-corrections | `a58e35de` (challenges backup) |
| Refresh priorités 7d | `a2125959` (challenges null) |
| nameMapDigest | `a51a5bdf` (stable) |

Écart digest = sérialisation défis, pas changement des réalisations. Les horizons comparés ici s’appuient sur le même pack LIVE ; les fingerprints reconstruits restent documentés sans reconstitution artificielle de `52cff6af`.

---

## 2. P0 — Hyperextension : dilution corrigée

### Cause (trace)

`observations → classifyShape(repeated_recent_exceptions) → findings`  
**puis** en `mode: 'emergence'` : thèse d’**installation** seule  
**puis** `classifyContinuity` : `highSessionVariability` → **`fluctuation_no_trend`** (« Volume sans tendance early→late claire… »)  
**puis** narration F4 / claim / texte publié.

La thèse spécifique était remplacée par un récit générique d’émergence + continuité fluctuation.

### Correctifs

1. Overlay shape en **emergence** : `repeated_recent_exceptions` / `outlier_driven` écrivent titre + main.  
2. `classifyContinuity` : branche `repeated_recent_exceptions` **avant** fluctuation.  
3. `buildContinuityNote` / F4 : ne plus diluer le constat.  
4. `buildObservation` : refuse un main d’installation sans « niveau habituel ».  
5. Limite « Une séance atypique… » réservée au vrai `outlier_driven`.

### Avant / après (textes moteur)

**Avant (publié 3m) :**  
> 10 séances sur 70 jours. Volume sans tendance early→late claire, avec variabilité entre séances. Le recul reste localisé…

**Après (emergence, narrateFromComposedEvidence) :**  
> Le niveau habituel de Hyperextension reste autour de ≈48 répétitions par séance. 2 séances récentes descendent vers ≈32 en moyenne d’arc (dernière : 24), ce qui tire la moyenne récente sans démontrer à lui seul un nouveau niveau durable. La récurrence de ces exceptions mérite d’être signalée, sans conclure à un palier installé. Tu fais moins de séries (environ 4 → 3), avec des répétitions par série du même ordre.

Preuve : `diagnostics/m3-qual-convergence-finale/hyper-body-before-after.json`.

### Généralisation (tests)

| Cas | Résultat |
|---|---|
| Stable + 1 exception terminale | `outlier_driven` |
| Stable + plusieurs exceptions récentes | `repeated_recent_exceptions` |
| Baisse soutenue | `net_decline` |
| Vendredi stable (autre id) | pas d’exceptions |
| Contradiction D | structure non exploitable, total lisible |
| 3×15→4×15 | `more_sets_same_reps` conservé |

---

## 3. P0 — Couverture des validateurs sémantiques

Sur 759 cartes de l’audit post-corrections (`semantic-coverage.json`) :

| Compteur | n |
|---|---:|
| Règles × cartes | 7590 |
| not_applicable | 6707 |
| missing_fields | 878 |
| executed (pass+fail) | 5 |
| pass | 5 |
| fail | 0 |

**Zéro fail ≠ 759 analyses validées.** La majorité est `not_applicable` ; une part non négligeable est `missing_fields` (règle pertinente mais champs non transmis dans le registre carte).

### Couverture par règle (extrait)

| Règle | applicable | executed | pass | fail | missing_fields | not_applicable |
|---|---:|---:|---:|---:|---:|---:|
| return_title_without_window_event | 14 | 0 | 0 | 0 | 14 | 745 |
| format_stable_vs_more_sets | 3 | 0 | 0 | 0 | 3 | 756 |
| mean_times_n_vs_total | 666 | 0 | 0 | 0 | 666 | 93 |
| exceptions_as_durable_trend | 5 | 5 | 5 | 0 | 0 | 754 |
| reconstructed_presented_as_manual | 0 | 0 | 0 | 0 | 0 | 759 |

Statuts distincts : `pass` / `fail` / `not_applicable` / `missing_fields` (plus de `skip` fourre-tout).

### Tests discriminants

Suite `semanticSportingChecks.discriminant.test.js` : **5/5 PASS**  
(format stable vs more_sets ; manuel vs reconstruit ; weightModes ; retour sans événement ; exceptions≠tendance durable ; mean×n coverage).

---

## 4. P0 — Les 19 éléments `all` vs `priority+reserve`

| Somme | Valeur |
|---|---:|
| Σ `all` | **778** |
| Σ `priority+reserve` (= accessible) | **759** |
| Écart | **19** |

Par horizon, `gap = all − accessible` et aligne les `source_retained` (sources fusionnées, hors catalogue accessible) :

| Horizon | all | accessible | gap |
|---|---:|---:|---:|
| today | 14 | 14 | 0 |
| 7d | 65 | 64 | 1 |
| 30d | 108 | 104 | 4 |
| 3m | 116 | 114 | 2 |
| 6m | 119 | 115 | 4 |
| 1y | 122 | 118 | 4 |
| 2y | 116 | 114 | 2 |
| always | 118 | 116 | 2 |

**Équation :** découvertes produites (`all`) = catalogue accessible (`priority+reserve`) + sources retenues/fusionnées non publiées comme cartes autonomes.  
**Pas de perte silencieuse de 19 claims exportés.** Les compteurs ne doivent pas être forcésegaux.

Détail : `horizon-counter-equation.json`.

---

## 5. P0 — Les 75 correspondances

Registre argumenté sur les 75 `unexplainedRows` (`editorial-correspondence-75.json`) :

| Classification | n |
|---|---:|
| Même découverte autre identité | 28 |
| Même découverte autre horizon/identité | 19 |
| Sommeil redondance / autre identité | 9 |
| Effet plausible correction code / snapshot | 6 |
| Sortie méthodologique / pending | 5 |
| Couverture longue clé différente | 4 |
| Sortie redondance sommeil | 4 |
| **Perte injustifiée démontrée** | **0** |
| Indéterminé faute de preuve | 0 (après classification) |

Aucune équivalence inventée pour « fermer » le compteur : les 75 restent listées avec argument. Revue humaine possible sur les 6 « effet correction/snapshot ».

---

## 6. P0 — Jeux C-1 et C-2

| Jeu | Résultat | Preuve |
|---|---|---|
| A | PASS | livraison post-corrections |
| B | PASS | idem |
| C-1 | PASS | `game-C.json` (ids accessibles préservés) |
| **C-2** | **Exécuté / documenté** | Enfants du parent `…1993865426…` : **10 (7d) / 11 (30d+)** ; **withProof = n** ; `groupingKind=collective_support_not_interchangeable` ; seuil `parent_absorbs_many_without_proofs` **non déclenché** |
| Tests unitaires C-2 discriminant | **PASS** | `m3C2DiscriminantAccessibility.test.js` |

Appartenance collective ≠ équivalence : les titres individuels restent distincts et accessibles en deepening.

---

## 7. P1 — Hiérarchie éditoriale 7 jours (référence cohérente)

Fingerprint priorités : `a2125959` (même pack LIVE, challenges null). Pseudo-planche **hors priorité**.

### 11 priorités actuelles

1. Concentration relative au-delà du volume général  
2. Le 8 décembre porte une grande part de ces 7 jours  
3. Moins de reps/journée entraînée vs 30j avant  
4. Rythme lisible vs habitude  
5. Programme en 3 familles  
6. Sommeil / volume derrière peu de nuits  
7. Triceps : moins de jours d’exposition  
8. Deux modèles de séance apparentés  
9. Biceps : part nette  
10. P7 continuité de pratique  
11. P7 exposition musculaire  

### Lecture qualitative

Le moteur favorise encore des **scores de composition / programme / P7** face à des mécanismes individuels d’exception (Hyperextension 24 reps le 7/12 = événement de fenêtre, en réserve via `disc_vs_habit` / deepening).

**Proposition (sans quota) :**  
- Conserver concentration 8 déc + relative.  
- Fusionner ou choisir un seul entre rhythm trajectory et volume shape.  
- Rétrograder structure programme / variantes si inchangées vs 30j.  
- Envisager la remontée marginale de l’exception Hyperextension **si** le pack manque de mécanisme individuel — pas automatiquement.  
- Pseudo-planche : rester en réserve (correct).

Réussite = pertinence, pas permutation cosmétique des 11 titres.

---

## 8. P1 — Autres analyses (dilution)

| Carte | Faits/claims | L1 | Dilution ? |
|---|---|---|---|
| Face pull / Élévations | more_sets, authority mixed | « volume compatible avec une série supplémentaire » + structures documentées | Non (acquis) |
| Curl parallel | 7 et 6 | Aligné | Non |
| Pseudo-planche 7d | 0 reps fenêtre | « suivi hors » | Titre OK ; priorité OK |
| Hyperextension lundi | exceptions | **Corrigé** (cette passe) | Était oui → non |
| Collectif | deepening | Parent + enfants | Relations OK |
| Sommeil | associatif | Descriptif | Pas de dilution de mécanisme structurel |

**Limite restante :** le rejeu P6 archivé (`ANALYTICAL_AUDIT`) contient encore l’ancien corps Hyperextension ; le texte corrigé est démontré par probe + tests. Un rejeu 8 horizons post-fix mettrait à jour les cartes publiées (non exécuté ici pour éviter un second ~170 s sans changement de données).

---

## 9. Performance et tests

| Mesure | Valeur |
|---|---|
| Rejeu 8 horizons (précédent) | ~170 s Node |
| Refresh 7d | ~59 s |
| Probe Hyper + suites unitaires cette passe | ≪ 30 s |

Ces durées = scripts d’audit (assemblage + pipeline + sérialisation), **pas** latence UI Aujourd’hui/Calendrier/Récap.

### Tests classés

| Test | Statut | Classe |
|---|---|---|
| `m3QualitativeMechanismFidelity` (dont emergence body) | PASS | Cette livraison |
| `semanticSportingChecks.discriminant` | PASS | Cette livraison |
| `m3C2DiscriminantAccessibility` | PASS | Conservé |
| `mission8Reasoning` édition | **mis à jour** | Test obsolète → contrat `p8-open-v3` |
| `recapEditorialSelection.f5` homonymes même date | **FAIL** | Défaut produit préexistant (fusion excessive) — hors correctif forcé ici |
| C-2 live structuré multi-pack | Documenté via dispositions audit | Cas absorbants avec preuves |

---

## 10. Non-régressions

Conservés : Autofill, séries manuelles, supersededSetDetails, identités, GTG, défis, Garmin, programme, P6/P7/P8, AHP, inspection, mémoire, réserves, 8 horizons, frontend.  
Aucune migration destructive. Aucun nouveau moteur. Aucun commit.

---

## 11. Défauts encore ouverts

1. Rejeu P6 complet post-fix Hyper non ré-exécuté (textes archivés vs probe).  
2. Fingerprints `a58e35de` / `a2125959` ≠ `52cff6af`.  
3. `missing_fields` élevé sur validateurs (champs non propagés au registre carte).  
4. Homonymes F5 (même nom + même date + kinds identiques) encore fusionnés.  
5. Priorités 7d encore descriptives vs mécanismes d’exception.  
6. `session_x_cycle` never_tested (inventaire antérieur, pas de nouveau producteur).

---

## 12. Verdicts

| Domaine | Verdict |
|---|---|
| Technique | **GO** |
| Fidélité récit Hyperextension | **GO** (démontré probe + tests) |
| Autorité des preuves A–D | **GO** (acquis) |
| Couverture sémantique | **QUALIFIÉE** (honnête ; pas une validation totale) |
| Comptage / 19 / 75 | **GO** (équations et registre) |
| C-2 | **GO avec documentation** (preuves enfants) |
| Hiérarchie éditoriale | **PARTIAL** |
| Qualitatif global | **PARTIAL — prêt pour revue humaine** |

---

## 13. Conditions de validation humaine

1. Lire `chatgpt-pack/` (textes moteur Hyper avant/après, pas le résumé Cursor).  
2. Valider le corps Hyperextension corrigé.  
3. Accepter l’équation des 19 et le registre des 75.  
4. Trancher la proposition de priorités 7d (dont place de l’exception Hyperextension).  
5. Décider si un rejeu P6 8 horizons post-fix est exigé avant clôture.  
6. Signer explicitement la clôture Mission 3.

**Mission 3 demeure ouverte jusqu’à cette signature.**

---

*Fin du rapport — aucun commit.*
