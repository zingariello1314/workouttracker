# RAPPORT M3 — Validation technique et évaluation qualitative

**Date :** 2026-12-09  
**Nature :** continuité Mission 3 (pas de nouvelle phase architecturale).  
**Aucun commit** effectué dans cette intervention.  
**Données personnelles :** non mutées (rejeu RO + profils isolés / scripts).  
**Mission 3 globale :** **non clôturée** — validation humaine encore requise.

---

## 1. Révision du code et édition analytique

| Champ | Valeur |
|---|---|
| HEAD | `0411784e` |
| `analysisEdition` | `editorial=p8-open-v3` … `consolidation=narrative-coherence-v4` … (clé de **code**) |
| Fingerprint rejeu pack | `8498d04b` (≠ `ecc502e6` — défi source exact toujours absent) |
| Cartes / claims audit | **764 / 764** |

---

## 2. Bilan correctif Calendrier / Garmin

### Diagnostic

`garminDataLoaded` mélangeait :

1. Autorisation d’afficher la grille (incorrect)  
2. Fin réelle du chargement Garmin  
3. Déclenchement des badges année  

Le timeout **800 ms** forçait `garminDataLoaded=true` si `!dbReady`, transformant une source **en attente** en source **settled** (souvent interprétée comme vide). Or `loadAllData(!dbReady)` renvoie `EMPTY_ALL_DATA` — un appel prématuré aurait aussi faussé « empty ».

### Contrat corrigé

Module `src/utils/garminCalendarLoadStatus.js` :

| Statut | Sens | `garminDataLoaded` |
|---|---|---|
| `pending` | DB ou fetch en cours | false |
| `ready` | payload présent | true |
| `empty` | chargé, sans données | true |
| `error` | échec de chargement | true |

- Grille **toujours** utilisable (acquis précédent conservé).  
- Bandeau soft seulement si `pending` ou `error`.  
- **Plus de timeout** qui ment « chargé ».  
- `data-garmin-status` exposé sur la grille.  
- Consommateurs : `CalendarTab`, `CalendarHeatmap` (cache year-pack, badges). Sidebar inchangé (attend déjà `dbReady`).

---

## 3. Tests disponibilité Garmin

| Scénario | Couverture | Résultat |
|---|---|---|
| DB non prête | unit `db_not_ready` | reste `pending` |
| Load avec métriques | unit `load_ok` | `ready` |
| Load vide | unit | `empty` settled |
| Erreur | unit | `error` settled |
| Arrivée tardive cache | unit `cache_notify` | `empty`→`ready` |
| Peek null à l’init | unit | `pending` |
| Grille utilisable sans Garmin | E2E L1F antérieur + contrat UI | conservé |

**6/6 tests unitaires PASS** (`garminCalendarLoadStatus.test.js`).

---

## 4. Rejeu P6 final après C-2

Script : `scripts/m3-reassemble-comparable.mjs`  
Sorties : `diagnostics/m3-p6-reassembly/`

| Métrique | Valeur |
|---|---|
| Digest | `8498d04b` |
| `schemaOk` | **true** |
| `integrityOk` | **true** (après correction alias parent) |
| Cartes | **764** |
| Jeu A | **PASS** |
| Jeu B | **PASS** |
| Jeu C | **PASS** |

---

## 5. Registre des huit approfondissements C-2

Parent cible : `disc_format_consolidation|ex:1993865426|2026-12-07`  
Titre publié : « Le répertoire tient le même niveau » (`disc_repertoire_stability`)

| Critère | Résultat |
|---|---|
| Enfants distincts (mouvements) | 8 — Tractions, Hyperextension, Curls, Pompes, etc. |
| Disposition | `deepening_accessible` / cartes `deepening_of_collective` |
| `groupingKind` | `collective_support_not_interchangeable` |
| Accessibles en réserve | **oui** (`accessibleAsCard: true`, 8/8 audit sport) |
| Preuves | 16 dispositions withProof (enfants × périodes) ; **10** titres deepenings dans réserve 7d insights |
| Duplication éditoriale forcée | non — parent collectif + enfants consultables |

Preuves : `c2-detail.json`, `diagnostics/m3-convergence-finale/c2-sport-audit.json`.

Correction technique associée : stamp immédiat du parent + alias `orphan_parent_id_alias` dans `p6Publication` (court id vs occurrence `gap:…`).

---

## 6. Jeux A / B / C

Voir §4. C-2 n’est plus un cas d’échec d’absorption sans preuve : les enfants sont des **supports collectifs**, pas des équivalences.

---

## 7. Intégrité de l’audit

- Schéma OK  
- Intégrité OK (`orphan_parent` résolus)  
- 764 cartes / 764 claims alignés  

