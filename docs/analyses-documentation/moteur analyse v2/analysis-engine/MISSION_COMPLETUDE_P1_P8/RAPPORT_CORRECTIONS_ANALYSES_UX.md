# RAPPORT — Correction transversale analyses + UX

**Date :** 2026-12-08  
**Édition moteur :** `editorial=p8-open-v3` · `p7=human-language-closure-v5.2`  
**Nature :** mission indépendante (pas une réouverture P6/P7, pas la prochaine passe générale)  
**Verdict :** **PARTIAL**

---

## 0 — Synthèse exécutive

Les défauts **essentiels** montrés par les captures (faux intervalle Bent-Arm, jargon `Δ`, créneaux ≠ structure, durées partielles, tooltips analyses, clic-édition Défis, prescrit ≠ réalisé, catalogue « À retenir / Explorer ») sont **corrigés dans le code** et couverts par des tests unitaires / de composition.

Sur le **profil navigateur réel** (session Cursor 2026-12-08) :
- Recap Analyse affiche **À retenir : 11** / **Explorer : 60 admissibles** (49 complémentaires).
- **Aucun** `Δ`, **aucune** formulation « trajectoires parallèles » / « référence antérieure » visibles sur l’édition publiée.
- **Aucune** affirmation Bent-Arm « 21 jours d’absence » visible sur la période affichée.
- Défis → Pompes → Past data : clic sur une carte ouvre le formulaire (date/heure/durée/reps) ; **Cancel** sans mutation des données personnelles.

Restent **non démontrés bout-en-bout** : tranchage 40/60 sur le profil réel, rejeu fixture backup 30/11 dans le moteur, validation systématique des 8 horizons, tooltips Recharts hors Sport/Analyse, approfondissement L2 reprise, échantillon qualitatif exhaustif des 49 secondaires, mutation E2E 60→40→agrégats→export.

---

## 1 — Matrice fait / comment / reste (vs brief)

| § Brief | Statut | Fait (comment) | Reste |
|---------|--------|----------------|-------|
| **2** Bent-Arm 21 j. | **FAIT** (code + fixture) | `returnTimelineKey` par nom documenté ; gap 11 j. &lt; 14 → pas de faux jalon | Validation as-of export perso non rejouée |
| **2.4** 100 % volume / muscles | **PARTIEL** | Prose soft ; « zone primaire documentée » | Pas de rejeu carte exacte capture |
| **3** Jargon Δ / L1 | **FAIT** | Source `parallelTrajectoryComposition` + polish/gate sans `\b` | Cache éditions anciennes possibles |
| **3.3** Hyperextensions | **PARTIEL** | Humanisation ; ids préservés | Pas de dédup éditoriale forte multi-cartes |
| **4** Journées (noms≠faits) | **FAIT** | Modèles + `disc_session_day_realized_comparison` | Navigateur : carte réalisée non isolée ce soir |
| **4.4–4.5** Charges / PvP | **PARTIEL** | PvP enrichi (name/setCount/weightKg) | Pas tous les cas de charge documentés |
| **5** Rythme / durées partielles | **FAIT** (prose) | `describeActivityDuration` partielle ; volume ≠ durée | Fixture 1417 non rejouée |
| **5.4** Zéros graphiques | **FAIT** | Légende « aucune reps enregistrée ≠ inactivité » | — |
| **6** UX Défis édition | **FAIT** (UI + unit + nav open) | Carte interactive ; form prérempli observé | Save→reload→analyse **non** (pas de mutation perso) |
| **7** Tooltips | **PARTIEL** | `ANALYSIS_CHART_TOOLTIP_*` + sparkline calendrier | Quests/Books/SleepPhases encore locaux |
| **8** Approfondir reprise | **PARTIEL** | Soft overclaim ; combo nuancée | L2 multi-paragraphes non produit |
| **9** Catalogue admissible | **PARTIEL** | UI À retenir/Explorer + explication archi | Gate qualité secondaire encore incomplet |
| **10** Qualité éditoriale commune | **PARTIEL** | Gate/polish renforcés | Pas de filtre exhaustif pré-admission |
| **11** 8 horizons | **NON** | — | Pas de campagne 8× |
| **12** Recette A–O | **PARTIEL** | A–D, G, H (open), I (unit), J, K (partiel), N (ciblé) | E–F, H save, L–M full, O cache |
| **Compl. 40/60** | **PARTIEL** | Sync setLogs + export journal 40 | Divergence UI/backup **non tranchée** |
| **Compl. identité** | **FAIT** | Occurrence vs mouvement même nom | — |
| **Compl. genoux** | **FAIT** (logique) | Exit répertoire annulée si homonyme actif | Fixture genoux dédiée non rejouée |
| **Compl. 1417** | **DOC** | Réconciliation backup documentée | Mutation 60→40 conditionnelle |
| **Compl. noms export** | **FAIT** | Resolve via displayNames/snapshots/storageId | — |
| **Compl. jour ouvert** | **PARTIEL** | `windowOpen` déjà dans rythme | Pas de test matin/soir dédié |
| **Compl. Garmin 0** | **PARTIEL** | steps&gt;0 + prose | Multi-producteurs sommeil non audités |

