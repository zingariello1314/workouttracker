# DIAGNOSTIC CIBLÉ — Avant enrichissement analytique

**Date :** 2026-12-08  
**Nature :** diagnostic technique uniquement — **aucune implémentation**  
**Référence UX :** `RAPPORT_CORRECTIONS_ANALYSES_UX.md` (PARTIAL, 2026-12-08)  
**Édition courante :** `editorial=p8-open-v3` · `p7=human-language-closure-v5.2`

Les documents de réflexion (séries, connaissances, modération, identités, analyses collectives) sont traités ici comme **propositions de conception**, pas comme fonctionnalités livrées.

---

## A — Cartographie factuelle

Légende statut : `déjà calculé` · `disponible non exploité` · `couverture insuffisante` · `absent` · `non vérifié`

| Capacité | Composant existant | Appelé dans le pipeline ? | Données fiables ? | Utilisé par les analyses ? | Visible dans l’export ? | Écart réel / statut |
|---|---|---|---|---|---|---|
| Identité stockage (`storageId` / clé `date_id`) | `reps`, `checkedExercises`, `resolveStorageExerciseIdentity` | Oui | Oui si clé présente | Oui (trajectoires par id) | Partiel (`metrics.exerciseId`) | **déjà calculé** |
| `originalId` / banque | Snapshot programme + resolve identity | Oui (résolution noms) | Variable (hash ambigu → pas de nom) | Surtout libellés / export | Partiel | **déjà calculé**, parenté sportive **non** |
| `movementKey` | `recapExerciseIdentity.movementKey` | Oui | Seulement familles pompes / holds | Oui (jalons) | Rare | **couverture insuffisante** hors pompes/holds |
| `returnTimelineKey` (post-correctif 8/12) | `recapMilestoneEngine.js:L34-L45` | Oui (`detectRecapMilestones`) | Nom documenté ou id | Oui (retours) | Via `gapDays` | **déjà calculé** — risque homonymes vrais |
| Rôles identité (stockage / occurrence / mouvement) | `movementIdentity.identityRoles` | Peu appelé hors helpers | Contractuel | Soft (`sameNameActiveDuringGap`) | Non systématique | **disponible non exploité** comme modèle produit |
| Clé éditoriale exercice | `exerciseIdentityKey` (id seul, pas de nom) | Oui (P6 / parenté) | Oui | Dédup éditoriale | Indirect | **déjà calculé** — **ne fusionne pas** par nom |
| `sessionFamilyId` / créneau | `collectiveReview`, `analyticalExploration`, detectDiscoveries | Oui (collectif) | Souvent `dayKey` / heuristique | Reprise collective | Partiel | **couverture insuffisante** vs journées A/B/C programme |
| Version programme historique | `calendarDayPlanSnapshots`, journal P34 | Oui si snapshots | Selon provenance | PvP / adhérence | Rare dans cartes | **disponible** si snapshot ; sinon abstention |
| Planned vs performed | `assessPlannedVsPerformed`, `assessHistoricalPlans` | Oui (adhérence, structure, carte journées) | Abstient si `CURRENT_ONLY` / `UNKNOWN` | Oui quand plan fiable | Partiel | **déjà calculé** sous condition |
| Prescriptions séries/reps/charge | Snapshot exercises + `matchPrescription` | Oui | Si plan éligible | Format / omission | Peu | **déjà calculé** (plan) |
| Séries réalisées fiables | `readTrustedSessionSets`, `exerciseSessionSetsResolver` | Oui (trajectoire, sessionWorkProfile) | `trusted` seulement si non reconstruit | Mécanismes / consolidation | Souvent omis si non trusted | **déjà calculé** ; reconstruit **exclu** des preuves fortes |
| Charge / résistance | `readRecordedLoad`, `compareResistanceAtFormat`, `collectResistanceProgressions` | Partiel | Si `exerciseWeights` | Jalons charge ; peu AHP | Faible | **disponible non exploité** largement |
| Format à volume constant | `sameVolumeDifferentFormat` (PvP) ; `exerciseFormatConsolidation` (shadow) | Oui (detect + shadow) | Si sets trusted | Consolidation / format | Variable | **déjà calculé** (qualification) |
| Densité / durée | Défis timed ; challenges format-time | Oui (endurance) | Durées connues seulement | Cartes défis | Partiel | **couverture insuffisante** muscu classique |
| Connaissances `sk.*` | `sportingKnowledgeRules.js` | Oui via couches **P7** (`ruleRef`) | Règles versionnées | Implications / interdits | `sportKnowledgeRefs` | **déjà calculé** pour P7 ; **pas** sélection AHP/P6 |
| AHP multi-familles | `composeCandidateQuestions` / `runAhpDiscoveryPass` | Oui | Dépend signaux + facts | Cartes AHP | Investigations exportables | **déjà calculé** borné aux familles listées |
| Reprise collective | `exploreCollectiveReturnFlat`, `composeCollectiveReturnReading` | Oui | gapDays individuels + spanDates | Oui | Oui (metrics) | **déjà calculé** — voir risque 28 vs 14 |
| Trajectoires parallèles (Hyperextension) | `parallelTrajectoryComposition` | Oui | Par **id** distinct | Oui | Oui | **déjà calculé** ; lien programme **non** |
| Export inspection | `serializeConclusion` (`analysisPeriodExport.js`) | Oui | Ce que les producteurs mettent dans metrics/claim | Inspecteur | Oui mais **tronqué** | Écart : profondeur calculée ≠ toujours sérialisée |
| L2 lecture approfondie | `buildFamilyCompositionReadingLevels`, composers collectifs, `recapAnalysisDepth` | Partiel | Selon producteur | Quelques familles | Inspecteur | **couverture insuffisante** (pas universel) |
| Invalidation 8 horizons | `buildEightPeriodWindows` / P8 | Oui (mécanisme) | — | Recalc | — | Mécanisme **présent** ; campagne systématique **non démontrée** |

