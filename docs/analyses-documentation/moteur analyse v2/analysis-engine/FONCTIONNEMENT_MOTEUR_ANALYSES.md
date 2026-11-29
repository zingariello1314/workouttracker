# Momentum — Fonctionnement complet du moteur d’analyses

**Document de référence.** Une lecture doit permettre de comprendre *entier* le parcours : données → faits → phénomènes → conclusions → implications → publication → révision.  
**État moteur :** P6 clôturée · P7 clôturée · recalcul dynamique P8 clôturé (L1) · HypothesisPlanner Mission 3 ouvert.  
**Édition typique :** `editorial=p8-open-v3` · `p7=human-language-closure-v5.2` · `p8=recap-listener-closure-prep-v3` (voir `analysisEdition.js`).

Ce texte n’est **pas** la spécification normative longue (`Analyse spec complete`) : c’est le **mode d’emploi technique du produit tel qu’il tourne**, avec les subtilités qui font encore se tromper.

---

## 0. En une phrase

Pour une **période choisie**, Momentum lit le **snapshot sportif** (+ Garmin / nutrition / programme quand disponibles), construit des **faits partagés**, détecte des **phénomènes** (P6), les sélectionne et les rédige, y attache éventuellement des **implications / conseils** (P7), publie un **paquet cohérent** à l’écran, puis, si tu modifies une séance, **invalide seulement les horizons touchés** (P8) et refuse tout résultat **périmé**.

---

## 1. Ce que le moteur n’est pas

| Illusion | Réalité |
|----------|---------|
| « Un score magique qui décide tout » | Chaîne de modules avec règles explicites ; le score n’est qu’un outil de **hiérarchie** |
| « Une carte = un détecteur » | Une carte = **conclusion** après rivalité, déduplication, rédaction, parfois fusion |
| « 10 cartes = 10 découvertes totales » | Distinction **prioritaires / accessibles / réserve** (abondance + présentation) |
| « Période 30j = uniquement les 30 derniers jours de faits » | Fenêtre **principale** + **comparateurs** (précédente, habit, parfois baseline) |
| « Correction d’hier = progrès d’aujourd’hui » | Journal `eventTime` / `knownAt` : correction ≠ évolution sportive |
| « Exécution OK = analyse juste » | Quatre niveaux distincts (voir §16) |

---

## 2. Les quatre niveaux à ne jamais mélanger

1. **Exécution** — le pipeline a tourné sans crash.  
2. **Validation structurelle** — schémas, IDs, fenêtres, intégrité du paquet.  
3. **Justesse** — les faits et conclusions sont *vrais* au regard des données.  
4. **Valeur éditoriale** — la conclusion est *instructive*, non redondante, bien formulée.

« 0 défaut » dans un diagnostic signifie souvent (1)+(2), **pas** (3)+(4).

---

## 3. Principes non négociables (produit)

1. **Source de vérité unique** — une métrique = une définition + une fenêtre + une couverture + une provenance. Les catégories **consultent** les faits, elles ne les recalculent pas chacune de leur côté.  
2. **Fiabilité avant brillance** — une carte fausse ne gagne jamais.  
3. **Ambition sans invention** — conclusions engagées possibles ; jamais fatigue diagnostiquée, motivation inventée, gain musculaire chiffré non démontré.  
4. **GTG isolé** — `countingPolicy: isolated` : les reps GTG n’entrent **pas** dans volume / moyennes / classements classiques. Mention contextuelle éventuelle, jamais mélange comptable.  
5. **Absent ≠ zéro** — pas d’enregistrement ≠ pas d’entraînement ; nuit manquante ≠ 0 h.  
6. **Abondance sans remplissage** — pas de plafond arbitraire de découvertes admissibles ; la présentation peut être progressive, la production ne doit pas être castrée.  
7. **Homonymes non fusionnés** — deux IDs d’exercice restent distincts même si le libellé est proche.  
8. **Objectif Analyses** — seulement s’il est **explicitement** enregistré (Paramètres) ; jamais déduit du programme ou du physique.

---

## 4. Architecture globale — la chaîne complète