---

## A — Diagnostic des captures

| # | Observation | Attendu | Producteur / composant | Cause | Correction | Tests | Navigateur | Limite |
|---|-------------|---------|------------------------|-------|------------|-------|------------|--------|
| 1 | Bent-Arm « 21 jours d’absence » alors que le 18/11 a 60 reps | Intervalle basé sur le geste documenté, ou périmètre explicite | `detectRecapMilestones` (`disc_ms_return`) | Timeline cléée par `id:` seul quand `movementKey` est null → le mercredi (autre storageId) était ignoré | Regroupement `returnTimelineKey` par nom documenté ; scope `movement_same_name` ; prose sans sur-affirmation | `correctionsAnalysesUx.test.js` | Pas de carte 21 j. visible le 08/12 | Données perso as-of capture non rejouées |
| 2 | Jargon `Δ`, « trajectoires parallèles », « réf. antérieure » | Français naturel L1 | `parallelTrajectoryComposition` + gate/polish | Producteur composait encore du jargon ; polish P7 ne couvrait pas `Δ` (`\b` inefficace devant Δ) | Réécriture à la source + polish/gate | idem + mission25 | **Confirmé absents** sur Recap 08/12 | Anciennes éditions en cache possibles |
| 3 | « Deux séances apparentées… » guidée par noms de créneaux | Structure / exercices / formats | `structuralProgramDiscoveries` + `disc_session_day_realized_comparison` | Intitulés libres traités comme analyse | Titres/corps centrés modèles + prescriptions ≠ réalisations + carte 2 journées réalisées | UX + mission8 ciblé | Non isolée | — |
| 4 | Rythme / « séances longues » avec ~7 min défis | Durée partielle explicite ; volume ≠ durée | `describeActivityDuration` + `disc_volume_shape` | Glissement volume→durée | Libellé partielle ; concentrate sans durée → volume | corrections UX | Non | Fixture 1417 |
| 5 | Défis : édition peu agréable | Clic ligne → détail/édition | `PushupSessionsHistory` | Bouton Edit seul | Carte entière interactive | Unit + **nav open form** | Form 2026-10-27 (10 min, 100 reps) puis Cancel | Save/reload non |
| 6 | Tooltips sombres illisibles | Contraste thème sombre | `AnalysisVisualInsight` (+ sparkline) | Styles locaux | `ANALYSIS_CHART_TOOLTIP_*` partagé | — | Non visuel hover | Autres Recharts |
| 7 | Reprise = « n’a pas affecté le niveau » | Une séance ≠ confirmation durable | `pushEventCombos` + prose guard | Sur-affirmation | Corps nuancé + soften | Unit | — | L2 profondeur |
| 8 | Catalogue 50 / 11 | Admissibles ≠ prioritaires | P6 + `RecapAnalyseView` | Réserve sans explication | Libellés À retenir / Explorer | — | **60 / 11** observés | Qualité secondaire |
| 9 | 40 UI vs 60 backup | prescrit ≠ réalisé cohérent | Persistence `reps` + `exerciseSetLogs` | Divergence temporelle plausible | Test sync 40/60 ; pas de mutation perso | Unit + export | Non | Cause exacte **non démontrée** |
| 10 | Relevés de genoux « aucune reps » | Scope mouvement / occurrence | `repertoireFrom` / `repertoireIdea` | Sortie par **id** | Exit annulée si même nom dans la fenêtre | Logique | Non | Fixture genoux |
| 11 | Garmin steps=0 | Zéro technique ≠ absence | `recapStepReading` | Couverture | steps&gt;0 + prose | — | Non | Sommeil multi-prod |
| 12 | Export `Exercice #805924395` | Nom snapshot | `resolveExerciseNameFromPrograms` | Contexte insuffisant | DisplayNames + snapshots + storageId | sportExportBundle | Non | — |