---

## B — Causes et risques (concrets)

### B1 — Faux rapprochement d’identité par nom

**Chemin :** `returnTimelineKey` (`recapMilestoneEngine.js:L34-L45`) : `movementKey` → sinon `name:${normalized}` → sinon `id:`.

**Effet :** corrige Bent-Arm mercredi/dimanche (même libellé, ids distincts).  
**Risque :** deux **vraies** variantes homonymes (équipement / angle différent) partagent la même timeline de retour.

**Contre-poids existants :**
- Trajectoires / éditorial : `exerciseIdentityKey` reste **par id** (pas de fusion).
- `identityRoles` / commentaire `movementIdentity.js` : « deux lignes de même nom ne sont pas fusionnées » pour le modèle d’occurrence.
- `sameNameActiveDuringGap` : signal soft, ne fusionne pas les stats.

**Niveau de preuve :** **démontré dans le code** (contrat actuel). Cas B (variantes homonymes) : **non couvert** par un critère plus fort que le nom.

**Extension sans second système :** ajouter une **relation** explicite `occurrenceRelatedBy` (même `originalId` / bank key / prescription day pair) consommée par les assertions de *portée* (« geste » vs « emplacement »), sans changer la clé de stockage ni fusionner les trajectoires id.

### B2 — Confusion prévu / réalisé

**Chemin :** `assessPlannedVsPerformed` abstient si provenance `CURRENT_ONLY` / `UNKNOWN` ; `matchPrescription` + `sameVolumeDifferentFormat`.  
**Risque résiduel 40/60 :** UI 40 vs backup 60 = **divergence temporelle non tranchée** (rapport UX) ; hypothèse prescrit 4×15 réutilisé = **non démontrée**.  
**Niveau :** correctifs unitaires **démontrés** ; E2E produit **non démontré**.

### B3 — Séries inférées prises pour observations

**Chemin :** `readTrustedSessionSets` → `trusted: !reconstructed` ; source `reconstructed_*` vs `recorded`.  
**Preuve :** code explicite ; tests régressions visibles.  
**Risque :** faible **si** consommateurs respectent `trusted` — déjà le cas trajectoire / sessionWorkProfile. Producteurs qui liraient `exerciseSetLogs` bruts sans resolver : à surveiller.

### B4 — Perte de contexte programme (A/B/C, mercredi vs dimanche)

**Chemin :** `sessionFamilyId` souvent heuristique (`dayKey`) ; pas de modèle produit stable « journée C du programme vX ».  
Snapshots `calendarDayPlanSnapshots` + P34 journal : **disponibles** quand capture historique ok.  
**Risque :** absence dans un créneau lue comme interruption générale — **atténué** pour jalons retours (nom) et exit répertoire (homonyme), **pas** pour toute assertion d’emplacement.

