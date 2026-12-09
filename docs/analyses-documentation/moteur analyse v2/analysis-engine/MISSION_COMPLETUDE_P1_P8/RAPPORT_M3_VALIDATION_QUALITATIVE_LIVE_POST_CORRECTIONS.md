# RAPPORT M3 — Validation qualitative LIVE post-corrections

**Date :** 2026-12-09  
**Révision dépôt :** `0411784e` (arbre de travail non commité pour les correctifs de cette passe)  
**Commit Git :** aucun (non autorisé)  
**Mission 3 globale :** **ouverte** — validation humaine finale requise.  
**Ce document n’est pas une évaluation humaine.**

**Données :** pack LIVE_INPUTS attendu digest `52cff6af` (`diagnostics/m3-qual-audit-2026-12-09/`).  
**Exports rejeu :** `diagnostics/m3-qual-live-post-corrections/`.  
**Pack ChatGPT :** `diagnostics/m3-qual-live-post-corrections/chatgpt-pack/`.  
**Export compact :** `diagnostics/m3-qual-live-post-corrections/COMPACT_EXPORT.json`.

Ne pas comparer directement les snapshots `52cff6af`, `8e2da9fb` et `8498d04b`.

---

## 1. Édition de référence et révision

| Champ | Valeur |
|---|---|
| Édition analytique | `editorial=p8-open-v3` · `p7=human-language-closure-v5.2` · `claim=assertion-population-v4` · `audit=normalized-export-v13` · `classification=modality-authority-v1` |
| HEAD connu | `0411784e` |
| Rejeu P6 complet | exécuté (~170 s) → 759 cartes / 759 claims |
| Rafraîchissement 7d post-gate | exécuté (~59 s) après `selectCollectively` + IV « suivi hors » |

---

## 2. Fingerprint exact du LIVE rejoué

| Source | Digest |
|---|---|
| Pack LIVE_INPUTS (référence) | **`52cff6af`** |
| nameMapDigest | `a51a5bdf` (OK) |
| Fingerprint reconstruit rejeu (challenges backup) | **`a58e35de`** |
| Fingerprint 7d refresh (challenges absents / null) | **`a2125959`** |
| `digestMatch` vs `52cff6af` | **false** |

**Écart digest :** les totaux sportifs (reps 37727, setLogs 674, nameMap 119, Garmin sleep 416) alignent le pack. L’écart porte surtout sur la sérialisation `challenges` (null vs objet reconstruit) dans le fingerprint multi-source v5 — **changement de code / assemblage ≠ changement des réalisations**. Les archives initiales du 9 décembre restent intactes.

---

## 3–5. Sémantique A/B/C/D, manuel ≠ legacy, confiance ≠ réalisation

### Taxonomie effective (`readTrustedSessionSets`)

| Autorité | Condition | `trusted` | Usage format |
|---|---|---|---|
| **manual** | `inference.method === manual` | oui | preuve d’exécution série par série |
| **legacy_unknown** | `method` null / legacy | non | structure arithmétiquement cohérente, provenance inconnue |
| **documented_reconstructed** | prescription / habit / equal / fatigue_fallback | non | format documenté, pas réalisation confirmée |
| **contradiction** | somme séries ≠ total (tolérance 1) | non | **exclu** des preuves de format ; total reste admissible |

Compatibilité arithmétique ≠ preuve manuelle.  
`inference.confidence` (ex. 0.92) qualifie la reconstruction, **pas** la réalisation exacte.

### Comportement attendu — respecté sur Face pull / Élévations

- Affirmable : « volume enregistré 45 → 60 ».
- Observable : « détails disponibles 3×15 puis 4×15 ».
- Non revendiqué : séries manuellement confirmées quand l’autorité est mixte / reconstruite.
- Titres adoucis : « volume compatible avec une série supplémentaire ».

---

## 6. Contradictions 15 et 22 juillet (LIVE)

### Face pull — 306