```
┌─────────────────────────────────────────────────────────────────────┐
│ UI Récap → Analyse                                                  │
│   période choisie (today…all) + fenêtre calendaire Paris            │
└───────────────────────────────┬─────────────────────────────────────┘
                                ▼
┌─────────────────────────────────────────────────────────────────────┐
│ useRecapTabMetrics                                                  │
│   clé de cache · génération · Worker / calcul · decidePublication   │
└───────────────────────────────┬─────────────────────────────────────┘
                                ▼
┌─────────────────────────────────────────────────────────────────────┐
│ Snapshot workout (+ Garmin partiel, nutrition, programme, prefs)    │
└───────────────────────────────┬─────────────────────────────────────┘
                                ▼
┌─────────────────────────────────────────────────────────────────────┐
│ buildPeriodDiscoveryBundle                                          │
│   comparaisons · catalogue séances · baselines · détecteurs         │
│   faits partagés · candidats · sélection · applyP6 · rédaction      │
└───────────────────────────────┬─────────────────────────────────────┘
                                ▼
┌─────────────────────────────────────────────────────────────────────┐
│ applyP7Layer (+ arbitrage conseils, objectif, identité athlète)     │
└───────────────────────────────┬─────────────────────────────────────┘
                                ▼
┌─────────────────────────────────────────────────────────────────────┐
│ Publication UI : cartes prioritaires + accessibles + graphiques     │
│   même snapshot · même génération · mémoire éditoriale              │
└───────────────────────────────┬─────────────────────────────────────┘
                                ▼
┌─────────────────────────────────────────────────────────────────────┐
│ Mutation (saisie / historique / objectif)                           │
│   updateData → journal P8 → event → invalidation horizons → recalcul│
└─────────────────────────────────────────────────────────────────────┘
```

### Fichiers pivots

| Rôle | Fichier |
|------|---------|
| Orchestration UI / cache / Worker | `src/hooks/useRecapTabMetrics.js` |
| Bundle d’une période | `src/utils/sport/recapPeriodDiscoveries.js` |
| Pipeline P6 (sélection / publication) | `src/utils/sport/p6Pipeline.js` |
| Couche P7 | `src/utils/sport/p7SportingLayer.js` |
| Arbitrage conseils | `src/utils/sport/p7AdviceArbitration.js` |
| Objectif sportif | `src/utils/sport/p7SportObjective.js` |
| Contrat dépendances / mutations | `src/utils/sport/p8DependencyContract.js` |
| Invalidation 8 horizons | `src/utils/sport/p8RecapInvalidation.js` |
| Pont produit + event | `src/utils/sport/p8ProductBridge.js` |
| Gate publication | `src/utils/sport/p8ConcurrencyGate.js` |
| Journal corrections | `src/utils/sport/p8SportEventJournal.js` |
| Édition / cache | `src/utils/sport/analysisEdition.js` |
| Export 8 périodes | `src/utils/sport/analysisPeriodExport.js` |

---

## 5. Le snapshot : ce que le moteur « voit »

Tout part d’un **agrégat workout** (IndexedDB, clé `user-{id}` ou `main` admin) :

- `checkedExercises` — séances / exercices réalisés (`date_exerciceId`)  
- `reps` — performances  
- `exerciseWeights` / `exerciseSetWeights` — charges  
- `enduranceData.gtg` — GTG (séparé)  
- `sessionFeedbacks`, `dayJustifications`  
- `trainingPrefs` (dont `sportObjective`, `journeyStartYmd`)  
- `sportEventJournal` — historique des **corrections** (P8)  
- programme actif + historique de programmes  
- sources transverses : Garmin (sommeil, pas, activités), nutrition partielle, questionnaire

### Subtilités

- **Disponibilité ≠ couverture ≠ granularité.** Avoir 29 nuits Garmin ≠ pouvoir conclure sur le sommeil de *toute* la fenêtre.  
- Une source absente **n’invente pas** de valeur ; elle peut laisser le domaine partiellement analysable via d’autres sources.  
- Les clés d’exercice sont des **IDs**, pas des noms. Le nom affiché peut échouer (`unresolved_exercise_name`) → carte déclassée, pas fusionnée.

---

## 6. Les huit horizons — différences et subtilités

### 6.1 Liste canonique

```
today → 7d → 30d → 3m → 6m → 1y → 2y → all
```

Durées de fenêtre principale (jours calendaires, fin inclusive) :