### B5 — Contradiction composition vs faits (28 j. vs 14 j.)

**Chemin exact :** `exploreCollectiveReturnFlat` (`analyticalExploration.js`) :
- Chaque participant porte son `gapDays` individuel (ex. 28 entre 14 oct et 11 nov).
- `spanDays` = écart entre **dates de reprise** du groupe.
- `sameWindow = spanDays <= 14` décide la co-temporalité de l’épisode collectif.

**Verdict :** ce n’est **pas** forcément un bug arithmétique : deux métriques différentes. Le défaut éditorial survient si la prose collective présente 14 j. comme si c’était l’interruption de chaque mouvement.  
**Code actuel :** conserve cette distinction ; `composeCollectiveReturnReading` peut encore parler « après environ N semaines » via `moves[0].gapDays`.  
**Niveau :** **cause prouvée** dans le code courant.

### B6 — Relations sous-explorées

AHP familles actives (`composeCandidateQuestions`) :
1. `organization_shift`
2. `stable_redistribution`
3. `format_redistribution` (si format facts / kinds)
4. `interruption_resume`
5. `volume_rise_mechanisms` (suite du fichier)

**Absentes ou peu déclenchées sans signal volumétrique :** progression résistance à reps constantes (`collectResistanceProgressions` existe ailleurs) ; redistribution séries à volume constant hors chemin consolidation ; exercice × cycle programme explicite.

### B7 — Export incomplet

`serializeConclusion` transporte `metrics`, `claim`, `exploration`, `hypotheses`, `limitations`, `relations`…  
Mais séries unitaires, charges, paires lundi–vendredi, hypothèses concurrentes détaillées n’apparaissent que si le producteur les a mises dans `metrics` / `inspection`.  
Diagnostic typique Hyperextension / collectif : beaucoup de profondeur = **`COMPUTED_NOT_PASSED`** ou **`CONSUMED_NOT_EXPORTED`**, pas `SOURCE_ABSENT`.

### B8 — Régressions éditoriales / cache

Édition `p8-open-v3` + invalidation P8 : mécanisme présent.  
Anciens textes utilisateur : **peuvent** réapparaître si édition publiée non réalignée (rapport UX).  
**Non vérifié** exhaustivement sur les 8 horizons ce jour.

---

## C — Capacités nouvelles : classement

| # | Besoin (docs réflexion / brief) | Classe |
|---|--------------------------------|--------|
| 1 | Timeline retour sans faux 21 j. Bent-Arm | **1 — Déjà couvert** (conserver) |
| 2 | Langage humain L1 / anti-Δ | **1 — Déjà couvert** |
| 3 | Comparaison journées réalisées | **1 — Déjà couvert** (producteur récent) |
| 4 | Prévu ≠ réalisé (sync set logs) | **1 unit / 2 produit** — E2E manquant |
| 5 | Distinction occurrence vs geste (portée assertion) | **2 — Couvert partiel** (`identityRoles`, soft gap) → **intégrer** dans prose/claims |
| 6 | Parenté documentée originalId / bank sans fusion | **2 — Resolve existe** → **raccorder** aux assertions |
| 7 | PvP / adhérence multi-dim | **1 calculé** ; **2** sous-exploité dans découvertes prioritaires |
| 8 | Expliquer 168 vs 192 Hyperextension via 1 séance courte | **2/5** — possible si sets trusted + mêmes prescriptions snapshot ; sinon s’abstenir |
| 9 | Reconnaître organisation mercredi↔dimanche (9 mouvements) | **2** — co-occurrence + sessionFamily ; **pas** modèle A/B/C programmé |
| 10 | Curl 7→8 kg même format | **2** — `compareResistanceAtFormat` / collect → **raccorder AHP/détecteurs** |
| 11 | Tractions 5/5/4/4 → 5/5/5/5 | **2** — `classifySetMechanism` / trusted sets |
| 12 | Face pull : totaux sans séries fiables | **5 — Données insuffisantes** → s’abstenir du mécanisme séries |
| 13 | 5×20 → 4×25 volume constant | **1/2** — PvP `sameVolumeDifferentFormat` + consolidation shadow |
| 14 | Référentiel connaissances transversal (biomécanique, etc.) | **4/6** — `sk.*` actuel = garde-fous P7, **pas** référentiel d’exploration ; ne pas inventer |
| 15 | Modération connaissances (pertinent / silencieux / autonome) | **2** — P6/P7 peuvent porter le rôle ; pas de nouveau score |
| 16 | Enrichir JSON inspection | **3 — Couvert mais non exporté** en profondeur |
| 17 | Clarifier prose 28 vs 14 collectif | **2 — Corriger rédaction / export labels** |
| 18 | Campagne 8 horizons + qualité 49 secondaires | **2/6** — gates partiels ; pas de plafond arbitraire |
| 19 | Tooltips hors Analyse | **6 — Facultatif** hors chemin analytique |
| 20 | Nouveau moteur de séries / second système d’identité | **À éviter** — mécanismes existants suffisent comme base |

