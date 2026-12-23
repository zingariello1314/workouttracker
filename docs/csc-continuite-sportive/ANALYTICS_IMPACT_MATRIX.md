# ANALYTICS_IMPACT_MATRIX — Cartographie des analyses

**Date :** 2026-12-23  
Fenêtres Récap confirmées : `today`, `7d`, `30d`, `3m` (92 j), `6m` (183 j), `1y`, `2y`, `all` — `recapMuscleLoadEngine.js:148-197`.

Politiques cibles : Conservation / Contextualisation / Ajustement / Segmentation / Report / Suppression conditionnelle / Regroupement / Nouvelle analyse.

---

## Matrice

| ID | Nom | Emplacement | Moteur | Données sources | Formule / logique | Justifications actuelles | Risques | Cible proposée | Tests |
|---|---|---|---|---|---|---|---|---|---|
| A01 | Jour d’entraînement Récap | Récap | `recapTrainingDayTruth.js` | coches, endurance hors marche, circuit, Garmin hors marche, GTG 100 % | booléen d’activité | **ignorées** ; repos justifié ≠ jour entraîné | Garmin compte ici, pas dans le streak | Conservation des faits ; contextualiser l’interprétation | partiels GTG |
| A02 | Streak | Stats, Calendrier, Snapshot | `trainingStreakUtils.js` | coches, endurance, justif `repos` | jours consécutifs préservés | seul `repos` préserve | maladie casse ; repos planifié non justifié casse ; série gonflée par repos | Contextualisation ; politique streak à arbitrer | `trainingStreakUtils.test.js` |
| A03 | Enrichment justifications | Snapshot | `recapEnrichmentMetrics.js:185-201` | `dayJustifications` | comptes par raison | toutes | justif + activité possible | Conservation | **manquant** |
| A04 | Features `justifiedDays` | état interne | `recapTrainingFeatures.js` | enrichment | totaux | totaux sans ventilation | non utilisés par l’axe adhérence | Contextualisation | mock pipeline |
| A05 | Vision Coach | Récap | `recapCoachVision*.js` | justif maladie + notes blessure | mois hard, récit | surtout maladie | flemme+note genou ; mois vide omis | Contextualisation + regroupement | `recapCoachVision.test.js` |
| A06 | Coach programme | Récap Analyse | `recapProgramCoachAnalysis.js` | enrichment, sommeil, volume | textes coach | **pas** `dayJustifications` ; streak indirect | maladie lue comme récup | Contextualisation | tests coach sans justif |
| A07 | Assessment | Récap | `recapUserAssessment.js` | activité, programme live 28 j | régularité, adhérence planning | ignorées | maladie baisse régularité | Ajustement dénominateur contextualisé **en plus** du brut | manquant justif |
| A08 | userTrainingState | pipeline | `userTrainingState.js` | features, assessment | axes load/recovery/adherence ; RETURNING si trou ≥ 18 j | `justifiedDays` recopié, non décisionnel | interruption maladie = RETURNING / discontinuité | Segmentation + regroupement | manquant |
| A09 | Relations | pipeline | `trainingRelationEngine.js` | state | `training_discontinuity` si volume ↓ | `justifiedDays` en evidence texte | gap programme sans retirer jours justifiés | Regroupement | mock |
| A10 | Charge musculaire | Récap Corps | `recapMuscleLoadEngine.js` | reps, decay 0.11/j | ledger | ignorées | faits corrects ; interprétation récup peut tromper | Conservation du ledger | nombreux, hors justif |
| A11 | P35 jour | Analyses | `recapP35DayModel.js` | snapshot plan, activité, feedback | absenceKind | ignorées | maladie + séance prévue = `planned_missed` | Contextualisation | `recapP35.test.js` |
| A12 | P36 occasions | Analyses | `recapP36Occasions.js` | jours éligibles | activité / occurrences | ignorées | lundi maladie = occurrence vide | Ajustement | `recapP36.test.js` |
| A13 | Adhérence P3 | Analyses | `recapProgramAdherenceProgression.js` | plan snapshot | prévu × réalisé | ignorées | repos planifié OK si snapshot | Contextualisation | existants plan |
| A14 | Q03 | contrat | `q03PrescribedRealizedContract.js` | plan, activité | situations A–H | ignorées | idem | Contextualisation | test repos programmé |
| A15 | P7 comportement | Analyses | `p7BehavioralContextFromProduct.js` | plan, feedback, postponed | qualification | **feedback**, pas calendrier | jour maladie calendrier = missed | Connecter `dayJustifications` | tests P7 isolés |
| A16 | Rest day reading | découvertes | `recapRestDayReading.js` | programme + swap | texte aujourd’hui | ignorées | — | Conservation | `recapContextReadings.test.js` |
| A17 | Stats justifications | StatsTab | `useWorkoutStats.js` | `dayJustifications` | comptes | toutes | total inclut repos | Conservation | manquant |
| A18 | SmartBalancing | onglet | `useJustificationAnalysis.js` | justifs 30 j | patterns, taux | repos hors `byReason` | recos causales | Contextualisation, neutre santé | manquant |
| A19 | Complétion enrichment | Récap | `recapEnrichmentMetrics.js` | plan calendrier | % jours faits | ignorées | % haut malgré absences | Conservation brut + contextualisé | partiel |
| A20 | XP sport | Sport | `xpCalculations.js` | activité | XP d’activité | ignorées | pas de pénalité justif trouvée | Conservation (ne pas créer d’XP) | — |
| A21 | Défis | Sport | services endurance | sessions | défis | ignorées | — | Conservation | — |
| A22 | APE / MI | Intelligence | `ape/*` | faits plan / révisions | paquets | 0 hit justif | MI sans motif calendrier | Brancher lecture, pas 2ᵉ vérité | apeHistoricalPlan |
| A23 | Catalogue données | diagnostic | `analysisEngineDataCatalog.js` | n justifs | inventaire | usedBy enrichment only | documente le sous-usage | — | — |
| A24 | GTG discoveries | Récap | P35 metrics | GTG + plannedRest | coexistence | justifs ignorées | GTG un jour de repos | Conservation faits GTG | P35 |
| A25 | Prévisions / trajectoires | Analyses | moteurs progression | perfs | comparaisons | ignorées | reprise lue comme régression | Report / segmentation | existants hors justif |

---

## Analyses qui exploitent vraiment les justifications

A02 (repos seulement), A03, A04 (passif), A05 (maladie), A17, A18, affichage calendrier.

## Analyses qui les ignorent

A01, A06 (sauf streak), A07, A08 (décision), A10–A16, A19–A22, A24–A25.

## Doublons

Plusieurs définitions de « jour entraîné » (streak vs Récap vs Garmin vs GTG).  
Plusieurs « repos » (planifié, justifié, P35).  
Maladie calendrier vs maladie feedback.

## Fenêtres

`justifiedDays` suit la fenêtre Récap.  
`sessions28d` reste 28 j.  
Streak enrichment : depuis aujourd’hui, lookback 365, pas la fenêtre.  
`all` : `earliestCoveredYmd` ignore les justifications ; `enumerateWindowDates` les inclut.
