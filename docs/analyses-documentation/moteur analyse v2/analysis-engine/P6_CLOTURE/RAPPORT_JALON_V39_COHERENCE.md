# Jalon post-P6 v39 — Cohérence analytique, identités et intelligence visuelle

**Édition :** `p6-sovereign-v39`  
**Départ :** `p6-sovereign-v38b`  
**P6 clôturée · NO-GO P7 · aucun commit · pas Mission 38**

Captures de référence : Analyses 7 j (22–28 nov. 2026) et 30 j (30 oct.–28 nov. 2026).

---

## A — Identités Hyperextension

### Constats (données / artefacts)

| Trajectoire | Id historique | Signature observée | Dernière date typique |
|---|---|---|---|
| Ligne A (plateau 48) | `ex:1979012181` | ~5×48 → 240 reps / 30 j | **27 nov. 48** (vendredi) |
| Ligne B (outlier 24) | `ex:703294235` | plateau puis 24 | **23 nov. 24** (lundi) |

Les IDs restent ceux des packs P6 (`p6-v36-blind-*`) et des tests ; s’ils divergent en live, le moteur suit les **ids de stockage réels**, pas le seul nom.

**Pourquoi une courbe s’arrête au 23 :** ce n’est pas un défaut d’actualisation du 27. Le 27 a alimenté **l’autre** clé de stockage. Aucune fusion des historiques.

### Modifications de présentation

- `resolveHomonymDisplay` : si homonyme (même nom, autre id), titre/chart utilisent un discrimineur (jour de semaine stable ou « ligne vue jusqu’au YYYY-MM-DD »).
- Corps : note explicite « stockage distinct » + dernière date.
- Clés de stockage **inchangées**. Comparaison parallèle sans concaténation.

---

## B — Défauts d’interprétation

| Carte / sujet | Preuve | Défaut | Cause | Correction | Test | Statut |
|---|---|---|---|---|---|---|
| Peu de journées… « séances restent longues » | Aucune durée renforcement | Affirmation non démontrée | `repsPerSession≥200` ⇒ « longues » sans minutes | Si durée inconnue → parler de **charge en reps**, pas de longueur | `postP6V39Coherence` | **Corrigé** |
| Rythme vs habitude 3,7/sem. | Fenêtre 22–28 ouverte | Baisse de fréquence prématurée | Comparaison à une semaine complète | Formule **provisoire** si `openEnd` ; sparse dur seulement si fenêtre close | code detectDiscoveries | **Corrigé** |
| « 6 journées clôturées… » | `describeCalendarShape` + openEnd | Formulation déjà correcte en code | — | Conservée ; jour en cours exclu du creux | non-régression | **OK / vérifier Chrome** |
| Pompes déclinées « stable » | 36,50,36,36,50 | « Stable » = faible variation perçue | Plateau = \|Δ early/late\|&lt;8 sans CV | CV≥0,15 → `fluctuation_no_trend` | classifyShape tests | **Corrigé** |
| 48×3+24×3 | trailing≥2 | Risque outlier | Déjà `confirmed_decline` si répété | Garde-fou testé | test v39 | **OK** |
| Muscles Hyperextension / « jambes » | Banque : érecteurs + fessiers/ischios | Interprétation physiologique vs convention | Mapping secondaire → dénominateur jambes | **Pas de réattribution** ; convention documentée | infer roles | **Documenté** |

---

## C — Cohérence inter-cartes

| Relation | Comportement v39 |
|---|---|
| Volume total (4455→6095) vs classique (3855→5595) | Populations distinctes. La carte décomp. volume total mentionne désormais le **volume classique lié** (si présent) et refuse d’attribuer le complément sans preuve. Pas de fusion des historiques. |
| Concentration / rythme / distribution | Calendar visual pour répartition ; concentration relative inchangée (fractions). Sélection marginale v38b conservée. |
| Homonymes | Titres désambiguïsés ; ids séparés ; parallèle sans fusion. |
| Structure vs découverte récente | Gains v38b conservés (nature trajectory, IV). |
| Descriptif vs mécanisme | Fluctuation ≠ plateau ; durée inconnue ≠ séances longues. |
| Répertoire | Approfondissement via trajectoire (shape / format) quand les données le permettent ; constats de couverture restent descriptifs — **pas de fabrication**. |

---

## D — Graphiques

| Avant | Après | Pourquoi |
|---|---|---|
| « Peu de journées… » en **courbe** 51→296→365 | **`calendar_distribution`** : barres sur jours calendaires ; vides = sans enregistrement (≠ 0 reps) ; jour ouvert marqué | La thèse est la **répartition**, pas une progression de perf |
| Plateau 60×5 | **Pas de graphique** (valeur ajoutée nulle) | Évite la répétition texte/courbe |
| Hyperextension atypique | Courbe conservée + titre désambiguïsé + note de ligne | Preuve chronologique utile |
| Décomp. +2130/−490/+1640 | Inchangée (parcours adapté) | Contributions signées |

---

## E — Généralisation

Les mécanismes (homonymie, CV, openEnd, calendar visual, durée inconnue) sont testés sur **suites synthétiques** (ids/dates génériques), pas seulement sur les chiffres des captures.

---

## F — Tests exécutés

| Suite | Résultat |
|---|---|
| `postP6V39Coherence.test.js` | **11/11 PASS** |
| `postP6V38RankingFix` | PASS |
| `postP6V38RecipeIntegration` | PASS |
| `postP6EditorialRestitution` | PASS |
| `postP6TrajectoryDeclineSemantics` | PASS |
| `AnalysisVisualInsight.recipe` | PASS |

---

## G — Limites

| Élément | Statut |
|---|---|
| Approfondissement systématique répertoire | **Non livré** (amélioration éditoriale ; pas de fabrication) |
| Carte transversale volume total↔classique | **Non livré** (relation documentée, pas de nouvelle discovery) |
| Articulation parent/enfant concentration↔rythme↔volume | Partiel (visuels + sélection) ; pas de graphe éditorial complet |
| Vérification live des ids 1979012181 / 703294235 sur ton snapshot | **À confirmer Chrome** (artefacts P6 + logique) |
| Classification musculaire « jambes » | Convention conservée ; pas d’erreur de banque démontrée |

---

## H — Verdict

**Défauts critiques de cohérence traités :**
- Homonymes Hyperextension intelligibles sans fusion.
- Durées inconnues ne produisent plus « séances longues ».
- Fenêtre ouverte : comparaison de fréquence provisoire.
- Stable vs fluctuation discriminés.
- Graphique de répartition adapté à la thèse calendaire.

**Prêt pour re-validation visuelle Chrome** (édition v39), en vérifiant surtout :
1. Titres des deux Hyperextension distincts.
2. Carte volume 7 j sans « séances longues » si durée absente.
3. Graphique calendaire (pas courbe ascendante) pour la répartition.
4. Libellé bandeau « Kcal actives (période) ».

**P6 reste clôturée · P7 NO-GO · aucun commit.**