---

## D — Plan de raccordement minimal (ne pas coder ici)

### Points d’extension (faible risque)

1. **Portée d’assertion** sur retours / absences : champ `assertionScope: occurrence | movement_same_name | family` dérivé de `identityRoles` + preuves `originalId`/bank — sans changer les clés `reps`.
2. **Brancher** `collectResistanceProgressions` / faits format sur `formatShiftFacts` → AHP `format_redistribution` (déjà prévu).
3. **Labels export** : `gapDays` (participant) vs `episodeSpanDays` (collectif) dans `serializeConclusion` / metrics collectives.
4. **Inspection** : sérialiser `setMechanism`, `trustedSets`, `planProvenance`, `assertionScope` quand déjà présents en mémoire de carte.
5. **Hyperextension** : si deux ids + même prescription snapshot + séries trusted, producteur parallèle peut **citer** l’écart séance-par-séance (pas fusionner).

### Contrats à modifier (ciblés)

- Claims / metrics : `assertionScope`, `episodeSpanDays`.
- Export : versionner schéma inspection (`momentum.inspection.vN`) — **compatible**, pas un dump backup.
- Pas de nouveau graphe d’identité persistant.

### Producteurs bénéficiaires

- `detectRecapMilestones`, `exploreCollectiveReturnFlat` / composition, `parallelTrajectoryComposition`, AHP, `structuralProgramDiscoveries`, consolidation format.

### P6 / P7 / P8

- P6 : mémoire / parenté — réutiliser `exerciseIdentityKey` (id) ; ne pas fusionner par nom.
- P7 : continuer `sk.*` pour interdits / implications ; éventuellement refuser sur-affirmations de récupération.
- P8 : invalidation dès changement assertionScope / format facts / export schema bump.

### Tests / perf

- Fixture isolée : Bent-Arm name-merge ; variantes homonymes **non** fusionnées en trajectoire ; collectif gapDays ≠ spanDays ; 4×15 plan / 4×10 réalisé E2E ; résistance +8 kg format stable.
- Perf : pas de nouveau scan O(n²) global — réutiliser trajectoires et maps existantes.

---

## E — Restitution pour ChatGPT

```
1. Existe: resolveStorageExerciseIdentity; identityRoles; returnTimelineKey(name|id);
   movementKey(pompes/holds); PvP+snapshots; readTrustedSessionSets; formatConsolidation;
   compareResistanceAtFormat; AHP (org/redistrib/format/resume/volumeRise); sk.* P7;
   collective explore+compose; serializeConclusion; parallelTrajectoryComposition.
2. Appelé: oui pour la plupart dans detectDiscoveries / P6 / P7 / AHP / export partiel.
3. Manque: assertionScope produit; parenté originalId→découvertes; AHP déclenché sur
   résistance sans signal volume; L2 universel; export profondeur séries/charges;
   modèle A/B/C programmé stable; E2E 40/60; campagne 8 horizons.
4. Réutiliser en priorité: identityRoles+resolve identity; trusted sets; PvP;
   formatConsolidation; collectResistanceProgressions→AHP; labels gap vs span.
5. Causes prouvées: returnTimelineKey id→name (Bent-Arm); spanDays≤14 vs gapDays
   (28 vs 14 collectif); sk.* = P7 pas admission; export tronque metrics absents.
6. Incertitudes: 40/60 as-of; Hyperextension 24 reps = 1 séance courte?;
   couverture snapshots plan sur profil; cache éditions anciennes.
7. Preuves: code+tests UX 8/12; nav Recap 11/60 sans Δ; open form Défis; pas mutation perso.
8. Tests non exécutés: E2E prescrit/réalisé; replay backup 30/11; 8 horizons; audit 49.
9. Livraisons suggérées:
   L1 inspection+labels gap/span+assertionScope (sans nouveaux détecteurs);
   L2 raccorder résistance/format trusted → AHP/cartes;
   L3 Hyperextension/programme paires si snapshots; qualité secondaires.
10. Premier périmètre haute valeur: (a) scope d’assertion occurrence vs geste,
    (b) export inspection des faits déjà calculés, (c) prose collective 28≠14,
    (d) E2E profil synthétique 4×15→4×10 — avant tout nouveau référentiel sk.
```