---

## 8. Preuve P8 AHP complète (7→9)

Preuve : `diagnostics/m3-convergence-finale/ahp-mutation-fidelity.json` — **GO**

| Champ | Avant | Après |
|---|---|---|
| Charge clé B (28 juil.) | 8 kg | 9 kg |
| Texte | 7→**8** kg | 7→**9** kg |
| `loadBefore` / `loadAfter` / `delta` | 7 / 8 / 1 | 7 / 9 / **+2** |
| `deltaUnit` | kg | kg |
| `progressionDimension` | load | load |
| Format | 3×12 (36 reps) | 3×12 |
| Dates sources | 2026-07-23 → 28 | inchangées |
| Fingerprint données | distinct | **changé** (`6580eb85` après) |
| `analysisEdition` | inchangée (code) | inchangée |

**Chemin :** mutation **programmatique isolée** (pas un crayon UI produit). Distinction explicite conservée.

UI antérieure (L1F) avait déjà montré 7→9 dans le DOM après `updateData`.

---

## 9. Fingerprints / révisions des huit horizons

### Transmission diagnostique

`RecapTab` enrichit désormais `window.momentumAnalysisExportState` avec :

- `fingerprintDigest`  
- `dataRevision`  
- `liveFingerprint`  
- `publicationId`  
- `analysisWindow`  
- `insights` / `insightsPublication`  

(≠ `edition` = clé de code.)

### Rejeu pack (hors UI)

| Période | Prioritaires | Réserve | Deepenings | AHP |
|---|---|---|---|---|
| today | 6 | 8 | 0 | 0 |
| 7d | 11 | 42 | 10 | 0 |
| 30d | 11 | 89 | 31 | 0 |
| 3m | 11 | 99 | 28 | 0 |
| 6m | 11 | 110 | 29 | 1 |
| 1y | 11 | 113 | 25 | 1 |
| 2y | 11 | 109 | 25 | 1 |
| all | 11 | 111 | 25 | 1 |

Fingerprint pack commun : `8498d04b`. Consultation seule ne change pas l’édition code.

---

## 10. Non-régression et performance

| Test | Résultat |
|---|---|
| Garmin status (6) | PASS |
| C-2 equivalence + discriminant (4) | PASS |
| Rejeu P6 ~96–128 s | OK |
| AHP fidelity | GO |
| Today↔Cal / AHP UI (acquis) | non rejoués (déjà GO) |

Pas de nouveau moteur, pas de migration destructive.

---

## 11. Corpus qualitatif

Export :  
- `diagnostics/m3-convergence-finale/qualitative-corpus.json`  
- `diagnostics/m3-convergence-finale/qualitative-corpus-index.md`

Contient : 8 horizons, prioritaires / complémentaires / deepenings / AHP, meilleurs & faibles heuristiques, stride indépendant, cas sportifs obligatoires, **53 textes 7d** (population ≠ 46 historiques — documenté).

> **Ce corpus ne constitue pas une évaluation humaine.**

---

## 12–18. Évaluation qualitative (documentaire / automatique)

### Méthode

Lecture stratifiée du corpus + heuristiques. **Pas** de jugement humain externe exécuté dans cette session.

### Exactitude

- Fortes : AHP charge/format, maintiens individuels C-2, reprises datées.  
- Vigilance : cartes « en attente de séance » et ratios 7j — exactes mais parfois ordinaires.

### Pertinence

- Forte : reprise collective multi-mouvements avec continuum de dates.  
- Faible marginale : parts musculaires (« les biceps portent X % ») déjà proches d’un compteur.

### Profondeur

- AHP : explique résistance ≠ hypertrophie / force max — bon.  
- Certaines compositions : juxtaposition de % sans mécanisme d’entraînement.

### Compréhension sportive

- Présente : formats, charges, interruptions, répertoire, Hyperextension multi-séances.  
- À renforcer : lien prescription vs réalisé (surtout après invalidation autofill 48→24 documentée utilisateur), séries fiables vs reconstruites.

### Pertinence temporelle

- 7j riche (53 cartes) ; horizons longs répètent souvent les mêmes familles avec réserve croissante.  
- Risque : même thèse sur plusieurs horizons sans valeur historique supplémentaire.

### Valeur informative marginale

- Deepenings C-2 : bonne (détail mouvement sous collectif).  
- Faibles : reformulations de structure/ratios déjà couvertes.

### Rédaction

- Globalement français naturel.  
- Meilleures cartes ouvrent sur la thèse ; les faibles restent des bilans chiffrés.

### Calibration

- AHP correctement prudent.  
- Certaines cartes « promoted_over_legacy » montent des stats ordinaires trop haut.

### Meilleures analyses (exemples)