| Période | Span | Lecture éditoriale typique |
|---------|------|----------------------------|
| `today` | 1 | Ancrage du jour : pending, contexte immédiat, sommeil de la nuit, familles du jour |
| `7d` | 7 | Semaine : rythme court, pics, variantes, volume shape |
| `30d` | 30 | Mois : comparaisons vs mois précédent, mécanismes volume/fréquence |
| `3m` | 92 | Trimestre : tendances, familles, trajectoires |
| `6m` | 183 | Semestre : structure durable |
| `1y` | 365 | Année : jalons historiques |
| `2y` | 730 | Deux ans : même squelette souvent proche de 1y/all |
| `all` | 3650 | « Toujours » **borné** — attention à ne pas afficher 10 ans vides comme « pratique nulle » |

### 6.2 Pourquoi les longues périodes se ressemblent

Sur 1y / 2y / all, **beaucoup de titres partagés est légitime** : ce sont les mêmes événements structurants. Ce n’est pas un bug de « manque de diversité ». Forcer des cartes différentes serait artificiel.

### 6.3 Complémentarité today / 7d

- **Today** peut être « pauvre » un jour sans séance — c’est cohérent.  
- **7d** porte le mélange structure / période.  
- Une découverte « utile » sur 30d n’a **pas** à être recollée sur today si la journée ne la porte pas.

### 6.4 Fenêtre principale vs comparateurs

Pour **chaque** horizon, le moteur construit :

| Couche | Rôle |
|--------|------|
| **Principale** | `start` → `end` de la période affichée |
| **Previous** | Bloc immédiatement précédent, même longueur (today : la veille seule) |
| **Habit** | Fenêtre d’habitude / exposition dérivée |
| **Baseline / longTerm** | Référence longue — **existe**, mais P8 **n’invalide pas** automatiquement les horizons courts via baseline (sinon une correction d’octobre casserait `today`/`7d`) |

**Règle d’or :** une date hors fenêtre principale peut quand même invalider un horizon si elle tombe dans son **previous** ou **habit**. Inversement, être « loin » ne protège pas une conclusion qui **dépend** vraiment de cette donnée.

Exemple (fin = 28 nov) : correction du **10 oct**  
- hors principal 30d (≈ 30 oct–28 nov)  
- **dans** previous 30d (≈ 30 sep–29 oct)  
→ `30d` doit être invalidé ; `today` / `7d` peuvent rester.

### 6.5 Bornes calendaires (piège classique)

Le nombre de jours « 30 » dépend du **calendrier Paris** et de l’inclusion des bornes. Un écart d’**un jour** sur le début de fenêtre a déjà produit des écarts de reps (ex. 6 199 vs 5 924 = exactement une journée). Toujours vérifier `window.start` / `window.end` avant de soupçonner une erreur d’addition.

---

## 7. Pipeline interne d’une période (`buildPeriodDiscoveryBundle`)

Ordre logique (simplifié) :

1. **Comparaisons de période** — voix éditoriale (`today` / `week` / `month`…), fenêtres de référence.  
2. **Catalogue de séances** — sessions construites depuis checked/reps (+ Garmin si utile).  
3. **Appariement nuits** — sommeil × séances quand les dates le permettent.  
4. **Baselines d’exercices** — références de trajectoire.  
5. **Extras** — associations sommeil/repos, candidats sommeil, features.  
6. **Faits partagés** — populations, volumes, densités : une seule table de vérité.  
7. **Détecteurs / producteurs** — génèrent des **candidats** de phénomènes.  
8. **Sélection / rivalité / déduplication** — `applyP6`.  
9. **Rédaction** — texte, preuves, thèses.  
10. **Couche P7** — implications, projections, conseils, abstentions.  
11. **Paquet** — priorités + accessibles + métadonnées de publication.

Le Worker async (`buildPeriodDiscoveryBundleAsync`) fait la même chose avec **points de coopération** pour ne pas figer l’UI.

---

## 8. P6 — Découvrir, sélectionner, publier

### 8.1 Mission de P6

Répondre : **que s’est-il passé de significatif dans cette pratique ?**  
Changements, continuités, ruptures, transformations de signification (36 reps « première fois » ≠ 36 reps « 6ᵉ séance » ≠ 36 reps « retour après 42 jours »).

### 8.2 Abondance vs présentation

| Couche | Sens |
|--------|------|
| **Admissibles** | Toutes les conclusions fiables et distinctes justifiées par les données |
| **Prioritaires** | Celles mises en avant d’abord |
| **Accessibles / réserve** | Consultables sans être en tête |

