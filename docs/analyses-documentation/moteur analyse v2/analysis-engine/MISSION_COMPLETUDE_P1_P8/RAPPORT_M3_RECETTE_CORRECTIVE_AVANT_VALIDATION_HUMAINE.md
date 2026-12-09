# RAPPORT M3 — Recette corrective avant validation qualitative humaine

**Date :** 2026-12-09  
**Commit Git :** aucun (sans autorisation)  
**Mission 3 :** **ouverte** — ce document n’accorde pas la validation humaine.  
**Diagnostics :** `diagnostics/m3-qual-recette-corrective/`  
**Pack ChatGPT :** `diagnostics/m3-qual-recette-corrective/chatgpt-pack/`

---

## Verdicts distincts

| Plan | Verdict |
|---|---|
| **Technique** | **PASS conditionnel** — édition homogène 8 horizons produite ; populations Hyper cohérentes ; F5 homonymes PASS ; contrôles sémantiques réellement exécutés ; C-2 clarifié (pas faussement PASS). |
| **Qualitatif** | **PARTIAL — évaluable** — textes et chiffres alignés sur les preuves ; jalons sans correspondance conservés indéterminés ; hiérarchie 7d défendable sans forçage. |
| **Mission 3** | **Non clôturée** — validation humaine explicite requise. |

---

## 1. Édition canonique post-corrections

| Élément | Valeur |
|---|---|
| Snapshot | `diagnostics/m3-qual-audit-2026-12-09/replay/LIVE_INPUTS.json` + défis depuis backup RO |
| Digest rejeu | `a58e35de` (attendu historique `52cff6af` — **non forcé**) |
| nameMapDigest | `a51a5bdf` |
| challengeKeys | 1 (source backup) |
| Édition | `editorial=p8-open-v3` · `p7=human-language-closure-v5.2` · `claim=assertion-population-v4` |
| Cartes / claims | 759 / 759 |
| Schéma / intégrité | OK / OK |
| Durée rejeu | ≈302 s |

Les huit horizons ont été rejoués sur **le même snapshot**. Archives antérieures conservées (`m3-qual-live-post-corrections/`, `m3-qual-convergence-finale/`).

| Horizon | Priorité | Réserve | Accessible | ms |
|---|---:|---:|---:|---:|
| today | 6 | 8 | 14 | 18 172 |
| 7d | 11 | 53 | 64 | 16 359 |
| 30d | 11 | 93 | 104 | 24 782 |
| 3m | 11 | 103 | 114 | 30 008 |
| 6m | 11 | 104 | 115 | 47 976 |
| 1y | 11 | 107 | 118 | 50 994 |
| 2y | 11 | 103 | 114 | 49 777 |
| all | 11 | 105 | 116 | 61 164 |

---

## 2. Hyperextension — populations 24 / 32 / 48

### Problème

Le texte mélangeait :
- moyenne des **exceptions** (24 + 24 → **24**) ;
- moyenne d’arc tardive (24 + 48 + 24 → **32**) ;
- et une affirmation « moins de séries (4 → 3) » sur journaux **reconstruits**.

### Correctifs partagés (pas un replace Hyper)

- `classifyShape` expose `recentExceptionMean` / `recentExceptionValues` / `lateArcHalfCount` distincts de `lateMean`.
- `formatRepeatedExceptionsMain` cite **≈24** pour les réalisations, et **≈32** seulement comme moyenne d’arc mixte.
- `fewer_sets` non asserté si `repeated_recent_exceptions` / `outlier_driven` ou `authority ≠ manual`.

### Preuve

Probe `hyper-populations-before-after.json` : **PASS**  
Publication 3m (édition homogène) :

> Niveau habituel ≈48. 2 réalisations récentes ≈24 (dernière : 24). Moyenne des 3 dernières séances de l’arc ≈32 mélange encore ces exceptions… sans palier installé.

7d : carte « 24 du 7 décembre ≈50 % sous l’habituel » (une seule séance dans la fenêtre) — cohérent.  
Pseudo-planche : réserve `historical_followup_context` (0 reps fenêtre).  
Face pull / Élévations latérales : conservés (30d→all).

---

## 3. Contrôles sémantiques — couverture réelle

Mesure sur audit post-corrections **avec** validateur enrichi (lecture `metricFacts` / `volume` / `composedEvidence` / `claim.proof` + alias plats `meanPerSession`) :

| Compteur | Avant | Après | Δ |
|---|---:|---:|---:|
| Exécutés | 5 | 81 | +76 |
| Réussis | 5 | 60→81* | + |
| Échoués | 0 | 21 (audit ancien) / **0** (édition homogène) | — |
| missing_fields | 878 | 559 | −319 |
| Applicables | 883 | 640 | −243 (règle mean×n recentrée) |
| Non applicables | 6707 | 6950 | + |

\* Sur l’édition homogène rejouée : `executed=81`, `fail=0`, `missing_fields=559`.  
Les 21 fails sur l’audit ancien démontrent que le validateur **détecte** des défauts quand les preuves le permettent — pas un taux artificiel.