---

## B — Correction Bent-Arm

| Champ | Valeur |
|-------|--------|
| Producteur | `detectRecapMilestones` → `disc_ms_return` / `EXERCISE_FIRST_RETURN` |
| Cause racine | `movementKey(name) \|\| id:${e.id}` : hors pompes/holds, chaque storageId avait sa propre timeline. Dimanche `805924395` (8→29 nov = 21 j.) ignorait le mercredi 18 (autre id, même libellé). |
| Séance du 18/11 | Prise en compte dès que le nom documenté est le même (`returnTimelineKey` → `name:…`) |
| Intervalle corrigé | Avec 18/11 présent : gap = 11 j. &lt; seuil 14 → **plus de carte d’interruption trompeuse** |
| Ancien texte (type) | « Tu reprends Bent-Arm… après 21 jours d’absence » + 100 % volume + « même muscle principal » |
| Nouveau comportement | Pas de jalon si l’intervalle mouvement n’est plus significatif ; sinon prose « sans réalisation comparable », scope métrique, muscle « zone primaire documentée », limite « une séance ≠ maintien durable » |
| Validation données personnelles | **Non démontrée as-of capture.** Sur navigateur 08/12 : pas de carte « 21 jours » Bent-Arm visible. Démontrée sur fixture contrôlée. |

---

## C — Qualité rédactionnelle (avant / après)

### Interruption / reprise
- **Avant :** absence id-scopée + « n’a pas effacé le niveau ».
- **Après :** gap mouvement ; combo nuancée ; soften prose guard.

### Hyperextensions
- **Avant :** « 2 trajectoires parallèles (~4 séances) » + `Δ+48` + « réf. antérieure » + ids.
- **Après :** « deux historiques distincts au même rythme » + « contre X auparavant, soit N de plus ».

### Comparaison de journées / modèles
- **Avant :** titres centrés sur noms de créneaux + « ajoute ».
- **Après :** modèles de séance, listes identiques → formats, prescriptions ≠ réalisations ; carte dates A/B réalisées.

### Rythme
- Durée défis : « chronométrées… partielle » ; concentrate sans durée parle de **volume**, pas de longueur temporelle.

### Navigateur (échantillon 08/12)
Cartes L1 en français naturel (GTG hors planning, cumul 25 000 reps, parts musculaires, octobre 58,5 %, pompes inclinées). Pas de jargon producteur sur la surface scannée.

---

## D — Comparaison de journées

1. Producteur structurel : templates de programme (prescription) — intitulés libres ne sont plus la thèse.
2. Nouveau producteur `buildRecordedDaysComparisonCard` : deux journées réalisées proches (exercices communs, formats, charges si présentes, PvP si plans historiques fiables).
3. Anciennes affirmations « ajoute X » : incorrectes si même ID présent des deux côtés avec seul changement de format/charge.

---

## E — Défis et navigation

| Étape | Résultat |
|-------|----------|
| Challenges → Push-ups → Past data | Historique octobre 2026 listé (cartes cliquables `Edit session — YYYY-MM-DD`) |
| Clic carte 2026-10-27 | Formulaire : date `2026-10-27`, heure `01:40`, minutes `10`, total `100`, Cancel/Save |
| Cancel | Retour sans sauvegarde (aucune mutation perso) |
| Unit | `PushupSessionsHistory.test.jsx` OK |
| Save → reload → métriques analyse | **Non exécuté** (règle anti-mutation données personnelles) |