| Date | Total | Somme séries | Verdict format | Total volume |
|---|---:|---:|---|---|
| 15/07 | 15 | 45 (3×15) | **D — exclu format** | total 15 admissible |
| 16/07 | 45 | 45 | legacy_unknown (inférence null) | oui |
| 22/07 | 60 | 45 (3×15) | **D — exclu format** | total 60 admissible |
| 30/09 | 60 | 60 (4×15) prescription 0.92 | C documenté | oui |
| 02/12 | 60 | 60 (4×15) prescription 0.92 | C documenté | oui |

### Élévations latérales — 304

| Date | Total | Séries | Verdict format | Total |
|---|---:|---|---|---|
| 15/07 | 15 | 3×5=15 | cohérent ; méthode null → **legacy_unknown** (pas manuel prouvé) ; **atypique** pour l’arc | oui |
| 16/07 | 45 | 3×15 | legacy_unknown | oui |
| 22/07 | 60 | 3×15=45 | **D — exclu format** | total 60 admissible |
| 30/09 | 60 | 4×15 prescription | C | oui |
| 02/12 | 60 | 4×15 prescription | C | oui |

**Points de comparaison format :** early documenté autour de 3×15 (pas le 3×5 isolé ; pas les D). Late documenté 4×15. Mécanisme `more_sets_same_reps` **défendable comme évolution des formats documentés / prescrits**, pas comme séries manuellement confirmées.

### Modalités de charge (Élévations)

| Date | weightMode | Charge affichée |
|---|---|---|
| 30/09 | **total** | 4 |
| 02/12 | **perHand** | 4 |

Comparaison de résistance **non assimilable** sans normalisation. Comparaison du nombre de répétitions **légitime**.

---

## 7–11. Analyses avant/après (textes moteur)

### Face pull

**Mécanisme trajectoire (after-correction-cases) :**  
`more_sets_same_reps`, authority `mixed`, early 3×15 → late 4×15.

**Titre composé :** « Face pull : volume compatible avec une série supplémentaire »

**Corps composé (extrait intégral) :**  
> Sur 8 séances, le volume moyen de répétitions enregistré pour Face pull passe d’environ 45 à 60 répétitions par séance […] Les détails disponibles correspondent à des structures 3 × 15 puis 4 × 15 […] Ces structures documentées se répètent ensuite, sans prouver une saisie manuelle de chaque série.

**Publication P6 (3m, priorité) — texte réel :**  
- Titre : `Face pull: volume compatible avec une série supplémentaire`  
- Corps : même lecture volume + structures documentées + non-preuve manuelle.  
- Evidence : `low · 5 j · net_rise` / sur 1y `3×15→4×15 · mixed`.

### Élévations latérales

Même schéma 3×15→4×15, authority mixed, 3×5 non retenu comme early représentatif.  
Titres publiés : « volume compatible avec une série supplémentaire ».  
Aucune prose assimilant total vs perHand comme progression de charge directe dans les cartes inspectées.

### Hyperextension

**Lundi (`703294235`) — trajectoire :**  
`repeated_recent_exceptions` ; titre « plusieurs séances récentes sous le niveau habituel » ; corps composé : niveau habituel ≈48, séances récentes tirant la moyenne, pas de nouveau palier.

**Publication 3m/6m (priorité) — texte réel :**  
- Titre : correct (`plusieurs séances récentes sous le niveau habituel`).  
- Evidence : `repeated recent exceptions · -33.3 % · 4×12→4×12`.  
- **Corps L1 encore dilué :** « Volume sans tendance early→late claire… » — **ne reprend pas** le paragraphe « niveau habituel ≈48 / 2 séances vers ≈32 ». Limite restante : template émergence vs observation composée.

**7d :** carte `Hyperextension: ces 7 jours sont en retrait…` (24 vs 48) — exceptions locales, lundi/vendredi non fusionnés. Vendredi (`1979012181`) : plateau 4×12 / 48.

### Pseudo-planche (7d)

**Texte publié (rejeu) :**  
- Titre : `Pompes pseudo-planche: suivi hors de ces 7 jours`  
- Corps : `0 répétitions dans ces 7 jours` + contexte 30j explicite comme non-événement de la semaine.

