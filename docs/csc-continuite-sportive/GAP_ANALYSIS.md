# GAP_ANALYSIS — Écarts actuel / cible

**Date :** 2026-12-23

## Existe et doit être conservé

- Cinq motifs manuels, modal, calendrier, Today.  
- Séances et store `workoutSessions`.  
- P3.3 / P3.4 / P35 abstention.  
- Swap de repos.  
- Séparation GTG / Garmin / marche.  
- Faits de volume et ledger musculaire.  
- Huit fenêtres Récap.

## Existe mais doit être fiabilisé

- Persistance `dayJustifications` (clean au load, agrégat, hasWorkoutContent).  
- Overlay brouillon.  
- Export après nettoyage.  
- Propagation cache Récap.  
- Streak vs repos planifié.  
- Historique de plan non utilisé partout.

## Existe mais doit être connecté

- `dayJustifications` → P7, P35, assessment, userTrainingState.  
- `sessionFeedbacks` et calendrier.  
- `restDaySwaps` → P3.4 / analyses date à date.  
- Fingerprint Récap.  
- Catalogue `usedBy`.

## Doit être enrichi

- Origine, certitude, historique de modification.  
- Distinction repos programmé / justifié / déplacé.  
- Adhérence brute **et** contextualisée.  
- Textes coach.  
- Tests UI.

## Remplacement (autorisation ultérieure)

- Aucun remplacement du stockage séances.  
- Éventuel remplacement du nettoyage destructif par migration douce.  
- Éventuel remplacement des recos SmartBalancing causales.

## Doit être créé

- Résolution de cycle / ambiguïtés (après règles validées).  
- Épisodes multi-jours.  
- Analyses de reprise.  
- Déduplication.  
- Vue continuité / fiche épisode.  
- Rattrapage à l’ouverture (plan déjà partiel ; justifications non).

## Arbitrages

Voir `DECISION_REGISTER.md`.

## Hypothèses du cadrage corrigées

| Hypothèse | Réalité |
|---|---|
| Motifs = repos, flemme, maladie, autre | + `pas_le_temps` |
| Auto-repos à la clôture de semaine | Absent |
| Maladie sans effet | Effet narratif Vision ; pas d’effet dénominateur |
| Justifications = problème de reload F5 | Plutôt cycle de vie / migrations / agrégat |
| Un statut exclusif par jour | Déjà plusieurs couches, mal reliées |