Durées partielles : contrat `describeActivityDuration` + tests unitaires.

---

## F — Tooltips

- Source partagée : `ANALYSIS_CHART_TOOLTIP_STYLE` / `_LABEL_STYLE` / `_ITEM_STYLE` dans `AnalysisVisualInsight.jsx`.
- Appliqué : barres volume, concentration, calendrier analyse, trajectoire ; **+** `CalendarDayMetricSparkline.jsx`.
- Légende jours sans barre : « aucune répétition enregistrée, pas une preuve d’inactivité ».
- Non migrés : `QuestsStatsView`, `SleepPhasesChart`, nombreux charts Books/sidebar (hors scope analyse Sport prioritaire).
- Hover visuel navigateur : non photographié.

---

## G — Conclusions admissibles (obligatoire)

### 1. Architecture actuelle
Pipeline : detect → (AHP) → sélection éditoriale → **`applyP6`** (wrap claims, consolidation, revue collective) → publication.  
`accessibleReserve` = conclusions autonomes **admissibles** non retenues en priorité.

### 2. Fonctions réellement impliquées
`applyP6`, `isAutonomousConclusion`, `consolidateConclusions`, `reviewCollectively`, `insightsFromP6`, `RecapAnalyseView` (cards + reserve + libellés).

### 3. Critères d’admission effectifs
Claim autonome + survie consolidation/revue + gates éditoriaux (`applyEditorialGate`, `polishCardProse`, informativeValue).  
**Admissible ≠ prioritaire ≠ profond ≠ intéressant.**

### 4. Admissibilité vs priorité
Priorité = valeur informative / fit / revue collective → lecture immédiate (« À retenir »).  
Admissible = digne d’exister dans le catalogue (« Explorer »). La réserve peut contenir des analyses exactes mais moins urgentes — et historiquement aussi des cartes faibles si le gate rate.

### 5–6. Pourquoi ~50–60 / 11 ; les autres
Oui, la réserve est **censée** rester accessible. Observé le 08/12 : **60 admissibles / 11 mises en avant**. Les complémentaires paraissent souvent moins bonnes parce que : (a) la priorité a déjà filtré le meilleur, (b) producteurs secondaires (structure, répertoire, parallèles) étaient plus jargon/descriptifs, (c) redondances partiellement gérées, (d) profondeur informative non mesurée de façon stricte.

### 7. Rôle produit
Ne pas perdre une bonne découverte hors quota de colonnes ; permettre l’exploration. **Pas** une récompense de volume. Une conclusion mérite l’écran si elle est exacte, distincte et utile — pas parce qu’un producteur a formé une phrase.

### 8–10. Filtres / profondeur / contournements
Gates renforcés partiellement. Profondeur réelle limitée. Contournements historiques : composition parallèle (corrigée), combos, caches d’éditions anciennes. Pas de plafond arbitraire ajouté.

### Corrections UI
« À retenir » / « Explorer toutes les analyses » + comptage — **observés en navigateur**.

### Risque de perte
Faux retours homonymes id-scopés disparaissent (voulu). Un vrai retour d’**emplacement** seul n’est plus narré comme absence du geste (voulu).

---

## Confrontation backup réel ↔ interface ↔ analyses

### A. Bent-Arm 40/60
- Backup `momentum-sport-backup-2026-11-30.json` : 60 reps (4×15) les 8 et 29/11 pour `805924395`.
- Captures UI : 40 cochées — **versions temporelles potentiellement distinctes** ; pas de preuve de corruption dans cette session.
- Hypothèse prescrit réutilisé : plausible (4×15=60) mais **non démontrée** sans export as-of.
- Test : `syncExerciseSetLogTotalReps` 40 puis 60 → sommes set logs OK ; export `dailyJournal` cohérent à 40.

### B. Identités multiples
- Bent-Arm mercredi/dimanche : assertion « mouvement même nom » corrigée.
- Relevés de genoux / Hyperextension : exit répertoire ne ignore plus un homonyme présent ; parallèles humanisés sans fusion d’ids.