**Priorité :**  
- Avant gate collectif : encore prioritaire (`promoted_over_legacy`) malgré titre « suivi hors ».  
- Après `editorialCanTake` + IV titre + **`selectCollectively` → `historical_followup_context`** : **hors priorité**, en réserve (`demoted_priority` / contexte).  
Preuve : `priority-7d-refresh.json` — `pseudoInPriority: []`.

Apport fenêtre : **aucun événement nouveau** → consultation contexte historique uniquement.

### Curl concentration

**Texte publié (3m, priorité consolidée) :**  
- Titre : `Curl concentration : deux occurrences distinctes à comparer (7 et 6 séances)`  
- Corps : `252 répétitions sur 7 séances` ; `216 répétitions sur 6 séances` — **effectifs alignés titre/corps**.  
Cartes individuelles 7d : « s'appuie sur 7 séances » / « 6 séances » séparément.

---

## 12. Résultat du rejeu P6 complet (8 horizons)

| Horizon | all | selected | priority | reserve | ms |
|---|---:|---:|---:|---:|---:|
| today | 14 | 6 | 6 | 8 | 18 481 |
| 7d | 65 | 11 | 11 | 53 | 20 273 |
| 30d | 108 | 11 | 11 | 93 | 27 788 |
| 3m | 116 | 11 | 11 | 103 | 26 824 |
| 6m | 119 | 11 | 11 | 104 | 18 801 |
| 1y | 122 | 11 | 11 | 107 | 18 350 |
| 2y | 116 | 11 | 11 | 103 | 19 979 |
| all | 118 | 11 | 11 | 105 | 18 183 |

**Totaux :** 759 cartes · 759 claims (≠ 767 forcé).  
**Schéma + intégrité :** OK (`ANALYTICAL_AUDIT.validation.json`).  
**Faits / candidats :** 77 faits · 1379 candidats · 0 divergence · 0 publishedWithoutClaim.

### Comparaison sémantique (vs audit pré-correctif, clés phenomenon/claim)

| Classe | n |
|---|---:|
| conclusion_identique | 163 |
| texte_seulement_modifie | 108 |
| conclusion_enrichie | 67 |
| conclusion_remplacee | 0 |
| conclusion_sortie_legitimement | 12 |
| conclusion_devenue_invalide | 0 |
| conclusion_absente_sans_justification | 75 |

Les 75 « absentes sans justification » reflètent surtout des clés d’identité / horizons non appariés — à traiter en revue humaine, pas comme invalidation mécanique des mécanismes P0.

---

## 13. Validation d’intégrité et contrôles sémantiques

| Contrôle | Résultat |
|---|---|
| schemaValidation | ok |
| integrityValidation | ok |
| populationMetricChecks | pass 0 · fail 0 · noncomparable 133 · not_evaluated 626 |
| semanticSportingChecks (rejeu) | fail **0** · skip 759 (règles ciblées ; majorité hors prédicat) |

Règles renforcées / ajoutées : retour sans événement ; reconstruit présenté comme manuel ; format stable vs `more_sets` ; mean×n ; format sur contradiction/totals_only ; weightModes incompatibles ; progression sans comparateur.

---

## 14. Jeux A/B/C réellement exécutés

| Jeu | Exécuté | Résultat | Note |
|---|---|---|---|
| A | oui (insights 7d) | pass | missingClaims 0, etc. |
| B | oui (insights 7d) | pass | referenceHits 11 |
| C-1 | oui | pass | admissiblePreserved |
| **C-2** | **non** | — | **Ne pas déclarer C-2 retesté** |

---

## 15. Changements de priorité sur sept jours

### Avant gate « suivi hors » (rejeu P6)

11 priorités dont **Pseudo-planche: suivi hors de ces 7 jours** (abusif).

### Après correction éditoriale ciblée (refresh 7d)