On ne **supprime** pas une bonne conclusion parce que « l’écran est plein ». On **organise**.

### 8.3 Ce qui fait passer une carte

Une découverte « passe » si, en substance :

1. Les ** sont **couverts** et la population est la bonne.  
2. L’**identité** d’exercice est résolue (sinon déclassement).  
3. La conclusion est **distincte** (pas le même message reformulé).  
4. Elle survit à la **rivalité** (deux thèses contradictoires → une gagne, l’autre est marquée).  
5. La rédaction respecte les **interdits** (pas d’invention).  
6. La mémoire éditoriale n’exige pas un simple **rehash** sans renforcement utile.

### 8.4 Ce qui ne « passe » pas (sans être un crash)

- `abstain_low_value` — signal faible ou métadonnées incohérentes.  
- `unresolved_exercise_name` — ID sans nom fiable.  
- Doublon de conclusion.  
- Cap de **présentation** (toujours accessible ailleurs si admissible).  
- Domaine impossible (ex. RPE absent) — **abstention**, pas zéro inventé.

### 8.5 Mémoire éditoriale

Le moteur mémorise ce qui a déjà été expliqué pour :

- éviter de republier la même histoire comme « nouvelle » ;  
- permettre le **renforcement** quand les faits évoluent ;  
- garder l’historique consultable.

Une correction **rétrospective** ne doit pas créer un « nouvel épisode sportif » à la date de correction.

---

## 9. P7 — Implications, pas un second moteur de faits

### 9.1 Mission de P7

À partir des **constats P6 déjà vrais**, ajouter :

- implications descriptives (« ceci suggère… ») ;  
- projections **conditionnelles** traçables ;  
- conseils **arbitrés** ;  
- identité / régularité / empreinte comportementale quand le contexte suffit.

P7 **ne recalcule pas** le volume ; il **interprète** sous contraintes.

### 9.2 `applyP7Layer` — ce qui se passe

Pour chaque découverte P6 :

1. Tentative d’implication volume/fréquence (avec contrôle de **valeur ajoutée** : si le texte n’ajoute rien au body P6 → abstention).  
2. Sinon implication d’outlier si pertinente.  
3. Modules transverses : régularité, continuité de pratique, footprint, contexte comportemental.  
4. Objectif Analyses : **contextualise** certains conseils ; **ne réécrit pas** les faits des périodes antérieures à `appliedAt`.

### 9.3 Arbitrage des conseils

Plusieurs cartes peuvent proposer des orientations proches. `applyAdviceArbitration` :

- publie un sous-ensemble cohérent ;  
- **masque** les conseils redondants (`advicePublished: false`) ;  
- **conserve** le constat P6 et l’implication descriptive.

### 9.4 Interdits P7 (rappel)

Pas de : gains corporels chiffrés inventés, blessure, fatigue diagnostiquée, motivation inventée, objectifs déduits.

---

## 10. P8 — Recalcul dynamique (ce qui change après une mutation)

### 10.1 Pourquoi P8 existe

Sans P8 : toute modification → sentiment de « tout recalculer » ou pire, **cartes périmées**.  
Avec P8 : mutation → dépendances → invalidation **ciblée** → recalcul → publication sous **génération**.

### 10.2 Chaîne produit réelle

```
UI (saisie / historique / Paramètres)
  → updateData  ou  setSportObjectivePrefs → updateData
      1. attachP8MutationsToPayload (+ journal si correction de reps)
      2. sauvegarde IndexedDB
      3. SEULEMENT si succès → emit momentum:p8-sport-mutation
  → useRecapTabMetrics écoute
      → resolveP8RecapInvalidation (periods / skipped)
      → invalidateRecapMetricsCacheForP8
      → génération++ · annulation soft
      → Worker recalcule
      → decideProductPublication avant mémoire + setBundle
```

### 10.3 Types de mutations

| Kind | Sens | Effet typique |
|------|------|----------------|
| `historical_session_correction` | Ancienne séance corrigée | Journal ; `notSportEvolution` ; recalcul faits + P6/P7 touchés |
| `new_session` | Vraie nouvelle saisie | Pas une correction ; horizons concernés |
| `delete_or_cancel` | Retrait | Retire contributions ; invalide conclusions non fondées |
| `objective_change` | Objectif Analyses | Conseils / implications ; **faits reps inchangés** |
| Feedback | Souvent ignoré pour invalidation analytique | Pas de recalcul « pour le bruit » |