1. Reprise collective datée (continuité + liste mouvements).  
2. AHP Curl marteau charge à format comparable.  
3. Hyperextension : accumulation multi-séances 30j.

### Plus faibles (exemples)

1. Parts musculaires 7j sans transformation.  
2. Ratios structure génériques.  
3. Priorisation de stats familières (`demoted_memory` parfois inversé vs priorités utiles).

### Découvertes manquées (hypothèses à valider humainement)

| Piste | Faisabilité | Statut probable |
|---|---|---|
| Hyperextension lun/ven contrastées post-correction 24 reps | données dispo | à vérifier si carte dédiée existe |
| Abstention explicite séries reconstruites vs manuelles | partiel | sous-exposé |
| Programme prescrit ≠ réalisé sur fenêtre courte | données dispo | couverture inégale |
| Sommeil causal | incomplet | correctement non forcé |

### Répétition / priorité

- Budget ~11 prioritaires stable ; réserve 42→113 selon horizon.  
- Répétition inter-horizons des mêmes kinds (repertoire, ratios, returns).

### Stratégies temporelles

- Court terme : dense, parfois redondant.  
- Long terme : AHP et stabilité mieux portés ; peu de « lecture historique nouvelle » systématique.

---

## 19. Comparaison à la spécification

| Exigence | État |
|---|---|
| Exactitude calcul / publication | Technique **GO** |
| Analyses riches & distinctes par horizon | **PARTIEL** (abondance oui ; différenciation qualitative à juger) |
| Approfondissements accessibles | **GO** (C-2 deepenings) |
| Pas de clôture sans humain | respecté |

---

## 20. Classement des améliorations nécessaires

| Priorité | Amélioration | Dépendance |
|---|---|---|
| P0 | Recette humaine sur corpus (masquer scores) | corpus prêt |
| P1 | Réduire priorisation des stats ordinaires (composition/ratio) | sélection éditoriale |
| P1 | Cartes contrastées Hyperextension lun/ven si faits le permettent | détecteur existant / règles |
| P2 | Différenciation réelle des horizons longs (valeur historique marginale) | stratégie temporelle |
| P2 | Exposition UI fingerprint (déjà diagnostic) | optionnel produit |
| P3 | Nouvelles familles AHP | **seulement après** bilan manques humains |

---

## 21. Tests exécutés / échoués / non exécutés

| Item | Statut |
|---|---|
| Garmin unit | PASS |
| C-2 unit + discriminant | PASS |
| Rejeu P6 | PASS (intégrité OK) |
| AHP fidelity script | GO |
| Corpus qualitatif | produit |
| Évaluation humaine indépendante | **NON EXÉCUTÉE** |
| Mutation AHP via contrôle UI produit | non (programmatique seulement) |
| E2E Today↔Cal / AHP UI | non rejoués (acquis) |

---

## 22. Limites de l’évaluation indépendante

- Pas d’évaluateur extérieur dans cette session.  
- Heuristiques de score ≠ jugement sportif.  
- Pack digest ≠ archive `ecc502e6`.  
- Population 7d = 53 ≠ 46 historiques.  
- Les jeux A/B/C automatiques **ne remplacent pas** l’évaluation qualitative humaine.

---

## 23. Verdicts distincts

| Axe | Verdict |
|---|---|
| **Technique** | **GO** (Garmin contrat, P6+C-2, AHP 7→9, intégrité, jeux A/B/C, fingerprints exposés) |
| **Qualitatif** | **PARTIAL / PRÊT POUR HUMAIN** — corpus et observations prêts ; jugement éditorial indépendant **manquant** |

**Global Mission 3 :** toujours **ouverte**.

---

## 24. Conditions restantes pour validation humaine Mission 3

1. Faire lire le corpus (`qualitative-corpus.json` + index) à un évaluateur **sans** scores internes.  
2. Trancher Hyperextension 7 déc. (24 reps réels) vs narrations encore ambiguës.  
3. Valider que les deepenings C-2 sont **utiles** en UI (Explorer), pas seulement présents.  
4. Décider des P1 de sélection éditoriale avant tout nouvel AHP.  
5. Ne clôturer Mission 3 qu’après cette validation éditoriale indépendante.

---

## Annexes diagnostics

- `diagnostics/m3-p6-reassembly/` — audit, validation, jeux, c2-detail, eight-period-export  
- `diagnostics/m3-convergence-finale/ahp-mutation-fidelity.json`  
- `diagnostics/m3-convergence-finale/c2-sport-audit.json`  
- `diagnostics/m3-convergence-finale/qualitative-corpus.json`  
- `diagnostics/m3-convergence-finale/qualitative-corpus-index.md`  
- `src/utils/garminCalendarLoadStatus.js`