### C. Réconciliation 1 217 + 200 = 1 417
- Préservée conceptuellement pour l’export étudié ; si 29/11 passe à 40 → 1 397 **conditionnel**. Pas de forçage.

### D. Garmin
- Médiane pas : jours `steps > 0` seulement ; prose clarifiée. Zéros techniques ≠ « n’a pas marché ».

### E. Prévention
- Invariants testés : gap homonyme, jargon polish, sync 40/60, durée partielle, structure modèles, comparaison journées réalisées, export noms.
- Non-régression P6/P7 : suites ciblées OK hors asserts d’édition `p6-sovereign` déjà obsolètes (`p8-open-v3`).

---

## H — Preuves et mesures

| Exécuté | Résultat |
|---------|----------|
| `correctionsAnalysesUx.test.js` | **8/8 OK** (rejoué 08/12 23:29) |
| `recapContextReadings.test.js` | OK (session antérieure) |
| `recapMilestoneEngine.test.js` | OK |
| `recapEditorialGate.test.js` | OK |
| mission25 (hors assert édition) | composition parallèle OK |
| `mission8Reasoning` ciblé | comparaison journées réalisées OK |
| `sportExportBundle.test.js` | OK |
| `PushupSessionsHistory.test.jsx` | OK |
| Navigateur Recap Analyse | 11 / 60 ; pas de Δ/jargon ; pas de Bent-Arm 21 j. |
| Navigateur Défis édition | Open form OK ; Cancel sans save |
| Save→reload→export perso | **Non** |
| Fixture backup 30/11 bout-en-bout analyses | **Non** |
| 8 horizons systématiques | **Non** |

---

## I — Verdict

**PARTIAL**

Essentiels code corrigés et partiellement **observés** en navigateur (langage, catalogue, édition Défis open).  
Manquent pour un **GO** : tranchage 40/60 as-of, rejeu backup→moteur, save/reload sans ambiguïté, campagne 8 horizons, durcissement qualité des secondaires, tooltips hors analyse.

---

## J — Restitution ChatGPT

```
Édition: p8-open-v3 · p7=human-language-closure-v5.2
Fichiers: recapMilestoneEngine.js, parallelTrajectoryComposition.js, structuralProgramDiscoveries.js,
  editorialProseGuard.js, recapEditorialGate.js, recapAnalysisProofs.js, recapAnalysisDepth.js,
  recapFactReading.js, recapStepReading.js, AnalysisVisualInsight.jsx, CalendarDayMetricSparkline.jsx,
  RecapAnalyseView.jsx, PushupSessionsHistory.jsx, sportExportBundle.js, plannedVsPerformedAssessment.js,
  correctionsAnalysesUx.test.js, PushupSessionsHistory.test.jsx, sportExportBundle.test.js
Causes: gap return id-scopé; jargon Δ producteur; créneaux≠structure; overclaim reprise;
  exit répertoire par id; tooltips contraste; export noms; absence lecture date-à-date réalisée
Tests: corrections UX 8/8 + journées réalisées + export prévu≠réalisé + interactions Défis unit OK
Navigateur 08/12: Recap 11/60 sans Δ/jargon; Défis clic→form 2026-10-27 puis Cancel (pas de mutation)
Avant/après: 21j→suppression faux jalon si 18/11; Δ→« soit N de plus »; modèles + carte journées réalisées
Catalogue: admissibles=réserve; priorité=À retenir; UI clarifiée (observée)
Limites: 40/60 non tranché; save/reload non; 8 horizons non; tooltips globaux; L2 reprise; gate secondaires
Verdict: PARTIAL
Next: export utilisateur ciblé as-of pour 40/60 + parcours save/reload sur profil test isolé + audit secondaires
```

---

## K — Prochaine action strictement nécessaire

1. Sur un **profil de test isolé** (pas le profil perso) : scénario prescrit 4×15 / réalisé 4×10 → save → reload → calendrier → récap → export.  
2. Si la contradiction 40/60 persiste sur le profil réel : **export as-of** fourni par l’utilisateur pour trancher version temporelle vs bug prescrit≠réalisé.  
3. Ensuite seulement : campagne 8 horizons + durcissement gate des secondaires (sans plafond arbitraire).