### 10.4 Journal `eventTime` / `knownAt`

- **eventTime** = date sportive de la séance.  
- **knownAt** = moment où la correction est connue / enregistrée.  
- Une correction du 20 oct saisie le 5 nov : as-of 25 oct → ancienne valeur ; as-of 11 nov → nouvelle.  
- Sans journal : `reconstructible: false` — **on n’invente pas** un knownAt.

### 10.5 Niveaux de calcul

| Niveau | Signification | État |
|--------|---------------|------|
| **L1** | Horizons touchés reconstruits intégralement | **Atteint / clôturé** |
| **L2** | Réutilisation fine d’étapes internes | Amorcée (caches d’horizons) |
| **L3** | Recalcul des seuls faits/phénomènes unitaires | Non atteint |

L1 suffit si : pas de conclusion périmée, équivalence au froid sur les horizons, indépendances correctes, perf acceptable.

### 10.6 Concurrence

Si calcul A démarre, puis B, et B finit avant A :

- B publie ;  
- A arrive → `decideProductPublication` refuse (`publish: false`, `writeMemory: false`).

Un paquet ne mélange **jamais** deux révisions.

---

## 11. Publication UI — pourquoi tu vois (ou non) une carte

### 11.1 `useRecapTabMetrics`

- Construit une **clé** (snapshot + période + fenêtre + programme + Garmin…).  
- Lit le **cache** (exact ou politique workout).  
- Lance un calcul si besoin (Worker).  
- N’affiche « prêt » que si période et publication **alignées**.  
- Sur event P8 : invalide, incrémente la génération, nettoie les insights publiables de l’horizon courant si touché.

### 11.2 Graphiques et textes

Même **snapshot**, même **génération**. Un graphique ne doit pas raconter une autre histoire que la carte.

### 11.3 Pourquoi une ancienne conclusion reste visible (bug vs normal)

| Situation | Diagnostic |
|-----------|------------|
| Horizon non invalidé à tort | Bug P8 / dépendance manquante |
| Horizon préservé et froid(before)=froid(after) | **Normal** — indépendant |
| Carte en réserve / accessible | **Normal** — pas prioritaire mais toujours vraie |
| Calcul périmé republie | Bug gate publication |
| Correction sans event (brouillon) | **Normal** — pas encore sauvegardé |

---

## 12. Identités, populations, GTG — subtilités qui cassent les analyses

### 12.1 Identité d’exercice

- Clé stable = **ID**.  
- Homonymes (« Relevés de genoux » ID 505 vs 106) = **deux trajectoires**.  
- Ne jamais fusionner sans preuve d’équivalence.

### 12.2 Populations

Les faits sont étiquetés par population (ex. volume classique, famille musculaire, exercice). Une conclusion sur la mauvaise population est une erreur de **justesse**, pas de rédaction.

### 12.3 GTG

- Comptage isolé.  
- Peut apparaître comme **contexte** séparé si la règle le permet.  
- Ne doit pas gonfler le volume « musculation classique » du récap.

### 12.4 Programme

- Programme **actif** ≠ historique reconstruit.  
- Un taux de réalisation sans snapshots figés sur la fenêtre est une **tension** à traiter avec prudence (ne pas inventer l’historique).

---

## 13. Objectif sportif (Analyses)

Chemin produit :

`Settings → Objectif sportif` → `#p7-sport-objective` → `setSportObjectivePrefs` → `buildSportObjectivePrefsPatch` → **`updateData`**.

Effets :

- Mutation `objective_change`.  
- Invalidation large des horizons pour **revoir les conseils**.  
- Faits de reps **inchangés**.  
- `appliedAt` : pas de réinterprétation abusive des périodes antérieures.

« Inconnu » est un état **valide**.

---

## 14. AnalyticalHypothesisPlanner (Mission 3 — après P8)

Rôle : formuler une **question** à partir de co-occurrences (ex. fréquence ↓ + volume/séance ↑), retourner aux faits, **accepter ou rejeter**.