Tests discriminants : pass (conformes + non conformes).

---

## 4. Requalification des 75 différences

`editorial-correspondence-75-requalified.json` — softHit ≠ équivalence.

| Disposition | n |
|---|---:|
| même phénomène / même conclusion | 23 |
| changement d’horizon | 18 |
| déclassement légitime | 9 |
| redondance sommeil | 9 |
| même famille / conclusion différente | 6 |
| indéterminé | 7 |
| possible effet code/snapshot | 3 |

**unjustifiedCount = 9** (non forcé à 0). **possibleCount = 7** (incertitude conservée).

Spotlight :
- **50 km** → `jalon_meme_famille_valeur_differente` (faux ami **10 km**) ;
- **100 h**, **250 km**, **10 tractions** → `jalon_sans_correspondance_valeur` ;
- **Phase collective d’augmentation de charge** → indéterminé / couverture clé différente.

---

## 5. F5 — homonymes

Cause : boucle jalons bloquait `usedKind` même avec `exerciseId` distincts + plafond milestone sans overflow d’occurrences distinctes.

Correctif : alignement sur `canTake` + soft overflow milestone pour **autre** `exerciseId`.

Tests `recapEditorialSelection.f5` : **23/23 PASS**, y compris « même nom + même date + ids distincts → 2 cartes ».

---

## 6. C-2 — clarification

| Observation | Lecture |
|---|---|
| 312 deepenings, 76 `collective_support_not_interchangeable` | Comportement **conforme** (support ≠ équivalence) |
| 0 absorption ≥8 sans preuves | Scénario **négatif** C-2 **non déclenché** |
| `gameCCases` = `[C-1]`, `negativeC2=0` | Pas un FAIL absorption ; **pas** une recette C-2 négative complète non plus |

**Statut :** `C-2_NEGATIF_ABSENT__DEEPENINGS_CONFORMES_PRESENTES`  
Ne pas déclarer « recette live C-2 complète PASS ».

---

## 7. Hiérarchie éditoriale — 11 priorités 7d

Conservée **sans modification de composition**.

Raisons :
- Fenêtre 7d = concentration 8 déc., rythme, sommeil, composition biceps, exposition, programme (lundi/vendredi), projection P7.
- Les **deux** exceptions Hyperextension (23 nov. + 7 déc.) ne sont **pas** toutes dans la fenêtre 7d → thèse `repeated_recent_exceptions` correctement portée en **3m/6m**, pas forcée en priorité 7d.
- Complémentaires utiles en réserve (Hyper structure, reprise collective, pseudo-planche hors fenêtre).
- Aucune carte clairement moins informative n’occupe un slot au détriment d’une découverte nettement plus instructive **dans le contrat de fenêtre**.

Détail : `chatgpt-pack/hierarchy-7d.json`.

---

## 8. Jeux A/B/C (édition homogène, insights 7d)

| Jeu | Pass | Note |
|---|---|---|
| A | true | 0 conflit factuel / 0 claim manquant |
| B | true | 11 referenceHits |
| C | true | case C-1 seulement — ≠ C-2 |

---

## 9. Non-régressions contrôlées

- Aujourd’hui / calendrier, autofill, réalisation validée : inchangés dans le périmètre.
- Séries manuelles vs reconstruites / `supersededSetDetails` : autorité respectée dans la prose.
- GTG, défis (backup), Garmin, programme, AHP, consolidations, P6/P7/P8, mémoire, réserves, 8 horizons : présents.
- Aucun commit. Aucune mutation destructive des données personnelles. Aucun moteur concurrent.

---

## 10. Défauts encore ouverts

1. `missing_fields` sémantiques restants (559) — champs absents des preuves, non inventés.
2. Jalons 100 h / 250 km / 10 tractions / phase collective — indéterminés.
3. C-2 négatif non rejoué comme cas live (absence ≠ PASS scénario).
4. Micro-ponctuation Hyper (point avant « La moyenne… ») corrigée **après** le snapshot homogène ; populations déjà correctes dans l’édition.
5. Digest `a58e35de` ≠ `52cff6af` (sérialisation défis) — identité documentée.

---

## 11. Conditions de validation humaine finale

1. Lire l’édition `a58e35de` (pas l’archive Hyper pré-correctif).
2. Vérifier Hyper 3m/6m : 48 / 24 / 32 distincts ; pas de « moins de séries » assertif.
3. Vérifier 7d : pseudo-planche hors priorité ; concentration 8 déc. ; pas de fusion F5 abusive.
4. Examiner le registre 75 requalifié (indéterminés conservés).
5. Accepter explicitement que C-2 live = deepenings conformes, pas recette négative complète.
6. **Dire explicitement** si la Mission 3 est validée qualitativement.

---

## 12. Pack ChatGPT (22 points)

Voir `diagnostics/m3-qual-recette-corrective/chatgpt-pack/COMPACT_EXPORT.json` et README associé.