---

## Annexe — Inventaire `sk.*` (réel)

Fichier : `src/utils/sport/sportingKnowledgeRules.js`  
Consommation : **P7** via `ruleRef` (`p7SportingLayer`, `p7BehavioralReasoning`, `p7ProgramScenarios`, `p7RecoveryContext`, `p7NutritionImplication`) — **pas** le planner AHP ni l’admission P6.

| ID | Rôle typique |
|----|----------------|
| `sk.volume_freq_not_capacity` | Interdit lire capacité depuis volume/fréquence seuls |
| `sk.adaptive_regularity_tolerance` | Tolérance régularité adaptative |
| `sk.practice_continuity_projection` | Projection continuité (garde-fous) |
| `sk.outlier_session_not_trend` | Outlier ≠ tendance |
| `sk.recovery_context_exposure` | Calendrier ≠ récupération physiologique |
| `sk.program_family_frequency_scenario` | Scénario fréquence familles |
| `sk.exposure_occasions_not_hypertrophy` | Occasions ≠ hypertrophie |
| `sk.load_increase_comparable_format` | Charge comparable si format comparable |
| `sk.plan_proof_before_miss_claim` | Preuve de plan avant « manqué » |
| `sk.nutrition_coverage_abstention` | Abstention nutrition |
| stubs / banned | `sk.series_volume_hypertrophy_multiweek`, macronutrients, family_omission, projection linéaire |

**Point décisif :** le référentiel **peut** influencer interprétation et rejet d’implications injustifiées (P7). Il **n’oriente pas** aujourd’hui la sélection des questions AHP ni l’admissibilité P6 de façon générale. Enrichissement rédactionnel P7 = usage dominant.

---

## Annexe — Correctifs du 8 décembre (garanties restantes)

| Point | État |
|-------|------|
| 40/60 | **Non tranché** (versions temporelles possibles) |
| 4×15 / 4×10 | **Unitaire + export journal** ; pas chaîne UI→calendrier→récap→export isolée |
| Rejeu backup 30/11 | Scripts / fixtures possibles ; **non exécuté** ici |
| 8 horizons | Mécanisme P8 présent ; **campagne absente** |
| L2 | Limitée à composers spécifiques ; pas toutes les cartes |
| 49 complémentaires | UI À retenir/Explorer ; gate qualité **partiel** |
| Tooltips | Analyse + sparkline calendrier ; Quests/Books/Sleep etc. **restent** |
| Cache éditions | Risque textes anciens **possible** |

---

## Annexe — Diagnostic export (états proposés)

Pour Hyperextension / reprise collective, pattern dominant attendu :

| Champ | État probable |
|-------|----------------|
| Identités id / noms | `AVAILABLE` / exporté partiel |
| Séries trusted | `COMPUTED_NOT_PASSED` ou `CONSUMED_NOT_EXPORTED` si absentes de metrics |
| Charges | `AVAILABLE_NOT_CONSUMED` souvent |
| Relations occurrences | `ABSENT` ou soft name only |
| Programme historique | `AVAILABLE` si snapshot ; sinon `SOURCE_ABSENT` / abstention |
| gapDays vs spanDays | `COMPUTED` les deux ; **prose/export confus** |
| Hypothèses concurrentes | `CONSUMED_NOT_EXPORTED` fréquent hors inspecteur riche |
| Texte publié | Exporté |

**Question essentielle :** le moteur a **déjà** une profondeur utile (sets trusted, PvP, format, collectif, résistance) ; le JSON et une partie des cartes **ne la montrent / n’en profitent pas assez**. Enrichir d’abord le **raccordement + inspection**, pas un nouveau moteur.

---

*Fin du diagnostic. Aucun commit. Aucune mutation de données personnelles.*