- Jamais publier une hypothèse non vérifiée.  
- Pas de LLM obligatoire / API payante.  
- Premier parcours : `ahp-v1-organization-shift` (`p8AnalyticalHypothesisPlanner.js`) — **pipeline_generalized** via `runAhpDiscoveryPass` + `composeCandidateQuestions` (format / reprise / mécanismes) ; politiques `comparisonPolicy.js` ; registre `bundle.ahp` avec verdict analytique ≠ éditorial.
- Visual Insight V0–V3 : `visualInsightEngine.js` (Presentation→Chart→Validator→Renderer contract).  
- **≠** clôture du recalcul P8 : c’est la suite exploratoire.

---

## 15. Édition analytique et cache

`ANALYSIS_EDITION_PARTS` pinne chaque contrat (GTG, identité, P7, P8, sommeil, mémoire…).  
Toute clé de cache inclut l’édition : **changer une partie** invalide les anciens paquets.  
Ne jamais « patcher » un suffixe de cache à la main hors édition.

---

## 16. Comment lire un export / diagnostic

Checklist :

1. Quelle **période** et quelle **fenêtre** (`start`/`end`) ?  
2. Quels **comparateurs** ont servi ?  
3. La carte est-elle **prioritaire** ou seulement **accessible** ?  
4. L’échec est-il source / identité / calcul / détection / sélection / rédaction / affichage ?  
5. Y a-t-il un `phenomenonId` stable pour comparer inter-horizons ?  
6. P7 : implication vs conseil vs abstention ?  
7. Après mutation : journal présent ? génération courante ? horizons invalidés ?

---

## 17. Parcours mental « pourquoi cette carte est là »

1. Les faits de la fenêtre (et comparateurs) permettent-ils la thèse ?  
2. Un détecteur l’a-t-il proposée ?  
3. A-t-elle survécu à la rivalité / déduplication ?  
4. La rédaction est-elle fidèle aux faits ?  
5. P7 ajoute-t-il une valeur réelle ou s’abstient ?  
6. La présentation la met-elle en avant ou en réserve ?  
7. Une mutation récente aurait-elle dû l’invalider ?

Si tu réponds « oui » jusqu’à 6 et « non » à 7 alors que les faits ont changé → bug P8.  
Si tu bloque à 1 → problème de données / fenêtre.  
Si tu bloque à 3 → sélection.  
Si tu bloque à 4 → rédaction / preuve.

---

## 18. Limites connues (honnêtes)

- Calcul produit = **L1** (horizons), pas L3 fin.  
- Durabilité du **journal** sur reload après sauvegarde **incrémentale** de séance : à surveiller (valeurs corrigées persistent ; as-of long terme dépend du journal).  
- Stores annexes (QuietQuest, etc.) peuvent manquer sur profil de test frais — hors moteur Analyses.  
- Chevauchement 1y/2y/all : souvent **voulu**.  
- HypothesisPlanner : vertical prêt, pas la Mission 3 entière.

---

## 19. Glossaire express

| Terme | Sens |
|-------|------|
| Snapshot | État workout (+ annexes) à un instant |
| Fenêtre | Intervalle `[start, end]` d’analyse |
| Horizon / période | Un des 8 sélecteurs (`30d`, etc.) |
| Comparateur | Fenêtre previous / habit utilisée pour contraster |
| Phénomène | Événement analytique détecté |
| Découverte / carte | Conclusion présentée (après pipeline) |
| Implication P7 | Conséquence descriptive d’un constat P6 |
| Conseil P7 | Orientation arbitrée (peut être masquée) |
| Génération | Compteur anti-stale de publication |
| Invalidation | Marquer un cache/horizon comme à recalculer |
| Édition | Fingerprint de contrats du moteur |

---

## 20. Où aller ensuite

| Besoin | Document / code |
|--------|-----------------|
| Spec normative complète | `docs/analyse/analysenginev3/Analyse spec complete (1).md` |
| Clôture P6 | `P6_CLOTURE/` |
| Clôture P7 | `P7_OUVERTURE/RAPPORT_P7_CLOTURE_*.md` |
| Clôture recalcul P8 | `P8_OUVERTURE/RAPPORT_P8_CLOTURE_RECALCUL_V4.md` |
| Preuve navigateur P8 | `diagnostics/p8-recette-closure.json` |
| Console diagnostic | `AnalysisEngineConsole` dans l’app |

---

*Fin du document de référence. S’il reste une zone d’ombre après lecture, c’est en général un cas de données précis (une fenêtre, un ID, une mutation) — pas une pièce manquante de l’architecture.*