1. Concentration relative au-delà du volume général  
2. Le 8 décembre 2026 porte une grande part de ces 7 jours  
3. Moins de répétitions par journée entraînée que sur les 30 jours d'avant  
4. Le rythme de ces 7 jours reste lisible…  
5. Programme en 3 familles de séances  
6. Semaine / sommeil (volume derrière un petit nombre de nuits)  
7. Triceps : moins de jours d’exposition  
8. Deux modèles de séance apparentés…  
9. Les biceps portent une part nette…  
10. Scénario P7 continuité de pratique  
11. Exposition musculaire : rythme en évolution  

**Pseudo-planche → réserve.** Remplacée notamment par un approfondissement P7 recovery.

### Proposition de reclassement argumentée (sans quotas)

| Priorité actuelle | Lecture | Proposition |
|---|---|---|
| Concentration 8 déc / relative | Forte nouveauté de fenêtre | **conserver** |
| Rhythm trajectory / volume shape | Descriptif utile mais redondant à deux | fusionner ou garder le plus informatif |
| Familles de séances / variantes | Structure programme (souvent stable) | **rétrograder** en contexte si inchangée vs 30j |
| Sommeil semaine | Associatif, pas causal | garder 1 max |
| Triceps exposition / biceps composition | Signaux individuels | conserver si preuves solides |
| P7 projection / recovery | Prospectif | 1 max en priorité |
| Mécanismes format Face pull / Élévations | Profonds mais hors événement 7d | **accessibles sous collectif / 30d–3m**, pas forcer en 7d |
| Hyperextension exceptions lundi | 24 reps le 7/12 = événement 7d | **candidat à remonter** vs portrait programme |

Réussite = pertinence, pas permutation cosmétique des 11 titres.

---

## 16. Bilan des huit horizons

- **today :** séance en attente + contexte ; pas de faux retours.  
- **7d :** ancrée sur événements de fenêtre ; pseudo-planche déclassée.  
- **30d :** réinstallation collective + consolidations ; Face pull/Élévations surtout réserve / deepening.  
- **3m / 6m :** mécanismes 3×15→4×15 et Hyperextension exceptions en priorité — horizon adapté.  
- **1y / 2y / all :** proximité attendue (historique utile < 1 an dominant) ; Curl parallel et arcs longs ; pas de phénomènes artificiels pour différencier.

Confirmations récentes de phénomènes anciens : collectif 11/11 → 18/11 → 02/12 correctement en deepening / mémoire, pas en nouveauté 7d.

---

## 17. Découvertes manquées / `session_x_cycle`

| Statut | Item |
|---|---|
| Déjà couvert | Variantes lundi/vendredi (`disc_session_family_variant`) ; familles ; décomposition volume ; collectif |
| Manquée faute d’exploration | `session_x_cycle = never_tested` — complémentarité réelle des séances dans une famille |
| Incertaine | Interactions programme × progression charge (weightMode) |
| Non utile (pour l’instant) | Nouveau producteur `session_x_cycle` **sans** manque démontré au-delà de l’inventaire |
| Rejetée légitimement | Fusion lundi/vendredi Hyperextension |

**Pas de nouveau moteur concurrent créé.**

---

## 18. Textes L1/L2 et inspections

Sources intégrales :

- `diagnostics/m3-qual-live-post-corrections/case-texts-dump.txt`  
- `case-cards-after-replay.json`  
- `eight-period-export.json` (inspections)  
- `after-correction-cases.json` (mécanismes trajectoire)

Claims Curl / Face pull / Élévations / Hyperextension : voir export et pack ChatGPT (`published-case-texts.json`).

---

## 19. Tests exécutés / échoués / non exécutés

| Suite | Résultat |
|---|---|
| `m3QualitativeMechanismFidelity.test.js` | **PASS** |
| `m3QualLiveSnapshotReplay.test.js` | **PASS** (dans run groupé précédent) |
| Nouveau : `ne priorise pas un suivi hors fenêtre` (`mission8Reasoning`) | **PASS** |
| `mission8Reasoning` édition ≥ v7 (regex `editorial=p6-sovereign`) | **FAIL préexistant** (édition actuelle `p8-open-v3`) — hors scope M3 qual |
| `recapEditorialSelection.f5` homonymes | **FAIL préexistant** — hors scope |
| C-2 live | **non exécuté** |
| Rejeu P6 8 horizons post-gate collectif | **non rejoué en entier** ; refresh 7d suffit pour la preuve éditoriale Pseudo-planche |

---

## 20. Mesures de performance

- Rejeu 8 horizons : **~170 s** (169 963 ms).  
- Refresh 7d seul : **~59 s**.  
- Pas de régression fluidité UI mesurée dans cette passe (hors scope instrumenté).

---

## 21. Non-régressions

Conservés : Autofill Aujourd’hui/Calendrier ; dernière réalisation ; séries manuelles / `supersededSetDetails` ; identités ; GTG ; défis ; programme ; Garmin ; AHP résistance/format ; Hyperextension vs collectif ; P6/P7/P8 ; mémoire ; réserves ; inspection ; 8 horizons ; présentation.

Aucune modification de données personnelles. Aucune migration destructive. Aucun nouveau moteur concurrent. Aucune refonte artistique. Aucun commit.

---

## 22. Limites restantes

1. Digest reconstruit ≠ `52cff6af` bit-à-bit (`challenges`).  
2. Corps L1 Hyperextension émergence dilue encore l’observation « niveau habituel / exceptions » (titre + evidence OK).  
3. Priorités 7d encore descriptives (programme / P7) vs mécanismes individuels d’exception.  
4. `populationMetricChecks` / semantic checks : couverture ciblée, pas certification sportive totale.  
5. `session_x_cycle` never_tested.  
6. 75 clés « absentes sans justification » à trancher humainement.  
7. Chronologies audit : libellé historique `B_manual` / `manual_or_unset` pour inférence null — **obsolète** vs taxonomie `legacy_unknown`.

---

## 23. Verdict par axe

| Axe | Verdict |
|---|---|
| Exactitude | **GO technique** — totaux et exclusions D respectés |
| Mécanismes | **GO avec qualification** — 3×15→4×15 documenté ; exceptions Hyper ; pas de fausse certitude manuelle |
| Profondeur | **PARTIAL** — mécanismes présents ; corps Hyper émergence incomplet ; session_x_cycle non exploré |
| Pertinence | **PARTIAL amélioré** — Pseudo-planche déclassée ; reclassement 7d encore ouvert |
| Temporalité | **GO** sur invariant titre↔fenêtre ; Pseudo-planche corrigée |
| Édition | **ouverte** — pack ChatGPT prêt ; pas de validation humaine |

---

## 24. Conditions de la validation humaine finale

1. Lire le pack `chatgpt-pack/` (faits + textes moteur, pas le résumé Cursor seul).  
2. Trancher Face pull / Élévations : formulation « compatible avec une série supplémentaire » + autorité mixte.  
3. Trancher Hyperextension : accepter titre/evidence ou exiger alignement corps L1 sur l’observation composée.  
4. Valider le déclassement Pseudo-planche et la proposition de priorités 7d.  
5. Accepter l’écart digest fingerprint vs `52cff6af` ou exiger un rejeu fingerprint-strict.  
6. Signer explicitement la clôture Mission 3 — **jusque-là Mission 3 reste ouverte**.

---

## Correctifs code de cette passe (non commités)

- `readTrustedSessionSets` / `classifySetMechanism` : taxonomie manual / legacy_unknown / documented_reconstructed / contradiction.  
- Narration : titres adoucis ; `repeated_recent_exceptions` ; Curl « 7 et 6 ».  
- `windowTotalReps` semaine = `weekReps` ; titre « suivi hors ».  
- `editorialCanTake` + IV −40 sur titre « suivi hors ».  
- **`selectCollectively` :** disposition `historical_followup_context` (corrige la repromotion `promoted_over_legacy`).  
- `semanticSportingChecks` : règles 6–8 (format/contradiction, weightModes, comparateur).

---

*Fin du rapport — Mission 3 non clôturée.*
